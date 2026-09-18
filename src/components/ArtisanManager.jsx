import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Button } from '@/components/ui/button';
import { Image, Camera, Trash2, Plus, Package, Expand } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ArtisanImageLightbox from '@/components/ArtisanImageLightbox';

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

  const handleProfileImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImage(file);
      setProfileImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('bio', bio);
    formData.append('instagram_url', instagramUrl);
    formData.append('facebook_url', facebookUrl);
    formData.append('website_url', websiteUrl);
    if (profileImage) {
      formData.append('profile_image', profileImage);
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_URL || ''}/api/artisan/profile`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      toast({ description: 'Perfil atualizado com sucesso!' });
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: error.response?.data?.message || 'Erro ao atualizar perfil.', variant: 'destructive' });
    }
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

  const handleProductImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProductImage(file);
      setProductImagePreview(URL.createObjectURL(file));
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
      setShowProductForm(false);
      setProductName('');
      setProductCategoryId('');
      setProductDesc('');
      setProductWhatsapp('');
      setProductInstagram('');
      setModeratorMessage('');
      setProductImage(null);
      setProductImagePreview(null);
      fetchProfileAndProducts();
    } catch (error) {
      toast({ description: error.response?.data?.message || 'Erro ao salvar produto.', variant: 'destructive' });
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
              <div className="relative h-64 w-64 max-w-full overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800 group">
                {profileImagePreview ? (
                  <>
                    <img src={profileImagePreview} alt="Perfil" className="h-full w-full object-contain p-3" draggable={false} onDragStart={(e) => e.preventDefault()} />
                    <button
                      type="button"
                      onClick={() => openLightbox(profileImagePreview, 'Foto de perfil')}
                      className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/75"
                      aria-label="Ampliar foto de perfil"
                    >
                      <Expand className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-gray-400">
                    <Camera size={40} />
                  </div>
                )}
                <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                  <Camera className="text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={handleProfileImageChange} />
                </label>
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
                  <input required type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept="image/*" onChange={handleProductImageChange} />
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
                    src={import.meta.env.VITE_API_URL + product.image}
                    alt={product.name}
                    className="max-h-[20rem] w-full object-contain"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                  />
                  <button
                    type="button"
                    onClick={() => openLightbox(import.meta.env.VITE_API_URL + product.image, product.name)}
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
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white truncate">{product.name}</h3>
                  {product.category_name ? (
                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{product.category_name}</p>
                  ) : null}
                  {product.admin_reply && (
                    <div className="mt-3 rounded-lg bg-blue-50 p-2 text-xs text-blue-800 dark:bg-blue-900/20 dark:text-blue-200 border border-blue-100 dark:border-blue-900/30">
                      <p className="font-semibold mb-0.5">Resposta do Moderador:</p>
                      <p className="whitespace-pre-line">{product.admin_reply}</p>
                    </div>
                  )}
                  <div className="mt-4 flex justify-end gap-2">
                    <button onClick={() => handleDeleteProduct(product.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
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
    </>
  );
};

export default ArtisanManager;
