import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Check,
  Edit,
  Plus,
  Printer,
  Search,
  Tag,
  Truck,
  Trash2,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { matchesSearchText } from '@/lib/searchText';

const PRODUCT_SELECTION_ACCENT_STORAGE_KEY = 'admin-products-selection-accent-color';
const DEFAULT_SELECTION_ACCENT_COLOR = '#6366F1';
const BRAND_IMAGE_DISPLAY_SIZE_STORAGE_KEY = 'admin-brand-image-display-size';
const DEFAULT_BRAND_IMAGE_DISPLAY_SIZE = 48;
const MIN_BRAND_IMAGE_DISPLAY_SIZE = 32;
const MAX_BRAND_IMAGE_DISPLAY_SIZE = 140;

const escapePrintHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const getPrintPreviewInteractionScript = () => `
  <script>
    (function() {
      let scale = 1;
      const minScale = 0.6;
      const maxScale = 2.5;
      const step = 0.1;
      let panX = 0;
      let panY = 0;
      let isPanning = false;
      let startX = 0;
      let startY = 0;
      let startPanX = 0;
      let startPanY = 0;

      const applyTransform = () => {
        const body = document.body;
        body.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + scale + ')';
        body.style.cursor = scale > 1 ? 'grab' : 'default';
      };

      document.addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        const rect = document.body.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const oldScale = scale;
        if (e.deltaY > 0) {
          scale = Math.max(minScale, +(scale - step).toFixed(2));
        } else {
          scale = Math.min(maxScale, +(scale + step).toFixed(2));
        }
        if (scale !== oldScale) {
          const scaleRatio = scale / oldScale;
          panX = panX + (1 - scaleRatio) * (x - panX);
          panY = panY + (1 - scaleRatio) * (y - panY);
        }
        applyTransform();
      }, { passive: false });

      document.addEventListener('mousedown', (e) => {
        if (scale <= 1) return;
        isPanning = true;
        startX = e.clientX;
        startY = e.clientY;
        startPanX = panX;
        startPanY = panY;
        document.body.style.cursor = 'grabbing';
        document.body.style.userSelect = 'none';
      });

      document.addEventListener('mousemove', (e) => {
        if (!isPanning) return;
        panX = startPanX + (e.clientX - startX);
        panY = startPanY + (e.clientY - startY);
        applyTransform();
      });

      const stopPan = () => {
        if (!isPanning) return;
        isPanning = false;
        document.body.style.userSelect = '';
        document.body.style.cursor = scale > 1 ? 'grab' : 'default';
      };

      document.addEventListener('mouseup', stopPan);
      document.addEventListener('mouseleave', stopPan);
    })();
  </script>
`;

const normalizeHexColor = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return DEFAULT_SELECTION_ACCENT_COLOR;
  const prefixed = raw.startsWith('#') ? raw : `#${raw}`;
  if (/^#([0-9a-fA-F]{3})$/.test(prefixed)) {
    const [, shortHex] = prefixed.match(/^#([0-9a-fA-F]{3})$/) || [];
    return `#${shortHex.split('').map((char) => `${char}${char}`).join('').toUpperCase()}`;
  }
  if (/^#([0-9a-fA-F]{6})$/.test(prefixed)) {
    return prefixed.toUpperCase();
  }
  return DEFAULT_SELECTION_ACCENT_COLOR;
};

const hexToRgb = (hexColor) => {
  const normalized = normalizeHexColor(hexColor).replace('#', '');
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16)
  };
};

const clampBrandImageDisplaySize = (value) => {
  const parsedValue = Number.parseInt(String(value || '').trim(), 10);
  if (!Number.isFinite(parsedValue)) return DEFAULT_BRAND_IMAGE_DISPLAY_SIZE;
  return Math.min(MAX_BRAND_IMAGE_DISPLAY_SIZE, Math.max(MIN_BRAND_IMAGE_DISPLAY_SIZE, parsedValue));
};

