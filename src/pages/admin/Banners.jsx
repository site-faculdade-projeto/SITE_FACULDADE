import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useData } from '@/context/DataContext';
import { getCustomPagePath, normalizeCustomPage } from '@/lib/customPages';
import { matchesSearchText } from '@/lib/searchText';
import { Plus, Trash2, Edit2, Move, Save, AlertTriangle, Upload, Loader2, Video, Image as ImageIcon, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import axios from 'axios';

const BannersManager = () => {
  const { banners, addBanner, updateBanner, deleteBanner, toggleBannerStatus, categories, products, settings, updateSettings, customPages } = useData();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [currentBanner, setCurrentBanner] = useState(null);
  const [bannerToDelete, setBannerToDelete] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [uploadingMobileVideo, setUploadingMobileVideo] = useState(false);
  const [uploadingMobilePoster, setUploadingMobilePoster] = useState(false);
  const [savingCarouselControlsPosition, setSavingCarouselControlsPosition] = useState(false);
  const [carouselImageCompressionQualityDraft, setCarouselImageCompressionQualityDraft] = useState(() => {
    const numeric = Number(settings?.homeButtonsEffects?.bannerImageCompressionQuality);
    return String(Number.isFinite(numeric) ? Math.max(1, Math.min(100, numeric)) : 82);
  });
  const [bannerProductSearch, setBannerProductSearch] = useState('');
  const [bannerProductCategoryFilter, setBannerProductCategoryFilter] = useState('');
  const [bannerProductBrandFilter, setBannerProductBrandFilter] = useState('');
  const [isBannerProductPanelOpen, setIsBannerProductPanelOpen] = useState(false);
  const formTopRef = useRef(null);
  const sessionUploadedMediaRef = useRef({
    image: '',
    videoUrl: '',
    posterUrl: '',
    mobileImage: '',
    mobileVideoUrl: '',
    mobilePosterUrl: ''
  });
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
  const [carouselMobileBelowTopBarDraft, setCarouselMobileBelowTopBarDraft] = useState(() =>
    Boolean(settings?.homeButtonsEffects?.heroCarouselMobileBelowTopBar)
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
  const mediaUploadButtonClass = 'w-full h-9 rounded-md px-3 text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/20';
  const resetSessionUploadedMedia = () => {
    sessionUploadedMediaRef.current = {
      image: '',
      videoUrl: '',
      posterUrl: '',
      mobileImage: '',
      mobileVideoUrl: '',
      mobilePosterUrl: ''
    };
  };
  const deleteUploadedBannerMedia = async (url) => {
    const resolvedUrl = String(url || '').trim();
    if (!resolvedUrl) return;
    try {
      await axios.delete('/api/upload/banner-media', { data: { path: resolvedUrl } });
    } catch (error) {
      console.error('Erro ao remover upload temporário do banner:', error);
    }
  };
  const replaceSessionUploadedMedia = async (field, nextUrl) => {
    const resolvedNextUrl = String(nextUrl || '').trim();
    const previousUrl = String(sessionUploadedMediaRef.current[field] || '').trim();
    if (previousUrl && previousUrl !== resolvedNextUrl) {
      await deleteUploadedBannerMedia(previousUrl);
    }
    sessionUploadedMediaRef.current[field] = resolvedNextUrl;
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
    setCarouselMobileBelowTopBarDraft(Boolean(settings?.homeButtonsEffects?.heroCarouselMobileBelowTopBar));
    const qualityNumeric = Number(settings?.homeButtonsEffects?.bannerImageCompressionQuality);
    setCarouselImageCompressionQualityDraft(String(Number.isFinite(qualityNumeric) ? Math.max(1, Math.min(100, qualityNumeric)) : 82));
  }, [settings?.homeButtonsEffects, settings?.heroCarouselControlsOffsetY]);

  useLayoutEffect(() => {
    if (!isEditing) return;

    const scrollToFormTop = () => {
      const formElement = formTopRef.current;
      if (!formElement) return;

      let currentElement = formElement.parentElement;
      while (currentElement) {
        const isScrollable = currentElement.scrollHeight > currentElement.clientHeight;
        if (isScrollable) {
          currentElement.scrollTop = 0;
        }
        currentElement = currentElement.parentElement;
      }

      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo(0, 0);
    };

    scrollToFormTop();
    const frameId = window.requestAnimationFrame(scrollToFormTop);
    const timeoutId = window.setTimeout(scrollToFormTop, 60);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
    };
  }, [isEditing, currentBanner?.id]);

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
        heroCarouselDesktopBelowTopBar: carouselDesktopBelowTopBarDraft,
        heroCarouselMobileBelowTopBar: carouselMobileBelowTopBarDraft,
        bannerImageCompressionQuality: Math.max(1, Math.min(100, Number(carouselImageCompressionQualityDraft) || 82))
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
      setCarouselMobileBelowTopBarDraft(Boolean(carouselMobileBelowTopBarDraft));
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
  const productOptions = useMemo(
    () => (products || []).map((product) => ({
      id: String(product.id),
      name: String(product.name || ''),
      sku: String(product.sku || ''),
      category: String(product.categoryName || product.category || ''),
      brand: String(product.brandName || product.brand || ''),
      imageThumb: String(product.imageThumb || product.image || ''),
      isActive: product.isActive !== false
    })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [products]
  );
  const bannerProductCategoryOptions = useMemo(
    () => Array.from(new Set(productOptions.map((product) => product.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [productOptions]
  );
  const bannerProductBrandOptions = useMemo(
    () => Array.from(new Set(productOptions.map((product) => product.brand).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [productOptions]
  );
  const showcaseOptions = useMemo(
    () => (Array.isArray(settings?.categoryShowcases) ? settings.categoryShowcases : [])
      .map((showcase) => ({
        id: String(showcase?.id || ''),
        name: String(showcase?.name || 'Vitrine sem nome')
      }))
      .filter((showcase) => showcase.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [settings?.categoryShowcases]
  );
  const customPageOptions = useMemo(
    () => (Array.isArray(customPages) ? customPages : [])
      .map((page) => normalizeCustomPage(page))
      .filter((page) => page.slug && page.isActive)
      .map((page) => ({
        id: page.id,
        title: page.title,
        path: getCustomPagePath(page.slug)
      }))
      .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
    [customPages]
  );
  const inferStillAssetType = (url, fallback = 'image') => (
    /\.gif(?:[?#].*)?$/i.test(String(url || '').trim()) ? 'gif' : fallback
  );
  const selectedBannerProduct = useMemo(
    () => productOptions.find((product) => product.id === String(currentBanner?.linkValue || '')) || null,
    [productOptions, currentBanner?.linkValue]
  );
  const selectedBannerShowcase = useMemo(
    () => showcaseOptions.find((showcase) => showcase.id === String(currentBanner?.linkValue || '')) || null,
    [showcaseOptions, currentBanner?.linkValue]
  );
  const filteredBannerProducts = useMemo(() => {
    const term = String(bannerProductSearch || '').toLowerCase().trim();
    const category = String(bannerProductCategoryFilter || '');
    const brand = String(bannerProductBrandFilter || '');
    return productOptions.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesBrand = !brand || product.brand === brand;
      const matchesTerm = !term
        || matchesSearchText(product.name, term)
        || matchesSearchText(product.sku, term)
        || matchesSearchText(product.brand, term);
      return matchesCategory && matchesBrand && matchesTerm;
    });
  }, [bannerProductBrandFilter, bannerProductCategoryFilter, bannerProductSearch, productOptions]);

  const emptyBanner = {
    title: '',
    type: 'image',
    image: '',
    mobileType: 'image',
    mobileImage: '',
    mobileVideoUrl: '',
    mobilePosterUrl: '',
    videoUrl: '',
    posterUrl: '',
    duration: 5,
    active: true,
    gradient: 'from-sky-500 via-theme-primary to-pink-500',
    bgGradient: 'from-sky-50 via-theme-primary/10 to-pink-50',
    linkType: 'none',
    linkValue: ''
  };

  const resetBannerProductFilters = () => {
    setBannerProductSearch('');
    setBannerProductCategoryFilter('');
    setBannerProductBrandFilter('');
  };

  const handleEdit = (banner) => {
    const { subtitle, buttonText, linkType, linkValue, type, duration, mobileType, ...rest } = banner;
    const resolvedType = type || 'image';
    setCurrentBanner({
      ...rest,
      type: resolvedType,
      mobileType: mobileType || (banner?.mobileVideoUrl ? 'video' : inferStillAssetType(banner?.mobileImage, resolvedType === 'gif' ? 'gif' : resolvedType === 'video' ? 'video' : 'image')),
      duration: duration || 5,
      linkType: linkType || 'none',
      linkValue: linkValue || ''
    });
    resetSessionUploadedMedia();
    resetBannerProductFilters();
    setIsBannerProductPanelOpen(false);
    setIsEditing(true);
  };

  const handleCreate = () => {
    resetSessionUploadedMedia();
    setCurrentBanner(emptyBanner);
    resetBannerProductFilters();
    setIsBannerProductPanelOpen(false);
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
        await replaceSessionUploadedMedia('image', response.data.imageUrl);
        setCurrentBanner(prev => ({...prev, image: response.data.imageUrl}));
        toast({ title: file.type === 'image/gif' ? "GIF enviado com sucesso!" : "Imagem enviada com sucesso!" });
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
        await replaceSessionUploadedMedia('mobileImage', response.data.imageUrl);
        setCurrentBanner(prev => ({ ...prev, mobileImage: response.data.imageUrl }));
        toast({ title: file.type === 'image/gif' ? "GIF mobile enviado com sucesso!" : "Imagem mobile enviada com sucesso!" });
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
        await replaceSessionUploadedMedia('videoUrl', response.data.videoUrl);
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
        await replaceSessionUploadedMedia('posterUrl', response.data.imageUrl);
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

  const handleMobileVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('video', file);

    setUploadingMobileVideo(true);
    try {
      const response = await axios.post('/api/upload/banner-video', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        await replaceSessionUploadedMedia('mobileVideoUrl', response.data.videoUrl);
        setCurrentBanner(prev => ({ ...prev, mobileVideoUrl: response.data.videoUrl }));
        toast({ title: "Vídeo mobile enviado com sucesso!" });
      }
    } catch (error) {
      console.error('Erro no upload de vídeo mobile:', error);
      toast({ title: "Erro ao enviar vídeo mobile", variant: "destructive" });
    } finally {
      setUploadingMobileVideo(false);
    }
  };

  const handleMobilePosterUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploadingMobilePoster(true);
    try {
      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        await replaceSessionUploadedMedia('mobilePosterUrl', response.data.imageUrl);
        setCurrentBanner(prev => ({ ...prev, mobilePosterUrl: response.data.imageUrl }));
        toast({ title: "Poster mobile enviado com sucesso!" });
      }
    } catch (error) {
      console.error('Erro no upload de poster mobile:', error);
      toast({ title: "Erro ao enviar poster mobile", variant: "destructive" });
    } finally {
      setUploadingMobilePoster(false);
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
    resetSessionUploadedMedia();
    setIsEditing(false);
    setCurrentBanner(null);
  };

  const confirmDeleteBanner = async () => {
    if (!bannerToDelete) return;
    await deleteBanner(bannerToDelete.id);
    toast({ title: "Banner excluído com sucesso!" });
    resetSessionUploadedMedia();
    resetBannerProductFilters();
    setBannerToDelete(null);
    setCurrentBanner(null);
    setIsBannerProductPanelOpen(false);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div ref={formTopRef} className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            {currentBanner.id ? 'Editar Banner' : 'Novo Banner'}
          </h2>
        </div>

        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4 dark:bg-gray-900 dark:border-gray-800">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex gap-4">
              <div className="flex items-center gap-3 self-start rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                <div className="relative inline-flex items-center cursor-pointer">
                  <input
                    id="banner-active-toggle"
                    type="checkbox"
                    checked={currentBanner.active}
                    onChange={e => setCurrentBanner({...currentBanner, active: e.target.checked})}
                    className="sr-only peer"
                  />
                  <label
                    htmlFor="banner-active-toggle"
                    className="h-6 w-11 cursor-pointer rounded-full bg-gray-200 peer peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/50 peer-checked:bg-green-500 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white dark:bg-gray-800 dark:after:border-gray-700 dark:after:bg-gray-100"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-gray-900 dark:text-gray-100">Ativo</span>
                  <span className="text-[10px] leading-tight text-gray-500 dark:text-gray-400">Visível na loja.</span>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-950">
                <label className="text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Posição</label>
                <select 
                  value={currentBanner.order || 1}
                  onChange={e => setCurrentBanner({...currentBanner, order: parseInt(e.target.value)})}
                  className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                >
                  {Array.from({ length: Math.max(1, (banners?.length || 0) + (currentBanner?.id ? 0 : 1)) }, (_, i) => i + 1).map(num => (
                    <option key={num} value={num}>{num}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 w-full sm:w-auto sm:min-w-[420px]">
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
                Salvar
              </Button>
            </div>
          </div>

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
                  value="gif"
                  checked={currentBanner.type === 'gif'}
                  onChange={() => setCurrentBanner({ ...currentBanner, type: 'gif' })}
                  className="text-theme-primary focus:ring-theme-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-4 h-4" /> GIF</span>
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
          
          {(currentBanner.type === 'image' || currentBanner.type === 'gif') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">
                {currentBanner.type === 'gif' ? 'GIF do Banner' : 'Imagem do Banner'}
              </label>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('banner-upload').click()}
                    disabled={uploading}
                    className="w-full h-9 rounded-md px-3 text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/20"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        {currentBanner.type === 'gif' ? 'Escolher GIF Local' : 'Escolher Imagem Local'}
                      </>
                    )}
                  </Button>
                  <input
                    id="banner-upload"
                    type="file"
                    accept={currentBanner.type === 'gif' ? 'image/gif' : 'image/*'}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                <input
                  type="text"
                  value={currentBanner.image}
                  onChange={e => setCurrentBanner({...currentBanner, image: e.target.value})}
                  className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                  placeholder={currentBanner.type === 'gif' ? 'URL do GIF (ou use o upload acima)' : 'URL da imagem (ou use o upload acima)'}
                  required={currentBanner.type === 'image' || currentBanner.type === 'gif'}
                />
                {currentBanner.image && (
                  <div className="relative rounded-lg overflow-hidden border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                    <button
                      type="button"
                      onClick={() => setCurrentBanner({ ...currentBanner, image: '' })}
                      className="group absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/70"
                      aria-label="Remover imagem do banner"
                      title="Remover imagem"
                    >
                      <Trash2 className="h-4 w-4 transition-colors group-hover:text-red-500" />
                    </button>
                    <img 
                      src={resolveImageUrl(currentBanner.image)} 
                      alt="Preview" 
                      className="h-48 w-full object-contain"
                    />
                  </div>
                )}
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
                  required={currentBanner.type === 'image' || currentBanner.type === 'gif'}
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
                      className={mediaUploadButtonClass}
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
                      <button
                        type="button"
                        onClick={() => setCurrentBanner({ ...currentBanner, videoUrl: '' })}
                        className="group absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/70"
                        aria-label="Remover vídeo do banner"
                        title="Remover vídeo"
                      >
                        <Trash2 className="h-4 w-4 transition-colors group-hover:text-red-500" />
                      </button>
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
                      className={mediaUploadButtonClass}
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
                      <button
                        type="button"
                        onClick={() => setCurrentBanner({ ...currentBanner, posterUrl: '' })}
                        className="group absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/70"
                        aria-label="Remover poster do banner"
                        title="Remover poster"
                      >
                        <Trash2 className="h-4 w-4 transition-colors group-hover:text-red-500" />
                      </button>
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

          <div className="space-y-4 border p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 dark:border-gray-700">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">Tipo de Mídia Mobile</label>
              <div className="flex gap-4 flex-wrap">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="mobileMediaType"
                    value="image"
                    checked={(currentBanner.mobileType || 'image') === 'image'}
                    onChange={() => setCurrentBanner({ ...currentBanner, mobileType: 'image' })}
                    className="text-theme-primary focus:ring-theme-primary"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-4 h-4" /> Imagem</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="mobileMediaType"
                    value="gif"
                    checked={(currentBanner.mobileType || 'image') === 'gif'}
                    onChange={() => setCurrentBanner({ ...currentBanner, mobileType: 'gif' })}
                    className="text-theme-primary focus:ring-theme-primary"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1"><ImageIcon className="w-4 h-4" /> GIF</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="mobileMediaType"
                    value="video"
                    checked={(currentBanner.mobileType || 'image') === 'video'}
                    onChange={() => setCurrentBanner({ ...currentBanner, mobileType: 'video' })}
                    className="text-theme-primary focus:ring-theme-primary"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1"><Video className="w-4 h-4" /> Vídeo</span>
                </label>
              </div>
            </div>

            {(currentBanner.mobileType || 'image') !== 'video' ? (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {(currentBanner.mobileType || 'image') === 'gif' ? 'GIF do Banner para Mobile (opcional)' : 'Imagem do Banner para Mobile (opcional)'}
                </label>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('banner-mobile-upload').click()}
                    disabled={uploading}
                    className="w-full h-9 rounded-md px-3 text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/20"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        {(currentBanner.mobileType || 'image') === 'gif' ? 'Escolher GIF Mobile' : 'Escolher Imagem Mobile'}
                      </>
                    )}
                  </Button>
                  <input
                    id="banner-mobile-upload"
                    type="file"
                    accept={(currentBanner.mobileType || 'image') === 'gif' ? 'image/gif' : 'image/*'}
                    onChange={handleMobileImageUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  value={currentBanner.mobileImage || ''}
                  onChange={e => setCurrentBanner({ ...currentBanner, mobileImage: e.target.value })}
                  className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                  placeholder={(currentBanner.mobileType || 'image') === 'gif' ? 'URL do GIF mobile (opcional)' : 'URL da imagem mobile (opcional)'}
                />
                {currentBanner.mobileImage ? (
                  <div className="relative rounded-lg overflow-hidden border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                    <button
                      type="button"
                      onClick={() => setCurrentBanner({ ...currentBanner, mobileImage: '' })}
                      className="group absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/70"
                      aria-label="Remover imagem mobile do banner"
                      title="Remover imagem mobile"
                    >
                      <Trash2 className="h-4 w-4 transition-colors group-hover:text-red-500" />
                    </button>
                    <img
                      src={resolveImageUrl(currentBanner.mobileImage)}
                      alt="Preview mobile"
                      className="h-40 w-full object-contain"
                    />
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Vídeo Mobile (MP4)</label>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById('mobile-video-upload').click()}
                        disabled={uploadingMobileVideo}
                        className={mediaUploadButtonClass}
                      >
                        {uploadingMobileVideo ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Enviando Vídeo Mobile...
                          </>
                        ) : (
                          <>
                            <Video className="w-4 h-4 mr-2" />
                            Escolher Vídeo Mobile
                          </>
                        )}
                      </Button>
                      <input
                        id="mobile-video-upload"
                        type="file"
                        accept="video/mp4"
                        onChange={handleMobileVideoUpload}
                        className="hidden"
                      />
                    </div>
                    <input
                      type="text"
                      value={currentBanner.mobileVideoUrl || ''}
                      onChange={e => setCurrentBanner({ ...currentBanner, mobileVideoUrl: e.target.value })}
                      className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                      placeholder="URL do vídeo mobile (opcional)"
                    />
                    {currentBanner.mobileVideoUrl ? (
                      <div className="relative rounded-lg overflow-hidden border bg-black dark:border-gray-800 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setCurrentBanner({ ...currentBanner, mobileVideoUrl: '' })}
                          className="group absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/70"
                          aria-label="Remover vídeo mobile"
                          title="Remover vídeo mobile"
                        >
                          <Trash2 className="h-4 w-4 transition-colors group-hover:text-red-500" />
                        </button>
                        <video
                          src={resolveImageUrl(currentBanner.mobileVideoUrl)}
                          controls
                          className="h-48 object-contain"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Poster Mobile (opcional)</label>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById('mobile-poster-upload').click()}
                        disabled={uploadingMobilePoster}
                        className={mediaUploadButtonClass}
                      >
                        {uploadingMobilePoster ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Enviando Poster Mobile...
                          </>
                        ) : (
                          <>
                            <ImageIcon className="w-4 h-4 mr-2" />
                            Escolher Poster Mobile
                          </>
                        )}
                      </Button>
                      <input
                        id="mobile-poster-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleMobilePosterUpload}
                        className="hidden"
                      />
                    </div>
                    <input
                      type="text"
                      value={currentBanner.mobilePosterUrl || ''}
                      onChange={e => setCurrentBanner({ ...currentBanner, mobilePosterUrl: e.target.value })}
                      className="w-full p-2 border rounded-lg text-sm text-gray-500 bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                      placeholder="URL do poster mobile (opcional)"
                    />
                    {currentBanner.mobilePosterUrl ? (
                      <div className="relative rounded-lg overflow-hidden border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                        <button
                          type="button"
                          onClick={() => setCurrentBanner({ ...currentBanner, mobilePosterUrl: '' })}
                          className="group absolute right-2 top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/70"
                          aria-label="Remover poster mobile"
                          title="Remover poster mobile"
                        >
                          <Trash2 className="h-4 w-4 transition-colors group-hover:text-red-500" />
                        </button>
                        <img
                          src={resolveImageUrl(currentBanner.mobilePosterUrl)}
                          alt="Poster mobile"
                          className="h-32 w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Destino do Banner</label>
              <select
                value={currentBanner.linkType || 'none'}
                onChange={(e) => {
                  const nextLinkType = e.target.value;
                  resetBannerProductFilters();
                  setIsBannerProductPanelOpen(false);
                  setCurrentBanner((prev) => ({
                    ...prev,
                    linkType: nextLinkType,
                    linkValue: nextLinkType === prev.linkType ? prev.linkValue : ''
                  }));
                }}
                className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
              >
                <option value="none">Sem redirecionamento</option>
                <option value="category">Categoria</option>
                <option value="page">Página do site</option>
                <option value="showcase">Vitrine existente</option>
                <option value="product">Produto específico</option>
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
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Página customizada</label>
                  <select
                    value={customPageOptions.some((page) => page.path === (currentBanner.linkValue || '')) ? (currentBanner.linkValue || '') : ''}
                    onChange={(e) => setCurrentBanner({ ...currentBanner, linkValue: e.target.value || '' })}
                    className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="">Selecionar página criada no gerenciador</option>
                    {customPageOptions.map((page) => (
                      <option key={page.id} value={page.path}>
                        {page.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Link manual</label>
                  <input
                    type="text"
                    value={currentBanner.linkValue || ''}
                    onChange={(e) => setCurrentBanner({ ...currentBanner, linkValue: e.target.value })}
                    className="w-full p-2 border rounded-lg dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="/pagina/sobre-a-marca"
                  />
                </div>
              </div>
            )}

            {currentBanner.linkType === 'showcase' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Vitrine existente</label>
                  <select
                    value={currentBanner.linkValue || ''}
                    onChange={(e) => setCurrentBanner({ ...currentBanner, linkValue: e.target.value })}
                    className="w-full p-2 border rounded-lg bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                  >
                    <option value="">Selecione uma vitrine</option>
                    {showcaseOptions.map((showcase) => (
                      <option key={showcase.id} value={showcase.id}>
                        {showcase.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedBannerShowcase ? (
                  <div className="rounded-xl border border-theme-primary/20 bg-theme-primary/5 p-3 dark:border-theme-primary/30 dark:bg-theme-primary/10">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{selectedBannerShowcase.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      O banner abrirá a página `/vitrine/{selectedBannerShowcase.id}`.
                    </p>
                  </div>
                ) : null}
              </div>
            )}

            {currentBanner.linkType === 'product' && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Produto específico</label>

                {selectedBannerProduct ? (
                  <div className="rounded-xl border border-theme-primary/20 bg-theme-primary/5 p-3 dark:border-theme-primary/30 dark:bg-theme-primary/10">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-gray-200 flex items-center justify-center shrink-0 dark:bg-gray-950 dark:border-gray-800">
                        {selectedBannerProduct.imageThumb ? (
                          <img
                            src={resolveImageUrl(selectedBannerProduct.imageThumb)}
                            alt={selectedBannerProduct.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-800 truncate dark:text-gray-100">{selectedBannerProduct.name}</p>
                        <p className="text-xs text-gray-500 truncate dark:text-gray-400">
                          {selectedBannerProduct.sku ? `SKU: ${selectedBannerProduct.sku}` : 'Sem SKU'}
                          {selectedBannerProduct.brand ? ` | ${selectedBannerProduct.brand}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentBanner((prev) => ({ ...prev, linkValue: '' }))}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remover
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="rounded-lg border border-gray-200 bg-white/70 dark:bg-gray-900/70 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsBannerProductPanelOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left transition border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40"
                  >
                    <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
                      Produto do banner ({selectedBannerProduct ? '1 selecionado' : '0 selecionados'})
                    </span>
                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {isBannerProductPanelOpen ? 'Ocultar' : 'Mostrar'}
                    </span>
                  </button>

                  {isBannerProductPanelOpen ? (
                    <div className="p-3 border-t border-gray-200 dark:border-gray-800">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <input
                          type="text"
                          value={bannerProductSearch}
                          onChange={(e) => setBannerProductSearch(e.target.value)}
                          placeholder="Buscar por nome, SKU ou marca..."
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        />
                        <select
                          value={bannerProductCategoryFilter}
                          onChange={(e) => setBannerProductCategoryFilter(e.target.value)}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="">Todas as categorias</option>
                          {bannerProductCategoryOptions.map((category) => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                        </select>
                        <select
                          value={bannerProductBrandFilter}
                          onChange={(e) => setBannerProductBrandFilter(e.target.value)}
                          className="w-full p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                        >
                          <option value="">Todas as marcas</option>
                          {bannerProductBrandOptions.map((brand) => (
                            <option key={brand} value={brand}>{brand}</option>
                          ))}
                        </select>
                      </div>

                      <HorizontalDragScrollArea className="bg-white rounded-xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800 custom-scrollbar w-full max-w-full max-h-80 overflow-y-auto">
                        <table className="w-full min-w-[720px]">
                          <thead className="bg-gray-50 text-left dark:bg-gray-950">
                            <tr>
                              <th className="p-4 w-10 text-sm font-semibold text-gray-600 dark:text-gray-300"> </th>
                              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Produto</th>
                              <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Categoria</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {filteredBannerProducts.length > 0 ? filteredBannerProducts.map((product) => {
                              const selected = String(currentBanner.linkValue || '') === String(product.id);
                              return (
                                <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                                  <td className="p-4 w-10">
                                    <input
                                      type="checkbox"
                                      checked={selected}
                                      onChange={(e) => setCurrentBanner((prev) => ({
                                        ...prev,
                                        linkValue: e.target.checked ? String(product.id) : ''
                                      }))}
                                      className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                                    />
                                  </td>
                                  <td className="p-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center dark:bg-gray-800">
                                        {product.imageThumb ? (
                                          <img
                                            src={resolveImageUrl(product.imageThumb)}
                                            alt={product.name}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <ImageIcon className="w-5 h-5 text-gray-400" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="text-sm font-semibold text-gray-800 truncate dark:text-gray-100">{product.name}</div>
                                        <div className="text-xs text-gray-500 truncate dark:text-gray-400">
                                          {product.sku ? `SKU: ${product.sku}` : 'Sem SKU'}
                                          {product.brand ? ` | ${product.brand}` : ''}
                                          {!product.isActive ? ' | Inativo' : ''}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-4 text-sm text-gray-600 dark:text-gray-300">{product.category || '-'}</td>
                                </tr>
                              );
                            }) : (
                              <tr>
                                <td colSpan={3} className="p-4 text-sm text-center text-gray-500 dark:text-gray-400">
                                  Nenhum produto encontrado com os filtros informados.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </HorizontalDragScrollArea>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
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
        <div className="flex gap-3">
          <Button
            type="button"
            onClick={handleSaveCarouselControlsPosition}
            disabled={savingCarouselControlsPosition}
            className="bg-theme-primary hover:bg-theme-primary/90 text-white"
          >
            {savingCarouselControlsPosition ? 'Salvando...' : 'Salvar'}
          </Button>
          <Button onClick={handleCreate} className="bg-theme-primary hover:bg-theme-primary/90 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Novo Banner
          </Button>
        </div>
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
        <div className="grid gap-3 md:grid-cols-2">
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
          <label className="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-200">
            <div className="space-y-1">
              <span>Mobile: iniciar a imagem abaixo da barra superior</span>
              <p className="text-xs font-normal text-gray-500 dark:text-gray-400">
                No layout mobile, começa o carrossel abaixo da barra superior quando o cabeçalho transparente sobre o carrossel estiver ativo.
              </p>
            </div>
            <input
              type="checkbox"
              checked={carouselMobileBelowTopBarDraft}
              onChange={(e) => setCarouselMobileBelowTopBarDraft(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
            />
          </label>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200 sm:w-72">
            Nível de compactação (Qualidade)
          </label>
          <div className="w-full sm:w-72">
            <input
              type="range"
              min="1"
              max="100"
              step="1"
              value={carouselImageCompressionQualityDraft}
              onChange={(e) => setCarouselImageCompressionQualityDraft(Math.max(1, Math.min(100, Number(e.target.value) || 82)))}
              className="w-full accent-theme-primary"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{carouselImageCompressionQualityDraft}%</p>
          </div>
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            value={carouselImageCompressionQualityDraft}
            onChange={(e) => setCarouselImageCompressionQualityDraft(Math.max(1, Math.min(100, Number(e.target.value) || 82)))}
            className="w-20 p-2 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
          />
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
          Define a qualidade da conversão para WebP. Valores menores geram arquivos mais leves e rápidos, mas com menor nitidez (mais compactados). Valores maiores (ex: 90-100) preservam a máxima qualidade, mas deixam o carregamento mais pesado. Padrão: 82%.
        </p>
        <div className="mt-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/30 p-4 rounded-xl flex gap-3">
          <Info className="w-5 h-5 text-orange-500 flex-shrink-0" />
          <p className="text-xs text-orange-700 dark:text-orange-200">
            <strong>Conversão Automática de Imagens:</strong> Todas as imagens enviadas nos formulários abaixo são convertidas automaticamente para o formato <strong>WebP</strong> (usando a qualidade definida acima). As imagens são redimensionadas para um máximo de 2000x2000px somente se forem maiores que esse tamanho, preservando a proporção. Os metadados originais (EXIF) são removidos e a imagem original não é salva no servidor.
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {[...banners].sort((a, b) => {
          const orderA = a.order || 999;
          const orderB = b.order || 999;
          return orderA - orderB;
        }).map((banner) => (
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
                src={banner.type === 'video'
                  ? (resolveImageUrl(banner.posterUrl) || 'https://via.placeholder.com/150?text=Video')
                  : resolveImageUrl(banner.image)}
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
              <div className="mt-1 flex items-center gap-2">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  banner.active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                }`}>
                  {banner.active ? 'Ativo' : 'Inativo'}
                </span>
                <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-100 font-semibold dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800">
                  Posição: {banner.order || '-'}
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
