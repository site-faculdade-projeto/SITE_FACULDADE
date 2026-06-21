import React, { useEffect, useState } from 'react';
import { useData } from '@/context/DataContext';
import { Plus, Trash2, Edit2, Check, X, Move, Save, AlertTriangle, Upload, Loader2, Video, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import axios from 'axios';

const BannersManager = () => {
  const { banners, addBanner, updateBanner, deleteBanner, toggleBannerStatus, categories, settings, updateSettings } = useData();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [currentBanner, setCurrentBanner] = useState(null);
  const [bannerToDelete, setBannerToDelete] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [savingCarouselControlsPosition, setSavingCarouselControlsPosition] = useState(false);
  const [carouselControlsOffsetYDraft, setCarouselControlsOffsetYDraft] = useState(() => {
    const numeric = Number(settings?.homeButtonsEffects?.heroCarouselControlsOffsetY ?? settings?.heroCarouselControlsOffsetY);
    return Number.isFinite(numeric) ? Math.max(5, Math.min(95, numeric)) : 50;
  });
  const [carouselDesktopHeightDraft, setCarouselDesktopHeightDraft] = useState(() => {
    const numeric = Number(settings?.homeButtonsEffects?.heroCarouselHeightDesktop);
    return String(Number.isFinite(numeric) ? Math.max(220, numeric) : 520);
  });
  const [carouselMobileHeightDraft, setCarouselMobileHeightDraft] = useState(() => {
    const numeric = Number(settings?.homeButtonsEffects?.heroCarouselHeightMobile);
    return String(Number.isFinite(numeric) ? Math.max(140, numeric) : 280);
  });
  const [carouselDesktopBelowTopBarDraft, setCarouselDesktopBelowTopBarDraft] = useState(() =>
    Boolean(settings?.homeButtonsEffects?.heroCarouselDesktopBelowTopBar)
  );
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');
  const resolveImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };
  useEffect(() => {
    const numeric = Number(settings?.homeButtonsEffects?.heroCarouselControlsOffsetY ?? settings?.heroCarouselControlsOffsetY);
    const nextValue = Number.isFinite(numeric) ? Math.max(5, Math.min(95, numeric)) : 50;
    setCarouselControlsOffsetYDraft(nextValue);
    const desktopHeight = Number(settings?.homeButtonsEffects?.heroCarouselHeightDesktop);
    const mobileHeight = Number(settings?.homeButtonsEffects?.heroCarouselHeightMobile);
    setCarouselDesktopHeightDraft(String(Number.isFinite(desktopHeight) ? Math.max(220, desktopHeight) : 520));
    setCarouselMobileHeightDraft(String(Number.isFinite(mobileHeight) ? Math.max(140, mobileHeight) : 280));
    setCarouselDesktopBelowTopBarDraft(Boolean(settings?.homeButtonsEffects?.heroCarouselDesktopBelowTopBar));
  }, [settings?.homeButtonsEffects, settings?.heroCarouselControlsOffsetY]);

  const handleSaveCarouselControlsPosition = async () => {
    const nextValue = Math.max(5, Math.min(95, Number(carouselControlsOffsetYDraft) || 50));
    const nextDesktopHeight = Math.max(220, Number(carouselDesktopHeightDraft) || 520);
    const nextMobileHeight = Math.max(140, Number(carouselMobileHeightDraft) || 280);
    setSavingCarouselControlsPosition(true);
    try {
      const nextHomeButtonsEffects = {
        ...(settings?.homeButtonsEffects || {}),
        heroCarouselControlsOffsetY: nextValue,
        heroCarouselHeightDesktop: nextDesktopHeight,
        heroCarouselHeightMobile: nextMobileHeight,
        heroCarouselDesktopBelowTopBar: carouselDesktopBelowTopBarDraft
      };
      await updateSettings({
        ...settings,
        homeButtonsEffects: nextHomeButtonsEffects,
        heroCarouselControlsOffsetY: nextValue
      });
      setCarouselControlsOffsetYDraft(nextValue);
      setCarouselDesktopHeightDraft(String(nextDesktopHeight));
      setCarouselMobileHeightDraft(String(nextMobileHeight));
      setCarouselDesktopBelowTopBarDraft(Boolean(carouselDesktopBelowTopBarDraft));
    } finally {
      setSavingCarouselControlsPosition(false);
    }
  };
  const previewBanner = (banners || []).find((item) => item?.active) || banners?.[0] || null;
  const previewImage = previewBanner
    ? resolveImageUrl(previewBanner.type === 'video' ? (previewBanner.posterUrl || previewBanner.image) : previewBanner.image)
    : '';
  const normalizeHeightDraft = (draftValue, min, fallback) => {
    const parsed = Number(draftValue);
    if (!Number.isFinite(parsed)) return String(fallback);
    return String(Math.max(min, Math.round(parsed)));
  };

  const emptyBanner = {
    title: '',
    type: 'image',
    image: '',
    mobileImage: '',
    videoUrl: '',
    posterUrl: '',
    duration: 5,
    active: true,
    gradient: 'from-sky-500 via-theme-primary to-pink-500',
    bgGradient: 'from-sky-50 via-theme-primary/10 to-pink-50',
    linkType: 'none',
    linkValue: ''
  };

  const handleEdit = (banner) => {
    const { subtitle, buttonText, linkType, linkValue, type, duration, ...rest } = banner;
    setCurrentBanner({
      ...rest,
      type: type || 'image',
      duration: duration || 5,
      linkType: linkType || 'none',
      linkValue: linkValue || ''
    });
    setIsEditing(true);
  };

  const handleCreate = () => {
    setCurrentBanner(emptyBanner);
    setIsEditing(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploading(true);
    try {
      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        setCurrentBanner(prev => ({...prev, image: response.data.imageUrl}));
        toast({ title: "Imagem enviada com sucesso!" });
      }
    } catch (error) {
      console.error('Erro no upload:', error);
      toast({ title: "Erro ao enviar imagem", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleMobileImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploading(true);
    try {
      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (response.data.success) {
        setCurrentBanner(prev => ({ ...prev, mobileImage: response.data.imageUrl }));
        toast({ title: "Imagem mobile enviada com sucesso!" });
      }
    } catch (error) {
      console.error('Erro no upload da imagem mobile:', error);
      toast({ title: "Erro ao enviar imagem mobile", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('video', file);

    setUploadingVideo(true);
    try {
      const response = await axios.post('/api/upload/banner-video', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        setCurrentBanner(prev => ({...prev, videoUrl: response.data.videoUrl}));
        toast({ title: "Vídeo enviado com sucesso!" });
      }
    } catch (error) {
      console.error('Erro no upload de vídeo:', error);
      toast({ title: "Erro ao enviar vídeo", variant: "destructive" });
    } finally {
      setUploadingVideo(false);
    }
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploadingPoster(true);
    try {
      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        setCurrentBanner(prev => ({...prev, posterUrl: response.data.imageUrl}));
        toast({ title: "Poster enviado com sucesso!" });
      }
    } catch (error) {
      console.error('Erro no upload de poster:', error);
      toast({ title: "Erro ao enviar poster", variant: "destructive" });
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const { subtitle, buttonText, ...payload } = currentBanner;
    if (currentBanner.id) {
      updateBanner(currentBanner.id, payload);
      toast({ title: "Banner atualizado com sucesso!" });
    } else {
      addBanner(payload);
      toast({ title: "Banner criado com sucesso!" });
    }
    setIsEditing(false);
    setCurrentBanner(null);
  };

  const confirmDeleteBanner = () => {
    if (bannerToDelete) {
      deleteBanner(bannerToDelete.id);
      toast({ title: "Banner excluído com sucesso!" });
      setBannerToDelete(null);
    }
  };

  if (isEditing) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            {currentBanner.id ? 'Editar Banner' : 'Novo Banner'}
          </h2>
        </div>

        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4 dark:bg-gray-900 dark:border-gray-800">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Título</label>
            <input
              type="text"
              value={currentBanner.title}
              onChange={e => setCurrentBanner({...currentBanner, title: e.target.value})}
              className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Tipo de Mídia</label>
            <div className="flex gap-4 mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mediaType"
                  value="image"
                  checked={currentBanner.type === 'image'}
                  onChange={() => setCurrentBanner({ ...currentBanner, type: 'image' })}
                  className="text-theme-primary focus:ring-theme-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-4 h-4" /> Imagem</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mediaType"
                  value="video"
                  checked={currentBanner.type === 'video'}
                  onChange={() => setCurrentBanner({ ...currentBanner, type: 'video' })}
                  className="text-theme-primary focus:ring-theme-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1"><Video className="w-4 h-4" /> Vídeo</span>
              </label>
            </div>
          </div>
          
          {currentBanner.type === 'image' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Imagem do Banner</label>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('banner-upload').click()}
                    disabled={uploading}
                    className="w-full border-dashed border-2 h-12 dark:border-gray-700 dark:text-gray-200"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Escolher Imagem Local
                      </>
                    )}
                  </Button>
                  <input
                    id="banner-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                <input
                  type="text"
                  value={currentBanner.image}
                  onChange={e => setCurrentBanner({...currentBanner, image: e.target.value})}
                  className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                  placeholder="URL da imagem (ou use o upload acima)"
                  required={currentBanner.type === 'image'}
                />
                {currentBanner.image && (
                  <div className="relative rounded-lg overflow-hidden border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                    <img 
                      src={resolveImageUrl(currentBanner.image)} 
                      alt="Preview" 
                      className="h-48 w-full object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Imagem do Banner para Mobile (opcional)</label>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('banner-mobile-upload').click()}
                    disabled={uploading}
                    className="w-full border-dashed border-2 h-12 dark:border-gray-700 dark:text-gray-200"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Escolher Imagem Mobile
                      </>
                    )}
                  </Button>
                  <input
                    id="banner-mobile-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleMobileImageUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  value={currentBanner.mobileImage || ''}
                  onChange={e => setCurrentBanner({ ...currentBanner, mobileImage: e.target.value })}
                  className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                  placeholder="URL da imagem mobile (opcional)"
                />
                {currentBanner.mobileImage ? (
                  <div className="relative rounded-lg overflow-hidden border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                    <img
                      src={resolveImageUrl(currentBanner.mobileImage)}
                      alt="Preview mobile"
                      className="h-40 w-full object-contain"
                    />
                  </div>
                ) : null}
              </div>
              
              {/* Duration for Image */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Tempo de Exibição (Segundos)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={currentBanner.duration || 5}
                  onChange={e => setCurrentBanner({...currentBanner, duration: parseInt(e.target.value) || 5})}
                  className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  required={currentBanner.type === 'image'}
                />
              </div>
            </div>
          )}

          {currentBanner.type === 'video' && (
            <div className="space-y-6 border p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 dark:border-gray-700">
              {/* Video Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Arquivo de Vídeo (MP4)</label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById('video-upload').click()}
                      disabled={uploadingVideo}
                      className="w-full border-dashed border-2 h-12 dark:border-gray-700 dark:text-gray-200"
                    >
                      {uploadingVideo ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Enviando Vídeo...
                        </>
                      ) : (
                        <>
                          <Video className="w-4 h-4 mr-2" />
                          Escolher Vídeo Local
                        </>
                      )}
                    </Button>
                    <input
                      id="video-upload"
                      type="file"
                      accept="video/mp4"
                      onChange={handleVideoUpload}
                      className="hidden"
                    />
                  </div>
                  <input
                    type="text"
                    value={currentBanner.videoUrl || ''}
                    onChange={e => setCurrentBanner({...currentBanner, videoUrl: e.target.value})}
                    className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                    placeholder="URL do vídeo (ou use o upload acima)"
                    required={currentBanner.type === 'video'}
                  />
                  {currentBanner.videoUrl && (
                    <div className="relative rounded-lg overflow-hidden border bg-black dark:border-gray-800 flex justify-center">
                      <video 
                        src={resolveImageUrl(currentBanner.videoUrl)} 
                        controls
                        className="h-48 object-contain"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Poster Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Imagem de Capa (Poster)</label>
                <p className="text-xs text-gray-500 mb-2 dark:text-gray-400">Mostrada enquanto o vídeo carrega ou se falhar.</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById('poster-upload').click()}
                      disabled={uploadingPoster}
                      className="w-full border-dashed border-2 h-12 dark:border-gray-700 dark:text-gray-200"
                    >
                      {uploadingPoster ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Enviando Poster...
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-4 h-4 mr-2" />
                          Escolher Poster Local
                        </>
                      )}
                    </Button>
                    <input
                      id="poster-upload"
                      type="file"
                      accept="image/*"
                      onChange={handlePosterUpload}
                      className="hidden"
                    />
                  </div>
                  <input
                    type="text"
                    value={currentBanner.posterUrl || ''}
                    onChange={e => setCurrentBanner({...currentBanner, posterUrl: e.target.value})}
                    className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                    placeholder="URL da imagem de capa (poster)"
                    required={currentBanner.type === 'video'}
                  />
                  {currentBanner.posterUrl && (
                    <div className="relative rounded-lg overflow-hidden border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                      <img 
                        src={resolveImageUrl(currentBanner.posterUrl)} 
                        alt="Poster Preview" 
                        className="h-32 w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Tempo de Exibição (Segundos)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={currentBanner.duration || 5}
                  onChange={e => setCurrentBanner({...currentBanner, duration: parseInt(e.target.value) || 5})}
                  className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  required={currentBanner.type === 'video'}
                />
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Destino do Banner</label>
              <select
                value={currentBanner.linkType || 'none'}
                onChange={(e) => setCurrentBanner((prev) => ({
                  ...prev,
                  linkType: e.target.value,
                  linkValue: e.target.value === prev.linkType ? prev.linkValue : ''
                }))}
                className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
              >
                <option value="none">Sem redirecionamento</option>
                <option value="category">Categoria</option>
                <option value="page">Página do site</option>
              </select>
            </div>

            {currentBanner.linkType === 'category' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Categoria</label>
                <select
                  value={currentBanner.linkValue || ''}
                  onChange={(e) => setCurrentBanner({ ...currentBanner, linkValue: e.target.value })}
                  className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                >
                  <option value="">Selecione uma categoria</option>
                  {(categories || []).map((category) => (
                    <option key={category.id} value={String(category.slug ?? category.id)}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {currentBanner.linkType === 'page' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Página do site</label>
                <input
                  type="text"
                  value={currentBanner.linkValue || ''}
                  onChange={(e) => setCurrentBanner({ ...currentBanner, linkValue: e.target.value })}
                  className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  placeholder="/fale-conosco"
                />
              </div>
            )}
          </div>

          <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentBanner.active}
                  onChange={e => setCurrentBanner({...currentBanner, active: e.target.checked})}
                  className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Ativo no site</span>
              </label>
          </div>

          <div className="pt-4 flex gap-3">
            {currentBanner.id && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setBannerToDelete(currentBanner)}
                className="flex-1 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:text-red-300 dark:border-red-800 dark:hover:bg-red-900/20"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setIsEditing(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" className="flex-1 bg-theme-primary hover:bg-theme-primary/90 text-white">
              <Save className="w-4 h-4 mr-2" />
              Salvar Alterações
            </Button>
          </div>
        </form>
        {bannerToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200 dark:bg-gray-900">
              <div className="flex items-center gap-4 text-red-600">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center dark:bg-red-900/30">
                  <Trash2 size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black dark:text-gray-100">Excluir Banner?</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não pode ser desfeita.</p>
                </div>
              </div>

              <div className="bg-red-50 p-4 rounded-2xl flex gap-3 border border-red-100 dark:bg-red-900/20 dark:border-red-800">
                <AlertTriangle className="text-red-600 shrink-0" size={20} />
                <p className="text-xs text-red-700 leading-relaxed dark:text-red-200">
                  <strong>AVISO:</strong> Você está prestes a excluir o banner <strong>"{bannerToDelete.title}"</strong>.
                </p>
              </div>

              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="flex-1" 
                  onClick={() => setBannerToDelete(null)}
                >
                  Cancelar
                </Button>
                <Button 
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white" 
                  onClick={confirmDeleteBanner}
                >
                  Confirmar Exclusão
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Gerenciar Banners</h2>
        <Button onClick={handleCreate} className="bg-theme-primary hover:bg-theme-primary/90 text-white">
          <Plus className="w-4 h-4 mr-2" />
          Novo Banner
        </Button>
      </div>

      <div className="mb-6 rounded-xl border bg-white p-4 space-y-3 dark:bg-gray-900 dark:border-gray-800">
        <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Posição dos botões do carrossel</h3>
        <div className="relative h-32 rounded-lg overflow-hidden border border-gray-200 bg-gray-100 dark:bg-gray-950 dark:border-gray-800">
          {previewImage ? (
            <img
              src={previewImage}
              alt="Preview do carrossel"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-gray-300 via-gray-200 to-gray-300 dark:from-gray-800 dark:via-gray-700 dark:to-gray-800" />
          )}
          <div
            className="absolute left-2 w-8 h-8 rounded-full bg-white/80 text-gray-800 shadow flex items-center justify-center border border-white/60"
            style={{ top: `${carouselControlsOffsetYDraft}%`, transform: 'translateY(-50%)' }}
          >
            &#8249;
          </div>
          <div
            className="absolute right-2 w-8 h-8 rounded-full bg-white/80 text-gray-800 shadow flex items-center justify-center border border-white/60"
            style={{ top: `${carouselControlsOffsetYDraft}%`, transform: 'translateY(-50%)' }}
          >
            &#8250;
          </div>
          <div className="absolute left-2 bottom-2 text-[11px] px-2 py-1 rounded bg-black/50 text-white">
            Preview: {carouselControlsOffsetYDraft}%
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">Altura dos botões (em relação ao banner)</label>
          <div className="w-full sm:w-72">
            <input
              type="range"
              min="5"
              max="95"
              step="1"
              value={carouselControlsOffsetYDraft}
              onChange={(e) => setCarouselControlsOffsetYDraft(Math.max(5, Math.min(95, Number(e.target.value) || 50)))}
              className="w-full accent-theme-primary"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{carouselControlsOffsetYDraft}%</p>
          </div>
          <input
            type="number"
            min="5"
            max="95"
            step="1"
            value={carouselControlsOffsetYDraft}
            onChange={(e) => setCarouselControlsOffsetYDraft(Math.max(5, Math.min(95, Number(e.target.value) || 50)))}
            className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
          />
          <Button
            type="button"
            onClick={handleSaveCarouselControlsPosition}
            disabled={savingCarouselControlsPosition}
            className="bg-theme-primary hover:bg-theme-primary/90 text-white"
          >
            {savingCarouselControlsPosition ? 'Salvando...' : 'Salvar posição'}
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-between gap-3 rounded-lg border p-3 dark:border-gray-800">
            <span>Altura do carrossel no desktop (px)</span>
            <input
              type="number"
              min="220"
              step="1"
              value={carouselDesktopHeightDraft}
              onChange={(e) => setCarouselDesktopHeightDraft(e.target.value)}
              onBlur={() => setCarouselDesktopHeightDraft((current) => normalizeHeightDraft(current, 220, 520))}
              className="w-24 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-between gap-3 rounded-lg border p-3 dark:border-gray-800">
            <span>Altura do carrossel no mobile (px)</span>
            <input
              type="number"
              min="140"
              step="1"
              value={carouselMobileHeightDraft}
              onChange={(e) => setCarouselMobileHeightDraft(e.target.value)}
              onBlur={() => setCarouselMobileHeightDraft((current) => normalizeHeightDraft(current, 140, 280))}
              className="w-24 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
            />
          </label>
        </div>
        <label className="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-200">
          <div className="space-y-1">
            <span>Desktop: iniciar a imagem abaixo da barra superior</span>
            <p className="text-xs font-normal text-gray-500 dark:text-gray-400">
              Mantém o carrossel atrás do menu principal, mas começa abaixo da barra superior quando o cabeçalho transparente sobre o carrossel estiver ativo.
            </p>
          </div>
          <input
            type="checkbox"
            checked={carouselDesktopBelowTopBarDraft}
            onChange={(e) => setCarouselDesktopBelowTopBarDraft(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
          />
        </label>
      </div>

      <div className="grid gap-4">
        {banners.map((banner) => (
          <div 
            key={banner.id}
            className={`bg-white p-4 rounded-xl border flex items-center gap-4 dark:bg-gray-900 dark:border-gray-800 ${
              !banner.active ? 'opacity-60 bg-gray-50 dark:bg-gray-950' : ''
            }`}
          >
            <div
              className="group relative h-20 w-20 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100 dark:bg-gray-800 cursor-pointer transition-shadow duration-300 hover:shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.55)]"
              onClick={() => handleEdit(banner)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleEdit(banner);
                }
              }}
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-theme-primary/0 via-theme-secondary/0 to-theme-primary/0 group-hover:from-theme-primary/20 group-hover:via-theme-secondary/35 group-hover:to-theme-primary/20 transition-all duration-300" />
              <div className="pointer-events-none absolute -inset-8 opacity-0 group-hover:opacity-100 blur-2xl bg-[radial-gradient(circle,rgb(var(--color-primary-rgb)/0.45),transparent_60%)] transition-opacity duration-300" />
              <img 
                src={banner.type === 'video' ? (banner.posterUrl || 'https://via.placeholder.com/150?text=Video') : banner.image} 
                alt="" 
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" 
              />
              {banner.type === 'video' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Video className="w-6 h-6 text-white opacity-90" />
                </div>
              )}
            </div>
            
            <div className="flex-1">
              <h3
                className="group relative inline-flex items-center font-bold text-gray-800 dark:text-gray-100 cursor-pointer transition-colors duration-300 hover:text-theme-primary dark:hover:text-theme-primary/80"
                onClick={() => handleEdit(banner)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleEdit(banner);
                  }
                }}
              >
                <span className="relative z-10">{banner.title}</span>
                <span className="pointer-events-none absolute -inset-x-3 -inset-y-2 opacity-0 group-hover:opacity-100 blur-xl bg-[radial-gradient(circle,rgba(168,85,247,0.45),transparent_65%)] transition-opacity duration-300" />
              </h3>
              <div className="mt-1">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  banner.active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                }`}>
                  {banner.active ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Delete Confirmation Modal */}
      {bannerToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200 dark:bg-gray-900">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center dark:bg-red-900/30">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir Banner?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não pode ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-2xl flex gap-3 border border-red-100 dark:bg-red-900/20 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 leading-relaxed dark:text-red-200">
                <strong>AVISO:</strong> Você está prestes a excluir o banner <strong>"{bannerToDelete.title}"</strong>.
              </p>
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="flex-1" 
                onClick={() => setBannerToDelete(null)}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white" 
                onClick={confirmDeleteBanner}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BannersManager;
