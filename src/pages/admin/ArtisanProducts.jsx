import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Image, CheckCircle2, XCircle, Search, Expand, Link as LinkIcon, Instagram, Globe, MessageSquareReply, Trash2, AlertTriangle } from 'lucide-react';
import ArtisanImageLightbox from '@/components/ArtisanImageLightbox';

const ArtisanProducts = () => {
  const { adminToken } = useAuth();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [lightboxImage, setLightboxImage] = useState(null);

  // Modal de Resposta
  const [replyModal, setReplyModal] = useState({ isOpen: false, type: '', targetId: '' });
  const [replyText, setReplyText] = useState('');

  // Modal de Rejeição
  const [rejectModal, setRejectModal] = useState({ isOpen: false, id: '' });
  const [rejectReason, setRejectReason] = useState('');
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: '', name: '' });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/artisan/products`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      if (response.data.success) {
        setProducts(response.data.products);
      }
    } catch (error) {
      console.error('Erro ao buscar produtos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [adminToken]);

  const updateStatus = async (id, status, reason = '') => {
    if (status === 'rejected' && !reason) {
      setRejectModal({ isOpen: true, id });
      setRejectReason('');
      return;
    }

    try {
      const response = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/artisan/products/${id}/status`,
        { status, rejection_reason: reason },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      if (response.data.success) {
        fetchProducts();
        setRejectModal({ isOpen: false, id: '' });
        setRejectReason('');
      }
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      alert('Erro ao atualizar status');
    }
  };

  const handleReplySubmit = async () => {
    if (!replyText.trim()) return;
    
    try {
      const response = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/artisan/reply`,
        { type: replyModal.type, targetId: replyModal.targetId, reply: replyText },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      if (response.data.success) {
        fetchProducts();
        setReplyModal({ isOpen: false, type: '', targetId: '' });
        setReplyText('');
      }
    } catch (error) {
      console.error('Erro ao enviar resposta:', error);
      alert('Erro ao enviar resposta');
    }
  };

  const openReplyModal = (type, targetId) => {
    setReplyModal({ isOpen: true, type, targetId });
    setReplyText('');
  };

  const openDeleteModal = (product) => {
    setDeleteModal({ isOpen: true, id: product.id, name: product.name || 'esta solicitação' });
  };

  const handleDeleteProduct = async () => {
    if (!deleteModal.id || isDeleting) return;

    setIsDeleting(true);
    try {
      const response = await axios.delete(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/artisan/products/${deleteModal.id}`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      if (response.data.success) {
        setDeleteModal({ isOpen: false, id: '', name: '' });
        fetchProducts();
      }
    } catch (error) {
      console.error('Erro ao excluir solicitação:', error);
      alert(error.response?.data?.message || 'Erro ao excluir solicitação');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const productName = String(p?.name || '').toLowerCase();
    const artisanName = String(p?.artisan_name || p?.artisan_email || '').toLowerCase();
    const searchValue = searchTerm.toLowerCase();
    return productName.includes(searchValue) || artisanName.includes(searchValue);
  });

  const openLightbox = (imageSrc, imageAlt) => {
    if (!imageSrc) return;
    setLightboxImage({ src: imageSrc, alt: imageAlt || 'Imagem do artesão' });
  };

  const renderExternalLink = (href, label, IconComponent) => {
    if (!href) return null;
    return (
      <div className="rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700">
        <p className="mb-1 inline-flex items-center gap-2 font-medium text-gray-500 dark:text-gray-400">
          <IconComponent className="h-3.5 w-3.5" />
          {label}
        </p>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="block break-all text-theme-primary transition-colors hover:underline"
        >
          {href}
        </a>
      </div>
    );
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Moderação de Artesãos</h1>
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por produto ou artesão..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950 overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Carregando...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Nenhum produto encontrado.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Produto</th>
                    <th className="px-6 py-4 font-semibold">Artesão</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Data</th>
                    <th className="px-6 py-4 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="align-top hover:bg-gray-50 dark:hover:bg-gray-900/50">
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-4">
                          <button
                            type="button"
                            onClick={() => openLightbox(product.image ? import.meta.env.VITE_API_URL + product.image : '', product.name)}
                            className="group relative h-32 w-32 flex-shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 text-left dark:border-gray-800 dark:bg-gray-900"
                          >
                            {product.image ? (
                              <>
                                <img
                                  src={import.meta.env.VITE_API_URL + product.image}
                                  alt={product.name}
                                  className="h-full w-full object-contain p-2"
                                  draggable={false}
                                  onDragStart={(event) => event.preventDefault()}
                                />
                                <span className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition-colors group-hover:bg-black/75">
                                  <Expand className="h-4 w-4" />
                                </span>
                              </>
                            ) : (
                              <Image className="h-full w-full p-8 text-gray-400" />
                            )}
                          </button>
                          <div className="min-w-0 space-y-2">
                            <p className="font-medium text-gray-900 dark:text-gray-100">{product.name}</p>
                            {product.description && (
                              <p className="max-w-md text-sm text-gray-500 dark:text-gray-400 whitespace-pre-line">
                                {product.description}
                              </p>
                            )}
                            {product.moderator_message && (
                              <div className="rounded-lg bg-blue-50/50 p-3 text-sm text-blue-800 dark:bg-blue-900/20 dark:text-blue-200 border border-blue-100 dark:border-blue-900/30">
                                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">Mensagem do Artesão</p>
                                <p className="whitespace-pre-line break-words">{product.moderator_message}</p>
                                <div className="mt-2 flex justify-end">
                                  <button onClick={() => openReplyModal('product', product.id)} className="text-xs font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1">
                                    <MessageSquareReply className="h-3 w-3" /> Responder
                                  </button>
                                </div>
                                {product.admin_reply && (
                                  <div className="mt-3 border-t border-blue-100/50 dark:border-blue-800/30 pt-2">
                                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sua Resposta</p>
                                    <p className="whitespace-pre-line break-words text-gray-700 dark:text-gray-300">{product.admin_reply}</p>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="flex flex-wrap gap-2">
                              {renderExternalLink(product.whatsapp_url, 'Link do produto', LinkIcon)}
                              {renderExternalLink(product.instagram_url, 'Instagram do produto', Instagram)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        <div className="max-w-md space-y-3">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => openLightbox(product.profile_image ? import.meta.env.VITE_API_URL + product.profile_image : '', `Perfil de ${product.artisan_name}`)}
                              className="group relative flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
                            >
                              {product.profile_image ? (
                                <>
                                  <img
                                    src={import.meta.env.VITE_API_URL + product.profile_image}
                                    alt={product.artisan_name}
                                    className="h-full w-full object-contain p-1.5"
                                    draggable={false}
                                    onDragStart={(event) => event.preventDefault()}
                                  />
                                  <span className="absolute inset-0 hidden items-center justify-center bg-black/35 text-white group-hover:flex">
                                    <Expand className="h-4 w-4" />
                                  </span>
                                </>
                              ) : (
                                <span className="text-lg font-semibold text-gray-400">
                                  {String(product.artisan_name || '?').charAt(0)}
                                </span>
                              )}
                            </button>
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900 dark:text-gray-100">{product.artisan_name}</p>
                              <p className="text-xs text-gray-400 break-all">{product.artisan_email}</p>
                            </div>
                          </div>

                          {product.bio && (
                            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Bio</p>
                              <p className="whitespace-pre-line">{product.bio}</p>
                            </div>
                          )}

                          {product.profile_moderator_message && (
                            <div className="rounded-lg bg-blue-50/50 p-3 text-sm text-blue-800 dark:bg-blue-900/20 dark:text-blue-200 border border-blue-100 dark:border-blue-900/30">
                              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">Recado do Perfil</p>
                              <p className="whitespace-pre-line break-words">{product.profile_moderator_message}</p>
                              <div className="mt-2 flex justify-end">
                                <button onClick={() => openReplyModal('profile', product.user_id)} className="text-xs font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1">
                                  <MessageSquareReply className="h-3 w-3" /> Responder
                                </button>
                              </div>
                              {product.profile_admin_reply && (
                                <div className="mt-3 border-t border-blue-100/50 dark:border-blue-800/30 pt-2">
                                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sua Resposta</p>
                                  <p className="whitespace-pre-line break-words text-gray-700 dark:text-gray-300">{product.profile_admin_reply}</p>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            {renderExternalLink(product.artisan_instagram_url, 'Instagram', Instagram)}
                            {renderExternalLink(product.artisan_facebook_url, 'Outro link', LinkIcon)}
                            {renderExternalLink(product.artisan_website_url, 'Site', Globe)}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {product.status === 'pending' && <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-500">Pendente</span>}
                        {product.status === 'approved' && <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-500">Aprovado</span>}
                        {product.status === 'rejected' && <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-500" title={product.rejection_reason}>Rejeitado</span>}
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {new Date(product.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => openDeleteModal(product)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Excluir
                          </Button>
                          {product.status !== 'approved' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-green-600 hover:bg-green-50 hover:text-green-700"
                              onClick={() => updateStatus(product.id, 'approved')}
                            >
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              Aprovar
                            </Button>
                          )}
                          {product.status !== 'rejected' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => updateStatus(product.id, 'rejected')}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Rejeitar
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ArtisanImageLightbox
        imageSrc={lightboxImage?.src || ''}
        imageAlt={lightboxImage?.alt || ''}
        onClose={() => setLightboxImage(null)}
      />

      {replyModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">Responder ao Artesão</h3>
            <textarea
              className="mb-4 w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              rows={4}
              placeholder="Digite a sua resposta (ela aparecerá no painel do artesão)..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setReplyModal({ isOpen: false, type: '', targetId: '' })}>
                Cancelar
              </Button>
              <Button onClick={handleReplySubmit}>
                Enviar Resposta
              </Button>
            </div>
          </div>
        </div>
      )}

      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">Motivo da Rejeição</h3>
            <textarea
              className="mb-4 w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-theme-primary focus:ring-1 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              rows={4}
              placeholder="Descreva por que o produto não foi aprovado..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRejectModal({ isOpen: false, id: '' })}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => updateStatus(rejectModal.id, 'rejected', rejectReason)}>
                Confirmar Rejeição
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl dark:bg-gray-900 dark:border-red-900/40">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <h4 className="text-center text-lg font-bold text-gray-900 dark:text-gray-100">Confirmar exclusão</h4>
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-300">
              A solicitação <span className="font-semibold">"{deleteModal.name}"</span> será removida permanentemente.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteModal({ isOpen: false, id: '', name: '' })}
                disabled={isDeleting}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleDeleteProduct}
                className="bg-red-600 hover:bg-red-700 text-white"
                disabled={isDeleting}
              >
                {isDeleting ? 'Excluindo...' : 'Confirmar Exclusão'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ArtisanProducts;
