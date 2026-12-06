import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Button } from '@/components/ui/button';
import { Image, Camera, Trash2, Plus, Package, Expand, Instagram, MessageCircle, FileText, MessageSquare, Pencil } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ArtisanImageLightbox from '@/components/ArtisanImageLightbox';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_PROFILE_IMAGE_DIMENSION = 1200;
const MAX_PRODUCT_IMAGE_DIMENSION = 1600;
const SUPPORTED_ARTISAN_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const getWebpFileName = (fileName) => {
  const baseName = String(fileName || 'imagem').replace(/\.[^.]+$/, '').trim();
  return `${baseName || 'imagem'}.webp`;
};

const loadImageElement = (file) => new Promise((resolve, reject) => {
  const objectUrl = URL.createObjectURL(file);
  const imageElement = new window.Image();

  imageElement.onload = () => {
    URL.revokeObjectURL(objectUrl);
    resolve(imageElement);
  };

  imageElement.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    reject(new Error('Não foi possível ler a imagem selecionada.'));
  };

  imageElement.src = objectUrl;
});

const canvasToWebpBlob = (canvas, quality) => new Promise((resolve, reject) => {
  canvas.toBlob((blob) => {
    if (blob) {
      resolve(blob);
      return;
    }

    reject(new Error('Não foi possível comprimir a imagem.'));
  }, 'image/webp', quality);
});

const compressImageForUpload = async (file, maxDimension) => {
  if (!file) return null;

  if (!SUPPORTED_ARTISAN_IMAGE_TYPES.has(String(file.type || '').toLowerCase())) {
    throw new Error('Formato não permitido. Use JPG, PNG ou WebP.');
  }

  if (file.size <= MAX_FILE_SIZE) {
    return file;
  }

  const imageElement = await loadImageElement(file);
  const width = imageElement.naturalWidth || imageElement.width || 0;
  const height = imageElement.naturalHeight || imageElement.height || 0;

  if (!width || !height) {
    throw new Error('Não foi possível identificar as dimensões da imagem.');
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  let targetWidth = Math.max(1, Math.round(width * scale));
  let targetHeight = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('O navegador não suportou a compressão desta imagem.');
  }

  let quality = 0.86;
  let bestBlob = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    context.clearRect(0, 0, targetWidth, targetHeight);
    context.drawImage(imageElement, 0, 0, targetWidth, targetHeight);

    const compressedBlob = await canvasToWebpBlob(canvas, quality);
    if (!bestBlob || compressedBlob.size < bestBlob.size) {
      bestBlob = compressedBlob;
    }

    if (compressedBlob.size <= MAX_FILE_SIZE) {
      return new File([compressedBlob], getWebpFileName(file.name), {
        type: 'image/webp',
        lastModified: Date.now()
      });
    }

    if (quality > 0.52) {
      quality = Math.max(0.52, quality - 0.12);
    } else {
      targetWidth = Math.max(1, Math.round(targetWidth * 0.85));
      targetHeight = Math.max(1, Math.round(targetHeight * 0.85));
      quality = 0.82;
    }
  }

  if (bestBlob && bestBlob.size <= MAX_FILE_SIZE) {
    return new File([bestBlob], getWebpFileName(file.name), {
      type: 'image/webp',
      lastModified: Date.now()
    });
  }

  throw new Error('Não foi possível reduzir a imagem para menos de 5MB. Tente outra imagem.');
};