const colorWithAlpha = (hexColor, alpha) => {
  const { r, g, b } = hexToRgb(hexColor);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const slugify = (value) => (
  (value || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '') || 'marca'
);

const ENTITY_CONFIG = {
  supplier: {
    key: 'supplier',
    singular: 'Fornecedor',
    plural: 'Fornecedores',
    printTitle: 'FORNECEDORES',
    searchPlaceholder: 'Buscar fornecedor...',
    inputPlaceholder: 'Ex: Distribuidora Central',
    fetchUrl: '/api/products/suppliers/all',
    createUrl: '/api/products/suppliers',
    updateUrl: (id) => `/api/products/suppliers/${id}`,
    deleteUrl: (id) => `/api/products/suppliers/${id}`,
    Icon: Truck,
    supportsImage: false
  },
  brand: {
    key: 'brand',
    singular: 'Marca',
    plural: 'Marcas',
    printTitle: 'MASCAS',
    searchPlaceholder: 'Buscar marca...',
    inputPlaceholder: 'Ex: Mattel',
    fetchUrl: '/api/products/brands/all',
    createUrl: '/api/products/brands',
    updateUrl: (id) => `/api/products/brands/${id}`,
    deleteUrl: (id) => `/api/products/brands/${id}`,
    Icon: Tag,
    supportsImage: true
  }
};

const printHtmlThroughHiddenFrame = (html, toast) => {
  if (!html) return;

  const existingPrintFrame = document.getElementById('selection-print-frame');
  if (existingPrintFrame) {
    existingPrintFrame.remove();
  }

  const printFrame = document.createElement('iframe');
  printFrame.id = 'selection-print-frame';
  printFrame.setAttribute('aria-hidden', 'true');
  printFrame.style.position = 'fixed';
  printFrame.style.right = '0';
  printFrame.style.bottom = '0';
  printFrame.style.width = '0';
  printFrame.style.height = '0';
  printFrame.style.border = '0';
  printFrame.style.opacity = '0';
  printFrame.style.pointerEvents = 'none';
  document.body.appendChild(printFrame);

  const cleanupPrintFrame = () => {
    window.setTimeout(() => {
      printFrame.remove();
    }, 800);
  };

  const frameWindow = printFrame.contentWindow;
  const frameDocument = printFrame.contentDocument || frameWindow?.document;

  if (!frameWindow || !frameDocument) {
    cleanupPrintFrame();
    toast({
      title: 'Não foi possível preparar a impressão',
      description: 'O navegador não conseguiu montar a pré-visualização de impressão.',
      variant: 'destructive'
    });
    return;
  }

  frameDocument.open();
  frameDocument.write(html);
  frameDocument.close();

  let hasTriggeredPrint = false;
  let hasStartedPreparingPrint = false;

  const triggerPrint = () => {
    if (hasTriggeredPrint) return;
    hasTriggeredPrint = true;
    try {
      frameWindow.focus();
      frameWindow.print();
    } finally {
      cleanupPrintFrame();
    }
  };

  const waitForFrameImages = async () => {
    const frameImages = Array.from(frameDocument.images || []);
    if (frameImages.length === 0) return;

    await Promise.all(frameImages.map((image) => new Promise((resolve) => {
      if (image.complete) {
        resolve();
        return;
      }
      const finalize = () => {
        image.removeEventListener('load', finalize);
        image.removeEventListener('error', finalize);
        resolve();
      };
      image.addEventListener('load', finalize, { once: true });
      image.addEventListener('error', finalize, { once: true });
    })));
  };

  const prepareAndPrint = async () => {
    if (hasStartedPreparingPrint) return;
    hasStartedPreparingPrint = true;
    try {
      await Promise.race([
        waitForFrameImages(),
        new Promise((resolve) => window.setTimeout(resolve, 2000))
      ]);
    } finally {
      triggerPrint();
    }
  };

  frameWindow.onafterprint = cleanupPrintFrame;
  printFrame.onload = () => {
    window.setTimeout(() => {
      prepareAndPrint();
    }, 150);
  };
  window.setTimeout(() => {
    prepareAndPrint();
  }, 450);
};

const AdminEntityCatalogManager = ({ entity }) => {
  const config = ENTITY_CONFIG[entity] || ENTITY_CONFIG.supplier;
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [imageDraft, setImageDraft] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [printImageMode, setPrintImageMode] = useState('with');
  const [printLayoutMode, setPrintLayoutMode] = useState('list');
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printPreviewHtml, setPrintPreviewHtml] = useState('');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [selectionAccentColor] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_SELECTION_ACCENT_COLOR;
    return normalizeHexColor(window.localStorage.getItem(PRODUCT_SELECTION_ACCENT_STORAGE_KEY));
  });
  const [brandImageDisplaySize, setBrandImageDisplaySize] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_BRAND_IMAGE_DISPLAY_SIZE;
    return clampBrandImageDisplaySize(window.localStorage.getItem(BRAND_IMAGE_DISPLAY_SIZE_STORAGE_KEY));
  });
  const [brandImageDisplaySizeDraft, setBrandImageDisplaySizeDraft] = useState(() => String(brandImageDisplaySize));

  const filteredItems = useMemo(
    () => items.filter((item) => matchesSearchText(item.name, searchTerm)),
    [items, searchTerm]
  );

  const currentSelectedItem = useMemo(
    () => items.find((item) => String(item.id) === String(selectedId)) || null,
    [items, selectedId]
  );

  const selectionAccentStyles = useMemo(() => ({
    selectedSurface: {
      borderColor: colorWithAlpha(selectionAccentColor, 0.52),
      backgroundColor: colorWithAlpha(selectionAccentColor, 0.14)
    },
    selectedSurfaceStrong: {
      borderColor: colorWithAlpha(selectionAccentColor, 0.58),
      backgroundColor: colorWithAlpha(selectionAccentColor, 0.18)
    },
    softInput: {
      borderColor: colorWithAlpha(selectionAccentColor, 0.35),
      backgroundColor: colorWithAlpha(selectionAccentColor, 0.08)
    },
    accentText: {
      color: selectionAccentColor
    }
  }), [selectionAccentColor]);

  useEffect(() => {
    fetchItems();
  }, [config.fetchUrl]);

  const fetchItems = async () => {
    try {
      const response = await axios.get(config.fetchUrl);
      setItems(response.data || []);
      return response.data || [];
    } catch (error) {
      toast({
        title: 'Erro',
        description: `Falha ao carregar ${config.plural.toLowerCase()}.`,
        variant: 'destructive'
      });
      return [];
    }
  };

  const cancelForm = () => {
    setNameDraft('');
    setImageDraft('');
    setIsAdding(false);
    setIsEditing(false);
  };

  const handleStartAdd = () => {
    setNameDraft('');
    setImageDraft('');
    setIsAdding(true);
    setIsEditing(false);
  };

  const openEditModeForItem = (item) => {
    if (!item?.id) return;
    setSelectedId(String(item.id));
    setNameDraft(item.name || '');
    setImageDraft(config.supportsImage ? item.image_path || '' : '');
    setIsEditing(true);
    setIsAdding(false);
  };

  const handleStartEdit = () => {
    if (!selectedId) {
      toast({
        title: 'Atenção',
        description: `Selecione ${config.key === 'brand' ? 'uma marca' : 'um fornecedor'} para editar.`,
        variant: 'warning'
      });
      return;
    }

    openEditModeForItem(currentSelectedItem);
  };

  const handleSaveBrandImageDisplaySize = () => {
    const normalizedSize = clampBrandImageDisplaySize(brandImageDisplaySizeDraft);
    setBrandImageDisplaySize(normalizedSize);
    setBrandImageDisplaySizeDraft(String(normalizedSize));
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(BRAND_IMAGE_DISPLAY_SIZE_STORAGE_KEY, String(normalizedSize));
    }
    toast({
      title: 'Sucesso',
      description: 'Tamanho da imagem salvo.'
    });
  };

  const handleDelete = () => {
    if (!selectedId) {
      toast({
        title: 'Atenção',
        description: `Selecione ${config.key === 'brand' ? 'uma marca' : 'um fornecedor'} para excluir.`,
        variant: 'warning'
      });
      return;
    }

    setConfirmDeleteItem({
      id: selectedId,
      name: currentSelectedItem?.name || ''
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem?.id) return;

    try {
      await axios.delete(config.deleteUrl(confirmDeleteItem.id));
      await fetchItems();
      if (String(selectedId) === String(confirmDeleteItem.id)) {
        setSelectedId('');
      }
      toast({
        title: 'Sucesso',
        description: `${config.singular} ${config.key === 'brand' ? 'excluída' : 'excluído'}.`
      });
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || `Falha ao excluir ${config.singular.toLowerCase()}.`,
        variant: 'destructive'
      });
    } finally {
      setConfirmDeleteItem(null);
    }
  };

  const handleSave = async () => {
    if (!nameDraft.trim()) {
      toast({
        title: 'Atenção',
        description: `Informe o nome ${config.key === 'brand' ? 'da marca' : 'do fornecedor'}.`,
        variant: 'warning'
      });
      return;
    }

    const payload = config.supportsImage
      ? { name: nameDraft.trim(), image_path: imageDraft || null }
      : { name: nameDraft.trim() };

    try {
      if (isEditing && selectedId) {
        await axios.put(config.updateUrl(selectedId), payload);
        await fetchItems();
        toast({
          title: 'Sucesso',
          description: `${config.singular} ${config.key === 'brand' ? 'atualizada' : 'atualizado'}!`
        });
      } else {
        await axios.post(config.createUrl, payload);
        const updatedItems = await fetchItems();
        const created = updatedItems.find((item) => item.name.toLowerCase() === nameDraft.trim().toLowerCase());
        if (created) {
          setSelectedId(String(created.id));
        }
        toast({
          title: 'Sucesso',
          description: `${config.singular} ${config.key === 'brand' ? 'adicionada' : 'adicionado'}!`
        });
      }
      cancelForm();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || `Falha ao salvar ${config.singular.toLowerCase()}.`,
        variant: 'destructive'
      });
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const entitySlug = slugify(nameDraft || currentSelectedItem?.name || 'marca');
    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', 'brands');
    formUpload.append('product_slug', entitySlug);
    formUpload.append('product_name', nameDraft || currentSelectedItem?.name || 'marca');
    formUpload.append('variant', 'brand');

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (response.data.success) {
        setImageDraft(response.data.imageUrl || '');
        toast({
          title: 'Sucesso',
          description: 'Imagem da marca enviada e convertida para WebP!'
        });
      }
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Falha ao enviar a imagem da marca.',
        variant: 'destructive'
      });
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  };

  const buildSelectionPrintHtml = () => {
    const includeImage = printImageMode === 'with';
    const layoutMode = printLayoutMode === 'grid' ? 'grid' : 'list';
    const printableItems = filteredItems
      .map((item) => ({
        name: String(item.name || '').trim(),
        imageUrl: String(item.image_path || item.imagePath || '').trim()
      }))
      .filter((item) => item.name);

    if (printableItems.length === 0) {
      toast({
        title: `Nenhum ${config.singular.toLowerCase()} para imprimir`,
        description: `A lista visível de ${config.singular.toLowerCase()} está vazia.`,
        variant: 'destructive'
      });
      return '';
    }

    const safeFieldLabel = escapePrintHtml(config.printTitle);
    const safePrintableRows = printableItems.map((item, index) => {
      const resolvedImageUrl = item.imageUrl ? escapePrintHtml(resolveMediaUrl(item.imageUrl)) : '';
      const shouldRenderImage = includeImage && Boolean(resolvedImageUrl);
      const imageMarkup = shouldRenderImage
        ? `<div class="thumb"><img src="${resolvedImageUrl}" alt="${escapePrintHtml(item.name)}" /></div>`
        : '';

      if (layoutMode === 'grid') {
        return `
          <li class="grid-card ${shouldRenderImage ? 'has-image' : ''}">
            <span class="index">${index + 1}.</span>
            ${imageMarkup}
            <span class="text">${escapePrintHtml(item.name)}</span>
          </li>
        `;
      }

      return `<li class="${shouldRenderImage ? 'has-image' : ''}"><span class="index">${index + 1}.</span>${imageMarkup}<span class="text">${escapePrintHtml(item.name)}</span></li>`;
    }).join('');

    const printedAt = new Date().toLocaleString('pt-BR');
    return `
      <!doctype html>
      <html lang="pt-BR">
        <head>
          <meta charset="utf-8" />
          <title>Impressão - ${safeFieldLabel}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 18mm;
            }
            * {
              box-sizing: border-box;
            }
            html, body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              color: #111827;
              font-family: Arial, Helvetica, sans-serif;
            }
            .sheet {
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 24px;
            }
            .card {
              width: 100%;
              max-width: 900px;
              border: 3px solid #111827;
              border-radius: 24px;
              padding: 36px 42px;
            }
            .label {
              font-size: 26px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              margin-bottom: 18px;
            }
            .counter {
              margin-bottom: 24px;
              font-size: 20px;
              font-weight: 700;
              color: #374151;
            }
            .list {
              margin: 0;
              padding: 0;
              list-style: none;
              display: flex;
              flex-direction: column;
              gap: 14px;
            }
            .list.grid-layout {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
              gap: 16px;
            }
            .list li {
              display: grid;
              grid-template-columns: auto 1fr;
              gap: 14px;
              align-items: center;
              padding: 14px 16px;
              border: 2px solid #d1d5db;
              border-radius: 16px;
              page-break-inside: avoid;
            }
            .list li.has-image {
              grid-template-columns: auto 96px 1fr;
            }
            .list.grid-layout li,
            .list li.grid-card {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              text-align: center;
              gap: 12px;
              min-height: 220px;
              padding: 22px 18px;
            }
            .index {
              font-size: 24px;
              font-weight: 800;
              color: #4b5563;
              line-height: 1.2;
            }
            .list.grid-layout .index {
              font-size: 20px;
            }
            .thumb {
              width: 96px;
              height: 96px;
              display: flex;
              align-items: center;
              justify-content: center;
              overflow: hidden;
              border: 2px solid #d1d5db;
              border-radius: 16px;
              background: #ffffff;
              padding: 8px;
            }
            .list.grid-layout .thumb {
              width: 132px;
              height: 132px;
            }
            .thumb img {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
              display: block;
            }
            .text {
              font-size: 34px;
              line-height: 1.2;
              font-weight: 900;
              word-break: break-word;
            }
            .list.grid-layout .text {
              font-size: 28px;
              line-height: 1.15;
            }
            .meta {
              margin-top: 26px;
              font-size: 18px;
              color: #4b5563;
            }
            @media print {
              .sheet {
                padding: 0;
              }
              .card {
                box-shadow: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="card">
              <div class="label">${safeFieldLabel}</div>
              <div class="counter">${printableItems.length} item(ns)</div>
              <ol class="list ${layoutMode === 'grid' ? 'grid-layout' : ''}">${safePrintableRows}</ol>
              <div class="meta">${escapePrintHtml(printedAt)}</div>
            </div>
          </div>
          ${getPrintPreviewInteractionScript()}
        </body>
      </html>
    `;
  };

  const openPrintPreview = () => {
    const markup = buildSelectionPrintHtml();
    if (!markup) return;
    setPrintPreviewHtml(markup);
    setIsPrintPreviewOpen(true);
  };

  const handleConfirmPrint = () => {
    if (!printPreviewHtml) return;
    const htmlToPrint = printPreviewHtml;
    setIsPrintPreviewOpen(false);
    window.setTimeout(() => {
      printHtmlThroughHiddenFrame(htmlToPrint, toast);
    }, 60);
  };

  return (
    <div className="flex min-h-full flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100">{config.plural}</h1>
      </div>

      <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-4 flex flex-col gap-2 shrink-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <select
                className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
                value={printLayoutMode}
                onChange={(e) => setPrintLayoutMode(e.target.value)}
              >
                <option value="list">Em lista</option>
                <option value="grid">Em blocos</option>
              </select>
              <select
                className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
                value={printImageMode}
                onChange={(e) => setPrintImageMode(e.target.value)}
              >
                <option value="with">Com foto</option>
                <option value="without">Sem foto</option>
              </select>
              {config.supportsImage ? (
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={MIN_BRAND_IMAGE_DISPLAY_SIZE}
                    max={MAX_BRAND_IMAGE_DISPLAY_SIZE}
                    step="1"
                    inputMode="numeric"
                    value={brandImageDisplaySizeDraft}
                    onChange={(e) => setBrandImageDisplaySizeDraft(e.target.value)}
                    className="w-24 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                    placeholder="Img px"
                    title="Tamanho da imagem em pixels"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSaveBrandImageDisplaySize}
                    className="h-10 rounded-lg border-gray-200 px-3 text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-100 dark:hover:bg-gray-900"
                    title="Salvar tamanho da imagem"
                  >
                    Salvar img
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={openPrintPreview}
                title="Imprimir"
                disabled={isAdding || isEditing || filteredItems.length === 0}
                className="h-8 w-8 rounded-full border-violet-200 text-violet-600 hover:bg-violet-50 hover:text-violet-700 hover:border-violet-300 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <Printer className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handleStartAdd}
                title="Adicionar"
                disabled={isAdding || isEditing}
                className="h-8 w-8 rounded-full border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <Plus className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handleStartEdit}
                title="Editar"
                disabled={isAdding || isEditing || !selectedId}
                className="h-8 w-8 rounded-full border-sky-200 text-sky-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handleDelete}
                title="Excluir"
                disabled={isAdding || isEditing || !selectedId}
                className="h-8 w-8 rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {isAdding || isEditing ? (
            config.supportsImage ? (
              <div className="mb-4 space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSave();
                      }
                    }}
                    placeholder={config.inputPlaceholder}
                  />
                  <Button
                    type="button"
                    size="icon"
                    onClick={handleSave}
                    title="Salvar"
                    className="h-8 w-8 rounded-full bg-theme-primary text-white hover:bg-theme-primary/90 shadow-sm hover:shadow-md transition-all duration-300"
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={cancelForm}
                    title="Cancelar"
                    className="h-8 w-8 rounded-full border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 hover:border-gray-300 shadow-sm hover:shadow-md transition-all duration-300"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-indigo-200 bg-background px-3 py-2 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-900/20">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                      {uploadingImage ? 'Enviando imagem...' : 'Escolher Imagem da Marca'}
                    </label>
                    {imageDraft ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setImageDraft('')}
                        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                      >
                        Remover imagem
                      </Button>
                    ) : null}
                  </div>

                  <input
                    type="text"
                    className="w-full border rounded-lg p-2.5 text-sm text-gray-500 bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                    value={imageDraft}
                    onChange={(e) => setImageDraft(e.target.value)}
                    placeholder="URL da imagem da marca"
                  />

                  {imageDraft ? (
                    <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
                      <img
                        src={resolveMediaUrl(imageDraft)}
                        alt={nameDraft || 'Imagem da marca'}
                        className="h-24 w-full object-contain"
                        loading="lazy"
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  placeholder={config.inputPlaceholder}
                />
                <Button
                  type="button"
                  size="icon"
                  onClick={handleSave}
                  title="Salvar"
                  className="h-8 w-8 rounded-full bg-theme-primary text-white hover:bg-theme-primary/90 shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <Check className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={cancelForm}
                  title="Cancelar"
                  className="h-8 w-8 rounded-full border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 hover:border-gray-300 shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )
          ) : null}

          <div className="mb-3 relative shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder={config.searchPlaceholder}
              className="w-full pl-8 pr-9 py-1.5 text-sm border border-indigo-300 bg-indigo-50/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-theme-primary dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-gray-100"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={selectionAccentStyles.softInput}
            />
            {searchTerm ? (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-white/70 hover:text-gray-600 dark:hover:bg-gray-800/70 dark:hover:text-gray-200"
                aria-label={`Limpar ${config.searchPlaceholder.toLowerCase()}`}
                title="Limpar"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto pr-2">
            {filteredItems.map((item) => {
              const isSelected = String(selectedId) === String(item.id);
              if (config.supportsImage) {
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                    onClick={() => setSelectedId(String(item.id))}
                    onDoubleClick={() => openEditModeForItem(item)}
                    style={isSelected ? selectionAccentStyles.selectedSurface : undefined}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div
                        className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
                        style={{ width: brandImageDisplaySize, height: brandImageDisplaySize }}
                      >
                        {item.image_path ? (
                          <img
                            src={resolveMediaUrl(item.image_path)}
                            alt={item.name}
                            className="h-full w-full object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Sem img</span>
                        )}
                      </div>
                      <span className={`text-base font-medium truncate pr-2 ${isSelected ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                        {item.name}
                      </span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 shrink-0" style={selectionAccentStyles.accentText} />}
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                  onClick={() => setSelectedId(String(item.id))}
                  onDoubleClick={() => openEditModeForItem(item)}
                  style={isSelected ? selectionAccentStyles.selectedSurface : undefined}
                >
                  <span className={`text-sm font-medium truncate pr-2 ${isSelected ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                    {item.name}
                  </span>
                  {isSelected && <Check className="w-4 h-4 shrink-0" style={selectionAccentStyles.accentText} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 w-full h-full rounded-none shadow-2xl p-6 flex flex-col animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">
                  Prévia de impressão de {config.plural.toLowerCase()}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Confira os itens na tela abaixo. Use Ctrl + scroll para zoom e arraste para mover quando estiver ampliado.
                </p>
              </div>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                onClick={() => setIsPrintPreviewOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden bg-white dark:bg-gray-900 flex-1 min-h-0 mt-4">
              <iframe title={`Prévia de ${config.plural.toLowerCase()}`} srcDoc={printPreviewHtml} className="w-full h-full bg-white dark:bg-gray-900" />
            </div>

            <div className="flex gap-3 justify-end mt-4">
              <Button variant="outline" onClick={() => setIsPrintPreviewOpen(false)}>
                Cancelar
              </Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleConfirmPrint}>
                Imprimir
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">
                  Excluir {config.singular.toLowerCase()}?
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Esta ação não poderá ser desfeita.
                </p>
              </div>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                onClick={() => setConfirmDeleteItem(null)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl border border-red-100 dark:border-red-800">
              <p className="text-sm text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir {config.key === 'brand' ? 'a marca' : 'o fornecedor'} {confirmDeleteItem.name ? `"${confirmDeleteItem.name}"` : 'selecionado'}.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmDeleteItem(null)}>
                Cancelar
              </Button>
              <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={handleConfirmDelete}>
                Excluir
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminEntityCatalogManager;
