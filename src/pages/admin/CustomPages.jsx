import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  FilePlus2,
  ImagePlus,
  LayoutGrid,
  Monitor,
  Pencil,
  Plus,
  Save,
  Trash2,
  Type,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import RichTextEditor from '@/components/admin/RichTextEditor';
import CustomPageRenderer from '@/components/CustomPageRenderer';
import {
  createCustomPageBlock,
  getCustomPagePath,
  normalizeCustomPage,
  slugifyCustomPage
} from '@/lib/customPages';
import { useData } from '@/context/DataContext';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const getAdminConfig = () => {
  const token = typeof window === 'undefined' ? '' : sessionStorage.getItem('Artesão ConectadoAdminToken');
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const createEmptyPage = () => ({
  id: null,
  title: '',
  slug: '',
  description: '',
  seoTitle: '',
  seoDescription: '',
  navLabel: '',
  navIcon: '',
  isActive: true,
  showTitle: true,
  showInNav: false,
  blocks: [createCustomPageBlock('richText')]
});

const SectionCard = ({ title, description, children, actions = null }) => (
  <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="text-lg font-black text-gray-900 dark:text-gray-100">{title}</h3>
        {description ? <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p> : null}
      </div>
      {actions}
    </div>
    {children}
  </div>
);

const BlockShell = ({ title, icon: Icon, children, onMoveUp, onMoveDown, onRemove }) => (
  <div className="rounded-3xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/60">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-theme-primary/10 text-theme-primary">
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-sm font-black text-gray-900 dark:text-gray-100">{title}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onMoveUp} className="rounded-xl border border-gray-200 bg-white p-2 text-gray-500 transition hover:text-theme-primary dark:border-gray-800 dark:bg-gray-900">
          <ArrowUp className="h-4 w-4" />
        </button>
        <button type="button" onClick={onMoveDown} className="rounded-xl border border-gray-200 bg-white p-2 text-gray-500 transition hover:text-theme-primary dark:border-gray-800 dark:bg-gray-900">
          <ArrowDown className="h-4 w-4" />
        </button>
        <button type="button" onClick={onRemove} className="rounded-xl border border-red-200 bg-white p-2 text-red-500 transition hover:bg-red-50 dark:border-red-900 dark:bg-gray-900">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
    {children}
  </div>
);

const CustomPages = () => {
  const { toast } = useToast();
  const { fetchCustomPages } = useData();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPageId, setSelectedPageId] = useState('new');
  const [editorPage, setEditorPage] = useState(createEmptyPage());
  const [slugTouched, setSlugTouched] = useState(false);
  const uploadInputRefs = useRef({});

  const loadPages = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/custom-pages', getAdminConfig());
      const nextPages = Array.isArray(response.data) ? response.data.map(normalizeCustomPage) : [];
      setPages(nextPages);
      if (selectedPageId !== 'new') {
        const selected = nextPages.find((item) => String(item.id) === String(selectedPageId));
        if (selected) {
          setEditorPage(selected);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar páginas customizadas:', error);
      toast({
        title: 'Erro ao carregar páginas',
        description: 'Não foi possível buscar as páginas cadastradas.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPages();
  }, []);

  const filteredPages = useMemo(
    () => pages.slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))),
    [pages]
  );

  const updatePage = (patch) => {
    setEditorPage((prev) => {
      const nextPage = normalizeCustomPage({ ...prev, ...patch });
      if (!slugTouched && (Object.prototype.hasOwnProperty.call(patch, 'title') || Object.prototype.hasOwnProperty.call(patch, 'slug'))) {
        nextPage.slug = slugifyCustomPage(patch.slug ?? patch.title ?? prev.title);
      }
      return nextPage;
    });
  };

  const updateBlock = (blockId, patch) => {
    setEditorPage((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => (block.id === blockId ? normalizeCustomPage({ blocks: [{ ...block, ...patch }] }).blocks[0] : block))
    }));
  };

  const updateGalleryImage = (blockId, imageId, patch) => {
    setEditorPage((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => {
        if (block.id !== blockId || block.type !== 'gallery') return block;
        return {
          ...block,
          images: block.images.map((image) => (image.id === imageId ? { ...image, ...patch } : image))
        };
      })
    }));
  };

  const moveBlock = (blockId, direction) => {
    setEditorPage((prev) => {
      const currentIndex = prev.blocks.findIndex((block) => block.id === blockId);
      if (currentIndex < 0) return prev;
      const nextIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (nextIndex < 0 || nextIndex >= prev.blocks.length) return prev;

      const nextBlocks = [...prev.blocks];
      const [moved] = nextBlocks.splice(currentIndex, 1);
      nextBlocks.splice(nextIndex, 0, moved);
      return { ...prev, blocks: nextBlocks };
    });
  };

  const removeBlock = (blockId) => {
    setEditorPage((prev) => {
      const nextBlocks = prev.blocks.filter((block) => block.id !== blockId);
      return {
        ...prev,
        blocks: nextBlocks.length > 0 ? nextBlocks : [createCustomPageBlock('richText')]
      };
    });
  };

  const addBlock = (type) => {
    setEditorPage((prev) => ({
      ...prev,
      blocks: [...prev.blocks, createCustomPageBlock(type)]
    }));
  };

  const addGalleryImage = (blockId) => {
    setEditorPage((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => {
        if (block.id !== blockId || block.type !== 'gallery') return block;
        return {
          ...block,
          images: [
            ...block.images,
            {
              id: `gallery-image-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              url: '',
              alt: '',
              caption: '',
              linkUrl: '',
              openInNewTab: false,
              objectFit: 'contain',
              maxWidthPx: 1800,
              maxHeightPx: 1400,
              columnSpan: 1,
              rowSpan: 1
            }
          ]
        };
      })
    }));
  };

  const removeGalleryImage = (blockId, imageId) => {
    setEditorPage((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => {
        if (block.id !== blockId || block.type !== 'gallery') return block;
        const nextImages = block.images.filter((image) => image.id !== imageId);
        return {
          ...block,
          images: nextImages.length > 0 ? nextImages : block.images
        };
      })
    }));
  };

  const handleSelectPage = (page) => {
    setSelectedPageId(String(page.id));
    setEditorPage(normalizeCustomPage(page));
    setSlugTouched(true);
  };

  const handleCreateNew = () => {
    setSelectedPageId('new');
    setEditorPage(createEmptyPage());
    setSlugTouched(false);
  };

  const setUploadInputRef = (key) => (node) => {
    if (node) {
      uploadInputRefs.current[key] = node;
      return;
    }
    delete uploadInputRefs.current[key];
  };

  const triggerUploadInput = (key) => {
    uploadInputRefs.current[key]?.click();
  };

  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await axios.post('/api/upload', formData, {
      ...getAdminConfig(),
      headers: {
        ...getAdminConfig().headers,
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data?.imageUrl || '';
  };

  const uploadVisualImage = async (file, type = 'custom-page-nav-icon') => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('type', type);
    const authConfig = getAdminConfig();
    const response = await axios.post('/api/upload/visual', formData, {
      ...authConfig,
      headers: {
        ...authConfig.headers,
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data?.imageUrl || '';
  };

  const removeVisualImage = async (path) => {
    const normalizedPath = String(path || '').trim();
    if (!normalizedPath) return;
    await axios.delete('/api/upload/visual', {
      ...getAdminConfig(),
      data: { path: normalizedPath }
    });
  };

  const handleUploadForBlock = async (blockId, file) => {
    if (!file) return;
    try {
      const imageUrl = await uploadImage(file);
      updateBlock(blockId, { imageUrl });
      toast({ title: 'Imagem enviada com sucesso.' });
    } catch (error) {
      console.error('Erro ao enviar imagem da página:', error);
      toast({ title: 'Erro ao enviar imagem', variant: 'destructive' });
    }
  };

  const handleUploadForGalleryImage = async (blockId, imageId, file) => {
    if (!file) return;
    try {
      const imageUrl = await uploadImage(file);
      updateGalleryImage(blockId, imageId, { url: imageUrl });
      toast({ title: 'Imagem enviada com sucesso.' });
    } catch (error) {
      console.error('Erro ao enviar imagem da galeria:', error);
      toast({ title: 'Erro ao enviar imagem', variant: 'destructive' });
    }
  };

  const handleUploadNavIcon = async (file) => {
    if (!file) return;
    try {
      const previousIcon = String(editorPage.navIcon || '').trim();
      const imageUrl = await uploadVisualImage(file, 'custom-page-nav-icon');
      updatePage({ navIcon: imageUrl });
      if (previousIcon && previousIcon !== imageUrl) {
        await removeVisualImage(previousIcon);
      }
      toast({ title: 'Ícone enviado com sucesso.' });
    } catch (error) {
      console.error('Erro ao enviar ícone da página:', error);
      toast({ title: 'Erro ao enviar ícone', variant: 'destructive' });
    }
  };

  const handleRemoveNavIcon = async () => {
    const previousIcon = String(editorPage.navIcon || '').trim();
    updatePage({ navIcon: '' });
    try {
      if (previousIcon) {
        await removeVisualImage(previousIcon);
      }
      toast({ title: 'Ícone removido com sucesso.' });
    } catch (error) {
      console.error('Erro ao remover ícone da página:', error);
      toast({ title: 'Erro ao remover ícone', variant: 'destructive' });
    }
  };

  const handleSave = async () => {
    const payload = normalizeCustomPage(editorPage);

    if (!payload.title) {
      toast({ title: 'Informe o título da página.', variant: 'destructive' });
      return;
    }
    if (!payload.slug) {
      toast({ title: 'Informe o slug da página.', variant: 'destructive' });
      return;
    }
    if (payload.blocks.length === 0) {
      toast({ title: 'Adicione pelo menos um bloco.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      let savedPage = null;
      if (payload.id) {
        const response = await axios.put(`/api/custom-pages/${payload.id}`, payload, getAdminConfig());
        savedPage = normalizeCustomPage(response.data?.page || payload);
      } else {
        const response = await axios.post('/api/custom-pages', payload, getAdminConfig());
        savedPage = normalizeCustomPage(response.data?.page || payload);
      }

      await Promise.all([loadPages(), fetchCustomPages()]);
      if (savedPage?.id) {
        setSelectedPageId(String(savedPage.id));
        setEditorPage(savedPage);
        setSlugTouched(true);
      }
      toast({ title: 'Página salva com sucesso.' });
    } catch (error) {
      console.error('Erro ao salvar página customizada:', error);
      toast({
        title: 'Erro ao salvar página',
        description: error?.response?.data?.message || 'Não foi possível salvar a página.',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editorPage.id) {
      handleCreateNew();
      return;
    }
    const confirmed = window.confirm(`Deseja remover a página "${editorPage.title}"?`);
    if (!confirmed) return;

    try {
      await axios.delete(`/api/custom-pages/${editorPage.id}`, getAdminConfig());
      await Promise.all([loadPages(), fetchCustomPages()]);
      handleCreateNew();
      toast({ title: 'Página removida com sucesso.' });
    } catch (error) {
      console.error('Erro ao remover página customizada:', error);
      toast({ title: 'Erro ao remover página', variant: 'destructive' });
    }
  };

  const getPublicPageUrl = (slug) => {
    const path = getCustomPagePath(slug);
    if (typeof window === 'undefined') return path;
    return `${window.location.origin}${path}`;
  };

  const handleCopyPageLink = async (slug) => {
    if (!slug) return;

    const pageUrl = getPublicPageUrl(slug);

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(pageUrl);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = pageUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }

      toast({
        title: 'Link copiado',
        description: pageUrl
      });
    } catch (error) {
      console.error('Erro ao copiar link da página:', error);
      toast({
        title: 'Não foi possível copiar o link',
        description: pageUrl,
        variant: 'destructive'
      });
    }
  };

  const renderImagePreview = (imageUrl, altText = 'Prévia da imagem') => {
    if (!imageUrl) return null;

    return (
      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950/60">
        <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">Prévia da imagem</p>
        <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
          <img
            src={resolveMediaUrl(imageUrl)}
            alt={altText}
            className="max-h-72 w-auto max-w-full object-contain"
            loading="lazy"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100">Páginas do Site</h1>
          <p className="mt-2 max-w-3xl text-sm text-gray-500 dark:text-gray-400">
            Crie páginas livres do site com blocos de texto, imagem com link e galerias em grade para usar com banners, menus e campanhas.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" className="gap-2" onClick={handleCreateNew}>
            <FilePlus2 className="h-4 w-4" />
            Nova Página
          </Button>
          <Button type="button" className="gap-2" onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Página'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <SectionCard
          title="Páginas cadastradas"
          description="Selecione uma página para editar ou crie uma nova."
        >
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleCreateNew}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selectedPageId === 'new'
                  ? 'border-theme-primary bg-theme-primary/10'
                  : 'border-gray-200 hover:border-theme-primary/30 dark:border-gray-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-black text-gray-900 dark:text-gray-100">Nova página</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Começar uma página do zero</p>
                </div>
                <Plus className="h-5 w-5 text-theme-primary" />
              </div>
            </button>

            {loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Carregando páginas...</p>
            ) : filteredPages.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma página criada ainda.</p>
            ) : (
              filteredPages.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => handleSelectPage(page)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    String(selectedPageId) === String(page.id)
                      ? 'border-theme-primary bg-theme-primary/10'
                      : 'border-gray-200 hover:border-theme-primary/30 dark:border-gray-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-black text-gray-900 dark:text-gray-100">{page.title}</p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{getCustomPagePath(page.slug)}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-wide">
                        <span className={`rounded-full px-2 py-1 ${page.isActive ? 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                          {page.isActive ? 'Ativa' : 'Inativa'}
                        </span>
                        {page.showInNav ? (
                          <span className="rounded-full bg-theme-primary/10 px-2 py-1 text-theme-primary">No menu</span>
                        ) : null}
                      </div>
                    </div>
                    <Pencil className="h-4 w-4 shrink-0 text-gray-400" />
                  </div>
                </button>
              ))
            )}
          </div>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard
            title="Configurações da página"
            description="Defina o título, rota pública e se essa página deve aparecer no menu do site."
            actions={editorPage.slug ? (
              <a
                href={getCustomPagePath(editorPage.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-theme-primary/30 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300"
              >
                <Eye className="h-4 w-4" />
                Abrir página
              </a>
            ) : null}
          >
            <div className="grid gap-4 md:grid-cols-2">
              {editorPage.slug ? (
                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">Link da página</label>
                  <div className="flex w-full flex-wrap items-center gap-2 lg:flex-nowrap">
                    <button
                      type="button"
                      onClick={() => handleCopyPageLink(editorPage.slug)}
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-theme-primary/30 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300"
                    >
                      <Copy className="h-4 w-4" />
                      Copiar link
                    </button>
                    <input
                      type="text"
                      readOnly
                      value={getPublicPageUrl(editorPage.slug)}
                      onFocus={(event) => event.target.select()}
                      className="min-w-[280px] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-600 outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300"
                    />
                  </div>
                </div>
              ) : null}
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">Título</label>
                <input
                  type="text"
                  value={editorPage.title}
                  onChange={(event) => updatePage({ title: event.target.value })}
                  className="w-full rounded-2xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  placeholder="Ex.: Sobre nossa marca"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">Slug</label>
                <input
                  type="text"
                  value={editorPage.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updatePage({ slug: slugifyCustomPage(event.target.value) });
                  }}
                  className="w-full rounded-2xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  placeholder="sobre-nossa-marca"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {editorPage.slug ? getCustomPagePath(editorPage.slug) : 'A rota será gerada automaticamente.'}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">Rótulo no menu</label>
                <input
                  type="text"
                  value={editorPage.navLabel}
                  onChange={(event) => updatePage({ navLabel: event.target.value })}
                  className="w-full rounded-2xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  placeholder="Texto do menu"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">Descrição curta</label>
                <textarea
                  value={editorPage.description}
                  onChange={(event) => updatePage({ description: event.target.value })}
                  className="w-full rounded-2xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  rows={3}
                  placeholder="Resumo exibido abaixo do título da página."
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">SEO título</label>
                <input
                  type="text"
                  value={editorPage.seoTitle}
                  onChange={(event) => updatePage({ seoTitle: event.target.value })}
                  className="w-full rounded-2xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  placeholder="Título da aba do navegador"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-gray-200">SEO descrição</label>
                <input
                  type="text"
                  value={editorPage.seoDescription}
                  onChange={(event) => updatePage({ seoDescription: event.target.value })}
                  className="w-full rounded-2xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-theme-primary/40 focus:ring-2 focus:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  placeholder="Descrição para mecanismos de busca"
                />
              </div>

              <label className="inline-flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={editorPage.isActive}
                  onChange={(event) => updatePage({ isActive: event.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                />
                Página ativa
              </label>

              <label className="inline-flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={editorPage.showTitle !== false}
                  onChange={(event) => updatePage({ showTitle: event.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                />
                Exibir título na página
              </label>

              <label className="inline-flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={editorPage.showInNav}
                  onChange={(event) => updatePage({ showInNav: event.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                />
                Exibir no menu do site
              </label>

              {editorPage.showInNav ? (
                <div className="md:col-span-2 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                  <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-gray-500 dark:text-gray-400">Ícone do menu (Upload)</label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          onClick={() => triggerUploadInput('page-nav-icon')}
                          className="gap-2 bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                        >
                          <ImagePlus className="h-4 w-4" />
                          Enviar imagem
                        </Button>
                        <input
                          ref={setUploadInputRef('page-nav-icon')}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => handleUploadNavIcon(event.target.files?.[0])}
                        />
                        {editorPage.navIcon ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleRemoveNavIcon}
                            className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        Se nenhum ícone for enviado, a página usa o ícone padrão no menu.
                      </p>
                    </div>

                    {editorPage.navIcon ? (
                      <div className="h-16 w-16 rounded-lg border bg-white flex items-center justify-center dark:bg-gray-900 dark:border-gray-800">
                        <img
                          src={resolveMediaUrl(editorPage.navIcon)}
                          alt={editorPage.navLabel || editorPage.title || 'Ícone da página'}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </SectionCard>

          <SectionCard
            title="Blocos da página"
            description="Monte a página com texto formatado, imagem ao lado do texto ou galerias de imagens com link."
            actions={
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => addBlock('richText')}>
                  <Type className="h-4 w-4" />
                  Texto
                </Button>
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => addBlock('mediaText')}>
                  <ImagePlus className="h-4 w-4" />
                  Texto + Imagem
                </Button>
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => addBlock('gallery')}>
                  <LayoutGrid className="h-4 w-4" />
                  Galeria
                </Button>
              </div>
            }
          >
            <div className="space-y-4">
              {editorPage.blocks.map((block) => (
                <BlockShell
                  key={block.id}
                  title={block.type === 'richText' ? 'Bloco de Texto' : block.type === 'mediaText' ? 'Texto com Imagem' : 'Galeria de Imagens'}
                  icon={block.type === 'richText' ? Type : block.type === 'mediaText' ? ImagePlus : LayoutGrid}
                  onMoveUp={() => moveBlock(block.id, 'up')}
                  onMoveDown={() => moveBlock(block.id, 'down')}
                  onRemove={() => removeBlock(block.id)}
                >
                  {block.type === 'richText' ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Alinhamento do bloco</label>
                          <select
                            value={block.textAlign}
                            onChange={(event) => updateBlock(block.id, { textAlign: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          >
                            <option value="left">Esquerda</option>
                            <option value="center">Centro</option>
                            <option value="right">Direita</option>
                            <option value="justify">Justificado</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Largura</label>
                          <select
                            value={block.maxWidth}
                            onChange={(event) => updateBlock(block.id, { maxWidth: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          >
                            <option value="narrow">Estreita</option>
                            <option value="wide">Média</option>
                            <option value="full">Completa</option>
                          </select>
                        </div>
                      </div>
                      <RichTextEditor value={block.content} onChange={(content) => updateBlock(block.id, { content })} />
                    </div>
                  ) : null}

                  {block.type === 'mediaText' ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Posição da imagem</label>
                          <select
                            value={block.imagePosition}
                            onChange={(event) => updateBlock(block.id, { imagePosition: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          >
                            <option value="left">À esquerda</option>
                            <option value="right">À direita</option>
                            <option value="top">Acima do texto</option>
                            <option value="bottom">Abaixo do texto</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Alinhamento do texto</label>
                          <select
                            value={block.textAlign}
                            onChange={(event) => updateBlock(block.id, { textAlign: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          >
                            <option value="left">Esquerda</option>
                            <option value="center">Centro</option>
                            <option value="right">Direita</option>
                            <option value="justify">Justificado</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Largura da imagem (%)</label>
                          <input
                            type="number"
                            min="20"
                            max="80"
                            value={block.imageWidthPercent}
                            onChange={(event) => updateBlock(block.id, { imageWidthPercent: Number(event.target.value) || 45 })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Largura maxima da imagem (px)</label>
                          <input
                            type="number"
                            min="160"
                            max="1600"
                            value={block.imageMaxWidthPx}
                            onChange={(event) => updateBlock(block.id, { imageMaxWidthPx: Number(event.target.value) || 720 })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Altura maxima da imagem (px)</label>
                          <input
                            type="number"
                            min="140"
                            max="1200"
                            value={block.imageHeightPx}
                            onChange={(event) => updateBlock(block.id, { imageHeightPx: Number(event.target.value) || 520 })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Exibicao da imagem</label>
                          <select
                            value={block.objectFit}
                            onChange={(event) => updateBlock(block.id, { objectFit: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          >
                            <option value="contain">Mostrar inteira</option>
                            <option value="scale-down">Manter inteira sem ampliar</option>
                          </select>
                          <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">A imagem passa a ser exibida inteira, sem corte.</p>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Link da imagem</label>
                          <input
                            type="text"
                            value={block.linkUrl}
                            onChange={(event) => updateBlock(block.id, { linkUrl: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                            placeholder="/pagina/minha-pagina ou https://..."
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Texto alternativo da imagem</label>
                          <input
                            type="text"
                            value={block.imageAlt}
                            onChange={(event) => updateBlock(block.id, { imageAlt: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                            placeholder="Descrição da imagem"
                          />
                        </div>
                        <label className="inline-flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
                          <input
                            type="checkbox"
                            checked={block.openInNewTab}
                            onChange={(event) => updateBlock(block.id, { openInNewTab: event.target.checked })}
                            className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                          />
                          Abrir link da imagem em nova aba
                        </label>
                      </div>

                      <div className="space-y-3">
                        {renderImagePreview(block.imageUrl, block.imageAlt || 'Prévia da imagem do bloco')}
                        <Button
                          type="button"
                          onClick={() => triggerUploadInput(`media-${block.id}`)}
                          className="gap-2 bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                        >
                          <ImagePlus className="h-4 w-4" />
                          Enviar imagem
                        </Button>
                        <input
                          ref={setUploadInputRef(`media-${block.id}`)}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => handleUploadForBlock(block.id, event.target.files?.[0])}
                        />
                        <div className="space-y-2">
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">URL da imagem</label>
                          <input
                            type="text"
                            value={block.imageUrl}
                            onChange={(event) => updateBlock(block.id, { imageUrl: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                            placeholder="/uploads/..."
                          />
                        </div>
                      </div>

                      <RichTextEditor value={block.content} onChange={(content) => updateBlock(block.id, { content })} />
                    </div>
                  ) : null}

                  {block.type === 'gallery' ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Título da galeria</label>
                          <input
                            type="text"
                            value={block.title}
                            onChange={(event) => updateBlock(block.id, { title: event.target.value })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Colunas desktop</label>
                          <input
                            type="number"
                            min="1"
                            max="4"
                            value={block.columnsDesktop}
                            onChange={(event) => updateBlock(block.id, { columnsDesktop: Number(event.target.value) || 3 })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Colunas mobile</label>
                          <input
                            type="number"
                            min="1"
                            max="2"
                            value={block.columnsMobile}
                            onChange={(event) => updateBlock(block.id, { columnsMobile: Number(event.target.value) || 1 })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Espaçamento (px)</label>
                          <input
                            type="number"
                            min="0"
                            max="40"
                            value={block.gapPx}
                            onChange={(event) => updateBlock(block.id, { gapPx: Number(event.target.value) || 16 })}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        {block.images.map((image) => (
                          <div key={image.id} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                              <p className="text-sm font-black text-gray-900 dark:text-gray-100">Imagem da galeria</p>
                              <button
                                type="button"
                                onClick={() => removeGalleryImage(block.id, image.id)}
                                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-500 dark:border-red-900"
                              >
                                <Trash2 className="h-4 w-4" />
                                Remover
                              </button>
                            </div>

                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                              <div className="xl:col-span-2">
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">URL da imagem</label>
                                <input
                                  type="text"
                                  value={image.url}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { url: event.target.value })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                  placeholder="/uploads/..."
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Texto alternativo</label>
                                <input
                                  type="text"
                                  value={image.alt}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { alt: event.target.value })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Legenda</label>
                                <input
                                  type="text"
                                  value={image.caption}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { caption: event.target.value })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                />
                              </div>
                              <div className="xl:col-span-2">
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Link da imagem</label>
                                <input
                                  type="text"
                                  value={image.linkUrl}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { linkUrl: event.target.value })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                  placeholder="/pagina/minha-pagina ou https://..."
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Coluna</label>
                                <input
                                  type="number"
                                  min="1"
                                  max="4"
                                  value={image.columnSpan}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { columnSpan: Number(event.target.value) || 1 })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Linha</label>
                                <input
                                  type="number"
                                  min="1"
                                  max="4"
                                  value={image.rowSpan}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { rowSpan: Number(event.target.value) || 1 })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Largura maxima (px)</label>
                                <input
                                  type="number"
                                  min="160"
                                  max="2400"
                                  value={image.maxWidthPx}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { maxWidthPx: Number(event.target.value) || 1800 })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Altura maxima (px)</label>
                                <input
                                  type="number"
                                  min="140"
                                  max="2400"
                                  value={image.maxHeightPx}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { maxHeightPx: Number(event.target.value) || 1400 })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">Ajuste</label>
                                <select
                                  value={image.objectFit}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { objectFit: event.target.value })}
                                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                >
                                  <option value="contain">Mostrar inteira</option>
                                  <option value="scale-down">Manter inteira sem ampliar</option>
                                </select>
                              </div>
                              {block.images.length === 1 ? (
                                <div className="xl:col-span-4 rounded-2xl border border-theme-primary/20 bg-theme-primary/5 px-4 py-3 text-xs text-theme-primary-dark dark:border-theme-primary/30 dark:bg-theme-primary-dark/10 dark:text-theme-primary-light">
                                  Com uma unica imagem, aumente "Largura maxima" e "Altura maxima" para deixa-la bem grande na pagina. O campo de espacamento da galeria nao controla o tamanho da imagem.
                                </div>
                              ) : null}
                              <label className="inline-flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
                                <input
                                  type="checkbox"
                                  checked={image.openInNewTab}
                                  onChange={(event) => updateGalleryImage(block.id, image.id, { openInNewTab: event.target.checked })}
                                  className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                />
                                Abrir em nova aba
                              </label>
                            </div>

                            <div className="mt-4 space-y-3">
                              {renderImagePreview(image.url, image.alt || 'Prévia da imagem da galeria')}
                              <Button
                                type="button"
                                onClick={() => triggerUploadInput(`gallery-${image.id}`)}
                                className="gap-2 bg-theme-primary hover:bg-theme-primary-dark text-theme-primary-foreground shadow-lg shadow-theme-primary/20"
                              >
                                <ImagePlus className="h-4 w-4" />
                                Enviar imagem
                              </Button>
                              <input
                                ref={setUploadInputRef(`gallery-${image.id}`)}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(event) => handleUploadForGalleryImage(block.id, image.id, event.target.files?.[0])}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button type="button" variant="outline" className="gap-2" onClick={() => addGalleryImage(block.id)}>
                        <Plus className="h-4 w-4" />
                        Adicionar imagem na galeria
                      </Button>
                    </div>
                  ) : null}
                </BlockShell>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Pré-visualização"
            description="Veja como a página será renderizada no site."
            actions={
              <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
                <Monitor className="h-4 w-4" />
                Preview
              </div>
            }
          >
            <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
              <div className="space-y-8">
                <div className="mx-auto max-w-4xl text-center">
                  <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100">{editorPage.title || 'Título da página'}</h1>
                </div>
                <CustomPageRenderer page={editorPage} />
              </div>
            </div>
          </SectionCard>

          <div className="flex justify-end">
            <Button type="button" variant="destructive" className="gap-2" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              Excluir Página
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomPages;