const ArtisanManager = () => {
  const { toast } = useToast();
  const { token } = useAuth();
  const { categories } = useData();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lightboxImage, setLightboxImage] = useState(null);

  // Formulário do perfil
  const [bio, setBio] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileAdminReply, setProfileAdminReply] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);

  // Formulário de produto
  const [showProductForm, setShowProductForm] = useState(false);
  const [productName, setProductName] = useState('');
  const [productCategoryId, setProductCategoryId] = useState('');
  const [productDesc, setProductDesc] = useState('');
  const [productWhatsapp, setProductWhatsapp] = useState('');
  const [productInstagram, setProductInstagram] = useState('');
  const [productImage, setProductImage] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState(null);
  const [moderatorMessage, setModeratorMessage] = useState('');
  const [editModal, setEditModal] = useState({ isOpen: false, productId: null });
  const [editProductName, setEditProductName] = useState('');
  const [editProductWhatsapp, setEditProductWhatsapp] = useState('');
  const [editProductInstagram, setEditProductInstagram] = useState('');
  const [editModeratorMessage, setEditModeratorMessage] = useState('');
  const [editProductImage, setEditProductImage] = useState(null);
  const [editProductImagePreview, setEditProductImagePreview] = useState(null);
  const [editProductOriginalImagePreview, setEditProductOriginalImagePreview] = useState(null);
  const [editProductCategoryName, setEditProductCategoryName] = useState('');
  const profileImageInputRef = useRef(null);

  const fetchProfileAndProducts = async () => {
    setIsLoading(true);
    try {
      const [profileRes, productsRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL || ''}/api/artisan/profile`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${import.meta.env.VITE_API_URL || ''}/api/artisan/products`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      
      if (profileRes.data.profile) {
        setBio(profileRes.data.profile.bio || '');
        setInstagramUrl(profileRes.data.profile.instagram_url || '');
        setFacebookUrl(profileRes.data.profile.facebook_url || '');
        setWebsiteUrl(profileRes.data.profile.website_url || '');
        setProfileMessage(profileRes.data.profile.moderator_message || '');
        setProfileAdminReply(profileRes.data.profile.admin_reply || '');
        setProfileImagePreview(profileRes.data.profile.profile_image ? import.meta.env.VITE_API_URL + profileRes.data.profile.profile_image : null);
        setRemoveProfileImage(false);
      }
      if (productsRes.data.products) {
        setProducts(productsRes.data.products);
      }
    } catch (error) {
      console.error('Erro ao buscar dados de artesão:', error);
      toast({ description: error.response?.data?.message || 'Erro ao carregar sua área de artesão.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchProfileAndProducts();
  }, [token]);

  const handleProfileImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const preparedFile = await compressImageForUpload(file, MAX_PROFILE_IMAGE_DIMENSION);
        setProfileImage(preparedFile);
        setProfileImagePreview(URL.createObjectURL(preparedFile));
        setRemoveProfileImage(false);
      } catch (error) {
        e.target.value = '';
        setProfileImage(null);
        toast({
          description: error.message || 'Erro ao preparar a imagem de perfil.',
          variant: 'destructive'
        });
      }
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('bio', bio);
    formData.append('instagram_url', instagramUrl);
    formData.append('facebook_url', facebookUrl);
    formData.append('website_url', websiteUrl);
    formData.append('remove_profile_image', removeProfileImage ? '1' : '0');
    if (profileImage) {
      formData.append('profile_image', profileImage);
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_URL || ''}/api/artisan/profile`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      toast({ description: 'Perfil atualizado com sucesso!' });
      setRemoveProfileImage(false);
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: error.response?.data?.message || 'Erro ao atualizar perfil.', variant: 'destructive' });
    }
  };

  const confirmRemoveProfileImage = () => {
    setProfileImage(null);
    setProfileImagePreview(null);
    setRemoveProfileImage(true);
    if (profileImageInputRef.current) {
      profileImageInputRef.current.value = '';
    }
  };

  const handleRemoveProfileImage = () => {
    confirmRemoveProfileImage();
  };

  const handlePickProfileImage = () => {
    profileImageInputRef.current?.click();
  };

  const handleSaveProfileMessage = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || ''}/api/artisan/profile/message`, { moderator_message: profileMessage }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ description: 'Mensagem enviada com sucesso!' });
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: error.response?.data?.message || 'Erro ao enviar mensagem.', variant: 'destructive' });
    }
  };

  const handleProductImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const preparedFile = await compressImageForUpload(file, MAX_PRODUCT_IMAGE_DIMENSION);
        setProductImage(preparedFile);
        setProductImagePreview(URL.createObjectURL(preparedFile));
      } catch (error) {
        e.target.value = '';
        setProductImage(null);
        setProductImagePreview(null);
        toast({
          description: error.message || 'Erro ao preparar a imagem do produto.',
          variant: 'destructive'
        });
      }
    }
  };

  const resetCreateProductForm = () => {
    setShowProductForm(false);
    setProductName('');
    setProductCategoryId('');
    setProductDesc('');
    setProductWhatsapp('');
    setProductInstagram('');
    setModeratorMessage('');
    setProductImage(null);
    setProductImagePreview(null);
  };

  const closeEditModal = () => {
    setEditModal({ isOpen: false, productId: null });
    setEditProductName('');
    setEditProductWhatsapp('');
    setEditProductInstagram('');
    setEditModeratorMessage('');
    setEditProductImage(null);
    setEditProductImagePreview(null);
    setEditProductOriginalImagePreview(null);
    setEditProductCategoryName('');
  };

  const openEditModal = (product) => {
    setEditModal({ isOpen: true, productId: product.id });
    setEditProductName(product.name || '');
    setEditProductWhatsapp(product.whatsapp_url || '');
    setEditProductInstagram(product.instagram_url || '');
    setEditModeratorMessage(product.moderator_message || '');
    setEditProductImage(null);
    setEditProductImagePreview(null);
    setEditProductOriginalImagePreview(resolveMediaUrl(product.image || ''));
    setEditProductCategoryName(product.category_name || '');
  };

  const handleEditProductImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const preparedFile = await compressImageForUpload(file, MAX_PRODUCT_IMAGE_DIMENSION);
        setEditProductImage(preparedFile);
        setEditProductImagePreview(URL.createObjectURL(preparedFile));
      } catch (error) {
        e.target.value = '';
        setEditProductImage(null);
        setEditProductImagePreview(null);
        toast({
          description: error.message || 'Erro ao preparar a nova imagem do produto.',
          variant: 'destructive'
        });
      }
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productImage) {
      toast({ description: 'A imagem do produto é obrigatória.', variant: 'destructive' });
      return;
    }
    const formData = new FormData();
    formData.append('name', productName);
    formData.append('category_id', productCategoryId);
    formData.append('description', productDesc);
    formData.append('whatsapp_url', productWhatsapp);
    formData.append('instagram_url', productInstagram);
    formData.append('moderator_message', moderatorMessage);
    formData.append('image', productImage);

    try {
      await axios.post(`${import.meta.env.VITE_API_URL || ''}/api/artisan/products`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ description: 'Produto enviado para análise!' });
      resetCreateProductForm();
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: error.response?.data?.message || 'Erro ao salvar produto.', variant: 'destructive' });
    }
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editModal.productId) return;

    const formData = new FormData();
    formData.append('name', editProductName);
    formData.append('whatsapp_url', editProductWhatsapp);
    formData.append('instagram_url', editProductInstagram);
    formData.append('moderator_message', editModeratorMessage);

    if (editProductImage) {
      formData.append('image', editProductImage);
    }

    try {
      await axios.put(`${import.meta.env.VITE_API_URL || ''}/api/artisan/products/${editModal.productId}`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ description: 'Produto atualizado e reenviado para análise!' });
      closeEditModal();
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: error.response?.data?.message || 'Erro ao atualizar produto.', variant: 'destructive' });
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este produto?')) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL || ''}/api/artisan/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ description: 'Produto excluído!' });
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: 'Erro ao excluir produto.', variant: 'destructive' });
    }
  };

  const openLightbox = (imageSrc, imageAlt) => {
    if (!imageSrc) return;
    setLightboxImage({ src: imageSrc, alt: imageAlt || 'Imagem do artesão' });
  };

  if (isLoading) return <div className="p-8 text-center">Carregando...</div>;

  return (
    <>
      <div className="space-y-8">
      {/* Seção do Perfil */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Seu Perfil de Artesão</h2>
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex-shrink-0">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Foto de Perfil</label>
              <div className="space-y-3">
              <div
                className={`relative h-64 w-64 max-w-full overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800 ${profileImagePreview ? 'cursor-zoom-in' : ''}`}
                onClick={() => {
                  if (profileImagePreview) {
                    openLightbox(profileImagePreview, 'Foto de perfil');
                  }
                }}
                role={profileImagePreview ? 'button' : undefined}
                tabIndex={profileImagePreview ? 0 : -1}
                onKeyDown={(event) => {
                  if (profileImagePreview && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    openLightbox(profileImagePreview, 'Foto de perfil');
                  }
                }}
                aria-label={profileImagePreview ? 'Abrir foto de perfil em tela cheia' : undefined}
              >
                {profileImagePreview ? (
                  <img src={profileImagePreview} alt="Perfil" className="h-full w-full object-contain p-3" draggable={false} onDragStart={(e) => e.preventDefault()} />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-gray-400">
                    <Camera size={40} />
                  </div>
                )}
              </div>
                <input
                  ref={profileImageInputRef}
                  type="file"
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleProfileImageChange}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={handlePickProfileImage}>
                    {profileImagePreview ? 'Trocar imagem' : 'Escolher imagem'}
                  </Button>
                  {profileImagePreview ? (
                    <Button type="button" variant="outline" onClick={handleRemoveProfileImage}>
                      Excluir imagem
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
            
            <div className="flex-grow space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sobre você (Bio)</label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white h-24"
                  placeholder="Conte um pouco sobre sua arte e história..."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Link do Instagram</label>
                  <input
                    type="url"
                    value={instagramUrl}
                    onChange={e => setInstagramUrl(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    placeholder="https://instagram.com/seu.perfil"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Outro Link (Site/Facebook)</label>
                  <input
                    type="url"
                    value={facebookUrl}
                    onChange={e => setFacebookUrl(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    placeholder="https://sua-pagina.com"
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit">Salvar Perfil</Button>
          </div>
        </form>
      </div>

      {/* Seção de Contato com a Moderação */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Contato com a Moderação</h2>
        <form onSubmit={handleSaveProfileMessage} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mensagem ao Moderador (Opcional)</label>
            <p className="text-sm text-gray-500 mb-3">Utilize este espaço para deixar um recado geral para a equipe de moderação (ex: dúvidas sobre a plataforma, solicitação de ajuda).</p>
            <textarea
              value={profileMessage}
              onChange={e => setProfileMessage(e.target.value)}
              className="w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white h-24"
              placeholder="Digite sua mensagem aqui..."
            />
            {profileAdminReply && (
              <div className="mt-3 rounded-lg bg-blue-50 p-4 text-sm text-blue-800 dark:bg-blue-900/20 dark:text-blue-200 border border-blue-100 dark:border-blue-900/30">
                <p className="font-semibold mb-1 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                  Resposta do Moderador:
                </p>
                <p className="whitespace-pre-line ml-4">{profileAdminReply}</p>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary">Enviar Mensagem</Button>
          </div>
        </form>
      </div>

      {/* Seção de Produtos */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Meus Produtos</h2>
            <p className="text-sm text-gray-500 mt-1">A moderação responderá à sua solicitação (de postagem ou resposta) em até 3 dias úteis.</p>
          </div>
          <Button onClick={() => setShowProductForm(!showProductForm)} variant={showProductForm ? 'outline' : 'default'}>
            {showProductForm ? 'Cancelar' : <><Plus className="w-4 h-4 mr-2" /> Novo Produto</>}
          </Button>
        </div>

        {showProductForm && (
          <form onSubmit={handleSaveProduct} className="mb-8 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-800 space-y-4">
            <h3 className="font-semibold text-gray-800 dark:text-gray-200">Cadastrar Novo Produto</h3>
            <p className="text-sm text-gray-500 mb-4">Os produtos enviados passarão por uma análise antes de serem exibidos na página inicial.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome do Produto *</label>
                  <input required type="text" value={productName} onChange={e => setProductName(e.target.value)} className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria do Produto *</label>
                  <select
                    required
                    value={productCategoryId}
                    onChange={(e) => setProductCategoryId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">Selecione a categoria</option>
                    {(categories || []).map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
                  <textarea value={productDesc} onChange={e => setProductDesc(e.target.value)} className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white h-24" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Link do Produto no WhatsApp</label>
                  <input type="url" value={productWhatsapp} onChange={e => setProductWhatsapp(e.target.value)} placeholder="https://wa.me/..." className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Link do Produto no Instagram</label>
                  <input type="url" value={productInstagram} onChange={e => setProductInstagram(e.target.value)} placeholder="https://instagram.com/..." className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mensagem ao Moderador (Opcional)</label>
                  <textarea value={moderatorMessage} onChange={e => setModeratorMessage(e.target.value)} placeholder="Ex: Este produto é uma peça única e foi feita com..." className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white h-24" />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Imagem do Produto *</label>
                <div className="relative h-[30rem] w-full rounded-2xl overflow-hidden border-2 border-dashed border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800 group flex flex-col items-center justify-center">
                  {productImagePreview ? (
                    <>
                      <img src={productImagePreview} alt="Preview" className="h-full w-full object-contain p-4" draggable={false} onDragStart={(e) => e.preventDefault()} />
                      <button
                        type="button"
                        onClick={() => openLightbox(productImagePreview, productName || 'Pré-visualização do produto')}
                        className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-black/80"
                      >
                        <Expand className="h-4 w-4" />
                        Ampliar
                      </button>
                    </>
                  ) : (
                    <div className="text-center text-gray-400 p-4">
                      <Image size={56} className="mx-auto mb-3 opacity-50" />
                      <p className="text-sm font-medium">Clique para adicionar uma imagem</p>
                      <p className="mt-2 text-xs">A pré-visualização mantém a imagem inteira, sem cortes.</p>
                    </div>
                  )}
                  <input
                    required
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleProductImageChange}
                  />
                </div>
              </div>
            </div>
            
            <div className="flex justify-end pt-4">
              <Button type="submit">Enviar para Análise</Button>
            </div>
          </form>
        )}

        {products.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Package size={48} className="mx-auto mb-4 opacity-20" />
            <p>Você ainda não tem produtos cadastrados.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map(product => (
              <div key={product.id} className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden shadow-sm group">
                <div className="relative flex min-h-[22rem] items-center justify-center bg-gray-100 px-4 py-4 dark:bg-gray-800">
                  <img
                    src={resolveMediaUrl(product.image)}
                    alt={product.name}
                    className="max-h-[20rem] w-full object-contain"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                  />
                  <button
                    type="button"
                    onClick={() => openLightbox(resolveMediaUrl(product.image), product.name)}
                    className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/75"
                    aria-label={`Ampliar imagem de ${product.name}`}
                  >
                    <Expand size={18} />
                  </button>
                  <div className="absolute top-2 right-2 flex gap-1">
                    {product.status === 'pending' && <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded-full shadow-sm">Em Análise</span>}
                    {product.status === 'approved' && <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-full shadow-sm">Aprovado</span>}
                    {product.status === 'rejected' && <span className="bg-red-100 text-red-800 text-xs font-bold px-2 py-1 rounded-full shadow-sm" title={product.rejection_reason}>Rejeitado</span>}
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">{product.name}</h3>
                    {product.category_name && (
                      <p className="mt-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{product.category_name}</p>
                    )}
                  </div>

                  {product.description && (
                    <div className="flex gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FileText size={16} className="shrink-0 mt-0.5 opacity-60" />
                      <p className="line-clamp-2">{product.description}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    {product.whatsapp_url && (
                      <a
                        href={product.whatsapp_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-medium text-green-600 hover:text-green-700 transition-colors"
                      >
                        <MessageCircle size={14} />
                        WhatsApp
                      </a>
                    )}
                    {product.instagram_url && (
                      <a
                        href={product.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-medium text-pink-600 hover:text-pink-700 transition-colors"
                      >
                        <Instagram size={14} />
                        Instagram
                      </a>
                    )}
                  </div>

                  {product.moderator_message && (
                    <div className="flex gap-2 text-xs bg-gray-50 dark:bg-gray-800/50 p-2 rounded-lg border border-gray-100 dark:border-gray-800">
                      <MessageSquare size={14} className="shrink-0 mt-0.5 text-gray-400" />
                      <div>
                        <p className="font-semibold text-gray-500 dark:text-gray-400 mb-0.5">Sua mensagem:</p>
                        <p className="text-gray-600 dark:text-gray-400 line-clamp-2">{product.moderator_message}</p>
                      </div>
                    </div>
                  )}

                  {(product.admin_reply || product.rejection_reason) && (
                    <div className={`rounded-lg p-3 text-xs border ${
                      product.status === 'rejected' 
                        ? 'bg-red-50 text-red-800 border-red-100 dark:bg-red-900/20 dark:text-red-200 dark:border-red-900/30'
                        : 'bg-blue-50 text-blue-800 border-blue-100 dark:bg-blue-900/20 dark:text-blue-200 dark:border-blue-900/30'
                    }`}>
                      <p className="font-semibold mb-1 flex items-center gap-1.5">
                        <span className={`h-1.5 w-1.5 rounded-full ${product.status === 'rejected' ? 'bg-red-500' : 'bg-blue-500'}`}></span>
                        {product.status === 'rejected' ? 'Motivo da Rejeição:' : 'Resposta do Moderador:'}
                      </p>
                      <p className="whitespace-pre-line ml-3">
                        {product.admin_reply || product.rejection_reason}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                      title="Editar produto"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product.id)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Excluir produto"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>

      <ArtisanImageLightbox
        imageSrc={lightboxImage?.src || ''}
        imageAlt={lightboxImage?.alt || ''}
        onClose={() => setLightboxImage(null)}
      />

      {editModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Editar produto</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Ao salvar, o produto volta para análise da moderação antes de aparecer novamente no site.
                </p>
                {editProductCategoryName ? (
                  <p className="mt-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                    Categoria atual: {editProductCategoryName}
                  </p>
                ) : null}
              </div>
              <Button type="button" variant="outline" onClick={closeEditModal}>Fechar</Button>
            </div>

            <form onSubmit={handleUpdateProduct} className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do Produto *</label>
                  <input
                    required
                    type="text"
                    value={editProductName}
                    onChange={(e) => setEditProductName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Link do Produto no WhatsApp</label>
                  <input
                    type="url"
                    value={editProductWhatsapp}
                    onChange={(e) => setEditProductWhatsapp(e.target.value)}
                    placeholder="https://wa.me/..."
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Link do Produto no Instagram</label>
                  <input
                    type="url"
                    value={editProductInstagram}
                    onChange={(e) => setEditProductInstagram(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Mensagem ao Moderador (Opcional)</label>
                  <textarea
                    value={editModeratorMessage}
                    onChange={(e) => setEditModeratorMessage(e.target.value)}
                    placeholder="Explique o que foi alterado no produto."
                    className="h-28 w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Imagem do Produto</label>
                  <div className="relative flex h-[24rem] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                    {editProductImagePreview || editProductOriginalImagePreview ? (
                      <>
                        <img
                          src={editProductImagePreview || editProductOriginalImagePreview}
                          alt={editProductName || 'Pré-visualização do produto'}
                          className="h-full w-full object-contain p-4"
                          draggable={false}
                          onDragStart={(event) => event.preventDefault()}
                        />
                        <button
                          type="button"
                          onClick={() => openLightbox(editProductImagePreview || editProductOriginalImagePreview, editProductName || 'Produto')}
                          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-black/80"
                        >
                          <Expand className="h-4 w-4" />
                          Ampliar
                        </button>
                      </>
                    ) : (
                      <div className="p-4 text-center text-gray-400">
                        <Image size={56} className="mx-auto mb-3 opacity-50" />
                        <p className="text-sm font-medium">Selecione uma nova imagem, se quiser trocar.</p>
                        <p className="mt-2 text-xs">O upload continua aceitando apenas JPG, PNG e WebP.</p>
                      </div>
                    )}
                    <input
                      type="file"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={handleEditProductImageChange}
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    Se nenhuma nova imagem for selecionada, a imagem atual será mantida.
                  </p>
                </div>
              </div>

              <div className="md:col-span-2 flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={closeEditModal}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Salvar e reenviar para análise
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ArtisanManager;
