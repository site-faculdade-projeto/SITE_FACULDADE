import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { 
  Plus, Edit, Trash2, Search, Package, 
  ChevronLeft, ChevronRight, X, PlayCircle,
  LayoutGrid, Image, FileText, CheckCircle, Truck, Copy, RefreshCw, RotateCcw, Check, AlertTriangle, Layers, Printer, Columns, ChevronDown, FileImage, Video, Link as LinkIcon, Sparkles, Menu, ArrowUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import HorizontalDragScrollArea from '@/components/ui/horizontal-drag-scroll-area';
import MoneyInput from '@/components/ui/MoneyInput';
import WeightInput from '@/components/ui/WeightInput';
import DimensionInput from '@/components/ui/DimensionInput';
import { useToast } from '@/components/ui/use-toast';
import { useData } from '@/context/DataContext';
import { matchesSearchText, getSearchRelevanceScore } from '@/lib/searchText';
import { getPaletteCaseTheme, normalizePaletteCaseStyle } from '@/utils/paletteCaseTheme';
import { DEFAULT_PALETTE_LID_FONT_VALUE, getPaletteLidFontFamily, normalizePaletteLidFontValue, PALETTE_LID_FONT_OPTIONS } from '@/utils/paletteLidFonts';
import { getPaletteLidAutoFontSize } from '@/utils/paletteLidTextSizing';
import { VIRTUAL_TRY_ON_CALIBRATION_SECTIONS } from '@/utils/virtualTryOnCalibrationSections';

const clampPercentValue = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 100;
  return Math.max(0, Math.min(100, Math.round(numeric)));
};

const LIP_GLOSS_PLACEMENT_OPTIONS = [
  { value: 'upper', label: 'Superior' },
  { value: 'lower', label: 'Inferior' },
  { value: 'both', label: 'Os dois' }
];

const clampColorTextureOpacity = (value) => clampPercentValue(value);
const clampColorTextureIntensity = (value) => clampPercentValue(value);
const DEFAULT_PRODUCT_ORIGIN = 'loja_fisica';
const createProductContentSectionId = () => `section-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const createSavedKitId = () => `kit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const normalizeKitItemsSnapshot = (items) => (
  Array.isArray(items)
    ? items
      .map((item) => {
        const unitCostRaw = item?.supplier_price ?? item?.supplierPrice ?? item?.price ?? 0;
        const parsedUnitCost = Number.parseFloat(unitCostRaw);

        return {
          ...item,
          product_id: item?.product_id ?? item?.productId ?? null,
          name: String(item?.name || '').trim(),
          sku: String(item?.sku || '').trim(),
          quantity: Math.max(1, Number.parseInt(item?.quantity, 10) || 1),
          supplier_price: Number.isFinite(parsedUnitCost) ? parsedUnitCost : 0,
          image: typeof item?.image === 'string' ? item.image : ''
        };
      })
      .filter((item) => item.product_id && item.name)
    : []
);
const cloneKitItemsSnapshot = (items) => normalizeKitItemsSnapshot(items).map((item) => ({ ...item }));
const normalizeSavedKits = (savedKits) => (
  Array.isArray(savedKits)
    ? savedKits
      .map((kit, index) => {
        const normalizedName = String(kit?.name || '').trim();
        const normalizedItems = normalizeKitItemsSnapshot(kit?.items);
        const normalizedImage = String(kit?.image || kit?.image_path || '').trim();

        if (!normalizedName || normalizedItems.length === 0) {
          return null;
        }

        return {
          id: String(kit?.id || `kit-${index}-${Date.now().toString(36)}`),
          name: normalizedName,
          image: normalizedImage,
          items: normalizedItems,
          updated_at: kit?.updated_at || new Date().toISOString()
        };
      })
      .filter(Boolean)
    : []
);
const getProductKitImageSnapshot = (product) => {
  if (!product) return '';
  if (typeof product.image === 'string' && product.image.trim()) return product.image.trim();
  if (Array.isArray(product.images) && product.images.length > 0) {
    const firstImage = product.images[0];
    if (typeof firstImage === 'string' && firstImage.trim()) return firstImage.trim();
    if (typeof firstImage?.url === 'string' && firstImage.url.trim()) return firstImage.url.trim();
    if (typeof firstImage?.image_path === 'string' && firstImage.image_path.trim()) return firstImage.image_path.trim();
    if (typeof firstImage?.thumb === 'string' && firstImage.thumb.trim()) return firstImage.thumb.trim();
    if (typeof firstImage?.thumb_path === 'string' && firstImage.thumb_path.trim()) return firstImage.thumb_path.trim();
  }
  return '';
};
const getSavedKitDisplayImage = (savedKit) => {
  if (!savedKit) return '';
  if (typeof savedKit.image === 'string' && savedKit.image.trim()) return savedKit.image.trim();
  const firstItem = Array.isArray(savedKit.items) ? savedKit.items.find((item) => typeof item?.image === 'string' && item.image.trim()) : null;
  return firstItem?.image?.trim() || '';
};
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
const getDefaultProductContentSections = ({ showDescription = true, showDetails = true, showCopyImage = true } = {}) => ([
  {
    id: 'builtin-specs',
    type: 'specs',
    title: 'Especificações Técnicas',
    enabled: showDetails !== false,
    locked: false,
    sortOrder: 1,
    content: ''
  },
  {
    id: 'builtin-description',
    type: 'description',
    title: 'Descrição',
    enabled: showDescription !== false,
    locked: false,
    sortOrder: 2,
    content: ''
  },
  {
    id: 'builtin-copy-image',
    type: 'copy_image',
    title: 'Imagem Copy',
    enabled: showCopyImage !== false,
    locked: false,
    sortOrder: 3,
    content: ''
  }
]);
const normalizeProductContentSections = (sections, { showDescription = true, showDetails = true, showCopyImage = true } = {}) => {
  const defaults = getDefaultProductContentSections({ showDescription, showDetails, showCopyImage });
  const rawSections = Array.isArray(sections) ? sections.filter((section) => section && typeof section === 'object') : [];
  const parseSortOrder = (value, fallback) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : fallback;
  };
  const normalizeSection = (section, fallback, index) => ({
    id: String(section?.id || fallback.id || createProductContentSectionId()),
    type: fallback.type,
    title: section?.title !== undefined && section?.title !== null
      ? String(section.title)
      : String(fallback.title || ''),
    enabled: section?.enabled !== undefined ? !!section.enabled : fallback.enabled,
    locked: section?.locked !== undefined ? !!section.locked : Boolean(fallback.locked),
    sortOrder: parseSortOrder(section?.sortOrder, fallback.sortOrder ?? index + 1),
    content: fallback.type === 'custom_text' ? String(section?.content || '') : ''
  });
  const specsSection = normalizeSection(
    rawSections.find((section) => section.type === 'specs'),
    defaults[0],
    0
  );
  const descriptionSection = normalizeSection(
    rawSections.find((section) => section.type === 'description'),
    defaults[1],
    1
  );
  const copyImageSection = normalizeSection(
    rawSections.find((section) => section.type === 'copy_image'),
    defaults[2],
    2
  );
  const customSections = rawSections
    .filter((section) => section.type === 'custom_text')
    .map((section, index) => normalizeSection(section, {
      id: createProductContentSectionId(),
      type: 'custom_text',
      title: `Nova sessão ${index + 1}`,
      enabled: true,
      sortOrder: index + 4,
      content: ''
    }, index + 3));

  return [specsSection, descriptionSection, copyImageSection, ...customSections]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((section, index) => ({
      ...section,
      sortOrder: index + 1
    }));
};

const moveProductContentSectionToOrder = (sections, sectionId, targetOrder) => {
  const currentSections = Array.isArray(sections) ? [...sections] : [];
  const currentIndex = currentSections.findIndex((section) => section.id === sectionId);
  if (currentIndex === -1) return currentSections;

  const boundedTargetIndex = Math.max(0, Math.min(currentSections.length - 1, Number(targetOrder) - 1));
  const [movedSection] = currentSections.splice(currentIndex, 1);
  currentSections.splice(boundedTargetIndex, 0, movedSection);

  return currentSections.map((section, index) => ({
    ...section,
    sortOrder: index + 1
  }));
};

const getMeaningfulProductSpecs = (specs) => (
  Array.isArray(specs)
    ? specs.filter((spec) => String(spec?.label || '').trim() && String(spec?.value || '').trim())
    : []
);

const parsePositivePhysicalMeasure = (value) => {
  const numeric = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
};

const formatPhysicalMeasure = (value, suffix = '') => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '';
  const formatted = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(numeric);
  return suffix ? `${formatted} ${suffix}` : formatted;
};

const formatWeightInGramsLabel = (value) => {
  const numeric = Number(String(value ?? '').replace(',', '.'));
  if (!Number.isFinite(numeric) || numeric < 0) return '';
  return formatPhysicalMeasure(numeric * 1000, 'g');
};

const buildProductSpecsWithPhysicalData = (specs, {
  productWeight,
  productHeight,
  productWidth,
  productDepth
} = {}) => {
  const specsList = getMeaningfulProductSpecs(specs).map((spec) => ({ ...spec }));
  const labels = specsList.map((spec) => String(spec?.label || '').trim().toLowerCase());
  const hasWeight = labels.some((label) => label === 'peso' || label.includes('peso do produto'));
  const hasDimensions = labels.some((label) => label.includes('dimens'));
  const hasVolume = labels.some((label) => label.includes('volume'));
  const weight = parsePositivePhysicalMeasure(productWeight);
  const height = parsePositivePhysicalMeasure(productHeight);
  const width = parsePositivePhysicalMeasure(productWidth);
  const depth = parsePositivePhysicalMeasure(productDepth);
  const hasAllDimensions = [height, width, depth].every((value) => value !== null);

  if (weight !== null && !hasWeight) {
    specsList.push({
      label: 'Peso do Produto',
      value: `${formatPhysicalMeasure(weight)} kg`
    });
  }

  if (hasAllDimensions && !hasDimensions) {
    specsList.push({
      label: 'Dimensões do Produto (AxLxP)',
      value: `${formatPhysicalMeasure(height)} x ${formatPhysicalMeasure(width)} x ${formatPhysicalMeasure(depth)} cm`
    });
  }

  if (hasAllDimensions && !hasVolume) {
    specsList.push({
      label: 'Volume do Produto',
      value: `${formatPhysicalMeasure(height * width * depth)} cm³`
    });
  }

  return specsList;
};

const getRenderableProductContentSections = ({
  sections,
  description,
  specs,
  copyImagePath,
  showDescription = true,
  showDetails = true,
  showCopyImage = true
}) => {
  const normalizedSections = normalizeProductContentSections(sections, {
    showDescription,
    showDetails,
    showCopyImage
  });
  const safeDescription = String(description || '').trim();
  const meaningfulSpecs = getMeaningfulProductSpecs(specs);
  const safeCopyImagePath = String(copyImagePath || '').trim();

  return normalizedSections
    .map((section) => {
      if (section.type === 'specs') {
        return {
          ...section,
          previewType: 'specs',
          previewContent: meaningfulSpecs,
          hasRenderableContent: meaningfulSpecs.length > 0
        };
      }

      if (section.type === 'copy_image') {
        return {
          ...section,
          enabled: section.enabled && showCopyImage !== false,
          previewType: 'copy_image',
          previewContent: safeCopyImagePath,
          hasRenderableContent: Boolean(safeCopyImagePath)
        };
      }

      const textContent = section.type === 'description'
        ? safeDescription
        : String(section.content || '').trim();

      return {
        ...section,
        previewType: 'text',
        previewContent: textContent,
        hasRenderableContent: Boolean(textContent)
      };
    })
    .filter((section) => section.enabled && String(section.title || '').trim() && section.hasRenderableContent);
};

const createProductVideoId = () => `video-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeProductVideos = (videos) => (
  Array.isArray(videos)
    ? videos
      .map((video) => {
        if (typeof video === 'string') {
          return {
            id: createProductVideoId(),
            videoUrl: video,
            floatingPreviewEnabled: false,
            previewDurationSeconds: 5
          };
        }

        if (!video || typeof video !== 'object') {
          return {
            id: createProductVideoId(),
            videoUrl: '',
            floatingPreviewEnabled: false,
            previewDurationSeconds: 5
          };
        }

        return {
          id: String(video.id || createProductVideoId()),
          videoUrl: String(video.videoUrl || video.video_url || video.url || ''),
          floatingPreviewEnabled: Boolean(
            video.floatingPreviewEnabled
            ?? video.floating_preview_enabled
            ?? video.previewDetached
            ?? video.preview_detached
          ),
          previewDurationSeconds: Math.max(
            1,
            Math.min(
              30,
              Number(
                video.previewDurationSeconds
                ?? video.preview_duration_seconds
                ?? video.floatingPreviewDurationSeconds
                ?? video.floating_preview_duration_seconds
                ?? 5
              ) || 5
            )
          )
        };
      })
    : []
);

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((entry) => String(entry || '').trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((entry) => String(entry || '').trim())
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  return [];
};

const VerticalPercentSlider = ({ value = 100, onChange, label = 'Controlar valor percentual' }) => {
  const sliderRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const safeValue = clampPercentValue(value);
  const knobOffset = 4 + ((safeValue / 100) * (122 - 16));

  const updateFromClientY = (clientY) => {
    const element = sliderRef.current;
    if (!element || typeof onChange !== 'function') return;
    const rect = element.getBoundingClientRect();
    if (!rect.height) return;
    const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    onChange(clampPercentValue(ratio * 100));
  };

  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMouseMove = (event) => updateFromClientY(event.clientY);
    const handleTouchMove = (event) => {
      if (event.touches[0]) updateFromClientY(event.touches[0].clientY);
    };
    const handleStop = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleStop);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleStop);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleStop);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleStop);
    };
  }, [isDragging]);

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">{safeValue}%</span>
      <button
        ref={sliderRef}
        type="button"
        onMouseDown={(event) => {
          updateFromClientY(event.clientY);
          setIsDragging(true);
        }}
        onTouchStart={(event) => {
          if (event.touches[0]) updateFromClientY(event.touches[0].clientY);
          setIsDragging(true);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
            event.preventDefault();
            onChange(clampPercentValue(safeValue + 5));
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
            event.preventDefault();
            onChange(clampPercentValue(safeValue - 5));
          }
        }}
        className="relative h-[122px] w-6 rounded-full border border-gray-300 bg-gray-100 p-1 touch-none dark:border-gray-700 dark:bg-gray-900"
        aria-label={label}
      >
        <div className="absolute inset-x-2 top-1 bottom-1 rounded-full bg-gray-200 dark:bg-gray-800" />
        <div
          className="absolute left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-white text-[8px] font-bold text-gray-800 shadow dark:bg-gray-100"
          style={{ bottom: `${knobOffset}px` }}
        >
          {safeValue}
        </div>
      </button>
    </div>
  );
};

const getAdminRequestConfig = () => {
  if (typeof window === 'undefined') return {};
  const adminToken = window.sessionStorage.getItem('Artesão ConectadoAdminToken');
  return adminToken ? { headers: { Authorization: `Bearer ${adminToken}` } } : {};
};

const AdminProducts = () => {
  const { categories, settings, fetchProducts: refreshContextProducts } = useData();
  const [products, setProducts] = useState([]);
  const [shippingPackages, setShippingPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedShippingVariationId, setSelectedShippingVariationId] = useState('default');
  const [selectedShippingPackageIdState, setSelectedShippingPackageIdState] = useState('');
  const [previewVideoUrl, setPreviewVideoUrl] = useState(null);
  const [confirmDeleteVideoIndex, setConfirmDeleteVideoIndex] = useState(null);
  const [activeTab, setActiveTab] = useState('general');
  const [boxValue, setBoxValue] = useState('');
  const [boxQuantity, setBoxQuantity] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingProductType, setIsAddingProductType] = useState(false);
  const [newProductTypeName, setNewProductTypeName] = useState('');
  const [isAddingOrigin, setIsAddingOrigin] = useState(false);
  const [newOriginName, setNewOriginName] = useState('');
  const [isAddingFiscalClass, setIsAddingFiscalClass] = useState(false);
  const [newFiscalClassName, setNewFiscalClassName] = useState('');
  const [brands, setBrands] = useState([]);
  const [isAddingBrand, setIsAddingBrand] = useState(false);
  const [isEditingBrand, setIsEditingBrand] = useState(false);
  const [brandNameDraft, setBrandNameDraft] = useState('');
  const [brandImageDraft, setBrandImageDraft] = useState('');
  const [brandSearchTerm, setBrandSearchTerm] = useState('');
  const [suppliers, setSuppliers] = useState([]);
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  const [isEditingSupplier, setIsEditingSupplier] = useState(false);
  const [supplierNameDraft, setSupplierNameDraft] = useState('');
  const [supplierSearchTerm, setSupplierSearchTerm] = useState('');
  
  // Delete Confirmation States
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(false);
  const [confirmDeleteBrand, setConfirmDeleteBrand] = useState(null);
  const [confirmDeleteSupplier, setConfirmDeleteSupplier] = useState(null);
  const [confirmDeleteMeta, setConfirmDeleteMeta] = useState(null);
  const [confirmSkuGen, setConfirmSkuGen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [paletteLidOpen, setPaletteLidOpen] = useState(true);
  const [uploadingBrandImage, setUploadingBrandImage] = useState(false);
  const [creatingCopyFolders, setCreatingCopyFolders] = useState(false);
  const [backfillingColorSkus, setBackfillingColorSkus] = useState(false);
  const [colorSkuBackfillLimit, setColorSkuBackfillLimit] = useState('1000');
  const [colorSkuBackfillResult, setColorSkuBackfillResult] = useState(null);
  const [repairingAssetDependencies, setRepairingAssetDependencies] = useState(false);
  const [cleaningOrphanAssetReferences, setCleaningOrphanAssetReferences] = useState(false);
  const [showHiddenMaintenanceButtons, setShowHiddenMaintenanceButtons] = useState(false);
  const productsTitleClickTimesRef = useRef([]);
  
  const { toast } = useToast();
  const envApiBase = import.meta.env.VITE_API_URL;
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : 'http://localhost:5000';
  const apiBase = (envApiBase || browserFallbackApiBase).replace(/\/$/, '');

  const normalizeId = (value) => String(value || '').toLowerCase().trim();
  const hiddenIds = new Set((settings?.navHiddenIds || []).map(normalizeId));
  const visibleCategories = (categories || []).filter((category) => {
    const catSlug = normalizeId(category.slug);
    const catId = normalizeId(category.id);
    return !hiddenIds.has(catSlug) && !hiddenIds.has(catId);
  });

  const resolveImageUrl = (url) => {
    if (!url || typeof url !== 'string') return '';
    if (url.startsWith('data:')) return url;
    const normalizedUrl = url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):5000/, apiBase);
    if (normalizedUrl !== url) return normalizedUrl;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${apiBase}${url}`;
  };

  const slugify = (value) => {
    return (value || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'produto';
  };

  const getColorDisplayMode = (shape, svgPath) => {
    if (shape === 'svg' && svgPath) return 'svg';
    return shape === 'square' ? 'square' : 'round';
  };

  const getColorImageFitClass = (fitMode) => {
    return fitMode === 'contain' ? 'object-contain' : 'object-cover';
  };

  const getSvgMaskStyle = (svgPath) => {
    const resolvedPath = resolveImageUrl(svgPath);
    if (!resolvedPath) return null;

    return {
      WebkitMaskImage: `url("${resolvedPath}")`,
      maskImage: `url("${resolvedPath}")`,
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
      WebkitMaskPosition: 'center',
      maskPosition: 'center',
      WebkitMaskSize: 'contain',
      maskSize: 'contain'
    };
  };

  const createEditorId = () => `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const normalizeImages = (images) => {
    if (!Array.isArray(images)) return [];
    return images.map((img) => {
      if (typeof img === 'string') {
        return { url: img, thumb: '', alt: '', editorId: createEditorId() };
      }
      return {
        url: img.url || img.image_path || '',
        thumb: img.thumb || img.thumb_path || '',
        alt: img.alt || img.alt_text || '',
        editorId: img.editorId || createEditorId()
      };
    });
  };

  const sanitizeStockInput = (value) => {
    if (value === '' || value === null || value === undefined) return '';
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return '';
    return String(Math.max(0, Math.trunc(parsed)));
  };

  const normalizeSkuToken = (value) => {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const buildCompactColorSkuCode = (value) => {
    const parts = normalizeSkuToken(value)
      .split('-')
      .filter(Boolean)
      .slice(0, 2);

    if (parts.length === 0) return '';
    return parts.map((part) => part.slice(0, 3)).filter(Boolean).join('-');
  };

  const buildAutoColorSku = (productSku, colorName) => {
    const baseSku = normalizeSkuToken(productSku);
    const colorCode = buildCompactColorSkuCode(colorName);
    if (!baseSku || !colorCode) return '';
    return `${baseSku}-${colorCode}`;
  };

const PRODUCT_SELECTION_ACCENT_STORAGE_KEY = 'admin-products-selection-accent-color';
const DEFAULT_SELECTION_ACCENT_COLOR = '#6366F1';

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

const colorWithAlpha = (hexColor, alpha) => {
  const { r, g, b } = hexToRgb(hexColor);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

  const syncAutoColorSkus = (colors, productSku) => {
    let changed = false;
    const nextColors = (Array.isArray(colors) ? colors : []).map((color) => {
      if (color?.skuManuallyEdited) return color;
      const nextSku = buildAutoColorSku(productSku, color?.name);
      if ((color?.sku || '') === nextSku && color?.skuManuallyEdited === false) return color;
      changed = true;
      return {
        ...color,
        sku: nextSku,
        skuManuallyEdited: false
      };
    });

    return { changed, colors: nextColors };
  };

  const updateProductSku = (value) => {
    setFormData((prev) => {
      const nextSku = value;
      const syncedColors = syncAutoColorSkus(prev.colors, nextSku);
      return {
        ...prev,
        sku: nextSku,
        colors: syncedColors.changed ? syncedColors.colors : prev.colors
      };
    });
  };

  const hasMeaningfulColors = (colors) => (
    Array.isArray(colors) &&
    colors.some((color) => String(color?.name || '').trim())
  );

  const normalizeColors = (colors, images = [], displayDefaults = {}) => {
    if (!Array.isArray(colors)) return [];

    return colors.map((color) => {
      const explicitLinkedPath = color.linkedImagePath || color.linked_image_path || '';
      const fallbackLinkedPath = color.imagePath || color.image_path || color.thumbPath || color.thumb_path || '';
      const normalizedMediaImagePaths = normalizeStringArray(
        color.mediaImagePaths || color.media_image_paths || (explicitLinkedPath ? [explicitLinkedPath] : [])
      );
      const normalizedMediaVideoUrls = normalizeStringArray(
        color.mediaVideoUrls || color.media_video_urls
      );
      const matchedImage = images.find((image) =>
        [image.url, image.thumb].filter(Boolean).includes(explicitLinkedPath) ||
        [image.url, image.thumb].filter(Boolean).includes(fallbackLinkedPath) ||
        [image.url, image.thumb].filter(Boolean).includes(normalizedMediaImagePaths[0] || '')
      );

      return {
        ...color,
        stock: sanitizeStockInput(color.stock),
        lowStockAlertThreshold: sanitizeStockInput(color.lowStockAlertThreshold ?? color.low_stock_alert_threshold),
        sku: color.sku || '',
        skuManuallyEdited: Boolean(String(color.sku || '').trim()),
        blingProductId: color.blingProductId ? String(color.blingProductId) : (color.bling_product_id ? String(color.bling_product_id) : ''),
        olistProductId: color.olistProductId ? String(color.olistProductId) : (color.olist_product_id ? String(color.olist_product_id) : ''),
        displayShape: color.displayShape || color.display_shape || displayDefaults.displayShape || 'round',
        displaySvgPath: color.displaySvgPath || color.display_svg_path || displayDefaults.displaySvgPath || '',
        imageFit: color.imageFit || color.image_fit || displayDefaults.imageFit || 'cover',
        texturePreprocessEnabled: color.texturePreprocessEnabled !== undefined ? !!color.texturePreprocessEnabled : !!color.texture_preprocess_enabled,
        textureRemoveLightingEnabled: color.textureRemoveLightingEnabled !== undefined
          ? !!color.textureRemoveLightingEnabled
          : (color.texture_remove_lighting_enabled !== undefined ? !!color.texture_remove_lighting_enabled : !!color.texture_preprocess_enabled),
        textureUniformBrightnessEnabled: color.textureUniformBrightnessEnabled !== undefined
          ? !!color.textureUniformBrightnessEnabled
          : (color.texture_uniform_brightness_enabled !== undefined ? !!color.texture_uniform_brightness_enabled : !!color.texture_preprocess_enabled),
        textureOpacity: clampColorTextureOpacity(color.textureOpacity ?? color.texture_opacity ?? 100),
        textureIntensity: clampColorTextureIntensity(color.textureIntensity ?? color.texture_intensity ?? 100),
        mediaImagePaths: normalizedMediaImagePaths,
        media_image_paths: normalizedMediaImagePaths,
        mediaVideoUrls: normalizedMediaVideoUrls,
        media_video_urls: normalizedMediaVideoUrls,
        linkedImagePath: explicitLinkedPath || normalizedMediaImagePaths[0] || matchedImage?.url || matchedImage?.thumb || '',
        linkedImageEditorId: matchedImage?.editorId || null
      };
    });
  };

  const getDefaultProductDescriptionTextStyle = (overrides = {}) => ({
    fontFamily: '"DM Sans", sans-serif',
    fontSize: 18,
    color: '#4b5563',
    fontWeight: 400,
    italic: false,
    uppercase: false,
    ...overrides
  });

  const normalizeProductDescriptionTextStyle = (value, fallback) => {
    const base = fallback || getDefaultProductDescriptionTextStyle();
    if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
    return {
      ...base,
      fontFamily: value.fontFamily || base.fontFamily,
      fontSize: Math.max(10, Math.min(48, Number(value.fontSize) || base.fontSize)),
      color: value.color || base.color,
      fontWeight: Number(value.fontWeight) >= 700 ? 700 : 400,
      italic: Boolean(value.italic),
      uppercase: Boolean(value.uppercase)
    };
  };

  const getGlobalProductDescriptionTextStyle = () => normalizeProductDescriptionTextStyle(
    settings?.productCardStyle?.detailDescriptionText,
    getDefaultProductDescriptionTextStyle()
  );

  const syncColorsForImageChange = (previousImage, nextImage, colors = []) => {
    return colors.map((color) => {
      const currentMediaImagePaths = normalizeStringArray(color.mediaImagePaths || color.media_image_paths);
      const isLinkedColor =
        color.linkedImageEditorId === previousImage?.editorId ||
        [previousImage?.url, previousImage?.thumb].filter(Boolean).includes(color.linkedImagePath) ||
        currentMediaImagePaths.some((pathValue) =>
          [previousImage?.url, previousImage?.thumb].filter(Boolean).includes(pathValue)
        );

      const mirrorsImagePath =
        color.imagePath &&
        (color.imagePath === previousImage?.url || color.imagePath === previousImage?.thumb);
      const mirrorsThumbPath =
        color.thumbPath &&
        (color.thumbPath === previousImage?.thumb || color.thumbPath === previousImage?.url);
      const nextMediaImagePaths = currentMediaImagePaths.map((pathValue) => (
        [previousImage?.url, previousImage?.thumb].filter(Boolean).includes(pathValue)
          ? (nextImage?.url || nextImage?.thumb || pathValue)
          : pathValue
      ));
      const mediaAssignmentsChanged =
        nextMediaImagePaths.length !== currentMediaImagePaths.length
        || nextMediaImagePaths.some((pathValue, pathIndex) => pathValue !== currentMediaImagePaths[pathIndex]);
      const nextPrimaryImagePath = nextMediaImagePaths[0] || (isLinkedColor ? (nextImage?.url || nextImage?.thumb || '') : (color.linkedImagePath || ''));
      const primaryImagePointsToUpdatedImage = [nextImage?.url, nextImage?.thumb].filter(Boolean).includes(nextPrimaryImagePath);

      if (!isLinkedColor && !mirrorsImagePath && !mirrorsThumbPath && !mediaAssignmentsChanged) {
        return color;
      }

      return {
        ...color,
        mediaImagePaths: nextMediaImagePaths,
        media_image_paths: nextMediaImagePaths,
        linkedImagePath: nextPrimaryImagePath,
        linkedImageEditorId: nextPrimaryImagePath
          ? (primaryImagePointsToUpdatedImage ? (nextImage?.editorId || color.linkedImageEditorId || null) : (color.linkedImageEditorId || null))
          : null,
        imagePath: mirrorsImagePath ? (nextImage?.url || nextImage?.thumb || color.imagePath || '') : color.imagePath,
        thumbPath: mirrorsThumbPath ? (nextImage?.thumb || nextImage?.url || color.thumbPath || '') : color.thumbPath
      };
    });
  };
  const collectProductAssetPaths = (productData) => {
    const paths = new Set();
    const pushPath = (value) => {
      if (typeof value !== 'string') return;
      const trimmed = value.trim();
      if (!trimmed) return;
      paths.add(trimmed);
    };

    (productData?.images || []).forEach((image) => {
      if (typeof image === 'string') {
        pushPath(image);
        return;
      }
      pushPath(image?.url);
      pushPath(image?.image_path);
      pushPath(image?.thumb);
      pushPath(image?.thumb_path);
    });

    normalizeProductVideos(productData?.videos || []).forEach((video) => {
      pushPath(video?.videoUrl);
      pushPath(video?.video_url);
    });

    (productData?.colors || []).forEach((color) => {
      pushPath(color?.imagePath);
      pushPath(color?.image_path);
      pushPath(color?.linkedImagePath);
      pushPath(color?.linked_image_path);
      pushPath(color?.thumbPath);
      pushPath(color?.thumb_path);
      pushPath(color?.displaySvgPath);
      pushPath(color?.display_svg_path);
      normalizeStringArray(color?.mediaImagePaths || color?.media_image_paths).forEach(pushPath);
      normalizeStringArray(color?.mediaVideoUrls || color?.media_video_urls).forEach(pushPath);
    });

    pushPath(productData?.copy_image_path);
    pushPath(productData?.copyImagePath);
    pushPath(productData?.color_display_svg_path);
    pushPath(productData?.colorDisplaySvgPath);

    return Array.from(paths);
  };

  // Shipping Categories State
  const [shippingCategories, setShippingCategories] = useState([
    { id: 'normal', label: 'Normal' },
    { id: 'fragile', label: 'Frágil' },
    { id: 'bulky', label: 'Volumoso' },
    { id: 'dangerous', label: 'Perigoso' }
  ]);

  // Product Types State
  const [productTypes, setProductTypes] = useState([
    { id: 'standard', label: 'Produto Padrão' },
    { id: 'variable', label: 'Produto Variável' },
    { id: 'digital', label: 'Produto Digital' },
    { id: 'service', label: 'Serviço' }
  ]);

  // Origin State
  const [origins, setOrigins] = useState([
    { id: 'centro_sp', label: 'Centro de Distribuição SP' },
    { id: 'centro_rj', label: 'Centro de Distribuição RJ' },
    { id: 'loja_fisica', label: 'Loja Física' }
  ]);

  // Fiscal Class State
  const [fiscalClasses, setFiscalClasses] = useState([
    { id: 'normal', label: 'Normal' },
    { id: 'isento', label: 'Isento' },
    { id: 'substituicao', label: 'Substituição Tributária' }
  ]);

  // Form State
  const [expandedImageIndex, setExpandedImageIndex] = useState(null);
  const [expandedVideoIndex, setExpandedVideoIndex] = useState(null);
  const [expandedColorSections, setExpandedColorSections] = useState({});
  const [expandedPaletteSections, setExpandedPaletteSections] = useState({});
  const [isColorStockTableExpanded, setIsColorStockTableExpanded] = useState(false);
  const [isKitProductsExpanded, setIsKitProductsExpanded] = useState(false);
  const [isSupplierSectionExpanded, setIsSupplierSectionExpanded] = useState(false);
  const [isBrandSectionExpanded, setIsBrandSectionExpanded] = useState(false);
  const [expandedContentSectionEditors, setExpandedContentSectionEditors] = useState({});
  const [isSectionsSidebarCollapsed, setIsSectionsSidebarCollapsed] = useState(false);
  const [paletteCaseBaseHeight, setPaletteCaseBaseHeight] = useState(0);
  const [paletteLidTopOverflow, setPaletteLidTopOverflow] = useState(0);
  const [editingColorStockRow, setEditingColorStockRow] = useState(null);
  const [editingColorStockValue, setEditingColorStockValue] = useState('');
  const [editingColorLowStockRow, setEditingColorLowStockRow] = useState(null);
  const [editingColorLowStockValue, setEditingColorLowStockValue] = useState('');
  const [selectionAccentColor, setSelectionAccentColor] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_SELECTION_ACCENT_COLOR;
    return normalizeHexColor(window.localStorage.getItem(PRODUCT_SELECTION_ACCENT_STORAGE_KEY));
  });
  const [editableColorFields, setEditableColorFields] = useState({});
  const [editableProductFields, setEditableProductFields] = useState({});
  const [formData, setFormData] = useState({
    name: '',
    brand_id: '',
    supplier_id: '',
    price: '',
    promotional_price: '',
    category_id: '',
    stock: '',
    low_stock_alert_threshold: '',
    sku: '',
    description: '',
    description_style: null,
    images: [],
    videos: [],
    colors: [],
    card_color_swatch_size: 40,
    color_display_shape: 'round',
    color_display_svg_path: '',
    color_image_fit: 'cover',
    palette_name: '',
    palette_case_style: 'classic',
    palette_lid_text_size: '22',
    palette_lid_text_font: DEFAULT_PALETTE_LID_FONT_VALUE,
    palette_lid_text_color: '#8f9197',
    palette_lid_trim_enabled: false,
    palette_lid_trim_color: '#d28a6c',
    palette_lid_trim_width: 4,
    palette_colors_gap: 20,
    palette_padding: 24,
    show_palette_color_names: true,
    palette_preview_rows: 2,
    palette_preview_columns: 5,
    palette_colors: [],
    specs: [{ label: '', value: '' }],
    content_sections: getDefaultProductContentSections(),
    weight: '',
    width: '',
    height: '',
    depth: '',
    product_weight: '',
    product_width: '',
    product_height: '',
    product_depth: '',
    origin: DEFAULT_PRODUCT_ORIGIN,
    product_type: 'standard',
    shipping_category: 'normal',
    packaging_type: 'envelope',
    fiscal_class: 'normal',
    supplier_price: '',
    box_value: '',
    box_quantity: '',
    copy_image_path: '',
    show_description: true,
    show_details: true,
    show_copy_image: true,
        virtual_try_on_enabled: false,
        virtual_try_on_target: 'auto',
        virtual_try_on_custom_calibration: false,
        virtual_try_on_calibration: {},
        is_active: false,
        kit_items: [],
        saved_kits: []
  });

  const [kitSearchTerm, setKitSearchTerm] = useState('');
  const [kitSearchCategory, setKitSearchCategory] = useState('all');
  const [kitPresetName, setKitPresetName] = useState('');
  const [kitPresetImage, setKitPresetImage] = useState('');
  const [selectedSavedKitId, setSelectedSavedKitId] = useState('');
  const [confirmDeleteSavedKit, setConfirmDeleteSavedKit] = useState(null);

  const usesColorInventory = hasMeaningfulColors(formData.colors);
  const palettePreviewRows = Math.max(1, Math.min(6, Number(formData.palette_preview_rows) || 2));
  const palettePreviewColumns = Math.max(1, Math.min(6, Number(formData.palette_preview_columns) || 5));
  const paletteColorCount = (formData.palette_colors || []).length;
  const effectivePaletteColumns = paletteColorCount > 0
    ? Math.min(
      palettePreviewColumns,
      Math.max(1, Math.ceil(paletteColorCount / palettePreviewRows))
    )
    : palettePreviewColumns;
  const paletteCaseStyle = normalizePaletteCaseStyle(formData.palette_case_style);
  const paletteCaseTheme = getPaletteCaseTheme(paletteCaseStyle);
  const paletteLidLabel = String(formData.palette_name || '').trim() || String(settings?.siteName || '').trim() || 'PALETA';
  const paletteLidTextSizeClass = '';
    const paletteLidTextSizeInline = Number(formData.palette_lid_text_size || 22);

    const paletteLidTextFontFamily = getPaletteLidFontFamily(formData.palette_lid_text_font);

    const paletteLidTextColor = formData.palette_lid_text_color || '';
    const paletteLidTrimEnabled = formData.palette_lid_trim_enabled === true;
    const paletteLidTrimColor = formData.palette_lid_trim_color || '#d28a6c';
    const paletteLidTrimWidth = Math.max(1, Math.min(12, Number(formData.palette_lid_trim_width) || 4));
    const currentColorsGap = formData.palette_colors_gap !== undefined ? formData.palette_colors_gap : 20;
    const currentPalettePadding = formData.palette_padding !== undefined ? formData.palette_padding : 24;
  const productMapById = React.useMemo(
    () => new Map((products || []).map((product) => [String(product.id), product])),
    [products]
  );
  const syncKitItemsWithCurrentProducts = React.useCallback((items) => (
    normalizeKitItemsSnapshot(items).map((item) => {
      const currentProduct = productMapById.get(String(item.product_id));
      if (!currentProduct) return { ...item };

      const currentSupplierPriceRaw = currentProduct.supplierPrice ?? currentProduct.supplier_price ?? item.supplier_price ?? item.price ?? 0;
      const parsedCurrentSupplierPrice = Number.parseFloat(currentSupplierPriceRaw);

      return {
        ...item,
        name: String(currentProduct.name || item.name || '').trim(),
        sku: String(currentProduct.sku || item.sku || '').trim(),
        supplier_price: Number.isFinite(parsedCurrentSupplierPrice) ? parsedCurrentSupplierPrice : (item.supplier_price || 0),
        image: getProductKitImageSnapshot(currentProduct) || item.image || ''
      };
    }).filter((item) => item.product_id && item.name)
  ), [productMapById]);
  const syncSavedKitsWithCurrentProducts = React.useCallback((kits) => (
    normalizeSavedKits(kits).map((kit) => ({
      ...kit,
      items: syncKitItemsWithCurrentProducts(kit.items)
    })).filter((kit) => kit.items.length > 0)
  ), [syncKitItemsWithCurrentProducts]);
  const savedKits = React.useMemo(() => syncSavedKitsWithCurrentProducts(formData.saved_kits), [formData.saved_kits, syncSavedKitsWithCurrentProducts]);
  const selectedSavedKit = React.useMemo(
    () => savedKits.find((kit) => String(kit.id) === String(selectedSavedKitId)) || null,
    [savedKits, selectedSavedKitId]
  );
  const selectedSavedKitPreviewImage = React.useMemo(
    () => String(kitPresetImage || '').trim(),
    [kitPresetImage]
  );
  React.useEffect(() => {
    if (selectedSavedKitId && !savedKits.some((kit) => String(kit.id) === String(selectedSavedKitId))) {
      setSelectedSavedKitId('');
      setKitPresetImage('');
    }
  }, [savedKits, selectedSavedKitId]);

  const paletteCaseMaxWidth = Math.min(800, Math.max(320, (effectivePaletteColumns * 84) + (Math.max(0, effectivePaletteColumns - 1) * currentColorsGap) + (currentPalettePadding * 2)));
  const paletteLidResolvedTextSizeInline = getPaletteLidAutoFontSize({
    baseFontSize: paletteLidTextSizeInline,
    label: paletteLidLabel,
    containerWidth: paletteCaseMaxWidth
  });
  const paletteLidTrimOverflowAllowance = paletteLidTrimEnabled ? Math.max(8, paletteLidTrimWidth * 2) : 0;
  const paletteLidOpenAngleInRadians = (15 * Math.PI) / 180;
  const paletteLidOpenProjectedHeight = Math.ceil(paletteCaseBaseHeight * Math.cos(paletteLidOpenAngleInRadians));
  const paletteCaseTopPadding = Math.max(
    paletteLidTrimOverflowAllowance,
    Math.max(0, paletteLidTopOverflow - 2) + paletteLidTrimOverflowAllowance,
    paletteLidOpenProjectedHeight + paletteLidTrimOverflowAllowance - 2
  );
  const paletteCaseActionReserve = 10 + paletteLidTrimOverflowAllowance;
  const paletteCasePreviewMinHeight = Math.max(
    320,
    paletteCaseBaseHeight + paletteCaseTopPadding + paletteCaseActionReserve
  );
  const colorStockTableRows = (formData.colors || [])
    .filter((color) => String(color?.name || '').trim())
    .map((color, index) => ({
      id: color?.id || `draft-color-stock-${index}`,
      index,
      color,
      name: String(color?.name || '').trim(),
      stock: color?.stock === '' || color?.stock === null || color?.stock === undefined ? 0 : color.stock,
      lowStockAlertThreshold: color?.lowStockAlertThreshold === '' || color?.lowStockAlertThreshold === null || color?.lowStockAlertThreshold === undefined
        ? ''
        : color.lowStockAlertThreshold
    }));
  const currentSelectedSupplier = suppliers.find((supplier) => String(supplier.id) === String(formData.supplier_id));
  const currentSelectedBrand = brands.find((brand) => String(brand.id) === String(formData.brand_id));
  const filteredSuppliers = suppliers.filter((supplier) => matchesSearchText(supplier.name, supplierSearchTerm));
  const filteredBrands = brands.filter((brand) => matchesSearchText(brand.name, brandSearchTerm));
  const selectionAccentStyles = {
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
  };
  const buildSelectionPrintHtml = (fieldLabel, items, options = {}) => {
    const includeImage = options.includeImage !== false;
    const layoutMode = options.layoutMode === 'grid' ? 'grid' : 'list';
    const printableItems = Array.isArray(items)
      ? items
        .map((item) => {
          if (typeof item === 'string') {
            const name = String(item || '').trim();
            return name ? { name, imageUrl: '' } : null;
          }
          if (item && typeof item === 'object') {
            const name = String(item.name || item.label || '').trim();
            if (!name) return null;
            return {
              name,
              imageUrl: String(item.imageUrl || item.image_path || item.imagePath || '').trim()
            };
          }
          return null;
        })
        .filter(Boolean)
      : [];

    if (printableItems.length === 0) {
      toast({
        title: `Nenhum ${fieldLabel.toLowerCase()} para imprimir`,
        description: `A lista visível de ${fieldLabel.toLowerCase()} está vazia.`,
        variant: 'destructive'
      });
      return '';
    }

    const displayFieldLabel = fieldLabel === 'Marca'
      ? 'MASCAS'
      : fieldLabel === 'Fornecedor'
        ? 'FORNECEDORES'
        : fieldLabel;
    const safeFieldLabel = escapePrintHtml(displayFieldLabel);
    const safePrintableRows = printableItems
      .map((item, index) => {
        const resolvedImageUrl = item.imageUrl ? escapePrintHtml(resolveImageUrl(item.imageUrl)) : '';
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
      })
      .join('');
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

  const printHtmlThroughHiddenFrame = (html) => {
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
  const openSelectionPrintPreview = (fieldLabel, items) => {
    const printMarkup = buildSelectionPrintHtml(fieldLabel, items, {
      includeImage: printImageMode === 'with',
      layoutMode: printLayoutMode
    });
    if (!printMarkup) return;
    setPrintPreviewTitle(`Prévia de impressão de ${fieldLabel.toLowerCase()}`);
    setPrintPreviewDescription('Confira os itens na tela abaixo. Use Ctrl + scroll para zoom e arraste para mover quando estiver ampliado.');
    setPrintPreviewHtml(printMarkup);
    setIsPrintPreviewOpen(true);
  };
  const handlePrintSelectedSupplier = () => {
    openSelectionPrintPreview('Fornecedor', filteredSuppliers);
  };
  const handlePrintSelectedBrand = () => {
    openSelectionPrintPreview('Marca', filteredBrands.map((brand) => ({
      name: brand.name,
      imageUrl: brand.image_path || brand.imagePath || ''
    })));
  };
  const [cardColorSwatchSizeDraft, setCardColorSwatchSizeDraft] = useState('40');
  const [productDescriptionFontSizeDraft, setProductDescriptionFontSizeDraft] = useState('18');
  const [contentSectionsPreviewOpenId, setContentSectionsPreviewOpenId] = useState(null);
  const [duplicateSourceProductId, setDuplicateSourceProductId] = useState(null);
  const [duplicateAssetPaths, setDuplicateAssetPaths] = useState([]);

  // Track initial form state for unsaved changes detection
  const [initialFormData, setInitialFormData] = useState({});
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const [showEditorScrollTop, setShowEditorScrollTop] = useState(false);
  const [confirmDeleteImageIndex, setConfirmDeleteImageIndex] = useState(null);

  // New features
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedBrandPreview, setSelectedBrandPreview] = useState(null);
  const [isBulkCategoryModalOpen, setIsBulkCategoryModalOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [isBulkVirtualTryOnModalOpen, setIsBulkVirtualTryOnModalOpen] = useState(false);
  const [bulkVirtualTryOnEnabled, setBulkVirtualTryOnEnabled] = useState(true);
  const [printImageMode, setPrintImageMode] = useState('with');
  const [printLayoutMode, setPrintLayoutMode] = useState('list');
  const [printGridColumns, setPrintGridColumns] = useState(4);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printPreviewHtml, setPrintPreviewHtml] = useState('');
  const [printPreviewTitle, setPrintPreviewTitle] = useState('Prévia de impressão');
  const [printPreviewDescription, setPrintPreviewDescription] = useState('Use Ctrl + scroll para zoom e arraste para mover quando estiver ampliado.');
  const clampCardColorSwatchSize = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 40;
    return Math.max(18, Math.min(60, Math.round(numeric)));
  };

  useEffect(() => {
    setCardColorSwatchSizeDraft(String(clampCardColorSwatchSize(formData.card_color_swatch_size)));
  }, [formData.card_color_swatch_size]);

  useEffect(() => {
    if (!isModalOpen) {
      setShowEditorScrollTop(false);
    }
  }, [isModalOpen]);

  useEffect(() => {
    const baseNode = paletteCaseBaseRef.current;
    if (!baseNode) return undefined;

    const updatePaletteCaseBaseHeight = () => {
      const nextHeight = Math.round(baseNode.getBoundingClientRect().height);
      setPaletteCaseBaseHeight((currentHeight) => (currentHeight === nextHeight ? currentHeight : nextHeight));
    };

    updatePaletteCaseBaseHeight();

    if (typeof ResizeObserver === 'undefined') {
      const frameId = window.requestAnimationFrame(updatePaletteCaseBaseHeight);
      return () => window.cancelAnimationFrame(frameId);
    }

    const resizeObserver = new ResizeObserver(updatePaletteCaseBaseHeight);
    resizeObserver.observe(baseNode);

    return () => {
      resizeObserver.disconnect();
    };
  }, [paletteColorCount, effectivePaletteColumns, formData.show_palette_color_names]);

  useEffect(() => {
    const sceneNode = paletteCaseSceneRef.current;
    const lidNode = paletteCaseLidRef.current;
    if (!sceneNode || !lidNode) return undefined;

    let frameId = null;
    let timeoutId = null;
    const animationDurationMs = 820;
    const visualTopInset = 24;

    const measureOverflow = () => {
      const sceneRect = sceneNode.getBoundingClientRect();
      const lidRect = lidNode.getBoundingClientRect();
      const nextOverflow = Math.max(0, Math.ceil(sceneRect.top - lidRect.top) - visualTopInset);
      setPaletteLidTopOverflow((currentOverflow) => (currentOverflow === nextOverflow ? currentOverflow : nextOverflow));
    };

    const startMeasurementWindow = () => {
      const startedAt = performance.now();

      const measureFrame = () => {
        measureOverflow();
        if (performance.now() - startedAt < animationDurationMs) {
          frameId = window.requestAnimationFrame(measureFrame);
        }
      };

      frameId = window.requestAnimationFrame(measureFrame);
    };

    measureOverflow();
    startMeasurementWindow();

    const handleTransitionLifecycle = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      startMeasurementWindow();
    };

    lidNode.addEventListener('transitionrun', handleTransitionLifecycle);
    lidNode.addEventListener('transitionend', measureOverflow);

    timeoutId = window.setTimeout(measureOverflow, animationDurationMs + 80);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
      lidNode.removeEventListener('transitionrun', handleTransitionLifecycle);
      lidNode.removeEventListener('transitionend', measureOverflow);
    };
  }, [paletteLidOpen, paletteCaseBaseHeight, paletteColorCount, effectivePaletteColumns, paletteLidTrimOverflowAllowance, currentPalettePadding, currentColorsGap, formData.show_palette_color_names]);

  const commitCardColorSwatchSizeDraft = () => {
    const nextValue = clampCardColorSwatchSize(cardColorSwatchSizeDraft);
    setFormData((prev) => ({ ...prev, card_color_swatch_size: nextValue }));
    setCardColorSwatchSizeDraft(String(nextValue));
  };
  const hasIndividualDescriptionStyle = Boolean(
    formData.description_style &&
    typeof formData.description_style === 'object' &&
    !Array.isArray(formData.description_style)
  );
  const productDescriptionTextStyle = normalizeProductDescriptionTextStyle(
    formData.description_style,
    getGlobalProductDescriptionTextStyle()
  );
  const productDescriptionPreviewStyle = {
    fontFamily: productDescriptionTextStyle.fontFamily,
    fontSize: `${productDescriptionTextStyle.fontSize}px`,
    color: productDescriptionTextStyle.color,
    fontWeight: productDescriptionTextStyle.fontWeight,
    fontStyle: productDescriptionTextStyle.italic ? 'italic' : 'normal',
    lineHeight: 1.8,
    whiteSpace: 'pre-wrap'
  };
  const productDescriptionPreviewClass = productDescriptionTextStyle.uppercase ? 'uppercase' : '';
  const editableContentSections = React.useMemo(() => normalizeProductContentSections(formData.content_sections, {
    showDescription: formData.show_description,
    showDetails: formData.show_details,
    showCopyImage: formData.show_copy_image
  }), [
    formData.content_sections,
    formData.show_description,
    formData.show_details,
    formData.show_copy_image
  ]);
  const previewContentSections = React.useMemo(() => getRenderableProductContentSections({
    sections: formData.content_sections,
    description: formData.description,
    specs: buildProductSpecsWithPhysicalData(formData.specs, {
      productWeight: formData.product_weight,
      productHeight: formData.product_height,
      productWidth: formData.product_width,
      productDepth: formData.product_depth
    }),
    copyImagePath: formData.copy_image_path,
    showDescription: formData.show_description,
    showDetails: formData.show_details,
    showCopyImage: formData.show_copy_image
  }), [
    formData.content_sections,
    formData.description,
    formData.specs,
    formData.product_weight,
    formData.product_height,
    formData.product_width,
    formData.product_depth,
    formData.copy_image_path,
    formData.show_description,
    formData.show_details,
    formData.show_copy_image
  ]);
  const productDimensionVolumeLabel = React.useMemo(() => {
    const selectedVariation = (formData.colors || []).find(
      (color) => (color.editorId || color.id || color.name) === selectedShippingVariationId
    );
    const source = selectedVariation && selectedShippingVariationId !== 'default'
      ? {
          product_height: selectedVariation.product_height,
          product_width: selectedVariation.product_width,
          product_depth: selectedVariation.product_depth
        }
      : formData;
    const height = parsePositivePhysicalMeasure(source.product_height);
    const width = parsePositivePhysicalMeasure(source.product_width);
    const depth = parsePositivePhysicalMeasure(source.product_depth);
    if (![height, width, depth].every((value) => value !== null)) {
      return 'Preencha altura, largura e profundidade para calcular automaticamente.';
    }
    return `${formatPhysicalMeasure(height * width * depth)} cm³`;
  }, [formData, selectedShippingVariationId]);

  useEffect(() => {
    setProductDescriptionFontSizeDraft(String(productDescriptionTextStyle.fontSize));
  }, [productDescriptionTextStyle.fontSize]);

  useEffect(() => {
    if (previewContentSections.length === 0) {
      setContentSectionsPreviewOpenId(null);
      return;
    }

    setContentSectionsPreviewOpenId((current) => (
      previewContentSections.some((section) => section.id === current)
        ? current
        : null
    ));
  }, [previewContentSections]);

  const updateProductDescriptionStyle = (updates) => {
    setFormData((prev) => {
      const nextBase = normalizeProductDescriptionTextStyle(
        prev.description_style,
        getGlobalProductDescriptionTextStyle()
      );
      return {
        ...prev,
        description_style: normalizeProductDescriptionTextStyle(
          { ...nextBase, ...updates },
          getGlobalProductDescriptionTextStyle()
        )
      };
    });
  };

  const commitProductDescriptionFontSizeDraft = () => {
    const numeric = Number(productDescriptionFontSizeDraft);
    const nextValue = Number.isFinite(numeric)
      ? Math.max(10, Math.min(48, Math.round(numeric)))
      : productDescriptionTextStyle.fontSize;
    setProductDescriptionFontSizeDraft(String(nextValue));
    if (nextValue !== productDescriptionTextStyle.fontSize || hasIndividualDescriptionStyle) {
      updateProductDescriptionStyle({ fontSize: nextValue });
    }
  };

  const resetProductDescriptionStyleToGlobal = () => {
    setFormData((prev) => ({ ...prev, description_style: null }));
  };
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [shouldRefreshTableOnClose, setShouldRefreshTableOnClose] = useState(false);

  // Column Visibility State
  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    categoryName: true,
    brandName: true,
    supplierName: true,
    boxValue: true,
    boxQuantity: true,
    supplierPrice: true,
    price: true,
    promotionalPrice: true,
    stock: true
  });
  const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
  const columnDropdownRef = useRef(null);
  const editorMainRef = useRef(null);
  const paletteCaseBaseRef = useRef(null);
  const paletteCaseSceneRef = useRef(null);
  const paletteCaseLidRef = useRef(null);

  useEffect(() => {
    // Load preferences
    const loadPreferences = async () => {
      try {
        const response = await axios.get('/api/admin/preferences');
        if (response.data?.success && response.data.preferences?.productsVisibleColumns) {
          setVisibleColumns(prev => ({
            ...prev,
            ...response.data.preferences.productsVisibleColumns
          }));
        }
      } catch (error) {
        console.error('Erro ao carregar preferências', error);
      }
    };
    loadPreferences();
  }, []);

  const handleColumnVisibilityChange = async (colId, checked) => {
    const updated = { ...visibleColumns, [colId]: checked };
    setVisibleColumns(updated);
    
    try {
      await axios.put('/api/admin/preferences', {
        preferences: {
          productsVisibleColumns: updated
        }
      });
    } catch (error) {
      console.error('Erro ao salvar preferências', error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (columnDropdownRef.current && !columnDropdownRef.current.contains(event.target)) {
        setIsColumnDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Sync with URL params
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
  }, [searchParams]);

  // Update URL when category changes
  const handleCategoryFilterChange = (slug) => {
    setSelectedCategory(slug);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams);
  };

  // Bulk Selection Helpers
  const toggleSelectAll = () => {
    if (selectedProducts.length === filteredProducts.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(filteredProducts.map(p => p.id));
    }
  };

  const toggleSelectProduct = (id) => {
    if (selectedProducts.includes(id)) {
      setSelectedProducts(selectedProducts.filter(pId => pId !== id));
    } else {
      setSelectedProducts([...selectedProducts, id]);
    }
  };
  const handleBulkCategoryUpdate = async () => {
    if (!bulkCategoryId) {
      toast({ title: "Erro", description: "Selecione uma categoria.", variant: "destructive" });
      return;
    }

    try {
      await axios.put('/api/products/bulk/category', {
        productIds: selectedProducts,
        categoryId: parseInt(bulkCategoryId)
      });

      toast({ title: "Sucesso", description: `${selectedProducts.length} produtos atualizados!` });
      setIsBulkCategoryModalOpen(false);
      setSelectedProducts([]);
      setBulkCategoryId('');
      await refreshAllProducts();
    } catch (error) {
      console.error(error);
      toast({ title: "Erro", description: "Falha ao atualizar produtos em massa.", variant: "destructive" });
    }
  };

  const handleBulkVirtualTryOnUpdate = async () => {
    try {
      await axios.put('/api/products/bulk/virtual-try-on', {
        productIds: selectedProducts,
        virtualTryOnEnabled: bulkVirtualTryOnEnabled
      });

      toast({
        title: "Sucesso",
        description: `Provador virtual atualizado em ${selectedProducts.length} produtos!`
      });
      setIsBulkVirtualTryOnModalOpen(false);
      setSelectedProducts([]);
      await refreshAllProducts();
    } catch (error) {
      console.error(error);
      toast({
        title: "Erro",
        description: "Falha ao atualizar o provador virtual em massa.",
        variant: "destructive"
      });
    }
  };

  // Helper to check for unsaved changes
  const hasUnsavedChanges = () => {
    return JSON.stringify(formData) !== JSON.stringify(initialFormData);
  };

  const closeProductModal = async ({ refreshTable = false } = {}) => {
    if (refreshTable) {
      await refreshAllProducts();
    }
    setShowCloseConfirmation(false);
    setIsModalOpen(false);
    setEditingProduct(null);
    setShouldRefreshTableOnClose(false);
    setDuplicateSourceProductId(null);
    setDuplicateAssetPaths([]);
    setExpandedImageIndex(null);
    setExpandedColorSections({});
    setExpandedPaletteSections({});
    setExpandedContentSectionEditors({});
    setIsColorStockTableExpanded(false);
    setIsKitProductsExpanded(false);
    setIsSupplierSectionExpanded(false);
    setIsBrandSectionExpanded(false);
    setIsSectionsSidebarCollapsed(false);
    setEditingColorStockRow(null);
    setEditingColorStockValue('');
    setEditingColorLowStockRow(null);
    setEditingColorLowStockValue('');
    setEditableColorFields({});
    setEditableProductFields({});
    setSelectedShippingVariationId('default');
    setKitPresetName('');
    setKitPresetImage('');
    setSelectedSavedKitId('');
  };

  const handleCloseModal = async () => {
    if (hasUnsavedChanges()) {
      setShowCloseConfirmation(true);
    } else {
      await closeProductModal({ refreshTable: shouldRefreshTableOnClose });
    }
  };

  const handleNewProduct = () => {
      setEditingProduct(null);
      setDuplicateSourceProductId(null);
      setDuplicateAssetPaths([]);
      setBoxValue('');
      setBoxQuantity('');
      setSelectedShippingVariationId('default');
    const emptyData = {
      name: '', brand_id: '', supplier_id: '', price: '', promotional_price: '', category_id: '', 
        stock: '', low_stock_alert_threshold: '', sku: '', observations: '', description: '', description_style: null, images: [], videos: [], colors: [], specs: [{ label: '', value: '' }], content_sections: getDefaultProductContentSections(),
        weight: '', width: '', height: '', depth: '', origin: DEFAULT_PRODUCT_ORIGIN, product_type: 'standard', shipping_category: 'normal', packaging_type: 'envelope', fiscal_class: 'normal',
        supplier_price: '',
        box_value: '',
        box_quantity: '',
      color_display_shape: 'round',
      color_display_svg_path: '',
      color_image_fit: 'cover',
      card_color_swatch_size: 40,
      palette_name: '',
      palette_case_style: 'classic',
      palette_lid_text_size: '22',
      palette_lid_text_font: DEFAULT_PALETTE_LID_FONT_VALUE,
      palette_lid_text_color: '#8f9197',
      palette_lid_trim_enabled: false,
      palette_lid_trim_color: '#d28a6c',
      palette_lid_trim_width: 4,
      palette_colors_gap: 20,
      palette_padding: 24,
      palette_preview_rows: 2,
      palette_preview_columns: 5,
      copy_image_path: '',
      show_description: true,
      show_details: true,
      show_copy_image: true,
      show_palette_color_names: true,
      palette_colors: [],
        virtual_try_on_enabled: false,
        virtual_try_on_target: 'auto',
        is_active: false,
        kit_items: [],
        saved_kits: []
      };
    setFormData(emptyData);
    setInitialFormData(emptyData);
    setKitPresetName('');
    setKitPresetImage('');
    setSelectedSavedKitId('');
    setExpandedImageIndex(null);
    setExpandedColorSections({});
    setExpandedPaletteSections({});
    setIsColorStockTableExpanded(false);
    setIsKitProductsExpanded(false);
    setIsSupplierSectionExpanded(false);
    setIsBrandSectionExpanded(false);
    setIsSectionsSidebarCollapsed(false);
    setEditingColorStockRow(null);
    setEditingColorStockValue('');
    setEditingColorLowStockRow(null);
    setEditingColorLowStockValue('');
    setEditableColorFields({});
    setEditableProductFields({});
    setActiveTab('general');
    setShouldRefreshTableOnClose(false);
    setIsModalOpen(true);
  };


  useEffect(() => {
    fetchProducts();
    fetchShippingPackages();
    fetchBrands();
    fetchSuppliers();
    if (typeof fetchCategories === 'function') {
      fetchCategories();
    }
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/api/products?show_all=true', getAdminRequestConfig());
      setProducts(response.data);
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar produtos.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchShippingPackages = async () => {
    try {
      const response = await axios.get('/api/shipping/packages', getAdminRequestConfig());
      setShippingPackages(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar embalagens cadastradas.", variant: "destructive" });
      setShippingPackages([]);
    }
  };

  const refreshAllProducts = async () => {
    await Promise.allSettled([
      fetchProducts(),
      typeof refreshContextProducts === 'function' ? refreshContextProducts() : Promise.resolve()
    ]);
  };

  const fetchBrands = async () => {
    try {
      const response = await axios.get('/api/products/brands/all');
      setBrands(response.data);
      return response.data;
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar marcas.", variant: "destructive" });
      return [];
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get('/api/products/suppliers/all');
      setSuppliers(response.data);
      return response.data;
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao carregar fornecedores.", variant: "destructive" });
      return [];
    }
  };

  const hasVariations = formData.colors && formData.colors.length > 0;
  const isEditingVariationShipping = selectedShippingVariationId !== 'default' && hasVariations;
  const currentVariationIndex = isEditingVariationShipping 
    ? formData.colors.findIndex(c => (c.editorId || c.id || c.name) === selectedShippingVariationId) 
    : -1;
  const currentVariation = currentVariationIndex >= 0 ? formData.colors[currentVariationIndex] : null;

  const currentShippingData = isEditingVariationShipping && currentVariation ? {
    ...formData,
    packaging_type: currentVariation.packaging_type !== undefined ? currentVariation.packaging_type : formData.packaging_type,
    weight: currentVariation.weight !== undefined ? currentVariation.weight : '',
    width: currentVariation.width !== undefined ? currentVariation.width : '',
    height: currentVariation.height !== undefined ? currentVariation.height : '',
    depth: currentVariation.depth !== undefined ? currentVariation.depth : '',
    product_weight: currentVariation.product_weight !== undefined ? currentVariation.product_weight : ''
  } : formData;

  const currentProductDimensionsData = isEditingVariationShipping && currentVariation ? {
    ...formData,
    product_weight: currentVariation.product_weight !== undefined ? currentVariation.product_weight : formData.product_weight,
    product_width: currentVariation.product_width !== undefined ? currentVariation.product_width : formData.product_width,
    product_height: currentVariation.product_height !== undefined ? currentVariation.product_height : formData.product_height,
    product_depth: currentVariation.product_depth !== undefined ? currentVariation.product_depth : formData.product_depth
  } : formData;
  const packageWeightInGramsLabel = formatWeightInGramsLabel(currentShippingData.weight);
  const productWeightInGramsLabel = formatWeightInGramsLabel(currentProductDimensionsData.product_weight);

  const handleShippingFieldChange = (field, value) => {
    if (isEditingVariationShipping && currentVariationIndex >= 0) {
      const newColors = [...formData.colors];
      newColors[currentVariationIndex] = {
        ...newColors[currentVariationIndex],
        [field]: value
      };
      setFormData({ ...formData, colors: newColors });
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const handleProductDimensionFieldChange = (field, value) => {
    if (isEditingVariationShipping && currentVariationIndex >= 0) {
      const newColors = [...formData.colors];
      newColors[currentVariationIndex] = {
        ...newColors[currentVariationIndex],
        [field]: value
      };
      setFormData({ ...formData, colors: newColors });
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const normalizeShippingPackageType = (typeStr) => String(typeStr || '').trim().toLowerCase();
  const isEnvelopeShippingPackageType = (typeStr) => normalizeShippingPackageType(typeStr) === 'envelope';

  const findMatchingShippingPackage = (packages, data) => {
    return packages.find(pkg => {
      const typeMatches = !pkg.type || !data.packaging_type || normalizeShippingPackageType(pkg.type) === normalizeShippingPackageType(data.packaging_type);
      const isEnvelope = isEnvelopeShippingPackageType(pkg.type);
      
      const compareDims = (a, b) => {
        if (a === undefined || a === null || a === '') return true; // If package doesn't specify, it matches
        if (b === undefined || b === null || b === '') return false; // If package specifies but data doesn't, no match
        return Math.abs(Number(a) - Number(b)) < 0.01;
      };

      const widthMatches = compareDims(pkg.width, data.width);
      const heightMatches = compareDims(pkg.height, data.height);
      const depthMatches = isEnvelope || compareDims(pkg.length, data.depth);

      return typeMatches && widthMatches && heightMatches && depthMatches;
    });
  };

  const availableShippingPackages = React.useMemo(() => (
    (shippingPackages || [])
      .filter((pkg) => !normalizeShippingPackageType(currentShippingData.packaging_type) || normalizeShippingPackageType(pkg?.type) === normalizeShippingPackageType(currentShippingData.packaging_type))
      .sort((firstPkg, secondPkg) => String(firstPkg?.name || '').localeCompare(String(secondPkg?.name || ''), 'pt-BR', { sensitivity: 'base' }))
  ), [shippingPackages, currentShippingData.packaging_type]);

  const selectedShippingPackageId = React.useMemo(() => {
    const selectedPackageFromState = availableShippingPackages.find((pkg) => String(pkg.id) === String(selectedShippingPackageIdState));
    if (selectedPackageFromState && findMatchingShippingPackage([selectedPackageFromState], currentShippingData)) {
      return String(selectedPackageFromState.id);
    }

    const matchedPackage = findMatchingShippingPackage(availableShippingPackages, currentShippingData);
    return matchedPackage ? String(matchedPackage.id) : '';
  }, [
    availableShippingPackages,
    currentShippingData.depth,
    currentShippingData.height,
    currentShippingData.width,
    currentShippingData.packaging_type,
    selectedShippingPackageIdState
  ]);

  const selectedShippingPackageData = React.useMemo(() => (
    (shippingPackages || []).find((pkg) => String(pkg.id) === String(selectedShippingPackageId)) || null
  ), [shippingPackages, selectedShippingPackageId]);

  const handleApplyShippingPackage = (packageId) => {
    if (!String(packageId || '').trim()) {
      setSelectedShippingPackageIdState('');
      return;
    }

    const selectedPackage = (shippingPackages || []).find((pkg) => String(pkg.id) === String(packageId));
    if (!selectedPackage) return;

    setSelectedShippingPackageIdState(String(selectedPackage.id));

    if (isEditingVariationShipping && currentVariationIndex >= 0) {
      setFormData((prev) => {
        const newColors = [...prev.colors];
        const color = newColors[currentVariationIndex];
        const normalizedPackageType = normalizeShippingPackageType(selectedPackage.type) || color.packaging_type;

        newColors[currentVariationIndex] = {
          ...color,
          packaging_type: normalizedPackageType,
          height: selectedPackage.height !== undefined && selectedPackage.height !== null ? String(selectedPackage.height) : color.height,
          width: selectedPackage.width !== undefined && selectedPackage.width !== null ? String(selectedPackage.width) : color.width,
          depth: !isEnvelopeShippingPackageType(normalizedPackageType) && selectedPackage.length !== undefined && selectedPackage.length !== null
            ? String(selectedPackage.length)
            : color.depth
        };
        return { ...prev, colors: newColors };
      });
    } else {
      setFormData((prev) => {
        const normalizedPackageType = normalizeShippingPackageType(selectedPackage.type) || prev.packaging_type;
        return {
          ...prev,
          packaging_type: normalizedPackageType,
          height: selectedPackage.height !== undefined && selectedPackage.height !== null ? String(selectedPackage.height) : prev.height,
          width: selectedPackage.width !== undefined && selectedPackage.width !== null ? String(selectedPackage.width) : prev.width,
          depth: !isEnvelopeShippingPackageType(normalizedPackageType) && selectedPackage.length !== undefined && selectedPackage.length !== null
            ? String(selectedPackage.length)
            : prev.depth
        };
      });
    }
  };


  const renderShippingFormFields = () => (
    <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Tipo de Produto</label>
                                            {!isAddingProductType ? (
                                                <div className="flex gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={handleDeleteProductType}
                                                        className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        title="Excluir selecionado"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingProductType(true)} className="h-7 text-xs">
                                                        <Plus className="w-3 h-3 mr-1" /> Novo
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="flex gap-2">
                                                    <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingProductType(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                        Cancelar
                                                    </Button>
                                                    <Button type="button" size="sm" onClick={confirmAddProductType} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                        Salvar
                                                    </Button>
                                                </div>
                                            )}
                                        </div>

                                        {isAddingProductType ? (
                                            <input
                                                type="text"
                                                className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                placeholder="Nome do novo tipo..."
                                                value={newProductTypeName}
                                                onChange={(e) => setNewProductTypeName(e.target.value)}
                                                autoFocus
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        confirmAddProductType();
                                                    }
                                                }}
                                            />
                                        ) : (
                                            <select
                                                className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                value={currentShippingData.product_type}
                                                onChange={e => handleShippingFieldChange('product_type', e.target.value)}
                                            >
                                                {productTypes.map(type => (
                                                    <option key={type.id} value={type.id}>{type.label}</option>
                                                ))}
                                            </select>
                                        )}
                                </div>

                                <div className="space-y-2">
                                    <div className="relative flex items-center justify-end">
                                        <label className="absolute left-1/2 -translate-x-1/2 text-sm font-bold text-center text-gray-700 dark:text-gray-300">Origem</label>
                                        {!isAddingOrigin ? (
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={handleDeleteOrigin}
                                                    className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    title="Excluir selecionado"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </Button>
                                                <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingOrigin(true)} className="h-7 text-xs">
                                                    <Plus className="w-3 h-3 mr-1" /> Nova
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingOrigin(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                    Cancelar
                                                </Button>
                                                <Button type="button" size="sm" onClick={confirmAddOrigin} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                    Salvar
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {isAddingOrigin ? (
                                        <input
                                            type="text"
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            placeholder="Nome da nova origem..."
                                            value={newOriginName}
                                            onChange={(e) => setNewOriginName(e.target.value)}
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    confirmAddOrigin();
                                                }
                                            }}
                                        />
                                    ) : (
                                        <select
                                            className="w-full border rounded-lg p-2.5 text-center focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            value={currentShippingData.origin}
                                            onChange={e => handleShippingFieldChange('origin', e.target.value)}
                                        >
                                            <option value="">Selecione...</option>
                                            {origins.map(origin => (
                                                <option key={origin.id} value={origin.id}>{origin.label}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Usar embalagem cadastrada</label>
                                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_9rem] md:items-start">
                                    <div className="space-y-2 min-w-0">
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">Tipo de Embalagem (Frete)</label>
                                            <select
                                                className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                value={currentShippingData.packaging_type}
                                                onChange={e => handleShippingFieldChange('packaging_type', e.target.value)}
                                            >
                                                <option value="envelope">Envelope</option>
                                                <option value="caixa">Caixa</option>
                                            </select>
                                        </div>
                                        <select
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            value={selectedShippingPackageId}
                                            onChange={(e) => handleApplyShippingPackage(e.target.value)}
                                        >
                                            <option value="">Selecione uma embalagem...</option>
                                            {availableShippingPackages.map((pkg) => (
                                                <option key={pkg.id} value={String(pkg.id)}>
                                                    {pkg.name} | {String(pkg.type || '').toLowerCase()} | {pkg.length} x {pkg.width} x {pkg.height} cm | Tara {pkg.package_weight} kg | Capacidade {pkg.max_weight} kg
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    {selectedShippingPackageData?.image_path ? (
                                        <div>
                                            <div className="w-full aspect-square rounded-xl border border-indigo-200 bg-white overflow-hidden flex items-center justify-center shadow-sm dark:border-indigo-800 dark:bg-gray-900">
                                                <img
                                                    src={resolveImageUrl(selectedShippingPackageData.image_path)}
                                                    alt={selectedShippingPackageData.name || 'Embalagem'}
                                                    className="w-full h-full object-contain"
                                                />
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                                <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80">
                                    Ao selecionar uma embalagem, o sistema preenche automaticamente o tipo, as dimensões do pacote e o peso do pacote. Se o peso do produto sem embalagem estiver preenchido, o peso do pacote recebe produto + tara da embalagem.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Peso e dimensões do Pacote</label>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="text-xs text-gray-500 dark:text-gray-400">
                                                Peso
                                            </label>
                                            {packageWeightInGramsLabel ? (
                                                <label className="text-[11px] font-bold text-green-700 dark:text-green-300 whitespace-nowrap">
                                                    {packageWeightInGramsLabel}
                                                </label>
                                            ) : null}
                                        </div>
                                        <div className="relative">
                                            <WeightInput
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                value={currentShippingData.weight}
                                                onChange={val => handleShippingFieldChange('weight', val)}
                                                placeholder="0,000"
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">kg</span>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Profundidade</label>
                                        <div className="relative">
                                            <DimensionInput 
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={currentShippingData.depth}
                                                onChange={val => handleShippingFieldChange('depth', val)}
                                                placeholder="0,0" 
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Largura</label>
                                        <div className="relative">
                                            <DimensionInput 
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={currentShippingData.width} 
                                                onChange={val => handleShippingFieldChange('width', val)} 
                                                placeholder="0,0" 
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs text-gray-500 dark:text-gray-400">Altura</label>
                                        <div className="relative">
                                            <DimensionInput 
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                                value={currentShippingData.height}
                                                onChange={val => handleShippingFieldChange('height', val)}
                                                placeholder="0,0" 
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Categoria de Frete</label>
                                        {!isAddingCategory ? (
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={handleDeleteShippingCategory}
                                                    className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    title="Excluir selecionado"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </Button>
                                                <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingCategory(true)} className="h-7 text-xs">
                                                    <Plus className="w-3 h-3 mr-1" /> Nova
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingCategory(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                    Cancelar
                                                </Button>
                                                <Button type="button" size="sm" onClick={confirmAddCategory} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                    Salvar
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {isAddingCategory ? (
                                        <input
                                            type="text"
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            placeholder="Nome da nova categoria..."
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    confirmAddCategory();
                                                }
                                            }}
                                        />
                                    ) : (
                                        <select
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            value={currentShippingData.shipping_category}
                                            onChange={e => handleShippingFieldChange('shipping_category', e.target.value)}
                                        >
                                            {shippingCategories.map(cat => (
                                                <option key={cat.id} value={cat.id}>{cat.label}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <div className="relative flex items-center justify-end">
                                        <label className="absolute left-1/2 -translate-x-1/2 text-sm font-bold text-center text-gray-700 dark:text-gray-300">Classe Fiscal</label>
                                        {!isAddingFiscalClass ? (
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={handleDeleteFiscalClass}
                                                    className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    title="Excluir selecionado"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </Button>
                                                <Button type="button" size="sm" variant="outline" onClick={() => setIsAddingFiscalClass(true)} className="h-7 text-xs">
                                                    <Plus className="w-3 h-3 mr-1" /> Nova
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddingFiscalClass(false)} className="h-7 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">
                                                    Cancelar
                                                </Button>
                                                <Button type="button" size="sm" onClick={confirmAddFiscalClass} className="h-7 text-xs bg-theme-primary hover:bg-theme-primary/90 text-white">
                                                    Salvar
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {isAddingFiscalClass ? (
                                        <input
                                            type="text"
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none animate-in fade-in zoom-in-95 duration-200 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            placeholder="Nome da nova classe fiscal..."
                                            value={newFiscalClassName}
                                            onChange={(e) => setNewFiscalClassName(e.target.value)}
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    confirmAddFiscalClass();
                                                }
                                            }}
                                        />
                                    ) : (
                                        <select
                                            className="w-full border rounded-lg p-2.5 text-center focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            value={currentShippingData.fiscal_class}
                                            onChange={e => handleShippingFieldChange('fiscal_class', e.target.value)}
                                        >
                                            {fiscalClasses.map(fc => (
                                                <option key={fc.id} value={fc.id}>{fc.label}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>

    </>
  );

  const handleEdit = async (product) => {
      setEditingProduct(product);
      setDuplicateSourceProductId(null);
      setDuplicateAssetPaths([]);
      setExpandedImageIndex(null);
      setExpandedColorSections({});
      setExpandedPaletteSections({});
      setExpandedContentSectionEditors({});
      setIsColorStockTableExpanded(false);
      setIsKitProductsExpanded(false);
      setIsSupplierSectionExpanded(false);
      setIsBrandSectionExpanded(false);
      setIsSectionsSidebarCollapsed(false);
      setEditingColorStockRow(null);
      setEditingColorStockValue('');
      setEditingColorLowStockRow(null);
      setEditingColorLowStockValue('');
      setEditableColorFields({});
      setEditableProductFields({});
      setSelectedShippingVariationId('default');
      setBoxValue('');
      setBoxQuantity('');
      let parsedInitialSpecs = [{ label: '', value: '' }];
      if (product.specs) {
        if (typeof product.specs === 'string') {
          try { parsedInitialSpecs = JSON.parse(product.specs); } catch (e) { parsedInitialSpecs = [{ label: '', value: '' }]; }
        } else if (Array.isArray(product.specs)) {
          parsedInitialSpecs = product.specs;
        }
      }

      // Initial state from list (fallback)
      const initialData = {
        name: product.name,
        brand_id: product.brandId ? String(product.brandId) : '',
        supplier_id: product.supplierId ? String(product.supplierId) : '',
        price: product.price,
        promotional_price: product.promotionalPrice || '',
        category_id: product.categoryId ? String(product.categoryId) : '',
        stock: product.stock || 0,
        low_stock_alert_threshold: sanitizeStockInput(product.lowStockAlertThreshold ?? product.low_stock_alert_threshold),
        sku: product.sku || '',
        observations: product.observations || '',
        description: product.description || '',
        description_style: product.descriptionStyle || product.description_style || null,
        images: normalizeImages((product.images && product.images.length > 0) ? product.images : (product.image ? [product.image] : [])),
        videos: normalizeProductVideos((product.videos && product.videos.length > 0) ? product.videos : []),
        colors: normalizeColors(product.colors || [], normalizeImages((product.images && product.images.length > 0) ? product.images : (product.image ? [product.image] : []))),
        card_color_swatch_size: clampCardColorSwatchSize(product.cardColorSwatchSize || product.card_color_swatch_size || 40),
        specs: parsedInitialSpecs,
        content_sections: normalizeProductContentSections(product.contentSections || product.content_sections, {
          showDescription: product.showDescription !== undefined ? !!product.showDescription : true,
          showDetails: product.showDetails !== undefined ? !!product.showDetails : true,
          showCopyImage: product.showCopyImage !== undefined ? !!product.showCopyImage : true
        }),
      weight: product.weight || '',
      width: product.width || '',
      height: product.height || '',
      depth: product.depth || '',
      product_weight: product.productWeight || product.product_weight || '',
      product_width: product.productWidth || product.product_width || '',
      product_height: product.productHeight || product.product_height || '',
      product_depth: product.productDepth || product.product_depth || '',
      origin: product.origin || DEFAULT_PRODUCT_ORIGIN,
      product_type: product.productType || 'standard',
      shipping_category: product.shippingCategory || product.shipping_category || 'normal',
      packaging_type: product.packagingType || product.packaging_type || 'envelope',
      fiscal_class: product.fiscalClass || 'normal',
      supplier_price: product.supplierPrice || product.supplier_price || '',
      box_value: product.boxValue || product.box_value || '',
      box_quantity: product.boxQuantity || product.box_quantity || '',
      color_display_shape: product.color_display_shape || 'round',
      color_display_svg_path: product.color_display_svg_path || '',
      color_image_fit: product.color_image_fit || 'cover',
      palette_name: product.palette_name || '',
      palette_case_style: normalizePaletteCaseStyle(product.palette_case_style),
      palette_lid_text_size: String(product.palette_lid_text_size || '22'),
      palette_lid_text_font: normalizePaletteLidFontValue(product.palette_lid_text_font),
      palette_lid_text_color: product.palette_lid_text_color || '#8f9197',
      palette_lid_trim_enabled: product.palette_lid_trim_enabled !== undefined ? !!product.palette_lid_trim_enabled : false,
      palette_lid_trim_color: product.palette_lid_trim_color || '#d28a6c',
      palette_lid_trim_width: product.palette_lid_trim_width !== undefined ? Number(product.palette_lid_trim_width) : 4,
      palette_colors_gap: product.palette_colors_gap !== undefined ? Number(product.palette_colors_gap) : 20,
      palette_padding: product.palette_padding !== undefined ? Number(product.palette_padding) : 24,
      palette_preview_rows: product.palette_preview_rows || 2,
      palette_preview_columns: product.palette_preview_columns || 5,
      copy_image_path: product.copyImage || product.copy_image_path || '',
      show_description: product.showDescription !== undefined ? !!product.showDescription : true,
      show_details: product.showDetails !== undefined ? !!product.showDetails : true,
      show_copy_image: product.showCopyImage !== undefined ? !!product.showCopyImage : true,
      show_palette_color_names: product.show_palette_color_names !== undefined ? !!product.show_palette_color_names : true,
      palette_colors: Array.isArray(product.palette_colors) ? product.palette_colors.map((color) => ({ ...color })) : [],
      virtual_try_on_enabled: product.virtualTryOnEnabled !== undefined ? product.virtualTryOnEnabled : false,
      virtual_try_on_target: product.virtualTryOnTarget || 'auto',
      virtual_try_on_custom_calibration: product.virtualTryOnCustomCalibration !== undefined ? !!product.virtualTryOnCustomCalibration : false,
      virtual_try_on_calibration: (typeof product.virtualTryOnCalibration === 'string' ? JSON.parse(product.virtualTryOnCalibration || '{}') : product.virtualTryOnCalibration) || {},
      is_active: product.isActive !== undefined ? product.isActive : true,
      kit_items: syncKitItemsWithCurrentProducts(Array.isArray(product.kit_items) ? product.kit_items : (typeof product.kit_items === 'string' ? JSON.parse(product.kit_items || '[]') : [])),
      saved_kits: syncSavedKitsWithCurrentProducts(Array.isArray(product.saved_kits) ? product.saved_kits : (typeof product.saved_kits === 'string' ? JSON.parse(product.saved_kits || '[]') : []))
    };

    const initialColorDisplayDefaults = {
      displayShape: initialData.color_display_shape || 'round',
      displaySvgPath: initialData.color_display_svg_path || '',
      imageFit: initialData.color_image_fit || 'cover'
    };
    initialData.colors = normalizeColors(initialData.colors, initialData.images, initialColorDisplayDefaults);
    initialData.card_color_swatch_size = clampCardColorSwatchSize(initialData.card_color_swatch_size);

    setFormData(initialData);
    setInitialFormData(initialData);
    setKitPresetName('');
    setKitPresetImage('');
    setSelectedSavedKitId('');

    setActiveTab('general');
    setConfirmDeleteProduct(false);
    setConfirmSkuGen(false);
    setIsModalOpen(true);

    // Fetch fresh details from API to ensure we have all images correctly
    try {
      const response = await axios.get(`/api/products/${product.id}?show_all=true&t=${Date.now()}`, getAdminRequestConfig());
      const freshData = response.data;
      
      let imagesToUse = [];
      if (freshData.imagesDetailed && freshData.imagesDetailed.length > 0) {
        imagesToUse = freshData.imagesDetailed;
      } else if (freshData.images && freshData.images.length > 0) {
        imagesToUse = freshData.images;
      } else if (product.images && product.images.length > 0) {
        imagesToUse = product.images;
      } else if (product.image) {
        imagesToUse = [product.image];
      }
      
      let parsedSpecs = [{ label: '', value: '' }];
        if (freshData.specs) {
          if (typeof freshData.specs === 'string') {
            try { parsedSpecs = JSON.parse(freshData.specs); } catch (e) { parsedSpecs = [{ label: '', value: '' }]; }
          } else if (Array.isArray(freshData.specs)) {
            parsedSpecs = freshData.specs;
          }
        }

        const normalizedImages = normalizeImages(imagesToUse);
        const mergedColorDisplayDefaults = {
          displayShape: freshData.color_display_shape || product.color_display_shape || 'round',
          displaySvgPath: freshData.color_display_svg_path || product.color_display_svg_path || '',
          imageFit: freshData.color_image_fit || product.color_image_fit || 'cover'
        };
        const mergedData = {
          ...initialData,
          brand_id: freshData.brandId ? String(freshData.brandId) : (freshData.brand_id ? String(freshData.brand_id) : initialData.brand_id),
          supplier_id: freshData.supplierId ? String(freshData.supplierId) : (freshData.supplier_id ? String(freshData.supplier_id) : initialData.supplier_id),
          category_id: freshData.categoryId ? String(freshData.categoryId) : (freshData.category_id ? String(freshData.category_id) : initialData.category_id),
          stock: freshData.stock ?? product.stock ?? initialData.stock,
          low_stock_alert_threshold: sanitizeStockInput(
            freshData.lowStockAlertThreshold
              ?? freshData.low_stock_alert_threshold
              ?? product.lowStockAlertThreshold
              ?? product.low_stock_alert_threshold
              ?? initialData.low_stock_alert_threshold
          ),
          observations: freshData.observations || product.observations || initialData.observations || '',
          description: freshData.description || '',
          description_style: freshData.descriptionStyle || freshData.description_style || product.descriptionStyle || product.description_style || initialData.description_style || null,
          images: normalizedImages,
          videos: normalizeProductVideos(freshData.videos && freshData.videos.length > 0 ? freshData.videos : (product.videos && product.videos.length > 0 ? product.videos : [])),
          colors: normalizeColors(freshData.colors || product.colors || [], normalizedImages, mergedColorDisplayDefaults),
          card_color_swatch_size: clampCardColorSwatchSize(freshData.cardColorSwatchSize || freshData.card_color_swatch_size || product.cardColorSwatchSize || product.card_color_swatch_size || 40),
          color_display_shape: freshData.color_display_shape || product.color_display_shape || 'round',
          color_display_svg_path: freshData.color_display_svg_path || product.color_display_svg_path || '',
          color_image_fit: freshData.color_image_fit || product.color_image_fit || 'cover',
          palette_name: freshData.palette_name || product.palette_name || initialData.palette_name || '',
          palette_case_style: normalizePaletteCaseStyle(freshData.palette_case_style || product.palette_case_style || initialData.palette_case_style),
          palette_lid_text_size: String(freshData.palette_lid_text_size || product.palette_lid_text_size || initialData.palette_lid_text_size || '22'),
          palette_lid_text_font: normalizePaletteLidFontValue(freshData.palette_lid_text_font || product.palette_lid_text_font || initialData.palette_lid_text_font || DEFAULT_PALETTE_LID_FONT_VALUE),
          palette_lid_text_color: freshData.palette_lid_text_color || product.palette_lid_text_color || initialData.palette_lid_text_color || '#8f9197',
          palette_lid_trim_enabled: freshData.palette_lid_trim_enabled !== undefined
            ? !!freshData.palette_lid_trim_enabled
            : (product.palette_lid_trim_enabled !== undefined ? !!product.palette_lid_trim_enabled : initialData.palette_lid_trim_enabled),
          palette_lid_trim_color: freshData.palette_lid_trim_color || product.palette_lid_trim_color || initialData.palette_lid_trim_color || '#d28a6c',
          palette_lid_trim_width: freshData.palette_lid_trim_width !== undefined
            ? Number(freshData.palette_lid_trim_width)
            : (product.palette_lid_trim_width !== undefined ? Number(product.palette_lid_trim_width) : initialData.palette_lid_trim_width),
          palette_colors_gap: freshData.palette_colors_gap !== undefined
            ? Number(freshData.palette_colors_gap)
            : (product.palette_colors_gap !== undefined ? Number(product.palette_colors_gap) : initialData.palette_colors_gap),
          palette_padding: freshData.palette_padding !== undefined
            ? Number(freshData.palette_padding)
            : (product.palette_padding !== undefined ? Number(product.palette_padding) : initialData.palette_padding),
          palette_preview_rows: freshData.palette_preview_rows || product.palette_preview_rows || 2,
          palette_preview_columns: freshData.palette_preview_columns || product.palette_preview_columns || 5,
          copy_image_path: freshData.copyImage || freshData.copy_image_path || product.copyImage || product.copy_image_path || '',
          show_description: freshData.showDescription !== undefined ? !!freshData.showDescription : (product.showDescription !== undefined ? !!product.showDescription : true),
          show_details: freshData.showDetails !== undefined ? !!freshData.showDetails : (product.showDetails !== undefined ? !!product.showDetails : true),
          show_copy_image: freshData.showCopyImage !== undefined ? !!freshData.showCopyImage : (product.showCopyImage !== undefined ? !!product.showCopyImage : true),
          palette_colors: Array.isArray(freshData.palette_colors)
            ? freshData.palette_colors.map((color) => ({ ...color }))
            : (Array.isArray(product.palette_colors) ? product.palette_colors.map((color) => ({ ...color })) : []),
          specs: parsedSpecs,
          content_sections: normalizeProductContentSections(freshData.contentSections || freshData.content_sections || product.contentSections || product.content_sections, {
            showDescription: freshData.showDescription !== undefined ? !!freshData.showDescription : (product.showDescription !== undefined ? !!product.showDescription : true),
            showDetails: freshData.showDetails !== undefined ? !!freshData.showDetails : (product.showDetails !== undefined ? !!product.showDetails : true),
            showCopyImage: freshData.showCopyImage !== undefined ? !!freshData.showCopyImage : (product.showCopyImage !== undefined ? !!product.showCopyImage : true)
          }),
          weight: freshData.weight || product.weight || '',
        width: freshData.width || product.width || '',
        height: freshData.height || product.height || '',
        depth: freshData.depth || product.depth || '',
        product_weight: freshData.productWeight || product.productWeight || freshData.product_weight || product.product_weight || '',
        product_width: freshData.productWidth || product.productWidth || freshData.product_width || product.product_width || '',
        product_height: freshData.productHeight || product.productHeight || freshData.product_height || product.product_height || '',
        product_depth: freshData.productDepth || product.productDepth || freshData.product_depth || product.product_depth || '',
        origin: freshData.origin || product.origin || DEFAULT_PRODUCT_ORIGIN,
        product_type: freshData.productType || product.productType || 'standard',
        shipping_category: freshData.shippingCategory || product.shippingCategory || 'normal',
        packaging_type: freshData.packagingType || product.packagingType || freshData.packaging_type || product.packaging_type || 'envelope',
        fiscal_class: freshData.fiscalClass || product.fiscalClass || 'normal',
        supplier_price: freshData.supplierPrice || product.supplierPrice || '',
        box_value: freshData.boxValue || product.boxValue || freshData.box_value || product.box_value || '',
        box_quantity: freshData.boxQuantity || product.boxQuantity || freshData.box_quantity || product.box_quantity || '',
        virtual_try_on_enabled: freshData.virtualTryOnEnabled !== undefined ? freshData.virtualTryOnEnabled : (product.virtualTryOnEnabled !== undefined ? product.virtualTryOnEnabled : false),
        virtual_try_on_target: freshData.virtualTryOnTarget || product.virtualTryOnTarget || 'auto',
        virtual_try_on_custom_calibration: freshData.virtualTryOnCustomCalibration !== undefined ? !!freshData.virtualTryOnCustomCalibration : (product.virtualTryOnCustomCalibration !== undefined ? !!product.virtualTryOnCustomCalibration : false),
        virtual_try_on_calibration: (typeof freshData.virtualTryOnCalibration === 'string' ? JSON.parse(freshData.virtualTryOnCalibration || '{}') : freshData.virtualTryOnCalibration) || (typeof product.virtualTryOnCalibration === 'string' ? JSON.parse(product.virtualTryOnCalibration || '{}') : product.virtualTryOnCalibration) || {},
        is_active: freshData.isActive !== undefined ? freshData.isActive : (product.isActive !== undefined ? product.isActive : true),
        show_palette_color_names: freshData.show_palette_color_names !== undefined ? freshData.show_palette_color_names : (product.show_palette_color_names !== undefined ? product.show_palette_color_names : true),
        kit_items: syncKitItemsWithCurrentProducts(Array.isArray(freshData.kit_items) ? freshData.kit_items : (typeof freshData.kit_items === 'string' ? JSON.parse(freshData.kit_items || '[]') : (Array.isArray(product.kit_items) ? product.kit_items : (typeof product.kit_items === 'string' ? JSON.parse(product.kit_items || '[]') : [])))),
        saved_kits: syncSavedKitsWithCurrentProducts(
          Array.isArray(freshData.saved_kits)
            ? freshData.saved_kits
            : (typeof freshData.saved_kits === 'string'
              ? JSON.parse(freshData.saved_kits || '[]')
              : (Array.isArray(product.saved_kits)
                ? product.saved_kits
                : (typeof product.saved_kits === 'string' ? JSON.parse(product.saved_kits || '[]') : [])))
        )
      };

      setFormData(mergedData);
      setInitialFormData(mergedData);
      setKitPresetName('');
      setKitPresetImage('');
      setSelectedSavedKitId('');
    } catch (error) {
      console.error("Erro ao buscar detalhes do produto:", error);
      toast({
        title: "Erro ao carregar detalhes",
        description: "Não foi possível carregar as imagens atualizadas. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este produto?')) {
      try {
        await axios.delete(`/api/products/${id}`);
        toast({ title: "Sucesso", description: "Produto removido." });
        await refreshAllProducts();
      } catch (error) {
        toast({ title: "Erro", description: "Falha ao remover produto.", variant: "destructive" });
      }
    }
  };

  const handleAddKitItem = (product) => {
    if (formData.kit_items.find(item => item.product_id === product.id)) {
      toast({ title: "Aviso", description: "Produto já está no kit.", variant: "default" });
      return;
    }
    const nextItem = syncKitItemsWithCurrentProducts([{
      product_id: product.id,
      name: product.name,
      sku: product.sku,
      supplier_price: product.supplierPrice ?? product.supplier_price ?? 0,
      quantity: 1,
      image: getProductKitImageSnapshot(product)
    }])[0];

    setFormData(prev => ({
      ...prev,
      kit_items: [
        ...(prev.kit_items || []),
        nextItem
      ]
    }));
  };

  const handleRemoveKitItem = (index) => {
    setFormData(prev => ({
      ...prev,
      kit_items: (prev.kit_items || []).filter((_, i) => i !== index)
    }));
  };

  const handleUpdateKitItemQty = (index, qty) => {
    setFormData(prev => ({
      ...prev,
      kit_items: (prev.kit_items || []).map((item, i) => i === index ? { ...item, quantity: Math.max(1, parseInt(qty) || 1) } : item)
    }));
  };

  const getProductSearchScore = React.useCallback((product, query) => {
    const nameScore = getSearchRelevanceScore(product?.name, query);
    const skuScore = getSearchRelevanceScore(product?.sku, query);
    return {
      best: Math.min(nameScore, skuScore),
      name: nameScore,
      sku: skuScore
    };
  }, []);

  const compareProductsBySearchRelevance = React.useCallback((firstProduct, secondProduct, query) => {
    const firstScore = getProductSearchScore(firstProduct, query);
    const secondScore = getProductSearchScore(secondProduct, query);

    if (firstScore.best !== secondScore.best) return firstScore.best - secondScore.best;
    if (firstScore.name !== secondScore.name) return firstScore.name - secondScore.name;
    if (firstScore.sku !== secondScore.sku) return firstScore.sku - secondScore.sku;

    return (firstProduct?.name || '').localeCompare(secondProduct?.name || '', 'pt-BR', { sensitivity: 'base' });
  }, [getProductSearchScore]);

  const filteredKitProducts = React.useMemo(() => {
    let result = (products || []).filter(p => {
      if (p.id === editingProduct?.id) return false;
      const matchesSearch = matchesSearchText(p.name, kitSearchTerm) || matchesSearchText(p.sku, kitSearchTerm);
      const matchesCategory = kitSearchCategory === 'all' || String(p.categoryId) === kitSearchCategory;
      return matchesSearch && matchesCategory;
    });

    if (kitSearchTerm) {
      result.sort((a, b) => compareProductsBySearchRelevance(a, b, kitSearchTerm));
    }
    return result;
  }, [products, editingProduct, kitSearchTerm, kitSearchCategory, compareProductsBySearchRelevance]);

  const totalKitValue = (formData.kit_items || []).reduce((acc, item) => acc + (parseFloat(item.supplier_price || item.price || 0) * parseInt(item.quantity || 1)), 0);

  const handleLoadSavedKit = (savedKit) => {
    if (!savedKit) return;

    const normalizedItems = cloneKitItemsSnapshot(syncKitItemsWithCurrentProducts(savedKit.items));
    setFormData((prev) => ({
      ...prev,
      kit_items: normalizedItems
    }));
    setSelectedSavedKitId(String(savedKit.id));
    setKitPresetName(savedKit.name || '');
    setKitPresetImage(getSavedKitDisplayImage(savedKit) || '');
    toast({
      title: "Kit carregado",
      description: `Os itens do kit "${savedKit.name}" foram carregados na tabela.`
    });
  };

  const buildFormDataWithSavedKit = () => {
    const normalizedName = String(kitPresetName || '').trim();
    if (!normalizedName) {
      toast({ title: "Nome obrigatório", description: "Informe um nome para salvar este kit.", variant: "destructive" });
      return null;
    }

    const normalizedItems = cloneKitItemsSnapshot(syncKitItemsWithCurrentProducts(formData.kit_items));
    if (normalizedItems.length === 0) {
      toast({ title: "Kit vazio", description: "Adicione ao menos um item antes de salvar o kit.", variant: "destructive" });
      return null;
    }

    const existingKits = syncSavedKitsWithCurrentProducts(formData.saved_kits);
    const existingIndex = existingKits.findIndex(
      (kit) => String(kit.name || '').localeCompare(normalizedName, 'pt-BR', { sensitivity: 'base' }) === 0
    );
    const normalizedKitImage = String(kitPresetImage || '').trim();
    const nextSavedKit = {
      id: existingIndex >= 0 ? existingKits[existingIndex].id : createSavedKitId(),
      name: normalizedName,
      image: normalizedKitImage,
      items: cloneKitItemsSnapshot(normalizedItems),
      updated_at: new Date().toISOString()
    };
    const nextSavedKits = existingKits.filter((_, index) => index !== existingIndex);
    nextSavedKits.unshift(nextSavedKit);

    return {
      nextFormData: {
        ...formData,
        kit_items: cloneKitItemsSnapshot(normalizedItems),
        saved_kits: nextSavedKits
      },
      savedKit: nextSavedKit,
      wasUpdate: existingIndex >= 0
    };
  };

  const handleSaveNamedKit = async () => {
    const preparedKitData = buildFormDataWithSavedKit();
    if (!preparedKitData) return;

    const { nextFormData, savedKit, wasUpdate } = preparedKitData;
    setFormData(nextFormData);
    setSelectedSavedKitId(String(savedKit.id));
    setKitPresetName(savedKit.name);
    setKitPresetImage(savedKit.image || '');

    await handleSubmit(undefined, {
      closeAfterSave: false,
      formDataOverride: nextFormData,
      successDescription: wasUpdate ? 'Kit atualizado com sucesso!' : 'Kit salvo com sucesso!'
    });
  };

  const handleDeleteSavedKit = (savedKitId) => {
    const savedKit = savedKits.find((kit) => String(kit.id) === String(savedKitId));
    if (!savedKit) return;
    setConfirmDeleteSavedKit(savedKit);
  };

  const handleConfirmDeleteSavedKit = async () => {
    if (!confirmDeleteSavedKit?.id) return;

    const savedKitId = confirmDeleteSavedKit.id;

    const nextSavedKits = savedKits.filter((kit) => String(kit.id) !== String(savedKitId));
    const nextFormData = {
      ...formData,
      saved_kits: nextSavedKits
    };

    setFormData(nextFormData);
    if (String(selectedSavedKitId) === String(savedKitId)) {
      setSelectedSavedKitId('');
      setKitPresetName('');
      setKitPresetImage('');
    }
    setConfirmDeleteSavedKit(null);

    await handleSubmit(undefined, {
      closeAfterSave: false,
      formDataOverride: nextFormData,
      successDescription: 'Kit removido com sucesso!'
    });
  };

  const handleDuplicateProduct = () => {
    // Deep copy current form data but clear unique identifiers
    const duplicatedData = {
        ...formData,
        name: '', // Clear name to force user input
        sku: '', // Clear SKU for auto-generation or manual input
        // Ensure arrays are copied by value
        images: [...formData.images],
        videos: normalizeProductVideos(formData.videos).map((video) => ({ ...video })),
        colors: formData.colors.map(color => ({
          ...color,
          sku: '',
          skuManuallyEdited: false,
          blingProductId: '',
          olistProductId: ''
        })),
        specs: formData.specs.map(spec => ({ ...spec })),
        palette_colors: (formData.palette_colors || []).map(color => ({ ...color })),
        content_sections: normalizeProductContentSections(formData.content_sections, {
          showDescription: formData.show_description,
          showDetails: formData.show_details,
          showCopyImage: formData.show_copy_image
        }).map((section) => ({ ...section })),
    };
    
    // Reset editing state so it's treated as a NEW product
    setEditingProduct(null);
    setDuplicateSourceProductId(editingProduct?.id || null);
    setDuplicateAssetPaths(collectProductAssetPaths(formData));
    setFormData(duplicatedData);
    setKitPresetName('');
    setKitPresetImage('');
    setSelectedSavedKitId('');
    
    // Switch to general tab to focus on name
    setActiveTab('general');
    
    toast({ title: "Produto Duplicado", description: "Preencha o nome e salve para criar o novo produto." });
  };

  const generateSku = () => {
    // Generates a random SKU in BBM-XXXXXX format to match the backend style
    const randomPart = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    updateProductSku(`BBM-${randomPart}`);
    setConfirmSkuGen(false);
  };

  const handleSkuClick = () => {
    if (formData.sku) {
        setConfirmSkuGen(true);
    } else {
        generateSku();
    }
  };

  const handleSubmit = async (e, options = {}) => {
    e?.preventDefault?.();
    const {
      closeAfterSave = false,
      formDataOverride = null,
      successDescription = null
    } = options;
    const sourceFormData = formDataOverride || formData;
    const meaningfulColors = (sourceFormData.colors || []).filter((color) => String(color?.name || '').trim());
    const isUsingColorInventory = meaningfulColors.length > 0;

    if (!sourceFormData.name || !sourceFormData.price || !sourceFormData.category_id) {
      toast({ title: "Campos Obrigatórios", description: "Por favor, preencha todos os campos obrigatórios na aba Geral.", variant: "destructive" });
      setActiveTab('general');
      return false;
    }

    if (!isUsingColorInventory && sourceFormData.stock === '') {
      toast({ title: "Estoque Obrigatório", description: "Preencha o estoque geral ou cadastre estoque nas cores.", variant: "destructive" });
      setActiveTab('general');
      return false;
    }

    if (isUsingColorInventory) {
      const colorWithoutStock = meaningfulColors.find((color) => color.stock === '');
      if (colorWithoutStock) {
        toast({ title: "Estoque por Cor Obrigatório", description: "Cada cor cadastrada precisa ter um estoque informado.", variant: "destructive" });
        setActiveTab('variations');
        return false;
      }
    }

    try {
      const payload = {
        ...sourceFormData,
        description_style: sourceFormData.description_style
          ? normalizeProductDescriptionTextStyle(sourceFormData.description_style, getGlobalProductDescriptionTextStyle())
          : null,
        brand_id: sourceFormData.brand_id ? parseInt(sourceFormData.brand_id) : null,
        supplier_id: sourceFormData.supplier_id ? parseInt(sourceFormData.supplier_id) : null,
        price: parseFloat(sourceFormData.price),
        promotional_price: sourceFormData.promotional_price ? parseFloat(sourceFormData.promotional_price) : null,
        supplier_price: sourceFormData.supplier_price ? parseFloat(sourceFormData.supplier_price) : null,
        box_value: sourceFormData.box_value ? parseFloat(sourceFormData.box_value) : null,
        box_quantity: sourceFormData.box_quantity ? parseInt(sourceFormData.box_quantity) : null,
        stock: isUsingColorInventory ? 0 : parseInt(sourceFormData.stock),
        low_stock_alert_threshold: isUsingColorInventory
          ? null
          : (sourceFormData.low_stock_alert_threshold === '' ? null : parseInt(sourceFormData.low_stock_alert_threshold)),
        category_id: parseInt(sourceFormData.category_id),
        observations: String(sourceFormData.observations || '').trim(),
        kit_items: syncKitItemsWithCurrentProducts(sourceFormData.kit_items),
        saved_kits: syncSavedKitsWithCurrentProducts(sourceFormData.saved_kits),
        images: sourceFormData.images
          .map((img) => ({
            url: img.url?.trim() || '',
            thumb: img.thumb?.trim() || '',
            alt: img.alt?.trim() || ''
          }))
          .filter((img) => img.url || img.thumb),
        videos: normalizeProductVideos(sourceFormData.videos)
          .filter((video) => String(video.videoUrl || '').trim() !== '')
          .map((video) => ({
            id: String(video.id || createProductVideoId()),
            videoUrl: String(video.videoUrl || '').trim(),
            floatingPreviewEnabled: !!video.floatingPreviewEnabled,
            previewDurationSeconds: Math.max(1, Math.min(30, Number(video.previewDurationSeconds) || 5))
          })),
        colors: sourceFormData.colors.map((c, index) => {
          const availableImagePaths = sourceFormData.images
            .map((img) => String(img.url || img.image_path || img.thumb || img.thumb_path || '').trim())
            .filter(Boolean);
          const availableVideoUrls = normalizeProductVideos(sourceFormData.videos)
            .map((video) => String(video.videoUrl || video.video_url || '').trim())
            .filter(Boolean);
          const normalizedMediaImagePaths = normalizeStringArray(c.mediaImagePaths || c.media_image_paths)
            .filter((mediaPath) => availableImagePaths.includes(mediaPath));
          const normalizedMediaVideoUrls = normalizeStringArray(c.mediaVideoUrls || c.media_video_urls)
            .filter((videoUrl) => availableVideoUrls.includes(videoUrl));
          const primaryImagePath = normalizedMediaImagePaths[0] || c.linkedImagePath || '';
          const linkedImage = sourceFormData.images.find((img) => [img.url, img.thumb].filter(Boolean).includes(primaryImagePath));

          return {
            ...c,
            mediaImagePaths: normalizedMediaImagePaths,
            mediaVideoUrls: normalizedMediaVideoUrls,
            linkedImagePath: linkedImage?.url || linkedImage?.thumb || primaryImagePath,
            sortOrder: index,
            supplierPrice: c.supplierPrice !== '' && c.supplierPrice !== null && c.supplierPrice !== undefined ? parseFloat(c.supplierPrice) : null,
            price: c.price ? parseFloat(c.price) : null,
            promotionalPrice: c.promotionalPrice ? parseFloat(c.promotionalPrice) : null,
            stock: c.stock === '' ? 0 : parseInt(c.stock),
            lowStockAlertThreshold: c.lowStockAlertThreshold === '' ? null : parseInt(c.lowStockAlertThreshold),
            sku: c.sku?.trim() || '',
            blingProductId: c.blingProductId?.trim() || '',
            olistProductId: c.olistProductId?.trim() || '',
            displayShape: c.displayShape || c.display_shape || 'round',
            displaySvgPath: c.displaySvgPath || c.display_svg_path || '',
            imageFit: c.imageFit || c.image_fit || 'cover',
            texturePreprocessEnabled: (c.texturePreprocessEnabled !== undefined ? !!c.texturePreprocessEnabled : !!c.texture_preprocess_enabled)
              || !!c.textureRemoveLightingEnabled
              || !!c.texture_remove_lighting_enabled
              || !!c.textureUniformBrightnessEnabled
              || !!c.texture_uniform_brightness_enabled,
            textureRemoveLightingEnabled: c.textureRemoveLightingEnabled !== undefined ? !!c.textureRemoveLightingEnabled : (c.texture_remove_lighting_enabled !== undefined ? !!c.texture_remove_lighting_enabled : !!c.texture_preprocess_enabled),
            textureUniformBrightnessEnabled: c.textureUniformBrightnessEnabled !== undefined ? !!c.textureUniformBrightnessEnabled : (c.texture_uniform_brightness_enabled !== undefined ? !!c.texture_uniform_brightness_enabled : !!c.texture_preprocess_enabled),
            textureOpacity: clampColorTextureOpacity(c.textureOpacity ?? c.texture_opacity ?? 100),
            textureIntensity: clampColorTextureIntensity(c.textureIntensity ?? c.texture_intensity ?? 100),
          };
        }),
        specs: getMeaningfulProductSpecs(sourceFormData.specs),
        content_sections: normalizeProductContentSections(sourceFormData.content_sections, {
          showDescription: sourceFormData.show_description,
          showDetails: sourceFormData.show_details,
          showCopyImage: sourceFormData.show_copy_image
        }).map((section, index) => ({
          id: String(section.id || createProductContentSectionId()),
          type: section.type,
          title: String(section.title || '').trim() || (section.type === 'specs' ? 'Especificações Técnicas' : section.type === 'description' ? 'Descrição' : section.type === 'copy_image' ? 'Imagem Copy' : `Nova sessão ${index + 1}`),
          enabled: !!section.enabled,
          locked: !!section.locked,
          sortOrder: index + 1,
          content: section.type === 'custom_text' ? String(section.content || '') : ''
        })),
        weight: sourceFormData.weight ? parseFloat(sourceFormData.weight) : null,
        width: sourceFormData.width ? parseFloat(sourceFormData.width) : null,
        height: sourceFormData.height ? parseFloat(sourceFormData.height) : null,
        depth: sourceFormData.depth ? parseFloat(sourceFormData.depth) : null,
        product_weight: sourceFormData.product_weight ? parseFloat(sourceFormData.product_weight) : null,
        product_width: sourceFormData.product_width ? parseFloat(sourceFormData.product_width) : null,
        product_height: sourceFormData.product_height ? parseFloat(sourceFormData.product_height) : null,
        product_depth: sourceFormData.product_depth ? parseFloat(sourceFormData.product_depth) : null,
        shipping_category: sourceFormData.shipping_category,
        packaging_type: sourceFormData.packaging_type,
        fiscal_class: sourceFormData.fiscal_class,
        color_display_shape: sourceFormData.color_display_shape || 'round',
        color_display_svg_path: sourceFormData.color_display_svg_path?.trim() || '',
        color_image_fit: sourceFormData.color_image_fit || 'cover',
        palette_name: String(sourceFormData.palette_name || '').trim(),
        palette_case_style: normalizePaletteCaseStyle(sourceFormData.palette_case_style),
        palette_lid_text_size: String(sourceFormData.palette_lid_text_size || '22').trim(),
        palette_lid_text_font: normalizePaletteLidFontValue(sourceFormData.palette_lid_text_font),
        palette_lid_text_color: String(sourceFormData.palette_lid_text_color || '#8f9197').trim(),
        palette_lid_trim_enabled: !!sourceFormData.palette_lid_trim_enabled,
        palette_lid_trim_color: String(sourceFormData.palette_lid_trim_color || '#d28a6c').trim(),
        palette_lid_trim_width: Math.max(1, Math.min(12, Number(sourceFormData.palette_lid_trim_width) || 4)),
        palette_colors_gap: Math.max(0, Math.min(100, Number(sourceFormData.palette_colors_gap) || 20)),
        palette_padding: Math.max(0, Math.min(100, Number(sourceFormData.palette_padding) || 24)),
        palette_preview_rows: Math.max(1, Math.min(6, Number(sourceFormData.palette_preview_rows) || 2)),
        palette_preview_columns: Math.max(1, Math.min(6, Number(sourceFormData.palette_preview_columns) || 5)),
        card_color_swatch_size: clampCardColorSwatchSize(sourceFormData.card_color_swatch_size),
        virtual_try_on_enabled: !!sourceFormData.virtual_try_on_enabled,
        virtual_try_on_target: sourceFormData.virtual_try_on_target || 'auto',
        virtual_try_on_custom_calibration: !!sourceFormData.virtual_try_on_custom_calibration,
        virtual_try_on_calibration: sourceFormData.virtual_try_on_calibration || {},
        palette_colors: sourceFormData.palette_colors,
        show_palette_color_names: sourceFormData.show_palette_color_names !== false
      };

      if (!editingProduct && duplicateSourceProductId) {
        payload.duplicateSourceProductId = duplicateSourceProductId;
        payload.duplicateAssetPaths = duplicateAssetPaths;
      }

      if (editingProduct) {
        await axios.put(`/api/products/${editingProduct.id}`, payload);
        setFormData(sourceFormData);
        setInitialFormData(sourceFormData);
        toast({ title: "Sucesso", description: successDescription || "Produto atualizado!" });
        await refreshAllProducts();
        setShouldRefreshTableOnClose(true);
        if (closeAfterSave) {
          await closeProductModal();
        }
      } else {
        const response = await axios.post('/api/products', payload);
        const createdProductId = response?.data?.id;
        setFormData(sourceFormData);
        setInitialFormData(sourceFormData);
        setEditingProduct(createdProductId ? { id: createdProductId, name: sourceFormData.name } : null);
        setShouldRefreshTableOnClose(true);
        setDuplicateSourceProductId(null);
        setDuplicateAssetPaths([]);
        setBoxValue('');
        setBoxQuantity('');
        toast({ title: "Sucesso", description: successDescription || "Produto criado!" });
        await refreshAllProducts();

        if (closeAfterSave) {
          await closeProductModal();
          const emptyData = {
            name: '', brand_id: '', supplier_id: '', price: '', promotional_price: '', category_id: '',
            stock: '', low_stock_alert_threshold: '', sku: '', description: '', description_style: null, images: [], videos: [], specs: [{ label: '', value: '' }], content_sections: getDefaultProductContentSections(),
            weight: '', width: '', height: '', depth: '', product_weight: '', product_width: '', product_height: '', product_depth: '', origin: DEFAULT_PRODUCT_ORIGIN, product_type: '',
            shipping_category: '', fiscal_class: '', supplier_price: '', box_value: '', box_quantity: '',
            color_display_shape: 'round', color_display_svg_path: '', color_image_fit: 'cover', colors: [], card_color_swatch_size: 40, palette_name: '', palette_case_style: 'classic', palette_lid_text_size: '22', palette_lid_text_font: DEFAULT_PALETTE_LID_FONT_VALUE, palette_lid_text_color: '#8f9197', palette_lid_trim_enabled: false, palette_lid_trim_color: '#d28a6c', palette_lid_trim_width: 4, palette_colors_gap: 20, palette_padding: 24, palette_preview_rows: 2, palette_preview_columns: 5, copy_image_path: '', show_description: true, show_details: true, show_copy_image: true, show_palette_color_names: true, palette_colors: [], virtual_try_on_enabled: false, virtual_try_on_target: 'auto', virtual_try_on_custom_calibration: false, virtual_try_on_calibration: {}, is_active: true, kit_items: [], saved_kits: []
          };
          setFormData(emptyData);
        }
      }

      return true;
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Erro ao salvar.", variant: "destructive" });
      return false;
    }
  };

  const categoryFilterOptions = (categories || []).slice().sort((a, b) =>
    String(a?.name || '').localeCompare(String(b?.name || ''), 'pt-BR', { sensitivity: 'base' })
  );

  const matchesCategoryFilter = (product) => {
    if (selectedCategory === 'all') return true;

    const selectedSlug = normalizeId(selectedCategory);
    const selectedCategoryObj = categoryFilterOptions.find(
      (category) => normalizeId(category.slug) === selectedSlug
    );

    const productCategorySlug = normalizeId(product.category || product.categorySlug || '');
    if (productCategorySlug && productCategorySlug === selectedSlug) return true;

    const productCategoryId = String(product.categoryId || product.category_id || '');
    if (selectedCategoryObj && productCategoryId && String(selectedCategoryObj.id) === productCategoryId) return true;

    const productCategoryName = normalizeId(product.categoryName || '');
    if (selectedCategoryObj && productCategoryName && productCategoryName === normalizeId(selectedCategoryObj.name)) return true;

    return false;
  };

  const filteredProducts = React.useMemo(() => {
    let result = products.filter(p => {
      const matchesSearch = matchesSearchText(p.name, searchTerm) || matchesSearchText(p.sku, searchTerm);

      const matchesCategory = matchesCategoryFilter(p);

      return matchesSearch && matchesCategory;
    });

    if (searchTerm) {
      result.sort((a, b) => {
        const relevanceComparison = compareProductsBySearchRelevance(a, b, searchTerm);
        if (relevanceComparison !== 0) {
          return relevanceComparison;
        }

        if (!sortConfig.key) {
          return 0;
        }

        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        if (sortConfig.key === 'supplierPrice' || sortConfig.key === 'supplier_price') {
            aValue = a.supplierPrice ?? a.supplier_price ?? 0;
            bValue = b.supplierPrice ?? b.supplier_price ?? 0;
        } else if (sortConfig.key === 'boxValue' || sortConfig.key === 'box_value') {
            aValue = a.boxValue ?? a.box_value ?? 0;
            bValue = b.boxValue ?? b.box_value ?? 0;
        } else if (sortConfig.key === 'boxQuantity' || sortConfig.key === 'box_quantity') {
            aValue = a.boxQuantity ?? a.box_quantity ?? 0;
            bValue = b.boxQuantity ?? b.box_quantity ?? 0;
        } else if (sortConfig.key === 'promotionalPrice') {
            aValue = a.promotionalPrice ?? 0;
            bValue = b.promotionalPrice ?? 0;
        } else if (sortConfig.key === 'price') {
            aValue = a.price ?? 0;
            bValue = b.price ?? 0;
        } else if (sortConfig.key === 'stock') {
            aValue = Number(a.stock) ?? 0;
            bValue = Number(b.stock) ?? 0;
        } else if (sortConfig.key === 'brandName') {
            aValue = a.brand ?? '';
            bValue = b.brand ?? '';
        } else if (sortConfig.key === 'categoryName') {
            aValue = a.categoryName ?? '';
            bValue = b.categoryName ?? '';
        } else if (sortConfig.key === 'name') {
            aValue = a.name ?? '';
            bValue = b.name ?? '';
        }

        if (aValue === null || aValue === undefined) aValue = '';
        if (bValue === null || bValue === undefined) bValue = '';

        if (typeof aValue === 'string' && typeof bValue === 'string') {
            const cmp = aValue.localeCompare(bValue, 'pt-BR', { sensitivity: 'base' });
            if (cmp !== 0) {
                return sortConfig.direction === 'asc' ? cmp : -cmp;
            }
            return 0;
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    } else if (sortConfig.key) {
      result.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        if (sortConfig.key === 'supplierPrice' || sortConfig.key === 'supplier_price') {
            aValue = a.supplierPrice ?? a.supplier_price ?? 0;
            bValue = b.supplierPrice ?? b.supplier_price ?? 0;
        } else if (sortConfig.key === 'boxValue' || sortConfig.key === 'box_value') {
            aValue = a.boxValue ?? a.box_value ?? 0;
            bValue = b.boxValue ?? b.box_value ?? 0;
        } else if (sortConfig.key === 'boxQuantity' || sortConfig.key === 'box_quantity') {
            aValue = a.boxQuantity ?? a.box_quantity ?? 0;
            bValue = b.boxQuantity ?? b.box_quantity ?? 0;
        } else if (sortConfig.key === 'promotionalPrice') {
            aValue = a.promotionalPrice ?? 0;
            bValue = b.promotionalPrice ?? 0;
        } else if (sortConfig.key === 'price') {
            aValue = a.price ?? 0;
            bValue = b.price ?? 0;
        } else if (sortConfig.key === 'stock') {
            aValue = Number(a.stock) ?? 0;
            bValue = Number(b.stock) ?? 0;
        } else if (sortConfig.key === 'brandName') {
            aValue = a.brand ?? '';
            bValue = b.brand ?? '';
        } else if (sortConfig.key === 'categoryName') {
            aValue = a.categoryName ?? '';
            bValue = b.categoryName ?? '';
        } else if (sortConfig.key === 'name') {
            aValue = a.name ?? '';
            bValue = b.name ?? '';
        }

        if (aValue === null || aValue === undefined) aValue = '';
        if (bValue === null || bValue === undefined) bValue = '';

        if (typeof aValue === 'string' && typeof bValue === 'string') {
            const cmp = aValue.localeCompare(bValue, 'pt-BR', { sensitivity: 'base' });
            if (cmp !== 0) {
                return sortConfig.direction === 'asc' ? cmp : -cmp;
            }
            return 0;
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return result;
  }, [products, searchTerm, selectedCategory, sortConfig, categoryFilterOptions, compareProductsBySearchRelevance]);
  const selectedBrandPreviewProducts = React.useMemo(() => {
    if (!selectedBrandPreview) return [];
    const selectedProductIds = new Set(selectedProducts.map((id) => String(id)));
    return filteredProducts.filter((product) => {
      const productBrandId = product.brandId ?? product.brand_id ?? '';
      return selectedProductIds.has(String(product.id)) && String(productBrandId) === String(selectedBrandPreview.id);
    });
  }, [filteredProducts, selectedProducts, selectedBrandPreview]);

  const totalBoxValue = filteredProducts.reduce((sum, p) => sum + (p.boxValue || p.box_value || 0), 0);
  const totalSupplierPrice = filteredProducts.reduce((sum, p) => sum + (p.supplierPrice || p.supplier_price || 0), 0);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const formatPrice = (value) => new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value) || 0);

  const buildProductsPrintHtml = (includeImage, autoPrint = false, layoutMode = 'list', columns = 4) => {
    const selectedCategoryObj = categoryFilterOptions.find(
      (category) => normalizeId(category.slug) === normalizeId(selectedCategory)
    );
    const generatedAt = `Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`;

    const rows = filteredProducts.map((product, index) => {
      const imageUrl = resolveImageUrl(product.imageThumb || product.image || '');
      const imageCell = includeImage
        ? (imageUrl
          ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(product.name)}" class="product-img" />`
          : `<div class="product-img-placeholder">Sem imagem</div>`)
        : '';

      if (layoutMode === 'grid') {
        return `
          <div class="product-card">
            ${includeImage ? `<div class="product-card-image-container">${imageCell}</div>` : ''}
            <div class="product-card-details">
              ${visibleColumns.name ? `
              <div class="product-card-title">${escapeHtml(product.name)}</div>
              <div class="product-card-sku">SKU: ${escapeHtml(product.sku || '-')}</div>
              ` : ''}
              ${visibleColumns.categoryName ? `<div class="product-card-category">Categoria: ${escapeHtml(product.categoryName || '-')}</div>` : ''}
              ${visibleColumns.brandName ? `<div class="product-card-category">Marca: ${escapeHtml(product.brand || '-')}</div>` : ''}
              ${visibleColumns.supplierName ? `<div class="product-card-category">Fornecedor: ${escapeHtml(product.supplier || '-')}</div>` : ''}
              <div class="product-card-prices">
                ${visibleColumns.boxValue ? `
                <div class="price-item admin-cost" style="color: #ca8a04;">
                  <span class="price-label">Valor do Box:</span>
                  <span class="price-value">${formatPrice(product.boxValue || product.box_value || 0)}</span>
                </div>` : ''}
                ${visibleColumns.boxQuantity ? `
                <div class="price-item admin-cost" style="color: #ca8a04;">
                  <span class="price-label">Qtd. Box:</span>
                  <span class="price-value">${product.boxQuantity || product.box_quantity || 0} un</span>
                </div>` : ''}
                ${visibleColumns.supplierPrice ? `
                <div class="price-item admin-cost" style="color: #ca8a04;">
                  <span class="price-label">Custo Unit.:</span>
                  <span class="price-value">${formatPrice(product.supplierPrice || product.supplier_price || 0)}</span>
                </div>` : ''}
                ${visibleColumns.price ? `
                <div class="price-item">
                  <span class="price-label">Base:</span>
                  <span class="price-value">${formatPrice(product.price)}</span>
                </div>` : ''}
                ${visibleColumns.promotionalPrice && product.promotionalPrice ? `
                <div class="price-item promo">
                  <span class="price-label">Promo:</span>
                  <span class="price-value">${formatPrice(product.promotionalPrice)}</span>
                </div>` : ''}
              </div>
              ${visibleColumns.stock ? `
              <div class="product-card-stock">
                <span class="stock-label">Estoque:</span> ${escapeHtml(String(product.stock ?? 0))} un
              </div>` : ''}
            </div>
          </div>
        `;
      }

      return `
        <tr>
          <td>${index + 1}</td>
          ${includeImage ? `<td>${imageCell}${visibleColumns.name ? `<div style="margin-top: 4px; font-size: 11px; color: #6b7280;">SKU: ${escapeHtml(product.sku || '-')}</div>` : ''}</td>` : ''}
          ${visibleColumns.name ? `<td>${escapeHtml(product.name)}</td>` : ''}
          ${visibleColumns.categoryName ? `<td>${escapeHtml(product.categoryName || '-')}</td>` : ''}
          ${visibleColumns.brandName ? `<td>${escapeHtml(product.brand || '-')}</td>` : ''}
          ${visibleColumns.supplierName ? `<td>${escapeHtml(product.supplier || '-')}</td>` : ''}
          ${visibleColumns.boxValue ? `<td>${formatPrice(product.boxValue ?? product.box_value)}</td>` : ''}
          ${visibleColumns.boxQuantity ? `<td>${escapeHtml(String(product.boxQuantity ?? product.box_quantity ?? 0))} un</td>` : ''}
          ${visibleColumns.supplierPrice ? `<td>${formatPrice(product.supplierPrice ?? product.supplier_price)}</td>` : ''}
          ${visibleColumns.price ? `<td>${formatPrice(product.price)}</td>` : ''}
          ${visibleColumns.promotionalPrice ? `<td>${product.promotionalPrice ? formatPrice(product.promotionalPrice) : '-'}</td>` : ''}
          ${visibleColumns.stock ? `<td>${escapeHtml(String(product.stock ?? 0))} un</td>` : ''}
        </tr>
      `;
    }).join('');

    return `
      <html>
        <head>
          <title>Impressão de Produtos</title>
          <style>
            @page { margin: 0; }
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #1f2937; transform-origin: 0 0; }
            h1 { margin: 0 0 10px 0; font-size: 22px; color: #ffffff; }
            .meta { margin-bottom: 16px; font-size: 12px; color: #6b7280; display: flex; gap: 16px; flex-wrap: wrap; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; background: #fff; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; vertical-align: middle; }
            th { background: #f9fafb; font-weight: 700; }
            .product-img, .product-img-placeholder { width: 120px; height: 120px; border-radius: 8px; border: 1px solid #e5e7eb; display: block; }
            .product-img { object-fit: contain; }
            .product-img-placeholder { display: flex; align-items: center; justify-content: center; font-size: 10px; color: #9ca3af; background: #f3f4f6; }
            .subtitle { position: fixed; bottom: 0; left: 0; width: 100%; text-align: left; padding: 10px 20px; font-size: 12px; color: #9ca3af; background: white; }
            
            /* Grid Layout Styles */
            .grid-container { display: grid; grid-template-columns: repeat(${columns}, 1fr); gap: 16px; margin-bottom: 40px; }
            .product-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; background: #fff; display: flex; flex-direction: column; gap: 12px; break-inside: avoid; }
            .product-card-image-container { display: flex; justify-content: center; }
            .product-card .product-img, .product-card .product-img-placeholder { width: 100%; height: auto; aspect-ratio: 1 / 1; }
            .product-card-details { display: flex; flex-direction: column; gap: 4px; }
            .product-card-title { font-weight: 800; font-size: 16px; margin-bottom: 4px; color: #111827; }
            .product-card-sku, .product-card-category { font-size: 13px; color: #4b5563; font-weight: 600; }
            .product-card-prices { margin-top: 8px; padding-top: 8px; border-top: 1px solid #f3f4f6; display: flex; flex-direction: column; gap: 4px; }
            .price-item { display: flex; justify-content: space-between; font-size: 14px; font-weight: 600; color: #374151; }
            .price-item.promo { color: #16a34a; font-weight: 800; }
            .product-card-stock { margin-top: 4px; font-size: 14px; font-weight: 800; color: #1f2937; }
            
            @media print {
              body { padding: 0; transform: none !important; }
              .subtitle { padding: 10px 0; }
              h1 { color: #111827; }
            }
          </style>
        </head>
        <body>
          <h1>Lista de Produtos</h1>
          <div class="meta">
            <span><strong>Total:</strong> ${filteredProducts.length} produto(s)</span>
          </div>

          ${layoutMode === 'grid' ? `
            <div class="grid-container">
              ${rows || `<div style="text-align:center; grid-column: 1 / -1;">Nenhum produto para imprimir.</div>`}
            </div>
          ` : `
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  ${includeImage ? '<th>Foto</th>' : ''}
                  ${visibleColumns.name ? '<th>Produto</th>' : ''}
                  ${visibleColumns.categoryName ? '<th>Categoria</th>' : ''}
                  ${visibleColumns.brandName ? '<th>Marca</th>' : ''}
                  ${visibleColumns.supplierName ? '<th>Fornecedor</th>' : ''}
                  ${visibleColumns.boxValue ? '<th>Valor do Box</th>' : ''}
                  ${visibleColumns.boxQuantity ? '<th>Qtd. Box</th>' : ''}
                  ${visibleColumns.supplierPrice ? '<th>Custo Unit.</th>' : ''}
                  ${visibleColumns.price ? '<th>Preço Base</th>' : ''}
                  ${visibleColumns.promotionalPrice ? '<th>Preço Promocional</th>' : ''}
                  ${visibleColumns.stock ? '<th>Estoque</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${rows || `<tr><td colspan="${(includeImage ? 1 : 0) + 1 + Object.values(visibleColumns).filter(Boolean).length}" style="text-align:center;">Nenhum produto para imprimir.</td></tr>`}
              </tbody>
            </table>
          `}

          <p class="subtitle">${generatedAt}</p>

          ${autoPrint ? `
            <script>
              window.onload = () => { window.print(); window.close(); }
            </script>
          ` : ''}
          ${getPrintPreviewInteractionScript()}
        </body>
      </html>
    `;
  };

  const handleOpenProductsPrintPreview = () => {
    const includeImage = printImageMode === 'with';
    setPrintPreviewTitle('Prévia de impressão de produtos');
    setPrintPreviewDescription('Use Ctrl + scroll para zoom e arraste para mover quando estiver ampliado.');
    setPrintPreviewHtml(buildProductsPrintHtml(includeImage, false, printLayoutMode, printGridColumns));
    setIsPrintPreviewOpen(true);
  };

  const handleRepairAssetDependencies = async () => {
    const confirmed = window.confirm(
      'Esse reparo vai varrer os arquivos compartilhados entre produtos e criar arquivos proprios para cada produto dependente. Deseja continuar?'
    );

    if (!confirmed) return;

    try {
      setRepairingAssetDependencies(true);
      const response = await axios.post('/api/products/repair-independent-assets');
      const summary = response.data || {};
      const skippedMissingAssets = summary.skippedMissingAssets || 0;

      toast({
        title: 'Reparo concluido',
        description: `Produtos afetados: ${summary.affectedProducts || 0} | Caminhos compartilhados: ${summary.sharedPathsFound || 0} | Referencias atualizadas: ${summary.updatedReferences || 0} | Arquivos criados: ${summary.createdFiles || 0} | Caminhos ausentes pulados: ${skippedMissingAssets}`
      });

      await refreshAllProducts();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Falha ao reparar as dependencias de arquivos entre produtos.',
        variant: 'destructive'
      });
    } finally {
      setRepairingAssetDependencies(false);
    }
  };

  const handleCleanupOrphanAssetReferences = async () => {
    const confirmed = window.confirm(
      'Essa limpeza vai remover do banco as referencias para arquivos de produtos que nao existem mais na pasta uploads. Deseja continuar?'
    );

    if (!confirmed) return;

    try {
      setCleaningOrphanAssetReferences(true);
      const response = await axios.post('/api/products/cleanup-orphan-asset-references');
      const summary = response.data || {};

      toast({
        title: 'Limpeza concluida',
        description: `Produtos afetados: ${summary.affectedProducts || 0} | Caminhos verificados: ${summary.scannedLocalPaths || 0} | Campos do produto limpos: ${summary.clearedProductFields || 0} | Campos de cores limpos: ${summary.clearedColorFields || 0} | Thumbs limpas: ${summary.clearedImageThumbs || 0} | Imagens removidas: ${summary.removedImageRows || 0} | Videos removidos: ${summary.removedVideoRows || 0}`
      });

      await refreshAllProducts();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Falha ao limpar referencias orfas de arquivos.',
        variant: 'destructive'
      });
    } finally {
      setCleaningOrphanAssetReferences(false);
    }
  };

  const handleBackfillColorSkus = async () => {
    const normalizedLimit = Math.min(Math.max(Number(colorSkuBackfillLimit) || 1000, 1), 10000);
    const confirmed = window.confirm(
      `Esse processo vai preencher os SKUs das cores que ja existem no banco e ainda estao vazios. Limite desta execucao: ${normalizedLimit}. Deseja continuar?`
    );

    if (!confirmed) return;

    try {
      setBackfillingColorSkus(true);
      setColorSkuBackfillLimit(String(normalizedLimit));

      const response = await axios.post('/api/products/colors/backfill-skus', {
        limit: normalizedLimit
      });
      const result = response.data || {};
      const summary = result.summary || {};

      setColorSkuBackfillResult(result);
      toast({
        title: 'Preenchimento concluido',
        description: `Analisadas: ${summary.analyzed || 0} | Atualizadas: ${summary.updated || 0} | Puladas: ${summary.skipped || 0}`
      });

      await refreshAllProducts();
    } catch (error) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Falha ao preencher os SKUs das cores existentes.',
        variant: 'destructive'
      });
    } finally {
      setBackfillingColorSkus(false);
    }
  };

  const handleConfirmProductsPrint = () => {
    if (!printPreviewHtml) return;
    const htmlToPrint = printPreviewHtml;
    setIsPrintPreviewOpen(false);
    window.setTimeout(() => {
      printHtmlThroughHiddenFrame(htmlToPrint);
    }, 60);
  };

  // Reset selection when filter changes
  useEffect(() => {
    setSelectedProducts([]);
  }, [searchTerm, selectedCategory]);

  const categoryListRef = useRef(null);
  const brandListRef = useRef(null);
  const supplierListRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(PRODUCT_SELECTION_ACCENT_STORAGE_KEY, normalizeHexColor(selectionAccentColor));
  }, [selectionAccentColor]);

  const handleProductsTitleClick = () => {
    const now = Date.now();
    const recentClicks = productsTitleClickTimesRef.current.filter((timestamp) => now - timestamp <= 900);
    recentClicks.push(now);
    productsTitleClickTimesRef.current = recentClicks;

    if (recentClicks.length >= 3) {
      setShowHiddenMaintenanceButtons((currentValue) => !currentValue);
      productsTitleClickTimesRef.current = [];
    }
  };

  const getYouTubeId = (url) => {
    if (!url) return null;
    const trimmedUrl = url.trim();
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*)/;
    const match = trimmedUrl.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const addImage = () => {
    setFormData({ ...formData, images: [...formData.images, { url: '', thumb: '', alt: '', editorId: createEditorId() }] });
    setExpandedImageIndex(null);
  };

  const updateImageField = (index, field, value) => {
    setFormData((prev) => {
      const newImages = [...prev.images];
      const previousImage = newImages[index];
      const nextImage = { ...previousImage, [field]: value };
      newImages[index] = nextImage;
      const syncedColors = syncColorsForImageChange(previousImage, nextImage, prev.colors);

      return { ...prev, images: newImages, colors: syncedColors };
    });
  };

  const addColor = () => {
    setFormData((prev) => {
      return {
        ...prev,
        card_color_swatch_size: prev.colors.length === 0
          ? clampCardColorSwatchSize(prev.card_color_swatch_size || 40)
          : prev.card_color_swatch_size,
        colors: [
          {
            name: '',
            colorHex: '', // Starts empty instead of #000000
            supplierPrice: '',
            price: '',
            promotionalPrice: '',
            stock: '',
            sku: '',
            skuManuallyEdited: false,
            blingProductId: '',
            olistProductId: '',
            imagePath: '',
            thumbPath: '',
            displayShape: 'round',
            displaySvgPath: '',
            imageFit: 'cover',
            texturePreprocessEnabled: false,
            textureRemoveLightingEnabled: false,
            textureUniformBrightnessEnabled: false,
            textureOpacity: 100,
            textureIntensity: 100,
            mediaImagePaths: [],
            mediaVideoUrls: [],
            linkedImagePath: '',
            linkedImageEditorId: null,
            isTextOnly: false,
            isActive: true
          },
          ...prev.colors
        ]
      };
    });
  };

  const addPaletteColor = () => {
    setFormData((prev) => {
      const newColor = {
        editorId: createEditorId(),
        name: '',
        colorHex: '#ffffff',
        imagePath: '',
        displayShape: 'round',
        imageFit: 'cover',
        isTextOnly: false,
        isActive: true
      };
      return { ...prev, palette_colors: [newColor, ...(prev.palette_colors || [])] };
    });
  };

  const updatePaletteColor = (index, field, value) => {
    setFormData((prev) => {
      const newColors = [...(prev.palette_colors || [])];
      newColors[index] = { ...newColors[index], [field]: value };
      return { ...prev, palette_colors: newColors };
    });
  };

  const removePaletteColor = (index) => {
    setFormData((prev) => {
      const newColors = [...(prev.palette_colors || [])];
      newColors.splice(index, 1);
      return { ...prev, palette_colors: newColors };
    });
  };

  const movePaletteColor = (index, direction) => {
    setFormData((prev) => {
      const newColors = [...(prev.palette_colors || [])];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;

      if (
        index < 0
        || index >= newColors.length
        || targetIndex < 0
        || targetIndex >= newColors.length
      ) {
        return prev;
      }

      [newColors[index], newColors[targetIndex]] = [newColors[targetIndex], newColors[index]];
      return { ...prev, palette_colors: newColors };
    });
  };

  const updateColorField = (index, field, value) => {
    setFormData(prev => {
      const newColors = [...prev.colors];
      const currentColor = newColors[index] || {};

      if (field === 'sku') {
        const trimmedSku = String(value || '').trim();
        newColors[index] = {
          ...currentColor,
          sku: trimmedSku || buildAutoColorSku(prev.sku, currentColor.name),
          skuManuallyEdited: Boolean(trimmedSku)
        };
        return { ...prev, colors: newColors };
      }

      if (field === 'name') {
        const nextColor = { ...currentColor, name: value };
        if (!currentColor?.skuManuallyEdited) {
          nextColor.sku = buildAutoColorSku(prev.sku, value);
          nextColor.skuManuallyEdited = false;
        }
        newColors[index] = nextColor;
        return { ...prev, colors: newColors };
      }

      newColors[index] = { ...currentColor, [field]: value };
      return { ...prev, colors: newColors };
    });
  };

  const openColorStockInlineEdit = (row) => {
    setEditingColorStockRow(row.id);
    setEditingColorStockValue(String(row.stock === '' || row.stock === null || row.stock === undefined ? 0 : row.stock));
  };

  const cancelColorStockInlineEdit = () => {
    setEditingColorStockRow(null);
    setEditingColorStockValue('');
  };

  const commitColorStockInlineEdit = (row) => {
    updateColorField(row.index, 'stock', sanitizeStockInput(editingColorStockValue));
    cancelColorStockInlineEdit();
  };

  const openColorLowStockInlineEdit = (row) => {
    setEditingColorLowStockRow(row.id);
    setEditingColorLowStockValue(String(row.lowStockAlertThreshold === '' || row.lowStockAlertThreshold === null || row.lowStockAlertThreshold === undefined ? '' : row.lowStockAlertThreshold));
  };

  const cancelColorLowStockInlineEdit = () => {
    setEditingColorLowStockRow(null);
    setEditingColorLowStockValue('');
  };

  const commitColorLowStockInlineEdit = (row) => {
    updateColorField(row.index, 'lowStockAlertThreshold', sanitizeStockInput(editingColorLowStockValue));
    cancelColorLowStockInlineEdit();
  };

  const removeColor = (index) => {
    setFormData(prev => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index)
    }));
  };

  const moveColorToDisplayPosition = (index, linkedIndexes, targetPosition) => {
    setFormData((prev) => {
      if (!Array.isArray(prev.colors) || prev.colors.length <= 1) return prev;

      const validLinkedIndexes = linkedIndexes.filter((linkedIndex) =>
        Number.isInteger(linkedIndex) && linkedIndex >= 0 && linkedIndex < prev.colors.length
      );
      const currentPosition = validLinkedIndexes.indexOf(index);
      const boundedTargetPosition = Math.max(0, Math.min(targetPosition, validLinkedIndexes.length - 1));

      if (currentPosition === -1 || currentPosition === boundedTargetPosition) {
        return prev;
      }

      const reorderedLinkedColors = validLinkedIndexes.map((linkedIndex) => prev.colors[linkedIndex]);
      const [movedColor] = reorderedLinkedColors.splice(currentPosition, 1);
      reorderedLinkedColors.splice(boundedTargetPosition, 0, movedColor);

      const nextColors = [...prev.colors];
      validLinkedIndexes.forEach((linkedIndex, position) => {
        nextColors[linkedIndex] = reorderedLinkedColors[position];
      });

      return { ...prev, colors: nextColors };
    });
  };

  const removeImage = (index) => {
    const removedImage = formData.images[index];
    const newImages = formData.images.filter((_, i) => i !== index);
    const removedImagePaths = [removedImage?.url, removedImage?.thumb].filter(Boolean);
    const newColors = formData.colors.map((color) => {
      const nextMediaImagePaths = normalizeStringArray(color.mediaImagePaths || color.media_image_paths)
        .filter((mediaPath) => !removedImagePaths.includes(mediaPath));
      const nextPrimaryImagePath = nextMediaImagePaths[0] || '';
      const nextPrimaryImage = newImages.find((image) => [image?.url, image?.thumb].filter(Boolean).includes(nextPrimaryImagePath));

      return {
        ...color,
        mediaImagePaths: nextMediaImagePaths,
        media_image_paths: nextMediaImagePaths,
        linkedImagePath: removedImagePaths.includes(color.linkedImagePath) ? nextPrimaryImagePath : color.linkedImagePath,
        linkedImageEditorId: removedImagePaths.includes(color.linkedImagePath)
          ? (nextPrimaryImage?.editorId || null)
          : color.linkedImageEditorId
      };
    });
    setFormData({ ...formData, images: newImages, colors: newColors });
    setConfirmDeleteImageIndex(null);
    if (expandedImageIndex === index) {
      setExpandedImageIndex(null);
    } else if (expandedImageIndex > index) {
      setExpandedImageIndex(expandedImageIndex - 1);
    }
  };

  const handleProductImageUpload = async (e, index, variant) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', productSlug);
    formUpload.append('product_name', formData.name || 'produto');
    formUpload.append('variant', variant);

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const uploadedUrl = response.data.imageUrl;
        const uploadedThumb = response.data.thumbUrl;

        if (variant === 'thumb') {
          updateImageField(index, 'thumb', uploadedThumb || uploadedUrl);
        } else {
          setFormData((prev) => {
            const newImages = [...prev.images];
            const current = newImages[index] || { url: '', thumb: '', alt: '', editorId: createEditorId() };
            const nextImage = {
              ...current,
              url: uploadedUrl || current.url,
              thumb: uploadedThumb || current.thumb
            };
            newImages[index] = nextImage;

            return {
              ...prev,
              images: newImages,
              colors: syncColorsForImageChange(current, nextImage, prev.colors)
            };
          });
        }
        toast({ title: "Imagem enviada com sucesso!" });
      }
    } catch (error) {
      toast({ title: "Erro ao enviar imagem", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleColorImageUpload = async (e, index) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', productSlug);
    formUpload.append('product_name', formData.name || 'produto');
    formUpload.append('variant', 'color');

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const uploadedUrl = response.data.imageUrl;
        updateColorField(index, 'imagePath', uploadedUrl);
        toast({ title: "Imagem da cor enviada com sucesso!" });
      }
    } catch (error) {
      toast({ title: "Erro ao enviar imagem da cor", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handlePaletteColorImageUpload = async (e, index) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', productSlug);
    formUpload.append('product_name', formData.name || 'produto');
    formUpload.append('variant', 'palette-color');

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const uploadedUrl = response.data.imageUrl;
        updatePaletteColor(index, 'imagePath', uploadedUrl);
        toast({ title: "Imagem da cor da paleta enviada com sucesso!" });
      }
    } catch (error) {
      toast({ title: "Erro ao enviar imagem da cor da paleta", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleColorSvgUpload = async (e, index) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', productSlug);
    formUpload.append('product_name', formData.name || 'produto');

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products-shape-svg', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        updateColorField(index, 'displaySvgPath', response.data.imageUrl || '');
        updateColorField(index, 'displayShape', 'svg');
        toast({ title: "SVG do formato enviado com sucesso!" });
      }
    } catch (error) {
      toast({ title: "Erro ao enviar SVG do formato", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleCopyImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', productSlug);
    formUpload.append('product_name', formData.name || 'produto');
    formUpload.append('variant', 'copy');

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setFormData((prev) => ({
          ...prev,
          copy_image_path: response.data.imageUrl || ''
        }));
        toast({ title: "Imagem copy enviada com sucesso!" });
      }
    } catch (error) {
      toast({ title: "Erro ao enviar imagem copy", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleKitPresetImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const category = categories.find((cat) => cat.id === Number(formData.category_id));
    const categorySlug = category?.slug || slugify(category?.name || 'sem-categoria');
    const productSlug = slugify(formData.name || 'produto');
    const kitSlug = slugify(kitPresetName || 'kit');

    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', categorySlug);
    formUpload.append('product_slug', `${productSlug}-${kitSlug}`);
    formUpload.append('product_name', kitPresetName || `${formData.name || 'produto'} kit`);
    formUpload.append('variant', 'kit');

    setUploadingImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        const uploadedImageUrl = response.data.imageUrl || '';
        setKitPresetImage(uploadedImageUrl);

        const normalizedName = String(kitPresetName || '').trim();
        const existingKits = syncSavedKitsWithCurrentProducts(formData.saved_kits);
        const selectedExistingKit = selectedSavedKitId
          ? existingKits.find((kit) => String(kit.id) === String(selectedSavedKitId))
          : null;
        const matchingKitByName = normalizedName
          ? existingKits.find((kit) => String(kit.name || '').localeCompare(normalizedName, 'pt-BR', { sensitivity: 'base' }) === 0)
          : null;

        const shouldPersistSelectedKit = selectedExistingKit
          && (!normalizedName || String(selectedExistingKit.name || '').localeCompare(normalizedName, 'pt-BR', { sensitivity: 'base' }) === 0);
        const targetKit = shouldPersistSelectedKit ? selectedExistingKit : matchingKitByName;

        if (!targetKit) {
          toast({
            title: "Imagem do kit enviada com sucesso!",
            description: normalizedName
              ? 'Agora clique em "Salvar pelo nome" para gravar essa imagem no kit.'
              : 'Informe um nome e clique em "Salvar pelo nome" para gravar essa imagem no kit.'
          });
          return;
        }

        const nextSavedKit = {
          ...targetKit,
          image: uploadedImageUrl,
          updated_at: new Date().toISOString()
        };
        const nextSavedKits = existingKits.map((kit) => (
          String(kit.id) === String(nextSavedKit.id) ? nextSavedKit : kit
        ));
        const nextFormData = {
          ...formData,
          saved_kits: nextSavedKits
        };

        setFormData(nextFormData);
        setSelectedSavedKitId(String(nextSavedKit.id));
        setKitPresetName(nextSavedKit.name || normalizedName);

        const persisted = await handleSubmit(undefined, {
          closeAfterSave: false,
          formDataOverride: nextFormData,
          successDescription: 'Imagem do kit atualizada com sucesso!'
        });

        if (!persisted) {
          toast({
            title: "Imagem carregada no rascunho",
            description: 'A imagem foi escolhida, mas a gravação automática não concluiu. Clique em "Salvar pelo nome".',
            variant: "destructive"
          });
        }
      }
    } catch (error) {
      toast({ title: "Erro ao enviar imagem do kit", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const addVideo = () => {
    setFormData({ ...formData, videos: [...normalizeProductVideos(formData.videos), { id: createProductVideoId(), videoUrl: '', floatingPreviewEnabled: false, previewDurationSeconds: 5 }] });
    setExpandedVideoIndex(formData.videos.length);
  };

  const handleCreateCopyFolders = async () => {
    if (filteredProducts.length === 0) {
      toast({
        title: "Nenhum produto listado",
        description: "Filtre ou carregue produtos antes de gerar as pastas.",
        variant: "warning"
      });
      return;
    }

    setCreatingCopyFolders(true);
    try {
      const response = await axios.post('/api/products/copy-folders', {
        productIds: filteredProducts.map((product) => product.id)
      }, {
        responseType: 'blob'
      });

      const contentDisposition = response.headers['content-disposition'] || '';
      const fileNameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const fileName = fileNameMatch?.[1] || `pastas-copy-${Date.now()}.txt`;
      const responseType = response.headers['content-type'] || 'text/plain;charset=utf-8';
      const blob = new Blob([response.data], { type: responseType });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      toast({
        title: "Download iniciado",
        description: "O arquivo das Pastas Copy foi baixado para este dispositivo."
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Nao foi possivel gerar o arquivo das Pastas Copy.",
        variant: "destructive"
      });
    } finally {
      setCreatingCopyFolders(false);
    }
  };

  const updateVideo = (index, updates) => {
    const normalizedVideos = normalizeProductVideos(formData.videos);
    const previousVideo = normalizedVideos[index];
    const newVideos = normalizedVideos.map((video, currentIndex) => {
      if (currentIndex !== index) return video;
      return {
        ...video,
        ...(typeof updates === 'function' ? updates(video) : updates)
      };
    });
    const nextVideo = newVideos[index];
    const previousVideoUrl = String(previousVideo?.videoUrl || previousVideo?.video_url || '').trim();
    const nextVideoUrl = String(nextVideo?.videoUrl || nextVideo?.video_url || '').trim();

    const nextColors = previousVideoUrl && previousVideoUrl !== nextVideoUrl
      ? (formData.colors || []).map((color) => {
          const nextMediaVideoUrls = normalizeStringArray(color.mediaVideoUrls || color.media_video_urls).map((videoUrl) => (
            videoUrl === previousVideoUrl ? nextVideoUrl : videoUrl
          )).filter(Boolean);

          return {
            ...color,
            mediaVideoUrls: nextMediaVideoUrls,
            media_video_urls: nextMediaVideoUrls
          };
        })
      : formData.colors;

    setFormData({ ...formData, videos: newVideos, colors: nextColors });
  };

  const updateVideoUrl = (index, value) => {
    updateVideo(index, { videoUrl: value });
  };

  const updateVideoPreviewDuration = (index, value) => {
    const numeric = Math.max(1, Math.min(30, Number(value) || 5));
    updateVideo(index, { previewDurationSeconds: numeric });
  };

  const toggleVideoFloatingPreview = (index, enabled) => {
    const normalizedVideos = normalizeProductVideos(formData.videos).map((video, currentIndex) => ({
      ...video,
      floatingPreviewEnabled: enabled ? currentIndex === index : false
    }));
    setFormData({ ...formData, videos: normalizedVideos });
  };

  const removeVideo = (index) => {
    const normalizedVideos = normalizeProductVideos(formData.videos);
    const removedVideoUrl = String(normalizedVideos[index]?.videoUrl || normalizedVideos[index]?.video_url || '').trim();
    const newVideos = normalizedVideos.filter((_, i) => i !== index);
    const newColors = (formData.colors || []).map((color) => {
      const nextMediaVideoUrls = normalizeStringArray(color.mediaVideoUrls || color.media_video_urls)
        .filter((videoUrl) => videoUrl !== removedVideoUrl);
      return {
        ...color,
        mediaVideoUrls: nextMediaVideoUrls,
        media_video_urls: nextMediaVideoUrls
      };
    });
    setFormData({ ...formData, videos: newVideos, colors: newColors });
    setConfirmDeleteVideoIndex(null);
    if (expandedVideoIndex === index) {
      setExpandedVideoIndex(null);
    } else if (expandedVideoIndex > index) {
      setExpandedVideoIndex(expandedVideoIndex - 1);
    }
  };

  const handleProductVideoUpload = async (e, index) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);

    const uploadData = new FormData();
    uploadData.append('video', file);
    uploadData.append('category_slug', formData.category_id ? categories.find(c => String(c.id) === String(formData.category_id))?.slug : 'sem-categoria');
    
    // Função local para gerar slug apenas para o nome do arquivo, igual ao que é feito no upload de imagens
    const makeSlug = (str) => {
      return (str || '')
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') || 'produto';
    };
    
    uploadData.append('product_slug', makeSlug(formData.name));

    try {
      const response = await axios.post('/api/upload/products-video', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.success) {
        updateVideoUrl(index, response.data.videoUrl);
        toast({ title: "Sucesso", description: "Vídeo enviado com sucesso." });
      } else {
        toast({ title: "Erro", description: response.data.message || "Erro no upload", variant: "destructive" });
      }
    } catch (error) {
      console.error("Upload video error:", error);
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao enviar vídeo.", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const getColorsForImage = (image) => {
    return (formData.colors || [])
      .map((color, index) => ({ color, index }))
      .filter(({ color }) => {
        if (color.linkedImageEditorId) {
          return color.linkedImageEditorId === image.editorId;
        }

        const fallbackPaths = [color.linkedImagePath, color.imagePath, color.thumbPath].filter(Boolean);
        return fallbackPaths.some((path) => [image.url, image.thumb].filter(Boolean).includes(path));
      });
  };

  const getColorSectionKey = (image, color, index) => `${image.editorId}-${color?.id || `draft-${index}`}`;
  const getColorFieldEditKey = (image, color, index, field) => `${getColorSectionKey(image, color, index)}-${field}`;
  const getColorFieldEditTitle = (isEditable) => (
    isEditable
      ? 'Campo liberado para edicao. Ao sair do campo, ele volta a travar.'
      : 'De 2 cliques para editar. Ao sair do campo, ele volta a travar.'
  );
  const getProductFieldEditTitle = (isEditable, isDisabled = false) => (
    isDisabled
      ? 'Este campo fica indisponivel quando houver cores cadastradas.'
      : getColorFieldEditTitle(isEditable)
  );
  const getProtectedColorInputClassName = (isEditable) => (
    `w-full border rounded-lg p-2.5 text-sm outline-none dark:border-gray-800 dark:text-gray-100 ${
      isEditable
        ? 'bg-white focus:ring-2 focus:ring-theme-primary dark:bg-gray-950'
        : 'cursor-pointer bg-gray-100/80 text-gray-600 dark:bg-gray-900/70 dark:text-gray-300'
    }`
  );
  const getProtectedProductInputClassName = (isEditable, isDisabled = false) => (
    `w-full border rounded-lg p-2.5 text-sm outline-none dark:border-gray-800 dark:text-gray-100 ${
      isDisabled
        ? 'cursor-not-allowed bg-gray-100/70 text-gray-400 opacity-60 dark:bg-gray-900/60 dark:text-gray-500'
        : isEditable
          ? 'bg-white focus:ring-2 focus:ring-theme-primary dark:bg-gray-950'
          : 'cursor-pointer bg-gray-100/80 text-gray-600 dark:bg-gray-900/70 dark:text-gray-300'
    }`
  );
  const unlockColorField = (event, image, color, index, field) => {
    const fieldKey = getColorFieldEditKey(image, color, index, field);
    const input = event.currentTarget;
    setEditableColorFields((prev) => ({
      ...prev,
      [fieldKey]: true
    }));
    window.requestAnimationFrame(() => {
      input.focus();
      if (typeof input.select === 'function') {
        input.select();
      }
    });
  };
  const lockColorField = (image, color, index, field) => {
    const fieldKey = getColorFieldEditKey(image, color, index, field);
    setEditableColorFields((prev) => {
      if (!prev[fieldKey]) return prev;
      const nextState = { ...prev };
      delete nextState[fieldKey];
      return nextState;
    });
  };
  const unlockProductField = (event, field, disabled = false) => {
    if (disabled) return;
    const input = event.currentTarget;
    setEditableProductFields((prev) => ({
      ...prev,
      [field]: true
    }));
    window.requestAnimationFrame(() => {
      input.focus();
      if (typeof input.select === 'function') {
        input.select();
      }
    });
  };
  const lockProductField = (field) => {
    setEditableProductFields((prev) => {
      if (!prev[field]) return prev;
      const nextState = { ...prev };
      delete nextState[field];
      return nextState;
    });
  };

  const renderColorSwatch = (color, options = {}) => {
    const fallbackShape = options.fallbackShape ?? formData.color_display_shape ?? 'round';
    const fallbackSvgPath = options.fallbackSvgPath ?? formData.color_display_svg_path ?? '';
    const fallbackFitMode = options.fallbackFitMode ?? formData.color_image_fit ?? 'cover';
    const shapeMode = getColorDisplayMode(
      options.shape ?? color?.displayShape ?? color?.display_shape ?? fallbackShape,
      options.svgPath ?? color?.displaySvgPath ?? color?.display_svg_path ?? fallbackSvgPath
    );
    const fitClass = getColorImageFitClass(options.fitMode ?? color?.imageFit ?? color?.image_fit ?? fallbackFitMode);
    const svgMaskStyle = getSvgMaskStyle(options.svgPath ?? color?.displaySvgPath ?? color?.display_svg_path ?? fallbackSvgPath);
    const isTextOnly = Boolean(color?.isTextOnly || color?.is_text_only);
    const imagePath = color?.imagePath || color?.image_path || '';
    const colorHex = color?.colorHex || color?.color_hex || '#e5e7eb';
    const sizeClass = options.sizeClass || 'w-20 h-20';
    const roundedClass = shapeMode === 'square' ? 'rounded-xl' : 'rounded-full';

    if (isTextOnly) {
      return (
        <span className={`relative ${sizeClass} shrink-0 flex items-center justify-center overflow-hidden border border-gray-200 bg-gray-50 px-1 text-center text-gray-700 shadow-inner ${roundedClass}`}>
          <span className={`${options.textClass || 'text-xs'} font-bold leading-tight break-words`}>
            {color?.name || 'TXT'}
          </span>
        </span>
      );
    }

    if (shapeMode === 'svg' && svgMaskStyle) {
      return (
        <span className={`relative ${sizeClass} shrink-0 flex items-center justify-center overflow-hidden`}>
          {imagePath ? (
            <img
              src={resolveImageUrl(imagePath)}
              alt={color?.name || 'Cor'}
              className={`w-full h-full ${fitClass}`}
              style={svgMaskStyle}
            />
          ) : (
            <span className="block w-full h-full" style={{ ...svgMaskStyle, backgroundColor: colorHex }} />
          )}
        </span>
      );
    }

    return (
      <span className={`relative ${sizeClass} shrink-0 flex items-center justify-center overflow-hidden border border-gray-200 shadow-inner ${imagePath ? 'bg-transparent' : 'bg-white'} ${roundedClass}`}>
        {imagePath ? (
          <img
            src={resolveImageUrl(imagePath)}
            alt={color?.name || 'Cor'}
            className={`w-full h-full ${fitClass}`}
          />
        ) : (
          <span className="block w-full h-full" style={{ backgroundColor: colorHex }} />
        )}
      </span>
    );
  };

  const getImageReferencePath = (image) => String(image?.url || image?.image_path || image?.thumb || image?.thumb_path || '').trim();
  const getVideoReferencePath = (video) => String(video?.videoUrl || video?.video_url || video?.url || '').trim();
  const getColorMediaImagePaths = (color) => normalizeStringArray(color?.mediaImagePaths || color?.media_image_paths || (color?.linkedImagePath ? [color.linkedImagePath] : []));
  const getColorMediaVideoUrls = (color) => normalizeStringArray(color?.mediaVideoUrls || color?.media_video_urls);
  const getVariationMediaItems = () => ([
    ...(formData.images || [])
      .map((img, idx) => ({
        type: 'image',
        key: `image-${img.editorId || idx}`,
        refPath: getImageReferencePath(img),
        previewPath: img.thumb || img.url || '',
        title: `Imagem ${idx + 1}${idx === 0 ? ' (Principal)' : ''}`,
        subtitle: img.alt || img.url || 'Sem descrição definida'
      }))
      .filter((item) => item.refPath),
    ...normalizeProductVideos(formData.videos)
      .map((video, idx) => ({
        type: 'video',
        key: `video-${video.id || idx}`,
        refPath: getVideoReferencePath(video),
        previewPath: '',
        title: `Vídeo ${idx + 1}`,
        subtitle: video.videoUrl || 'Sem URL definida',
        floatingPreviewEnabled: !!video.floatingPreviewEnabled
      }))
      .filter((item) => item.refPath)
  ]);
  const toggleColorMediaSelection = (index, mediaItem) => {
    setFormData((prev) => {
      const nextColors = [...prev.colors];
      const currentColor = nextColors[index] || {};
      const currentImagePaths = getColorMediaImagePaths(currentColor);
      const currentVideoUrls = getColorMediaVideoUrls(currentColor);

      if (mediaItem.type === 'image') {
        const nextImagePaths = currentImagePaths.includes(mediaItem.refPath)
          ? currentImagePaths.filter((pathValue) => pathValue !== mediaItem.refPath)
          : [...currentImagePaths, mediaItem.refPath];
        const primaryImagePath = nextImagePaths[0] || '';
        const linkedImage = (prev.images || []).find((image) => [image?.url, image?.thumb].filter(Boolean).includes(primaryImagePath));

        nextColors[index] = {
          ...currentColor,
          mediaImagePaths: nextImagePaths,
          media_image_paths: nextImagePaths,
          linkedImagePath: primaryImagePath,
          linkedImageEditorId: linkedImage?.editorId || null
        };
      } else {
        const nextVideoUrls = currentVideoUrls.includes(mediaItem.refPath)
          ? currentVideoUrls.filter((pathValue) => pathValue !== mediaItem.refPath)
          : [...currentVideoUrls, mediaItem.refPath];

        nextColors[index] = {
          ...currentColor,
          mediaVideoUrls: nextVideoUrls,
          media_video_urls: nextVideoUrls
        };
      }

      return { ...prev, colors: nextColors };
    });
  };

  const toggleAllColorMediaSelection = (index, isAllSelected) => {
    setFormData((prev) => {
      const nextColors = [...prev.colors];
      const currentColor = nextColors[index] || {};
      const variationMediaItems = [
        ...(prev.images || [])
          .map((img) => ({
            type: 'image',
            refPath: String(img?.url || img?.image_path || img?.thumb || img?.thumb_path || '').trim(),
            editorId: img?.editorId || null
          }))
          .filter((item) => item.refPath),
        ...(prev.videos || [])
          .map((video) => ({
            type: 'video',
            refPath: String(video?.videoUrl || video?.video_url || video?.url || '').trim()
          }))
          .filter((item) => item.refPath)
      ];

      if (isAllSelected) {
        nextColors[index] = {
          ...currentColor,
          mediaImagePaths: [],
          media_image_paths: [],
          mediaVideoUrls: [],
          media_video_urls: [],
          linkedImagePath: '',
          linkedImageEditorId: null
        };
      } else {
        const allImagePaths = variationMediaItems.filter(item => item.type === 'image').map(item => item.refPath);
        const allVideoUrls = variationMediaItems.filter(item => item.type === 'video').map(item => item.refPath);
        const primaryImagePath = allImagePaths[0] || '';
        const linkedImage = variationMediaItems.find(item => item.type === 'image' && item.refPath === primaryImagePath);

        nextColors[index] = {
          ...currentColor,
          mediaImagePaths: allImagePaths,
          media_image_paths: allImagePaths,
          mediaVideoUrls: allVideoUrls,
          media_video_urls: allVideoUrls,
          linkedImagePath: primaryImagePath,
          linkedImageEditorId: linkedImage?.editorId || null
        };
      }

      return { ...prev, colors: nextColors };
    });
  };

  const renderColorsSectionForImage = (image, imageIndex, options = {}) => {
    const linkedColors = options.linkedColors ?? getColorsForImage(image);
    const variationMediaItems = getVariationMediaItems();
    const sectionTitle = options.title || 'Cores e Variações';
    const sectionSubtitle = options.subtitle ?? `Imagem ${imageIndex + 1}`;
    const showCardSizeSettings = options.showCardSizeSettings ?? imageIndex === 0;
    const handleAddColor = options.onAddColor || (() => addColor());

    return (
      <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{sectionTitle}</h3>
            {sectionSubtitle ? (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {sectionSubtitle}
              </p>
            ) : null}
          </div>
          <div className="flex gap-4 items-center">
            <Button type="button" onClick={handleAddColor} className="btn-primary">
              <Plus className="w-4 h-4 mr-2" /> Adicionar Variação
            </Button>
          </div>
        </div>

        {showCardSizeSettings ? (
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 sm:w-72">Tamanho das cores no card (px)</label>
            <div className="w-full sm:w-72 flex items-center gap-2">
              <input
                type="range"
                min="18"
                max="60"
                step="1"
                value={clampCardColorSwatchSize(formData.card_color_swatch_size)}
                onChange={(e) => {
                  const nextValue = clampCardColorSwatchSize(e.target.value);
                  setFormData((prev) => ({ ...prev, card_color_swatch_size: nextValue }));
                  setCardColorSwatchSizeDraft(String(nextValue));
                }}
                className="w-full accent-theme-primary"
              />
              <input
                type="number"
                min="18"
                max="60"
                step="1"
                value={cardColorSwatchSizeDraft}
                onChange={(e) => setCardColorSwatchSizeDraft(e.target.value)}
                onBlur={commitCardColorSwatchSizeDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-20 p-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/30 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
              />
            </div>
          </div>
        ) : null}

        {linkedColors.length > 0 ? (
          <div className="space-y-4">
            {linkedColors.map(({ color, index }, linkedColorPosition) => {
              const sectionKey = getColorSectionKey(image, color, index);
              const stockEditable = Boolean(editableColorFields[getColorFieldEditKey(image, color, index, 'stock')]);
              const lowStockEditable = Boolean(editableColorFields[getColorFieldEditKey(image, color, index, 'lowStockAlertThreshold')]);
              const skuEditable = Boolean(editableColorFields[getColorFieldEditKey(image, color, index, 'sku')]);
              const blingEditable = Boolean(editableColorFields[getColorFieldEditKey(image, color, index, 'blingProductId')]);
              const olistEditable = Boolean(editableColorFields[getColorFieldEditKey(image, color, index, 'olistProductId')]);

              return (
              <div key={sectionKey} className="rounded-xl border border-gray-200 bg-white dark:bg-gray-900 dark:border-gray-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedColorSections((prev) => ({
                      ...prev,
                      [sectionKey]: !(prev[sectionKey] ?? false)
                    }))
                  }
                  className="w-full grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition"
                  style={selectionAccentStyles.selectedSurfaceStrong}
                >
                  <span className="min-w-0 flex items-center gap-3">
                    {renderColorSwatch(color, {
                      sizeClass: color.imagePath ? 'w-20 h-20' : 'w-16 h-16',
                      textClass: 'text-xs'
                    })}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">
                        {color.name?.trim() || `Opção ${index + 1}`}
                      </span>
                      <span className="block truncate text-base font-bold" style={selectionAccentStyles.accentText}>
                        {color.sku?.trim() || 'Sem SKU'}
                      </span>
                      <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                        {(expandedColorSections[sectionKey] ?? false)
                          ? 'Ativa'
                          : 'Clique para expandir'}
                      </span>
                    </span>
                  </span>
                  <span className="flex min-w-[72px] flex-col items-center justify-center px-2 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Mídias
                    </span>
                    <span className="text-2xl font-extrabold leading-none" style={selectionAccentStyles.accentText}>
                      {getColorMediaImagePaths(color).length + getColorMediaVideoUrls(color).length}
                    </span>
                  </span>
                  <span className="flex min-w-[72px] flex-col items-center justify-center px-2 text-center border-l border-gray-200/50 dark:border-gray-800/50">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Estoque
                    </span>
                    <span className="text-2xl font-extrabold leading-none" style={selectionAccentStyles.accentText}>
                      {color.stock === '' ? 0 : color.stock}
                    </span>
                  </span>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${(expandedColorSections[sectionKey] ?? false) ? 'rotate-180' : ''}`} />
                </button>
                <div className={(expandedColorSections[sectionKey] ?? false) ? 'block border-t border-gray-200 dark:border-gray-800' : 'hidden'}>
                  <div className="p-5 space-y-5 bg-gray-50/70 dark:bg-gray-950/20">
                    <div className="grid grid-cols-1 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.6fr)] gap-4 items-start">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase">Descrição da opção</label>
                          <input
                            type="text"
                            className="w-full border-2 border-gray-200 dark:border-gray-700 rounded-xl p-3 text-base font-bold text-gray-900 focus:border-theme-primary focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:text-gray-100 transition-all"
                            placeholder="Ex: Vermelho Intenso"
                            value={color.name}
                            onChange={(e) => updateColorField(index, 'name', e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase">Valor Unitário</label>
                          <MoneyInput
                            className="w-full border-2 border-green-200 bg-green-50/60 rounded-lg p-2.5 text-2xl font-black text-green-700 text-center focus:ring-2 focus:ring-theme-primary outline-none dark:bg-green-950/20 dark:border-green-800 dark:text-green-300"
                            value={color.supplierPrice || color.supplier_price || ''}
                            onChange={(val) => updateColorField(index, 'supplierPrice', val)}
                            placeholder="R$ 0,00"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase">Preço de Venda</label>
                          <MoneyInput
                            className="w-full border-2 border-indigo-200 bg-indigo-50/60 rounded-lg p-2.5 text-2xl font-black text-indigo-700 text-center focus:ring-2 focus:ring-theme-primary outline-none dark:bg-indigo-950/20 dark:border-indigo-800 dark:text-indigo-300"
                            value={color.price || ''}
                            onChange={(val) => updateColorField(index, 'price', val)}
                            placeholder="R$ 0,00"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase">Cor sólida</label>
                          <div className="flex items-center gap-3">
                            <input
                              type="color"
                              className="h-11 w-14 cursor-pointer rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-950"
                              value={color.colorHex || '#e5e7eb'}
                              onChange={(e) => updateColorField(index, 'colorHex', e.target.value)}
                            />
                            <input
                              type="text"
                              className="flex-1 border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                              placeholder="#e5e7eb"
                              value={color.colorHex || ''}
                              onChange={(e) => updateColorField(index, 'colorHex', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase">Imagem da opção</label>
                        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
                          <div className="flex flex-col sm:flex-row gap-3 items-start">
                            <div className="w-24 h-24 flex-shrink-0 flex items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                              {(color.imagePath || color.colorHex || color.isTextOnly || color.is_text_only) ? (
                                renderColorSwatch(color, {
                                  sizeClass: 'w-20 h-20',
                                  textClass: 'text-[10px]'
                                })
                              ) : (
                                <Image className="w-6 h-6 text-gray-400" />
                              )}
                            </div>
                            <div className="flex gap-2">
                              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
                                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Intensidade</p>
                                <VerticalPercentSlider
                                  value={color.textureIntensity ?? 100}
                                  onChange={(nextValue) => updateColorField(index, 'textureIntensity', nextValue)}
                                  label={`Controlar intensidade da textura da opcao ${index + 1}`}
                                />
                              </div>
                              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
                                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Transparencia</p>
                                <VerticalPercentSlider
                                  value={color.textureOpacity ?? 100}
                                  onChange={(nextValue) => updateColorField(index, 'textureOpacity', nextValue)}
                                  label={`Controlar transparencia da textura da opcao ${index + 1}`}
                                />
                              </div>
                            </div>
                            <div className="flex-1 space-y-2 w-full">
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                id={`upload-color-img-${index}`}
                                onChange={(e) => handleColorImageUpload(e, index)}
                                disabled={uploadingImage}
                              />
                              <input
                                type="text"
                                className="w-full border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                placeholder="Ou cole a URL..."
                                value={color.imagePath || ''}
                                onChange={(e) => updateColorField(index, 'imagePath', e.target.value)}
                              />
                              <div className="flex gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (uploadingImage) return;
                                    const input = document.getElementById(`upload-color-img-${index}`);
                                    if (input) input.click();
                                  }}
                                  disabled={uploadingImage}
                                  className="text-[11px] font-bold px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                  style={{ ...selectionAccentStyles.selectedSurface, ...selectionAccentStyles.accentText }}
                                >
                                  <FileImage className="w-3.5 h-3.5" />
                                  {color.imagePath ? 'Alterar Imagem da Opção' : 'Upload de Imagem da Opção'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateColorField(index, 'imagePath', '')}
                                  disabled={!color.imagePath}
                                  className="text-[11px] font-bold px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 rounded transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Excluir Imagem da Opção
                                </button>
                              </div>
                              <div className="mt-2 grid gap-2">
                                <label className="inline-flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300">
                                  <input
                                    type="checkbox"
                                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-950"
                                    checked={!!color.textureRemoveLightingEnabled}
                                    onChange={(e) => updateColorField(index, 'textureRemoveLightingEnabled', e.target.checked)}
                                  />
                                  <span>
                                    <span className="block font-semibold">Remover iluminacao da amostra</span>
                                    <span className="block text-[11px] text-gray-500 dark:text-gray-400">Neutraliza luz e sombra da foto original da textura sem alterar o formato do brilho.</span>
                                  </span>
                                </label>
                                <label className="inline-flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300">
                                  <input
                                    type="checkbox"
                                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-950"
                                    checked={!!color.textureUniformBrightnessEnabled}
                                    onChange={(e) => updateColorField(index, 'textureUniformBrightnessEnabled', e.target.checked)}
                                  />
                                  <span>
                                    <span className="block font-semibold">Uniformizar brilho e glitter</span>
                                    <span className="block text-[11px] text-gray-500 dark:text-gray-400">Distribui melhor os reflexos na boca para reduzir pontos muito concentrados.</span>
                                  </span>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <label className="block text-sm font-bold text-gray-900 dark:text-gray-100 uppercase">Mídias exibidas no site para esta variação</label>
                          <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                            Selecione quais fotos e vídeos da aba Mídia serão carregados na galeria quando esta variação for clicada.
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-gray-900 dark:text-gray-100">
                            {getColorMediaImagePaths(color).length + getColorMediaVideoUrls(color).length} selecionados
                          </span>
                          {variationMediaItems.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const selectedMediaCount = getColorMediaImagePaths(color).length + getColorMediaVideoUrls(color).length;
                                const isAllSelected = selectedMediaCount === variationMediaItems.length && variationMediaItems.length > 0;
                                toggleAllColorMediaSelection(index, isAllSelected);
                              }}
                              className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-3 py-1 text-sm font-black uppercase tracking-wide text-green-700 shadow-sm dark:border-green-500/30 dark:bg-green-900/20 dark:text-green-300 transition-all hover:bg-green-100 dark:hover:bg-green-900/40"
                            >
                              {(getColorMediaImagePaths(color).length + getColorMediaVideoUrls(color).length) === variationMediaItems.length && variationMediaItems.length > 0
                                ? 'Desmarcar Todas'
                                : 'Selecionar Todas'}
                            </button>
                          )}
                        </div>
                      </div>

                      {variationMediaItems.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                          {variationMediaItems.map((mediaItem) => {
                            const isSelected = mediaItem.type === 'image'
                              ? getColorMediaImagePaths(color).includes(mediaItem.refPath)
                              : getColorMediaVideoUrls(color).includes(mediaItem.refPath);

                            return (
                              <button
                                key={`${sectionKey}-${mediaItem.key}`}
                                type="button"
                                onClick={() => toggleColorMediaSelection(index, mediaItem)}
                                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                                  isSelected
                                    ? 'border-theme-primary bg-theme-primary/5 shadow-sm'
                                    : 'border-gray-200 bg-gray-50 hover:border-theme-primary/40 hover:bg-theme-primary/5 dark:border-gray-800 dark:bg-gray-900/60'
                                }`}
                              >
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
                                  {mediaItem.type === 'image' && mediaItem.previewPath ? (
                                    <img
                                      src={resolveImageUrl(mediaItem.previewPath)}
                                      alt={mediaItem.title}
                                      className="h-full w-full object-cover"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-gray-400 dark:text-gray-500">
                                      <Video className="h-5 w-5" />
                                      <span className="text-[10px] font-bold uppercase">Vídeo</span>
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{mediaItem.title}</span>
                                    {mediaItem.type === 'video' && mediaItem.floatingPreviewEnabled ? (
                                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                                        Preview flutuante
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">{mediaItem.subtitle}</p>
                                </div>
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                  isSelected
                                    ? 'border-theme-primary bg-theme-primary text-white'
                                    : 'border-gray-300 text-transparent dark:border-gray-700'
                                }`}>
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center dark:border-gray-800 dark:bg-gray-900/40">
                          <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                            Adicione imagens ou vídeos na aba Mídia para poder vinculá-los a esta variação.
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-stretch">
                      <div className="flex h-full flex-col space-y-2 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                        <label className="text-xs font-bold text-gray-500 uppercase">Estoque da variação</label>
                        <input
                          type="number"
                          min="0"
                          readOnly={!stockEditable}
                          title={getColorFieldEditTitle(stockEditable)}
                          className={getProtectedColorInputClassName(stockEditable)}
                          placeholder="0"
                          value={color.stock ?? ''}
                          onDoubleClick={(event) => unlockColorField(event, image, color, index, 'stock')}
                          onBlur={() => lockColorField(image, color, index, 'stock')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                          onChange={(e) => updateColorField(index, 'stock', sanitizeStockInput(e.target.value))}
                        />
                        <div className="space-y-2 pt-3">
                          <label className="text-xs font-bold text-gray-500 uppercase">Aviso de estoque baixo</label>
                          <input
                            type="number"
                            min="0"
                            readOnly={!lowStockEditable}
                            title={getColorFieldEditTitle(lowStockEditable)}
                            className={getProtectedColorInputClassName(lowStockEditable)}
                            placeholder="Opcional"
                            value={color.lowStockAlertThreshold ?? ''}
                            onDoubleClick={(event) => unlockColorField(event, image, color, index, 'lowStockAlertThreshold')}
                            onBlur={() => lockColorField(image, color, index, 'lowStockAlertThreshold')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
                            }}
                            onChange={(e) => updateColorField(index, 'lowStockAlertThreshold', sanitizeStockInput(e.target.value))}
                          />
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            Quando o estoque desta cor chegar nesse número ou abaixo, o site exibe o alerta acima do preço.
                          </p>
                        </div>
                      </div>
                      <div className="flex h-full flex-col space-y-2 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                        <label className="text-xs font-bold text-gray-500 uppercase">SKU da variação</label>
                        <input
                          type="text"
                          readOnly={!skuEditable}
                          title={getColorFieldEditTitle(skuEditable)}
                          className={getProtectedColorInputClassName(skuEditable)}
                          placeholder="Gerado automaticamente"
                          value={color.sku || ''}
                          onDoubleClick={(event) => unlockColorField(event, image, color, index, 'sku')}
                          onBlur={() => lockColorField(image, color, index, 'sku')}
                          onChange={(e) => updateColorField(index, 'sku', e.target.value)}
                        />
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          Usa o `SKU` do produto + um código curto da cor. Se editar manualmente, o valor deixa de ser sincronizado automaticamente.
                        </p>
                      </div>
                      <div className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase text-gray-500">Integrações ERP</span>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400">
                            Passe o mouse no campo e dê 2 cliques para editar
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-500 uppercase">Bling ID da variação</label>
                            <input
                              type="number"
                              min="1"
                              readOnly={!blingEditable}
                              title={getColorFieldEditTitle(blingEditable)}
                              className={getProtectedColorInputClassName(blingEditable)}
                              placeholder="Opcional"
                              value={color.blingProductId || ''}
                              onDoubleClick={(event) => unlockColorField(event, image, color, index, 'blingProductId')}
                              onBlur={() => lockColorField(image, color, index, 'blingProductId')}
                              onChange={(e) => updateColorField(index, 'blingProductId', e.target.value.replace(/[^\d]/g, ''))}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-500 uppercase">Olist ID da variação</label>
                            <input
                              type="number"
                              min="1"
                              readOnly={!olistEditable}
                              title={getColorFieldEditTitle(olistEditable)}
                              className={getProtectedColorInputClassName(olistEditable)}
                              placeholder="Opcional"
                              value={color.olistProductId || ''}
                              onDoubleClick={(event) => unlockColorField(event, image, color, index, 'olistProductId')}
                              onBlur={() => lockColorField(image, color, index, 'olistProductId')}
                              onChange={(e) => updateColorField(index, 'olistProductId', e.target.value.replace(/[^\d]/g, ''))}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_1fr] gap-4">
                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:bg-gray-900 dark:border-gray-800">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Formato da variação</label>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateColorField(index, 'displayShape', 'round')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                              (color.displayShape || 'round') === 'round'
                                ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                          >
                            Redondo
                          </button>
                          <button
                            type="button"
                            onClick={() => updateColorField(index, 'displayShape', 'square')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                              color.displayShape === 'square'
                                ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                          >
                            Quadrado
                          </button>
                          <button
                            type="button"
                            onClick={() => updateColorField(index, 'displayShape', 'svg')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                              color.displayShape === 'svg'
                                ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                          >
                            SVG
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:bg-gray-900 dark:border-gray-800">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Imagem dentro da variação</label>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateColorField(index, 'imageFit', 'cover')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                              (color.imageFit || 'cover') !== 'contain'
                                ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                          >
                            Expandir
                          </button>
                          <button
                            type="button"
                            onClick={() => updateColorField(index, 'imageFit', 'contain')}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${
                              color.imageFit === 'contain'
                                ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                          >
                            Enquadrar
                          </button>
                        </div>
                      </div>
                    </div>
                    {color.displayShape === 'svg' && (
                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:bg-gray-900 dark:border-gray-800">
                        <div className="grid grid-cols-1 xl:grid-cols-[160px_minmax(0,1fr)] gap-4 items-start">
                          <div className="space-y-2">
                            <label className="block text-xs font-bold text-gray-500 uppercase">Previa do SVG</label>
                            <div className="w-32 h-32 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center dark:border-gray-700 dark:bg-gray-950">
                              {color.displaySvgPath ? (
                                <img
                                  src={resolveImageUrl(color.displaySvgPath)}
                                  alt="Formato SVG"
                                  className="w-full h-full object-contain p-3"
                                />
                              ) : (
                                <FileImage className="w-7 h-7 text-gray-400" />
                              )}
                            </div>
                          </div>
                          <div className="space-y-3">
                            <input
                              id={`upload-color-shape-svg-${index}`}
                              type="file"
                              accept=".svg,image/svg+xml"
                              className="hidden"
                              onChange={(e) => handleColorSvgUpload(e, index)}
                              disabled={uploadingImage}
                            />
                            <div className="space-y-2">
                              <label className="block text-xs font-bold text-gray-500 uppercase">Arquivo SVG</label>
                              <input
                                type="text"
                                className="w-full border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                placeholder="Ou cole a URL do SVG..."
                                value={color.displaySvgPath || ''}
                                onChange={(e) => updateColorField(index, 'displaySvgPath', e.target.value)}
                              />
                            </div>
                            <div className="flex gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  if (uploadingImage) return;
                                  const input = document.getElementById(`upload-color-shape-svg-${index}`);
                                  if (input) input.click();
                                }}
                                disabled={uploadingImage}
                                className="text-[11px] font-bold px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                style={{ ...selectionAccentStyles.selectedSurface, ...selectionAccentStyles.accentText }}
                              >
                                <FileImage className="w-3.5 h-3.5" />
                                {color.displaySvgPath ? 'Trocar SVG' : 'Upload de SVG'}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateColorField(index, 'displaySvgPath', '')}
                                disabled={!color.displaySvgPath}
                                className="text-[11px] font-bold px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 rounded transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Excluir SVG
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                      <div className="flex flex-wrap items-center gap-4">
                        <label htmlFor={`color_text_only_${index}`} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                          <input
                            type="checkbox"
                            id={`color_text_only_${index}`}
                            className="w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                            checked={color.isTextOnly || color.is_text_only || false}
                            onChange={(e) => updateColorField(index, 'isTextOnly', e.target.checked)}
                          />
                          Apenas Texto
                        </label>
                        <label htmlFor={`color_active_${index}`} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                          <input
                            type="checkbox"
                            id={`color_active_${index}`}
                            className="w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                            checked={color.isActive !== false}
                            onChange={(e) => updateColorField(index, 'isActive', e.target.checked)}
                          />
                          Ativo
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-950">
                          <label className="text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                            Posição
                          </label>
                          <select
                            value={linkedColorPosition + 1}
                            onChange={(e) =>
                              moveColorToDisplayPosition(
                                index,
                                linkedColors.map(({ index: linkedIndex }) => linkedIndex),
                                Number(e.target.value) - 1
                              )
                            }
                            className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                          >
                            {linkedColors.map((_, position) => (
                              <option key={position} value={position + 1}>
                                {position + 1}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeColor(index)}
                          className="p-2 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors ml-1"
                          title="Remover opção"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        ) : (
          <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl dark:border-gray-800">
            <Layers className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">Nenhuma cor vinculada a esta imagem.</p>
            <p className="text-sm text-gray-400 mt-1">Clique no botão acima para adicionar variações para esta imagem.</p>
          </div>
        )}
      </div>
    );
  };

  const addSpec = () => {
    setFormData({ ...formData, specs: [...formData.specs, { label: '', value: '' }] });
  };

  const updateSpec = (index, field, value) => {
    const newSpecs = [...formData.specs];
    newSpecs[index][field] = value;
    setFormData({ ...formData, specs: newSpecs });
  };

  const removeSpec = (index) => {
    const newSpecs = formData.specs.filter((_, i) => i !== index);
    setFormData({ ...formData, specs: newSpecs });
  };

  const syncProductContentSectionsState = (sections, nextVisibility = {}) => {
    const showDescription = nextVisibility.show_description ?? formData.show_description;
    const showDetails = nextVisibility.show_details ?? formData.show_details;
    const showCopyImage = nextVisibility.show_copy_image ?? formData.show_copy_image;
    return normalizeProductContentSections(sections, {
      showDescription,
      showDetails,
      showCopyImage
    });
  };

  const setProductContentSections = (updater, nextVisibility = {}) => {
    setFormData((prev) => {
      const previousSections = syncProductContentSectionsState(prev.content_sections, {
        show_description: prev.show_description,
        show_details: prev.show_details,
        show_copy_image: prev.show_copy_image
      });
      const nextSections = typeof updater === 'function' ? updater(previousSections) : updater;
      const showDescription = nextVisibility.show_description ?? prev.show_description;
      const showDetails = nextVisibility.show_details ?? prev.show_details;
      const showCopyImage = nextVisibility.show_copy_image ?? prev.show_copy_image;

      return {
        ...prev,
        show_description: showDescription,
        show_details: showDetails,
        show_copy_image: showCopyImage,
        content_sections: normalizeProductContentSections(nextSections, {
          showDescription,
          showDetails,
          showCopyImage
        })
      };
    });
  };

  const toggleContentSectionEditor = (sectionId) => {
    setExpandedContentSectionEditors((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const handleContentSectionTitleChange = (sectionId, value) => {
    setProductContentSections((sections) => (
      sections.map((section) => (
        section.id === sectionId
          ? { ...section, title: value }
          : section
      ))
    ));
  };

  const handleContentSectionContentChange = (sectionId, value) => {
    setProductContentSections((sections) => (
      sections.map((section) => (
        section.id === sectionId && section.type === 'custom_text'
          ? { ...section, content: value }
          : section
      ))
    ));
  };

  const handleContentSectionEnabledChange = (sectionId, enabled) => {
    const normalizedSections = syncProductContentSectionsState(formData.content_sections);
    const targetSection = normalizedSections.find((section) => section.id === sectionId);
    if (!targetSection) return;

    const nextVisibility = {};
    if (targetSection.type === 'description') nextVisibility.show_description = enabled;
    if (targetSection.type === 'specs') nextVisibility.show_details = enabled;
    if (targetSection.type === 'copy_image') nextVisibility.show_copy_image = enabled;

    setProductContentSections((sections) => (
      sections.map((section) => (
        section.id === sectionId
          ? { ...section, enabled }
          : section
      ))
    ), nextVisibility);
  };

  const handleContentSectionLockedChange = (sectionId, locked) => {
    setProductContentSections((sections) => (
      sections.map((section) => (
        section.id === sectionId
          ? { ...section, locked }
          : section
      ))
    ));
  };

  const handleContentSectionOrderChange = (sectionId, targetOrder) => {
    setProductContentSections((sections) => moveProductContentSectionToOrder(sections, sectionId, targetOrder));
  };

  const handleAddCustomContentSection = () => {
    const newSectionId = createProductContentSectionId();
    setProductContentSections((sections) => ([
      ...sections,
      {
        id: newSectionId,
        type: 'custom_text',
        title: `Nova sessão ${sections.filter((section) => section.type === 'custom_text').length + 1}`,
        enabled: true,
        locked: false,
        sortOrder: sections.length + 1,
        content: ''
      }
    ]));
    setExpandedContentSectionEditors((prev) => ({ ...prev, [newSectionId]: true }));
    setContentSectionsPreviewOpenId(newSectionId);
  };

  const handleRemoveCustomContentSection = (sectionId) => {
    setProductContentSections((sections) => sections.filter((section) => section.id !== sectionId));
    setExpandedContentSectionEditors((prev) => {
      const nextState = { ...prev };
      delete nextState[sectionId];
      return nextState;
    });
    setContentSectionsPreviewOpenId((current) => (current === sectionId ? null : current));
  };

  const handleConfirmDeleteProduct = async () => {
    if (!editingProduct) return;
    try {
      await axios.delete(`/api/products/${editingProduct.id}`);
      toast({ title: "Sucesso", description: "Produto removido." });
      await refreshAllProducts();
      setIsModalOpen(false);
      setConfirmDeleteProduct(false);
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao remover produto.", variant: "destructive" });
    }
  };

  const handleConfirmDeleteBrand = async () => {
    if (!confirmDeleteBrand?.id) return;
    try {
      await axios.delete(`/api/products/brands/${confirmDeleteBrand.id}`);
      await fetchBrands();
      if (String(formData.brand_id) === String(confirmDeleteBrand.id)) {
        setFormData({ ...formData, brand_id: '' });
      }
      toast({ title: "Sucesso", description: "Marca excluída." });
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao excluir marca.", variant: "destructive" });
    } finally {
      setConfirmDeleteBrand(null);
    }
  };

  const handleConfirmDeleteSupplier = async () => {
    if (!confirmDeleteSupplier?.id) return;
    try {
      await axios.delete(`/api/products/suppliers/${confirmDeleteSupplier.id}`);
      await fetchSuppliers();
      if (String(formData.supplier_id) === String(confirmDeleteSupplier.id)) {
        setFormData({ ...formData, supplier_id: '' });
      }
      toast({ title: "Sucesso", description: "Fornecedor excluído." });
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao excluir fornecedor.", variant: "destructive" });
    } finally {
      setConfirmDeleteSupplier(null);
    }
  };

  const confirmAddCategory = () => {
    if (newCategoryName && newCategoryName.trim() !== "") {
      const id = newCategoryName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (shippingCategories.some(cat => cat.id === id)) {
        toast({ title: "Atenção", description: "Esta categoria já existe.", variant: "warning" });
        return;
      }

      setShippingCategories([...shippingCategories, { id, label: newCategoryName.trim() }]);
      setFormData({ ...formData, shipping_category: id });
      toast({ title: "Sucesso", description: "Categoria de frete adicionada!" });
      setNewCategoryName('');
      setIsAddingCategory(false);
    }
  };

  const handleStartAddBrand = () => {
    setBrandNameDraft('');
    setBrandImageDraft('');
    setIsAddingBrand(true);
    setIsEditingBrand(false);
  };

  const handleStartEditBrand = () => {
    if (!formData.brand_id) {
      toast({ title: "Atenção", description: "Selecione uma marca para editar.", variant: "warning" });
      return;
    }
    const currentBrand = brands.find(b => String(b.id) === String(formData.brand_id));
    setBrandNameDraft(currentBrand?.name || '');
    setBrandImageDraft(currentBrand?.image_path || '');
    setIsEditingBrand(true);
    setIsAddingBrand(false);
  };

  const cancelBrandForm = () => {
    setBrandNameDraft('');
    setBrandImageDraft('');
    setIsAddingBrand(false);
    setIsEditingBrand(false);
  };

  const handleBrandImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const brandSlug = slugify(brandNameDraft || currentSelectedBrand?.name || 'marca');
    const formUpload = new FormData();
    formUpload.append('image', file);
    formUpload.append('category_slug', 'brands');
    formUpload.append('product_slug', brandSlug);
    formUpload.append('product_name', brandNameDraft || currentSelectedBrand?.name || 'marca');
    formUpload.append('variant', 'brand');

    setUploadingBrandImage(true);
    try {
      const response = await axios.post('/api/upload/products', formUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (response.data.success) {
        setBrandImageDraft(response.data.imageUrl || '');
        toast({ title: "Sucesso", description: "Imagem da marca enviada e convertida para WebP!" });
      }
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao enviar a imagem da marca.", variant: "destructive" });
    } finally {
      setUploadingBrandImage(false);
      e.target.value = '';
    }
  };

  const confirmAddBrand = async () => {
    if (!brandNameDraft || !brandNameDraft.trim()) {
      toast({ title: "Atenção", description: "Informe o nome da marca.", variant: "warning" });
      return;
    }
    try {
      await axios.post('/api/products/brands', { name: brandNameDraft.trim(), image_path: brandImageDraft || null });
      const updatedBrands = await fetchBrands();
      const created = updatedBrands.find(b => b.name.toLowerCase() === brandNameDraft.trim().toLowerCase());
      if (created) {
        setFormData({ ...formData, brand_id: String(created.id) });
      }
      toast({ title: "Sucesso", description: "Marca adicionada!" });
      cancelBrandForm();
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao adicionar marca.", variant: "destructive" });
    }
  };

  const confirmUpdateBrand = async () => {
    if (!formData.brand_id) {
      toast({ title: "Atenção", description: "Selecione uma marca para editar.", variant: "warning" });
      return;
    }
    if (!brandNameDraft || !brandNameDraft.trim()) {
      toast({ title: "Atenção", description: "Informe o nome da marca.", variant: "warning" });
      return;
    }
    try {
      await axios.put(`/api/products/brands/${formData.brand_id}`, { name: brandNameDraft.trim(), image_path: brandImageDraft || null });
      await fetchBrands();
      toast({ title: "Sucesso", description: "Marca atualizada!" });
      cancelBrandForm();
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao atualizar marca.", variant: "destructive" });
    }
  };

  const handleDeleteBrand = async () => {
    if (!formData.brand_id) {
      toast({ title: "Atenção", description: "Selecione uma marca para excluir.", variant: "warning" });
      return;
    }
    const currentBrand = brands.find(b => String(b.id) === String(formData.brand_id));
    setConfirmDeleteBrand({ id: formData.brand_id, name: currentBrand?.name || '' });
  };

  const handleStartAddSupplier = () => {
    setSupplierNameDraft('');
    setIsAddingSupplier(true);
    setIsEditingSupplier(false);
  };

  const handleStartEditSupplier = () => {
    if (!formData.supplier_id) {
      toast({ title: "Atenção", description: "Selecione um fornecedor para editar.", variant: "warning" });
      return;
    }
    const currentSupplier = suppliers.find((supplier) => String(supplier.id) === String(formData.supplier_id));
    setSupplierNameDraft(currentSupplier?.name || '');
    setIsEditingSupplier(true);
    setIsAddingSupplier(false);
  };

  const cancelSupplierForm = () => {
    setSupplierNameDraft('');
    setIsAddingSupplier(false);
    setIsEditingSupplier(false);
  };

  const confirmAddSupplier = async () => {
    if (!supplierNameDraft || !supplierNameDraft.trim()) {
      toast({ title: "Atenção", description: "Informe o nome do fornecedor.", variant: "warning" });
      return;
    }
    try {
      await axios.post('/api/products/suppliers', { name: supplierNameDraft.trim() });
      const updatedSuppliers = await fetchSuppliers();
      const created = updatedSuppliers.find((supplier) => supplier.name.toLowerCase() === supplierNameDraft.trim().toLowerCase());
      if (created) {
        setFormData({ ...formData, supplier_id: String(created.id) });
      }
      toast({ title: "Sucesso", description: "Fornecedor adicionado!" });
      cancelSupplierForm();
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao adicionar fornecedor.", variant: "destructive" });
    }
  };

  const confirmUpdateSupplier = async () => {
    if (!formData.supplier_id) {
      toast({ title: "Atenção", description: "Selecione um fornecedor para editar.", variant: "warning" });
      return;
    }
    if (!supplierNameDraft || !supplierNameDraft.trim()) {
      toast({ title: "Atenção", description: "Informe o nome do fornecedor.", variant: "warning" });
      return;
    }
    try {
      await axios.put(`/api/products/suppliers/${formData.supplier_id}`, { name: supplierNameDraft.trim() });
      await fetchSuppliers();
      toast({ title: "Sucesso", description: "Fornecedor atualizado!" });
      cancelSupplierForm();
    } catch (error) {
      toast({ title: "Erro", description: error.response?.data?.message || "Falha ao atualizar fornecedor.", variant: "destructive" });
    }
  };

  const handleDeleteSupplier = async () => {
    if (!formData.supplier_id) {
      toast({ title: "Atenção", description: "Selecione um fornecedor para excluir.", variant: "warning" });
      return;
    }
    const currentSupplier = suppliers.find((supplier) => String(supplier.id) === String(formData.supplier_id));
    setConfirmDeleteSupplier({ id: formData.supplier_id, name: currentSupplier?.name || '' });
  };

  const confirmAddProductType = () => {
    if (newProductTypeName && newProductTypeName.trim() !== "") {
      const id = newProductTypeName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (productTypes.some(type => type.id === id)) {
        toast({ title: "Atenção", description: "Este tipo de produto já existe.", variant: "warning" });
        return;
      }

      setProductTypes([...productTypes, { id, label: newProductTypeName.trim() }]);
      setFormData({ ...formData, product_type: id });
      toast({ title: "Sucesso", description: "Tipo de produto adicionado!" });
      setNewProductTypeName('');
      setIsAddingProductType(false);
    }
  };

  const confirmAddOrigin = () => {
    if (newOriginName && newOriginName.trim() !== "") {
      const id = newOriginName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (origins.some(origin => origin.id === id)) {
        toast({ title: "Atenção", description: "Esta origem já existe.", variant: "warning" });
        return;
      }

      setOrigins([...origins, { id, label: newOriginName.trim() }]);
      setFormData({ ...formData, origin: id });
      toast({ title: "Sucesso", description: "Origem adicionada!" });
      setNewOriginName('');
      setIsAddingOrigin(false);
    }
  };

  const confirmAddFiscalClass = () => {
    if (newFiscalClassName && newFiscalClassName.trim() !== "") {
      const id = newFiscalClassName.toLowerCase().trim().replace(/\s+/g, '_');
      
      // Check if already exists
      if (fiscalClasses.some(fc => fc.id === id)) {
        toast({ title: "Atenção", description: "Esta classe fiscal já existe.", variant: "warning" });
        return;
      }

      setFiscalClasses([...fiscalClasses, { id, label: newFiscalClassName.trim() }]);
      setFormData({ ...formData, fiscal_class: id });
      toast({ title: "Sucesso", description: "Classe fiscal adicionada!" });
      setNewFiscalClassName('');
      setIsAddingFiscalClass(false);
    }
  };

  const handleDeleteShippingCategory = () => {
    const currentId = formData.shipping_category;
    if (!currentId) return;

    if (shippingCategories.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos uma categoria.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'shippingCategory' });
  };

  const executeDeleteShippingCategory = () => {
    const currentId = formData.shipping_category;
    const newCategories = shippingCategories.filter(c => c.id !== currentId);
    setShippingCategories(newCategories);
    setFormData({ ...formData, shipping_category: newCategories[0].id });
    toast({ title: "Sucesso", description: "Categoria removida." });
    setConfirmDeleteMeta(null);
  };

  const handleDeleteProductType = () => {
    const currentId = formData.product_type;
    if (!currentId) return;

    if (productTypes.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos um tipo de produto.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'productType' });
  };

  const executeDeleteProductType = () => {
    const currentId = formData.product_type;
    const newTypes = productTypes.filter(t => t.id !== currentId);
    setProductTypes(newTypes);
    setFormData({ ...formData, product_type: newTypes[0].id });
    toast({ title: "Sucesso", description: "Tipo de produto removido." });
    setConfirmDeleteMeta(null);
  };

  const handleDeleteOrigin = () => {
    const currentId = formData.origin;
    if (!currentId) return;

    if (origins.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos uma origem.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'origin' });
  };

  const executeDeleteOrigin = () => {
    const currentId = formData.origin;
    const newOrigins = origins.filter(o => o.id !== currentId);
    setOrigins(newOrigins);
    setFormData({ ...formData, origin: newOrigins[0].id });
    toast({ title: "Sucesso", description: "Origem removida." });
    setConfirmDeleteMeta(null);
  };

  const handleDeleteFiscalClass = () => {
    const currentId = formData.fiscal_class;
    if (!currentId) return;

    if (fiscalClasses.length <= 1) {
        toast({ title: "Erro", description: "Você deve manter pelo menos uma classe fiscal.", variant: "destructive" });
        return;
    }

    setConfirmDeleteMeta({ type: 'fiscalClass' });
  };

  const executeDeleteFiscalClass = () => {
    const currentId = formData.fiscal_class;
    const newClasses = fiscalClasses.filter(fc => fc.id !== currentId);
    setFiscalClasses(newClasses);
    setFormData({ ...formData, fiscal_class: newClasses[0].id });
    toast({ title: "Sucesso", description: "Classe fiscal removida." });
    setConfirmDeleteMeta(null);
  };

  const confirmMetaTitle = confirmDeleteMeta?.type === 'productType'
    ? 'Excluir tipo de produto?'
    : confirmDeleteMeta?.type === 'origin'
      ? 'Excluir origem?'
      : confirmDeleteMeta?.type === 'shippingCategory'
        ? 'Excluir categoria de frete?'
        : confirmDeleteMeta?.type === 'fiscalClass'
          ? 'Excluir classe fiscal?'
          : '';

  const confirmMetaTarget = confirmDeleteMeta?.type === 'productType'
    ? (productTypes.find((type) => type.id === formData.product_type)?.label || '')
    : confirmDeleteMeta?.type === 'origin'
      ? (origins.find((origin) => origin.id === formData.origin)?.label || '')
      : confirmDeleteMeta?.type === 'shippingCategory'
        ? (shippingCategories.find((category) => category.id === formData.shipping_category)?.label || '')
        : confirmDeleteMeta?.type === 'fiscalClass'
          ? (fiscalClasses.find((fiscalClass) => fiscalClass.id === formData.fiscal_class)?.label || '')
          : '';

  const confirmMetaDescription = confirmDeleteMeta
    ? `Tem certeza que deseja excluir${confirmMetaTarget ? ` "${confirmMetaTarget}"` : ''}?`
    : '';

  const handleConfirmDeleteMeta = () => {
    if (!confirmDeleteMeta) return;
    if (confirmDeleteMeta.type === 'productType') executeDeleteProductType();
    if (confirmDeleteMeta.type === 'origin') executeDeleteOrigin();
    if (confirmDeleteMeta.type === 'shippingCategory') executeDeleteShippingCategory();
    if (confirmDeleteMeta.type === 'fiscalClass') executeDeleteFiscalClass();
  };

  return (
    <div>
      <div className="flex flex-col gap-4 mb-8 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="group relative inline-block">
            <h1
              className="cursor-help select-none text-3xl font-bold text-gray-800 dark:text-gray-100"
              onClick={handleProductsTitleClick}
            >
              Produtos
            </h1>
            <div className="pointer-events-none absolute left-0 top-full z-20 mt-2 hidden w-max max-w-xs rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 shadow-lg group-hover:block dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
              Clique 3 vezes rapidamente no titulo para mostrar ou ocultar estes botoes.
            </div>
          </div>
          <p className="text-gray-500 dark:text-gray-400">Gerencie seu catálogo de produtos</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCreateCopyFolders}
            disabled={creatingCopyFolders || filteredProducts.length === 0}
            className="gap-2"
          >
            <Copy className="w-4 h-4" />
            {creatingCopyFolders ? 'Gerando...' : 'Pasta Copy'}
          </Button>
          <Button onClick={handleNewProduct} className="bg-theme-primary hover:bg-theme-primary/90">
            <Plus className="w-4 h-4 mr-2" />
            Novo Produto
          </Button>
        </div>
      </div>

      {showHiddenMaintenanceButtons && (
        <div className="mb-6 rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100">Preencher SKUs antigos das cores</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Gera os `SKU`s vazios em `product_color_options` usando o `SKU` do produto + um codigo curto da cor.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-gray-500">Limite por execucao</label>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  className="w-full rounded-lg border p-2.5 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 sm:w-40"
                  value={colorSkuBackfillLimit}
                  onChange={(e) => setColorSkuBackfillLimit(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={handleBackfillColorSkus}
                disabled={backfillingColorSkus || products.length === 0}
              >
                <RefreshCw className={`h-4 w-4 ${backfillingColorSkus ? 'animate-spin' : ''}`} />
                {backfillingColorSkus ? 'Preenchendo SKUs...' : 'Preencher SKUs das Cores'}
              </Button>
            </div>
          </div>

          {colorSkuBackfillResult && (
            <div className="mt-4 space-y-4 border-t border-gray-100 pt-4 dark:border-gray-800">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
                  <div className="text-[11px] font-bold uppercase text-gray-500">Analisadas</div>
                  <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {colorSkuBackfillResult.summary?.analyzed || 0}
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Atualizadas</div>
                  <div className="mt-1 text-2xl font-bold text-emerald-800 dark:text-emerald-200">
                    {colorSkuBackfillResult.summary?.updated || 0}
                  </div>
                </div>
                <div className="rounded-lg border border-amber-100 bg-amber-50 p-3 dark:border-amber-900/60 dark:bg-amber-950/30">
                  <div className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">Puladas</div>
                  <div className="mt-1 text-2xl font-bold text-amber-800 dark:text-amber-200">
                    {colorSkuBackfillResult.summary?.skipped || 0}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-800">
                  <div className="mb-2 text-xs font-bold uppercase text-gray-500">Exemplos gerados</div>
                  {Array.isArray(colorSkuBackfillResult.updated) && colorSkuBackfillResult.updated.length > 0 ? (
                    <div className="space-y-2">
                      {colorSkuBackfillResult.updated.slice(0, 5).map((item) => (
                        <div
                          key={`updated-${item.colorOptionId}`}
                          className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-200"
                        >
                          <strong>{item.productName || `Produto #${item.productId}`}</strong> - {item.colorName || 'Cor sem nome'} - {item.sku}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum SKU foi gerado nesta execucao.</p>
                  )}
                </div>

                <div className="rounded-lg border border-gray-100 p-3 dark:border-gray-800">
                  <div className="mb-2 text-xs font-bold uppercase text-gray-500">Itens pulados</div>
                  {Array.isArray(colorSkuBackfillResult.skipped) && colorSkuBackfillResult.skipped.length > 0 ? (
                    <div className="space-y-2">
                      {colorSkuBackfillResult.skipped.slice(0, 5).map((item) => (
                        <div
                          key={`skipped-${item.colorOptionId}`}
                          className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-gray-950 dark:text-gray-200"
                        >
                          <strong>{item.productName || `Produto #${item.productId}`}</strong> - {item.colorName || 'Cor sem nome'} - {item.reason || 'Sem motivo informado'}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum item foi pulado nesta execucao.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 border border-gray-100 flex flex-wrap gap-4 dark:bg-gray-900 dark:border-gray-800">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 dark:text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por nome ou SKU..."
            className="w-full pl-10 pr-10 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800/70 dark:hover:text-gray-200"
              aria-label="Limpar busca"
              title="Limpar"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="w-full sm:w-64">
          <select
            className="w-full py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
            value={selectedCategory}
            onChange={(e) => handleCategoryFilterChange(e.target.value)}
          >
            <option value="all">Todas as categorias</option>
            {categoryFilterOptions.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <div className="flex gap-2 w-full sm:w-auto">
            <select
              className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
              value={printLayoutMode}
              onChange={(e) => setPrintLayoutMode(e.target.value)}
            >
              <option value="list">Em lista</option>
              <option value="grid">Em blocos</option>
            </select>
            {printLayoutMode === 'grid' && (
              <select
                className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
                value={printGridColumns}
                onChange={(e) => setPrintGridColumns(Number(e.target.value))}
              >
                <option value={1}>1 coluna</option>
                <option value={2}>2 colunas</option>
                <option value={3}>3 colunas</option>
                <option value={4}>4 colunas</option>
                <option value={5}>5 colunas</option>
                <option value={6}>6 colunas</option>
              </select>
            )}
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <select
              className="py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 flex-1 sm:flex-none"
              value={printImageMode}
              onChange={(e) => setPrintImageMode(e.target.value)}
            >
              <option value="with">Com foto</option>
              <option value="without">Sem foto</option>
            </select>
            <Button
              variant="outline"
              className="gap-2 flex-1 sm:flex-none"
              onClick={handleOpenProductsPrintPreview}
              disabled={filteredProducts.length === 0}
            >
              <Printer size={16} />
              <span className="hidden sm:inline">Prévia de Impressão</span>
              <span className="sm:hidden">Imprimir</span>
            </Button>
            {showHiddenMaintenanceButtons && (
              <>
                <Button
                  variant="outline"
                  className="gap-2 flex-1 sm:flex-none"
                  onClick={handleRepairAssetDependencies}
                  disabled={repairingAssetDependencies || products.length === 0}
                >
                  <RefreshCw size={16} className={repairingAssetDependencies ? 'animate-spin' : ''} />
                  <span className="hidden sm:inline">
                    {repairingAssetDependencies ? 'Corrigindo Dependências...' : 'Corrigir Dependências'}
                  </span>
                  <span className="sm:hidden">
                    {repairingAssetDependencies ? 'Corrigindo...' : 'Corrigir'}
                  </span>
                </Button>
                <Button
                  variant="outline"
                  className="gap-2 flex-1 sm:flex-none"
                  onClick={handleCleanupOrphanAssetReferences}
                  disabled={cleaningOrphanAssetReferences || products.length === 0}
                >
                  <AlertTriangle size={16} className={cleaningOrphanAssetReferences ? 'animate-pulse' : ''} />
                  <span className="hidden sm:inline">
                    {cleaningOrphanAssetReferences ? 'Limpando Órfãs...' : 'Limpar Órfãs'}
                  </span>
                  <span className="sm:hidden">
                    {cleaningOrphanAssetReferences ? 'Limpando...' : 'Órfãs'}
                  </span>
                </Button>
              </>
            )}
            <div className="relative" ref={columnDropdownRef}>
              <Button
                variant="outline"
                className="gap-2 flex-1 sm:flex-none"
                onClick={() => setIsColumnDropdownOpen(!isColumnDropdownOpen)}
              >
                <Columns size={16} />
                <span className="hidden sm:inline">Colunas</span>
              </Button>
              {isColumnDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-lg z-50 p-2 animate-in fade-in slide-in-from-top-2">
                  <div className="text-xs font-bold text-gray-400 uppercase mb-2 px-2">Mostrar Colunas</div>
                  <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                    {[
                      { id: 'name', label: 'Produto' },
                      { id: 'categoryName', label: 'Categoria' },
                      { id: 'brandName', label: 'Marca' },
                      { id: 'supplierName', label: 'Fornecedor' },
                      { id: 'boxValue', label: 'Valor do Box' },
                      { id: 'boxQuantity', label: 'Qtd. Box' },
                      { id: 'supplierPrice', label: 'Custo Unit.' },
                      { id: 'price', label: 'Preço Base' },
                      { id: 'promotionalPrice', label: 'Preço Promocional' },
                      { id: 'stock', label: 'Estoque' }
                    ].map(col => (
                      <label key={col.id} className="flex items-center gap-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                          checked={visibleColumns[col.id]}
                          onChange={(e) => handleColumnVisibilityChange(col.id, e.target.checked)}
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{col.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedProducts.length > 0 && (
        <div className="bg-theme-primary/5 border border-theme-primary/10 p-4 rounded-xl shadow-sm mb-6 flex items-center justify-between animate-in slide-in-from-top-2 dark:bg-theme-primary/20 dark:border-theme-primary/30">
          <div className="flex items-center gap-3">
            <div className="bg-theme-primary/10 text-theme-primary p-2 rounded-lg dark:bg-theme-primary/30 dark:text-theme-primary-foreground">
              <Layers size={20} />
            </div>
            <div>
              <p className="font-bold text-theme-primary dark:text-theme-primary-foreground">{selectedProducts.length} produtos selecionados</p>
              <p className="text-xs text-theme-primary/70 dark:text-theme-primary-foreground/70">Selecione uma ação em massa</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="border-theme-primary/20 text-theme-primary hover:bg-theme-primary/5 dark:border-theme-primary/50 dark:text-theme-primary-foreground dark:hover:bg-theme-primary/20"
              onClick={() => setSelectedProducts([])}
            >
              Cancelar
            </Button>
            <Button 
              className="bg-theme-primary hover:bg-theme-primary/90 text-white"
              onClick={() => setIsBulkCategoryModalOpen(true)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Alterar Categoria
            </Button>
            <Button
              variant="outline"
              className="border-theme-primary/20 text-theme-primary hover:bg-theme-primary/5 dark:border-theme-primary/50 dark:text-theme-primary-foreground dark:hover:bg-theme-primary/20"
              onClick={() => setIsBulkVirtualTryOnModalOpen(true)}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Provador Virtual
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <HorizontalDragScrollArea className="bg-white rounded-xl shadow-sm border border-gray-100 dark:bg-gray-900 dark:border-gray-800 custom-scrollbar w-full max-w-full">
        <table className="w-full min-w-[1200px]">
          <thead className="bg-gray-50 text-left dark:bg-gray-950">
            <tr>
              <th className="p-4 w-10">
                <input 
                  type="checkbox" 
                  className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                  checked={filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length}
                  onChange={toggleSelectAll}
                />
              </th>
              {visibleColumns.name && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-2">
                    Produto
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.categoryName && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('categoryName')}>
                  <div className="flex items-center gap-2">
                    Categoria
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'categoryName' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.brandName && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('brandName')}>
                  <div className="flex items-center gap-2">
                    Marca
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'brandName' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.supplierName && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('supplier')}>
                  <div className="flex items-center gap-2">
                    Fornecedor
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'supplier' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.boxValue && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('boxValue')}>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      Valor do Box
                      <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'boxValue' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                    </div>
                    <div className="text-base font-bold text-green-600 dark:text-green-400 mt-1">{formatPrice(totalBoxValue)}</div>
                  </div>
                </th>
              )}
              {visibleColumns.boxQuantity && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('boxQuantity')}>
                  <div className="flex items-center gap-2">
                    Qtd. Box
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'boxQuantity' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.supplierPrice && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('supplierPrice')}>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      Custo Unit.
                      <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'supplierPrice' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                    </div>
                    <div className="text-base font-bold text-green-600 dark:text-green-400 mt-1">{formatPrice(totalSupplierPrice)}</div>
                  </div>
                </th>
              )}
              {visibleColumns.price && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('price')}>
                  <div className="flex items-center gap-2">
                    Preço Base
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'price' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.promotionalPrice && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('promotionalPrice')}>
                  <div className="flex items-center gap-2">
                    Preço Promocional
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'promotionalPrice' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
              {visibleColumns.stock && (
                <th className="p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors group whitespace-nowrap" onClick={() => handleSort('stock')}>
                  <div className="flex items-center gap-2">
                    Estoque
                    <span className="text-gray-400 group-hover:text-theme-primary">{sortConfig.key === 'stock' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </div>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr>
                <td colSpan={Object.values(visibleColumns).filter(Boolean).length + 1} className="p-8 text-center text-gray-500 dark:text-gray-400">
                  Carregando produtos...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={Object.values(visibleColumns).filter(Boolean).length + 1} className="p-8 text-center text-gray-500 dark:text-gray-400">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => (
              <tr key={product.id} className={`hover:bg-gray-50 dark:hover:bg-gray-900/60 ${selectedProducts.includes(product.id) ? 'bg-theme-primary/5 dark:bg-theme-primary/20' : ''}`}>
                <td className="p-4 w-10">
                  <input 
                    type="checkbox" 
                    className="rounded border-gray-300 text-theme-primary focus:ring-theme-primary w-4 h-4 cursor-pointer dark:border-gray-700 dark:bg-gray-900"
                    checked={selectedProducts.includes(product.id)}
                    onChange={() => toggleSelectProduct(product.id)}
                  />
                </td>
                {visibleColumns.name && (
                  <td className="p-4">
                    <div 
                      className="flex items-center gap-3 cursor-pointer group"
                      onClick={() => handleEdit(product)}
                    >
                      <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center relative transition-all group-hover:ring-2 group-hover:ring-theme-primary dark:bg-gray-800 shrink-0">
                        {product.imageThumb || product.image ? (
                          <>
                            <img src={resolveImageUrl(product.imageThumb || product.image)} alt="" className="w-full h-full object-contain" loading="lazy" />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                          </>
                        ) : (
                          <Package className="text-gray-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-gray-800 group-hover:text-theme-primary-foreground transition-colors dark:text-gray-100">{product.name}</p>
                          {product.isActive ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 border border-green-200 uppercase">
                              Ativo
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 uppercase">
                              Inativo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                      </div>
                    </div>
                  </td>
                )}
                {visibleColumns.categoryName && (
                  <td className="p-4 text-gray-600 dark:text-gray-300">{product.categoryName}</td>
                )}
                {visibleColumns.brandName && (
                  <td className="p-4 text-gray-600 dark:text-gray-300">{product.brand || '-'}</td>
                )}
                {visibleColumns.supplierName && (
                  <td className="p-4 text-gray-600 dark:text-gray-300">{product.supplier || '-'}</td>
                )}
                {visibleColumns.boxValue && (
                  <td className="p-4">
                    <span className="font-bold text-gray-800 dark:text-gray-100">R$ {product.boxValue ? product.boxValue.toFixed(2) : '-'}</span>
                  </td>
                )}
                {visibleColumns.boxQuantity && (
                  <td className="p-4 text-gray-600 dark:text-gray-300">{product.boxQuantity || '-'} un</td>
                )}
                {visibleColumns.supplierPrice && (
                  <td className="p-4">
                    <span className="font-bold text-gray-800 dark:text-gray-100">R$ {product.supplierPrice ? product.supplierPrice.toFixed(2) : '-'}</span>
                  </td>
                )}
                {visibleColumns.price && (
                  <td className="p-4">
                    <span className="font-bold text-gray-800 dark:text-gray-100">R$ {product.price.toFixed(2)}</span>
                  </td>
                )}
                {visibleColumns.promotionalPrice && (
                  <td className="p-4">
                    {product.promotionalPrice ? (
                      <span className="text-sm text-green-600 font-bold dark:text-green-400">R$ {product.promotionalPrice.toFixed(2)}</span>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </td>
                )}
                {visibleColumns.stock && (
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${product.stock > 10 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {product.stock} un
                    </span>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
        </table>
      </HorizontalDragScrollArea>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-900 w-full h-full flex flex-col shadow-2xl">
            {/* Header */}
            <div className="sticky top-0 z-20 shrink-0 border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900 min-h-[7.5rem] flex flex-col justify-center">
              <div className="relative flex items-center justify-between gap-4">
                <h2 className="relative z-10 text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">{editingProduct ? 'Editar Produto' : 'Novo Produto'}</h2>
                <div className="pointer-events-none absolute left-1/2 top-1/2 w-full max-w-[min(62vw,720px)] -translate-x-1/2 -translate-y-1/2 px-16 flex items-center justify-center gap-4">
                  {formData.images?.[0]?.url && (
                    <img 
                      src={resolveImageUrl(formData.images[0].url)} 
                      alt="Principal" 
                      className="h-28 w-28 object-contain shrink-0 shadow-sm border border-gray-100 dark:border-gray-800 bg-white"
                    />
                  )}
                  <div className="truncate rounded-full bg-green-50 px-5 py-2 text-center text-lg font-extrabold tracking-wide text-green-800 shadow-sm shadow-green-100 dark:bg-green-900/30 dark:text-green-100 dark:shadow-none md:text-3xl">
                    {formData.name?.trim() || 'Novo produto sem nome'}
                  </div>
                </div>
                <button className="relative z-10" onClick={() => { handleCloseModal(); }}><X className="w-6 h-6 text-gray-500 dark:text-gray-400" /></button>
              </div>
            </div>
            
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Sidebar */}
                {!isSectionsSidebarCollapsed && (
                <aside
                    className="shrink-0 w-full overflow-y-auto border-b bg-gray-50 p-4 transition-all duration-300 dark:border-gray-800 dark:bg-gray-950 md:w-64 md:border-b-0 md:border-r"
                >
                    <div className="flex h-full flex-col">
                    <div className="mb-4 flex items-center justify-between px-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      Seções
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsSectionsSidebarCollapsed(true)}
                        className="rounded-lg p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                        title="Recolher seções"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 space-y-2 sm:grid-cols-3 md:grid-cols-1 md:gap-0">
                        <button 
                            type="button"
                            onClick={() => setActiveTab('general')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'general' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <LayoutGrid className={`w-5 h-5 shrink-0 ${activeTab === 'general' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'general' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Informações Gerais
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('observations')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'observations' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 shrink-0 ${activeTab === 'observations' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`}>
                                <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10" />
                                <path d="M17 3h4v4" />
                                <path d="M21 3 12 12" />
                                <path d="M7 14h4" />
                                <path d="M7 18h8" />
                            </svg>
                            <span className={`${activeTab === 'observations' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Observações
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('media')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'media' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <Image className={`w-5 h-5 shrink-0 ${activeTab === 'media' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'media' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Mídia (Fotos/Vídeos)
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('variations')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'variations' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <Layers className={`w-5 h-5 shrink-0 ${activeTab === 'variations' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'variations' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Variações
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('details')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'details' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <FileText className={`w-5 h-5 shrink-0 ${activeTab === 'details' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'details' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Sessões retráteis
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => { setActiveTab('shipping'); setSelectedShippingVariationId('default'); }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'shipping' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <Truck className={`w-5 h-5 shrink-0 ${activeTab === 'shipping' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'shipping' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Expedição & Frete
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => { setActiveTab('product_dimensions'); setSelectedShippingVariationId('default'); }}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'product_dimensions' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <Package className={`w-5 h-5 shrink-0 ${activeTab === 'product_dimensions' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`} />
                            <span className={`${activeTab === 'product_dimensions' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Dimensões do Produto
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('kits')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'kits' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 shrink-0 ${activeTab === 'kits' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`}>
                                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                                <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                                <line x1="12" y1="22.08" x2="12" y2="12"></line>
                            </svg>
                            <span className={`${activeTab === 'kits' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Kits
                            </span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => setActiveTab('palette')}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group text-sm font-bold text-left ${activeTab === 'palette' ? 'bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 md:translate-x-2' : 'text-gray-600 hover:bg-theme-primary/10 dark:text-gray-300 dark:hover:bg-theme-primary/20'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-5 h-5 shrink-0 ${activeTab === 'palette' ? 'text-theme-primary-foreground' : 'text-gray-400 group-hover:text-theme-primary-foreground dark:text-gray-500 dark:group-hover:text-theme-primary-foreground/80'}`}>
                                <circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/>
                                <circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/>
                                <circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>
                                <circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/>
                                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>
                            </svg>
                            <span className={`${activeTab === 'palette' ? 'text-theme-primary-foreground' : 'group-hover:text-theme-primary-foreground dark:group-hover:text-theme-primary-foreground/80'} transition-colors`}>
                              Paleta de sombra
                            </span>
                        </button>
                    </div>
                    </div>
                </aside>
                )}

                {/* Content */}
                <main
                  ref={editorMainRef}
                  onScroll={(event) => {
                    setShowEditorScrollTop(event.currentTarget.scrollTop > 0);
                  }}
                  className="flex-1 overflow-y-auto bg-white dark:bg-gray-900 relative"
                >
                    {isSectionsSidebarCollapsed && (
                      <button
                        type="button"
                        onClick={() => setIsSectionsSidebarCollapsed(false)}
                        className="absolute top-4 left-4 z-20 rounded-lg bg-theme-primary p-2 text-theme-primary-foreground shadow-lg shadow-theme-primary/20 transition-all hover:bg-theme-primary/90"
                        style={{
                          borderStyle: 'solid',
                          borderColor: 'var(--color-primary-border, var(--color-primary-bg, #6b21a8))',
                          borderWidth: 'var(--color-primary-border-width, 0px)'
                        }}
                        title="Expandir seções"
                      >
                        <Menu className="h-5 w-5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        editorMainRef.current?.scrollTo({
                          top: 0,
                          behavior: 'smooth'
                        });
                      }}
                      className={`fixed bottom-24 right-8 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-theme-primary text-theme-primary-foreground shadow-lg shadow-theme-primary/20 transition-all duration-300 hover:bg-theme-primary/90 ${
                        showEditorScrollTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-16 opacity-0'
                      }`}
                      style={{
                        borderStyle: 'solid',
                        borderColor: 'var(--color-primary-border, var(--color-primary-bg, #6b21a8))',
                        borderWidth: 'var(--color-primary-border-width, 0px)'
                      }}
                      title="Voltar ao topo"
                    >
                      <ArrowUp className="h-5 w-5" />
                    </button>
                    {activeTab === 'general' && (
                      <div className={`p-8 pb-0 max-w-7xl mx-auto flex items-start justify-between gap-4 ${isSectionsSidebarCollapsed ? 'pt-20' : ''}`}>
                          {/* Active Status Toggle */}
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800 self-start">
                              <div className="relative inline-flex items-center cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  id="is_active_toggle"
                                  className="sr-only peer"
                                  checked={formData.is_active}
                                  onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                                />
                                <label htmlFor="is_active_toggle" className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-theme-primary/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500 cursor-pointer dark:bg-gray-800 dark:after:bg-gray-100 dark:after:border-gray-700"></label>
                              </div>
                              <div className="flex flex-col">
                                  <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                                      {formData.is_active ? 'Ativo' : 'Inativo'}
                                  </span>
                                  <span className="text-[10px] text-gray-500 dark:text-gray-400 leading-tight">
                                      {formData.is_active ? 'Visível na loja.' : 'Oculto na loja.'}
                                  </span>
                              </div>
                          </div>
                          <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900 self-start">
                              <span
                                  className="h-8 w-8 rounded-full border border-white shadow-sm"
                                  style={{ backgroundColor: selectionAccentColor }}
                              />
                              <input
                                  type="color"
                                  value={selectionAccentColor}
                                  onChange={(e) => setSelectionAccentColor(normalizeHexColor(e.target.value))}
                                  className="h-10 w-16 cursor-pointer rounded border-0 bg-transparent p-0"
                                  aria-label="Escolher cor de destaque"
                              />
                          </label>
                      </div>
                    )}
                    <form onSubmit={handleSubmit} className="flex flex-col xl:flex-row p-8 pt-4 pb-24 gap-8 mx-auto max-w-7xl">
                        
                        <div className="flex-1 space-y-8 min-w-0">
                            {/* Tab: General */}
                            <div className={activeTab === 'general' ? 'block space-y-6' : 'hidden'}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Nome do Produto <span className="text-red-500">*</span></label>
                                        <input type="text" className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ex: Boneca de Pano" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="block text-center text-sm font-bold text-gray-700 dark:text-gray-300">SKU (Código)</label>
                                    <div className="flex gap-2">
                                        <input type="text" className="w-full border rounded-lg p-2.5 text-center focus:ring-2 focus:ring-theme-primary outline-none placeholder:text-gray-400 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                                            value={formData.sku} onChange={e => updateProductSku(e.target.value)} placeholder="Deixe vazio para gerar automaticamente" />
                                        
                                        {confirmSkuGen ? (
                                            <div className="flex gap-2 animate-in fade-in slide-in-from-right-2">
                                                <Button 
                                                    type="button" 
                                                    variant="outline" 
                                                    onClick={() => setConfirmSkuGen(false)} 
                                                    title="Cancelar"
                                                    className="px-3 border-gray-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                >
                                                    <X className="w-4 h-4" />
                                                </Button>
                                                <Button 
                                                    type="button" 
                                                    onClick={generateSku} 
                                                    title="Confirmar novo SKU" 
                                                    className="bg-green-50 text-green-600 border border-green-200 hover:bg-green-600 hover:text-white hover:border-green-600 shadow-sm hover:shadow-md transition-all duration-300 group whitespace-nowrap px-4"
                                                >
                                                    <Check className="w-4 h-4 mr-2 group-hover:text-white transition-colors" /> Confirma geração
                                                </Button>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Tamanho do texto</label>
                                                    <select
                                                        value={formData.palette_lid_text_size || '22'}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_size: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 56, 64, 72].map(size => (
                                                            <option key={`font-size-${size}`} value={String(size)}>{size}px</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Fonte do texto</label>
                                                    <select
                                                        value={normalizePaletteLidFontValue(formData.palette_lid_text_font)}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_font: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {PALETTE_LID_FONT_OPTIONS.map((fontOption) => (
                                                            <option key={`palette-lid-font-a-${fontOption.label}`} value={fontOption.value}>
                                                                {fontOption.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Cor do texto</label>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="color"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="w-8 h-8 p-0 border-0 rounded cursor-pointer bg-transparent"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="flex-1 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 uppercase"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <Button 
                                                type="button" 
                                                variant="outline" 
                                                onClick={handleSkuClick}
                                                title="Gerar SKU aleatório"
                                                className="px-3"
                                            >
                                                <RefreshCw className="w-4 h-4" style={{ color: selectionAccentColor }} />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Preço (R$) <span className="text-red-500">*</span></label>
                                    <MoneyInput 
                                        className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100" 
                                        value={formData.price}  
                                        onChange={val => setFormData({...formData, price: val})} 
                                        placeholder="R$ 0,00" 
                                    />
                                </div>
                                <div className="space-y-2">
                                      <label className="block text-center text-sm font-bold text-gray-700 dark:text-gray-300">Preço Promocional</label>
                                      <MoneyInput
                                          className="w-full border rounded-lg p-2.5 text-center focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.promotional_price}
                                          onChange={val => setFormData({...formData, promotional_price: val})}
                                          placeholder="R$ 0,00"
                                      />
                                  </div>
                                  <div className="space-y-2">
                                      <div className="grid grid-cols-2 items-end gap-3">
                                        <div className="space-y-2">
                                          <label className="block text-center text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                            Estoque
                                          </label>
                                          <input 
                                            type="number"
                                            readOnly={!editableProductFields.stock || usesColorInventory}
                                            title={getProductFieldEditTitle(Boolean(editableProductFields.stock), usesColorInventory)}
                                            className={`${getProtectedProductInputClassName(Boolean(editableProductFields.stock), usesColorInventory)} text-center`}
                                            value={formData.stock}
                                            onChange={e => setFormData({...formData, stock: sanitizeStockInput(e.target.value)})}
                                            onDoubleClick={(event) => unlockProductField(event, 'stock', usesColorInventory)}
                                            onBlur={() => lockProductField('stock')}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                e.currentTarget.blur();
                                              }
                                            }}
                                            placeholder="0"
                                          />
                                        </div>
                                        <div className="space-y-2">
                                          <label className="block text-center text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                            Estoque baixo
                                          </label>
                                          <input
                                            type="number"
                                            readOnly={!editableProductFields.low_stock_alert_threshold || usesColorInventory}
                                            title={getProductFieldEditTitle(Boolean(editableProductFields.low_stock_alert_threshold), usesColorInventory)}
                                            className={`${getProtectedProductInputClassName(Boolean(editableProductFields.low_stock_alert_threshold), usesColorInventory)} text-center`}
                                            value={formData.low_stock_alert_threshold}
                                            onChange={e => setFormData({...formData, low_stock_alert_threshold: sanitizeStockInput(e.target.value)})}
                                            onDoubleClick={(event) => unlockProductField(event, 'low_stock_alert_threshold', usesColorInventory)}
                                            onBlur={() => lockProductField('low_stock_alert_threshold')}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                e.currentTarget.blur();
                                              }
                                            }}
                                            placeholder="Opcional"
                                          />
                                        </div>
                                      </div>
                                  </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 p-4 rounded-xl border border-yellow-200 bg-yellow-50/30 dark:bg-yellow-900/10 dark:border-yellow-800/60">
                                  <div className="space-y-2">
                                      <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Valor do Box</label>
                                      <MoneyInput
                                          className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.box_value}
                                          onChange={val => {
                                              setFormData(prev => {
                                                  const newBoxValue = val;
                                                  const newData = { ...prev, box_value: newBoxValue };
                                                  if (newBoxValue && prev.box_quantity) {
                                                      newData.supplier_price = newBoxValue / prev.box_quantity;
                                                  }
                                                  return newData;
                                              });
                                          }}
                                          placeholder="R$ 0,00"
                                      />
                                  </div>
                                  <div className="space-y-2">
                                      <label className="block text-center text-sm font-bold text-gray-700 dark:text-gray-300">Quantidade do Box</label>
                                      <input
                                          type="number"
                                          className="w-full border rounded-lg p-2.5 text-center focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.box_quantity}
                                          onChange={e => {
                                              const qty = parseFloat(e.target.value);
                                              setFormData(prev => {
                                                  const newData = { ...prev, box_quantity: e.target.value };
                                                  if (prev.box_value && qty) {
                                                      newData.supplier_price = prev.box_value / qty;
                                                  }
                                                  return newData;
                                              });
                                          }}
                                          onFocus={e => e.target.select()}
                                          placeholder="0"
                                      />
                                  </div>
                                  <div className="space-y-2">
                                      <label className="flex items-center justify-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-300">
                                        Valor Unitário
                                        <span className="text-[10px] bg-yellow-200 text-yellow-800 px-1.5 py-0.5 rounded border border-yellow-300 dark:bg-yellow-800 dark:text-yellow-200 dark:border-yellow-700">Admin</span>
                                      </label>
                                      <MoneyInput
                                          className="w-full border rounded-lg p-2.5 text-center focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                          value={formData.supplier_price}
                                          onChange={val => setFormData({...formData, supplier_price: val})}
                                          placeholder="R$ 0,00"
                                      />
                                  </div>
                              </div>
                              
                            <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsColorStockTableExpanded((prev) => !prev)}
                                    className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40"
                                    style={selectionAccentStyles.selectedSurfaceStrong}
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">
                                            Estoque por cor
                                        </span>
                                        <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                            {colorStockTableRows.length > 0
                                                ? `${colorStockTableRows.length} ${colorStockTableRows.length === 1 ? 'cor cadastrada' : 'cores cadastradas'} neste produto`
                                                : 'Nenhuma cor cadastrada neste produto'}
                                        </span>
                                    </span>
                                    <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isColorStockTableExpanded ? 'rotate-180' : ''}`} />
                                </button>

                                <div className={isColorStockTableExpanded ? 'block mt-4' : 'hidden'}>
                                    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden dark:border-gray-800 dark:bg-gray-900">
                                        <div className="grid grid-cols-[minmax(0,1fr)_148px_148px_112px] gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-950">
                                            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Nome da cor</span>
                                            <span className="text-center text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Estoque</span>
                                            <span className="text-center text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Estoque baixo</span>
                                            <span className="text-center text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Imagem</span>
                                        </div>

                                        {colorStockTableRows.length > 0 ? (
                                            <div className="divide-y divide-gray-200 dark:divide-gray-800">
                                                {colorStockTableRows.map((row) => (
                                                    <div
                                                        key={row.id}
                                                        className="grid min-h-[92px] grid-cols-[minmax(0,1fr)_148px_148px_112px] gap-4 px-4 py-4 items-center"
                                                    >
                                                        <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                                                            {row.name}
                                                        </span>
                                                        {editingColorStockRow === row.id ? (
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                value={editingColorStockValue}
                                                                onChange={(e) => setEditingColorStockValue(sanitizeStockInput(e.target.value))}
                                                                onBlur={() => commitColorStockInlineEdit(row)}
                                                                onKeyDown={(e) => {
                                                                  if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    commitColorStockInlineEdit(row);
                                                                  }
                                                                  if (e.key === 'Escape') {
                                                                    e.preventDefault();
                                                                    cancelColorStockInlineEdit();
                                                                  }
                                                                }}
                                                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-center text-xl font-extrabold outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                                                autoFocus
                                                            />
                                                        ) : (
                                                            <span
                                                                className="block text-center text-xl font-extrabold leading-tight cursor-pointer select-none"
                                                                style={selectionAccentStyles.accentText}
                                                                title="Dê 2 cliques para editar o estoque da cor."
                                                                onDoubleClick={() => openColorStockInlineEdit(row)}
                                                            >
                                                                {row.stock}
                                                            </span>
                                                        )}
                                                        {editingColorLowStockRow === row.id ? (
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                value={editingColorLowStockValue}
                                                                onChange={(e) => setEditingColorLowStockValue(sanitizeStockInput(e.target.value))}
                                                                onBlur={() => commitColorLowStockInlineEdit(row)}
                                                                onKeyDown={(e) => {
                                                                  if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    commitColorLowStockInlineEdit(row);
                                                                  }
                                                                  if (e.key === 'Escape') {
                                                                    e.preventDefault();
                                                                    cancelColorLowStockInlineEdit();
                                                                  }
                                                                }}
                                                                className="h-10 w-full rounded-lg border border-gray-200 px-3 text-center text-base font-bold outline-none focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/30 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                                                                autoFocus
                                                            />
                                                        ) : (
                                                            <span
                                                                className="block text-center text-xl font-extrabold leading-tight cursor-pointer select-none"
                                                                style={selectionAccentStyles.accentText}
                                                                title="Dê 2 cliques para editar o estoque baixo da cor."
                                                                onDoubleClick={() => openColorLowStockInlineEdit(row)}
                                                            >
                                                                {row.lowStockAlertThreshold === '' ? '-' : row.lowStockAlertThreshold}
                                                            </span>
                                                        )}
                                                        <div className="flex items-center justify-center">
                                                            {renderColorSwatch(row.color, {
                                                                sizeClass: 'w-16 h-16',
                                                                textClass: 'text-[11px]'
                                                            })}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
                                                Este produto ainda não possui cores cadastradas.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Supplier Selection inside General Tab */}
                            <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col mt-6" ref={supplierListRef}>
                                <button
                                    type="button"
                                    onClick={() => setIsSupplierSectionExpanded((prev) => !prev)}
                                    className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40"
                                    style={selectionAccentStyles.selectedSurfaceStrong}
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">Fornecedor</span>
                                        <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                            {currentSelectedSupplier?.name || 'Sem fornecedor selecionado'}
                                        </span>
                                    </span>
                                    <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isSupplierSectionExpanded ? 'rotate-180' : ''}`} />
                                </button>

                                <div className={isSupplierSectionExpanded ? 'block mt-4' : 'hidden'}>
                                    <div className="mb-4 flex flex-col gap-2 shrink-0 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex gap-2">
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
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handlePrintSelectedSupplier}
                                                title="Imprimir"
                                                disabled={isAddingSupplier || isEditingSupplier || filteredSuppliers.length === 0}
                                                className="h-8 w-8 rounded-full border-violet-200 text-violet-600 hover:bg-violet-50 hover:text-violet-700 hover:border-violet-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Printer className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handleStartAddSupplier}
                                                title="Adicionar"
                                                disabled={isAddingSupplier || isEditingSupplier}
                                                className="h-8 w-8 rounded-full border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handleStartEditSupplier}
                                                title="Editar"
                                                disabled={isAddingSupplier || isEditingSupplier || !formData.supplier_id}
                                                className="h-8 w-8 rounded-full border-sky-200 text-sky-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handleDeleteSupplier}
                                                title="Excluir"
                                                disabled={isAddingSupplier || isEditingSupplier || !formData.supplier_id}
                                                className="h-8 w-8 rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    {isAddingSupplier || isEditingSupplier ? (
                                        <div className="flex gap-2 mb-4">
                                            <input
                                                type="text"
                                                className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                                                value={supplierNameDraft}
                                                onChange={e => setSupplierNameDraft(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        if (isEditingSupplier) {
                                                            confirmUpdateSupplier();
                                                        } else {
                                                            confirmAddSupplier();
                                                        }
                                                    }
                                                }}
                                                placeholder="Ex: Distribuidora Central"
                                            />
                                            <Button
                                                type="button"
                                                size="icon"
                                                onClick={isEditingSupplier ? confirmUpdateSupplier : confirmAddSupplier}
                                                title="Salvar"
                                                className="h-8 w-8 rounded-full bg-theme-primary text-white hover:bg-theme-primary/90 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Check className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={cancelSupplierForm}
                                                title="Cancelar"
                                                className="h-8 w-8 rounded-full border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 hover:border-gray-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <X className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ) : null}

                                    <div className="mb-3 relative shrink-0">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                        <input
                                            type="text"
                                            placeholder="Buscar fornecedor..."
                                            className="w-full pl-8 pr-9 py-1.5 text-sm border border-indigo-300 bg-indigo-50/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-theme-primary dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-gray-100"
                                            value={supplierSearchTerm}
                                            onChange={(e) => setSupplierSearchTerm(e.target.value)}
                                            style={selectionAccentStyles.softInput}
                                        />
                                        {supplierSearchTerm ? (
                                            <button
                                                type="button"
                                                onClick={() => setSupplierSearchTerm('')}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-white/70 hover:text-gray-600 dark:hover:bg-gray-800/70 dark:hover:text-gray-200"
                                                aria-label="Limpar busca de fornecedor"
                                                title="Limpar"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        ) : null}
                                    </div>

                                    <div className="space-y-2 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
                                        <div
                                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${!formData.supplier_id ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                            onClick={() => setFormData({ ...formData, supplier_id: '' })}
                                            style={!formData.supplier_id ? selectionAccentStyles.selectedSurface : undefined}
                                        >
                                            <span className={`text-sm font-medium ${!formData.supplier_id ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
                                                Sem fornecedor
                                            </span>
                                            {!formData.supplier_id && <Check className="w-4 h-4" style={selectionAccentStyles.accentText} />}
                                        </div>

                                        {suppliers.filter((supplier) => matchesSearchText(supplier.name, supplierSearchTerm)).map((supplier) => (
                                            <div
                                                key={supplier.id}
                                                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${formData.supplier_id === String(supplier.id) ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                                onClick={() => setFormData({ ...formData, supplier_id: String(supplier.id) })}
                                                style={formData.supplier_id === String(supplier.id) ? selectionAccentStyles.selectedSurface : undefined}
                                            >
                                                <span className={`text-sm font-medium truncate pr-2 ${formData.supplier_id === String(supplier.id) ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                                    {supplier.name}
                                                </span>
                                                {formData.supplier_id === String(supplier.id) && <Check className="w-4 h-4 shrink-0" style={selectionAccentStyles.accentText} />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Brand Selection inside General Tab */}
                            <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col mt-6" ref={brandListRef}>
                                <button
                                    type="button"
                                    onClick={() => setIsBrandSectionExpanded((prev) => !prev)}
                                    className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40"
                                    style={selectionAccentStyles.selectedSurfaceStrong}
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">Marca</span>
                                        <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                            {currentSelectedBrand?.name || 'Sem marca selecionada'}
                                        </span>
                                    </span>
                                    <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isBrandSectionExpanded ? 'rotate-180' : ''}`} />
                                </button>

                                <div className={isBrandSectionExpanded ? 'block mt-4' : 'hidden'}>
                                    <div className="mb-4 flex flex-col gap-2 shrink-0 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex gap-2">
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
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handlePrintSelectedBrand}
                                                title="Imprimir"
                                                disabled={isAddingBrand || isEditingBrand || filteredBrands.length === 0}
                                                className="h-8 w-8 rounded-full border-violet-200 text-violet-600 hover:bg-violet-50 hover:text-violet-700 hover:border-violet-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Printer className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handleStartAddBrand}
                                                title="Adicionar"
                                                disabled={isAddingBrand || isEditingBrand}
                                                className="h-8 w-8 rounded-full border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handleStartEditBrand}
                                                title="Editar"
                                                disabled={isAddingBrand || isEditingBrand || !formData.brand_id}
                                                className="h-8 w-8 rounded-full border-sky-200 text-sky-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="outline"
                                                onClick={handleDeleteBrand}
                                                title="Excluir"
                                                disabled={isAddingBrand || isEditingBrand || !formData.brand_id}
                                                className="h-8 w-8 rounded-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 shadow-sm hover:shadow-md transition-all duration-300"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    
                                    {isAddingBrand || isEditingBrand ? (
                                        <div className="mb-4 space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                                                    value={brandNameDraft}
                                                    onChange={e => setBrandNameDraft(e.target.value)}
                                                    onKeyDown={(e) => {
                                                      if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        if (isEditingBrand) {
                                                          confirmUpdateBrand();
                                                        } else {
                                                          confirmAddBrand();
                                                        }
                                                      }
                                                    }}
                                                    placeholder="Ex: Mattel"
                                                />
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    onClick={isEditingBrand ? confirmUpdateBrand : confirmAddBrand}
                                                    title="Salvar"
                                                    className="h-8 w-8 rounded-full bg-theme-primary text-white hover:bg-theme-primary/90 shadow-sm hover:shadow-md transition-all duration-300"
                                                >
                                                    <Check className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={cancelBrandForm}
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
                                                            onChange={handleBrandImageUpload}
                                                        />
                                                        {uploadingBrandImage ? 'Enviando imagem...' : 'Escolher Imagem da Marca'}
                                                    </label>
                                                    {brandImageDraft ? (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => setBrandImageDraft('')}
                                                            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                                                        >
                                                            Remover imagem
                                                        </Button>
                                                    ) : null}
                                                </div>

                                                <input
                                                    type="text"
                                                    className="w-full border rounded-lg p-2.5 text-sm text-gray-500 bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-200"
                                                    value={brandImageDraft}
                                                    onChange={(e) => setBrandImageDraft(e.target.value)}
                                                    placeholder="URL da imagem da marca"
                                                />

                                                {brandImageDraft ? (
                                                    <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
                                                        <img
                                                            src={resolveImageUrl(brandImageDraft)}
                                                            alt={brandNameDraft || 'Imagem da marca'}
                                                            className="h-24 w-full object-contain"
                                                            loading="lazy"
                                                        />
                                                    </div>
                                                ) : null}
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Tamanho do texto</label>
                                                    <select
                                                        value={formData.palette_lid_text_size || '22'}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_size: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 56, 64, 72].map(size => (
                                                            <option key={`font-size-${size}`} value={String(size)}>{size}px</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Fonte do texto</label>
                                                    <select
                                                        value={normalizePaletteLidFontValue(formData.palette_lid_text_font)}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_font: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {PALETTE_LID_FONT_OPTIONS.map((fontOption) => (
                                                            <option key={`palette-lid-font-b-${fontOption.label}`} value={fontOption.value}>
                                                                {fontOption.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Cor do texto</label>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="color"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="w-8 h-8 p-0 border-0 rounded cursor-pointer bg-transparent"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="flex-1 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 uppercase"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Tamanho da fonte</label>
                                                    <select
                                                        value={formData.palette_lid_text_size || '22'}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_size: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 56, 64, 72].map(size => (
                                                            <option key={`font-size-${size}`} value={String(size)}>{size}px</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Fonte do texto</label>
                                                    <select
                                                        value={normalizePaletteLidFontValue(formData.palette_lid_text_font)}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_font: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {PALETTE_LID_FONT_OPTIONS.map((fontOption) => (
                                                            <option key={`palette-lid-font-c-${fontOption.label}`} value={fontOption.value}>
                                                                {fontOption.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Cor da fonte</label>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="color"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="w-8 h-8 p-0 border-0 rounded cursor-pointer bg-transparent"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="flex-1 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 uppercase"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}

                                    <div className="mb-3 relative shrink-0">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                        <input
                                            type="text"
                                            placeholder="Buscar marca..."
                                            className="w-full pl-8 pr-9 py-1.5 text-sm border border-indigo-300 bg-indigo-50/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary focus:border-theme-primary dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-gray-100"
                                            value={brandSearchTerm}
                                            onChange={(e) => setBrandSearchTerm(e.target.value)}
                                            style={selectionAccentStyles.softInput}
                                        />
                                        {brandSearchTerm ? (
                                            <button
                                                type="button"
                                                onClick={() => setBrandSearchTerm('')}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-white/70 hover:text-gray-600 dark:hover:bg-gray-800/70 dark:hover:text-gray-200"
                                                aria-label="Limpar busca de marca"
                                                title="Limpar"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        ) : null}
                                    </div>

                                    <div className="space-y-2 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
                                        <div 
                                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${!formData.brand_id ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                            onClick={() => setFormData({...formData, brand_id: ''})}
                                            style={!formData.brand_id ? selectionAccentStyles.selectedSurface : undefined}
                                        >
                                            <span className={`text-sm font-medium ${!formData.brand_id ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
                                                Sem marca
                                            </span>
                                            {!formData.brand_id && <Check className="w-4 h-4" style={selectionAccentStyles.accentText} />}
                                        </div>
                                        
                                        {filteredBrands.map(brand => (
                                            <div 
                                                key={brand.id}
                                                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${formData.brand_id === String(brand.id) ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                                onClick={() => {
                                                    setFormData({...formData, brand_id: String(brand.id)});
                                                }}
                                                style={formData.brand_id === String(brand.id) ? selectionAccentStyles.selectedSurface : undefined}
                                            >
                                                <div className="grid min-w-0 flex-1 grid-cols-[52px_minmax(0,1fr)] items-center gap-3">
                                                    <button
                                                        type="button"
                                                        className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:border-theme-primary hover:ring-2 hover:ring-theme-primary/20 dark:border-gray-800 dark:bg-gray-950"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                        }}
                                                    >
                                                        {brand.image_path ? (
                                                            <img
                                                                src={resolveImageUrl(brand.image_path)}
                                                                alt={brand.name}
                                                                className="h-full w-full object-contain"
                                                                loading="lazy"
                                                            />
                                                        ) : (
                                                            <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Sem img</span>
                                                        )}
                                                    </button>
                                                    <span className={`text-sm font-medium truncate pr-2 ${formData.brand_id === String(brand.id) ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                                        {brand.name}
                                                    </span>
                                                </div>
                                                {formData.brand_id === String(brand.id) && <Check className="w-4 h-4 shrink-0" style={selectionAccentStyles.accentText} />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 rounded-2xl border border-fuchsia-200 bg-fuchsia-50/40 p-5 dark:border-fuchsia-900/60 dark:bg-fuchsia-950/20">
                                <div className="flex items-start gap-3 mb-4">
                                    <div className="w-11 h-11 rounded-xl bg-white border border-fuchsia-200 text-fuchsia-600 flex items-center justify-center dark:bg-gray-950 dark:border-fuchsia-900/60">
                                        <Sparkles className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Provador Virtual</h3>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">Defina se o produto aparece no provador e qual area do rosto deve ser priorizada.</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <label className="rounded-xl border border-gray-200 bg-white p-4 flex items-start gap-3 cursor-pointer dark:border-gray-800 dark:bg-gray-950">
                                        <input
                                            type="checkbox"
                                            className="mt-1 w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                                            checked={!!formData.virtual_try_on_enabled}
                                            onChange={(e) => setFormData({ ...formData, virtual_try_on_enabled: e.target.checked })}
                                        />
                                        <span>
                                            <span className="block text-sm font-bold text-gray-800 dark:text-gray-100">Exibir no produto</span>
                                            <span className="block text-xs text-gray-500 dark:text-gray-400">Mostra o botao do provador virtual na pagina do produto.</span>
                                        </span>
                                    </label>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Area principal da simulacao</label>
                                        <select
                                            className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                            value={formData.virtual_try_on_target || 'auto'}
                                            onChange={(e) => setFormData({ ...formData, virtual_try_on_target: e.target.value })}
                                        >
                                            <option value="auto">Automatico por categoria</option>
                                            <option value="lips">Labios</option>
                                            <option value="lip_liner">Contorno Labial</option>
                                            <option value="cheeks">Blush / bochechas</option>
                                            <option value="eyeshadow">Olhos / sombra</option>
                                            <option value="lashes">Cilios</option>
                                            <option value="brows">Sobrancelhas</option>
                                            <option value="face">Rosto / pele</option>
                                        </select>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Use Automatico para deixar o sistema decidir pela categoria do produto.</p>
                                    </div>
                                </div>
                                {!!formData.virtual_try_on_enabled && (
                                    <div className="mt-4 border-t border-fuchsia-200/50 dark:border-fuchsia-900/30 pt-4">
                                        <label className="rounded-xl border border-gray-200 bg-white p-4 flex items-start gap-3 cursor-pointer dark:border-gray-800 dark:bg-gray-950 mb-4">
                                            <input
                                                type="checkbox"
                                                className="mt-1 w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                                                checked={!!formData.virtual_try_on_custom_calibration}
                                                onChange={(e) => setFormData({ ...formData, virtual_try_on_custom_calibration: e.target.checked })}
                                            />
                                            <span>
                                                <span className="block text-sm font-bold text-gray-800 dark:text-gray-100">Configurações individuais de provador</span>
                                                <span className="block text-xs text-gray-500 dark:text-gray-400">Permite ajustar os controles do provador virtual especificamente para este produto.</span>
                                            </span>
                                        </label>
                                        {!!formData.virtual_try_on_custom_calibration && formData.virtual_try_on_target !== 'auto' && (
                                            <div className="space-y-4">
                                                {(() => {
                                                    const section = VIRTUAL_TRY_ON_CALIBRATION_SECTIONS.find(s => s.id === formData.virtual_try_on_target);
                                                    if (!section) return null;
                                                    return (
                                                        <div className="rounded-2xl border border-gray-200 p-5 space-y-4 dark:border-gray-800 dark:bg-gray-950/40">
                                                            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                                                <div>
                                                                    <h4 className="font-semibold text-gray-800 dark:text-gray-100">{section.title}</h4>
                                                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{section.description}</p>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const globalConfig = settings?.virtualTryOnSettings || {};
                                                                        const newCalibrationForTarget = {};
                                                                        section.sliders.forEach(slider => {
                                                                            if (globalConfig[slider.key] !== undefined) {
                                                                                newCalibrationForTarget[slider.key] = globalConfig[slider.key];
                                                                            } else {
                                                                                newCalibrationForTarget[slider.key] = slider.defaultValue;
                                                                            }
                                                                        });
                                                                        if (section.id === 'lips') {
                                                                            newCalibrationForTarget.lipGlossPlacement = globalConfig.lipGlossPlacement || 'both';
                                                                            newCalibrationForTarget.lipGlossIntensity = globalConfig.lipGlossIntensity ?? 52;
                                                                        }
                                                                        
                                                                        setFormData(prev => ({
                                                                            ...prev,
                                                                            virtual_try_on_calibration: {
                                                                                ...prev.virtual_try_on_calibration,
                                                                                [prev.virtual_try_on_target]: {
                                                                                    ...(prev.virtual_try_on_calibration?.[prev.virtual_try_on_target] || {}),
                                                                                    ...newCalibrationForTarget
                                                                                }
                                                                            }
                                                                        }));
                                                                    }}
                                                                    className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-theme-primary hover:bg-theme-primary/90 text-white gap-1.5"
                                                                >
                                                                    <RotateCcw className="w-4 h-4" />
                                                                    Voltar ao padrão
                                                                </button>
                                                            </div>
                                                            <div className="grid md:grid-cols-2 gap-4">
                                                                {section.sliders.map((slider) => {
                                                                    const val = formData.virtual_try_on_calibration?.[formData.virtual_try_on_target]?.[slider.key] ?? slider.defaultValue;
                                                                    return (
                                                                        <div key={slider.key} className={slider.className || ""}>
                                                                            <label className="text-sm font-medium text-gray-600 block mb-1 dark:text-gray-300">{slider.label}</label>
                                                                            <input 
                                                                                type="range" 
                                                                                min={slider.min} 
                                                                                max={slider.max} 
                                                                                step={slider.step} 
                                                                                className="w-full accent-theme-primary" 
                                                                                value={val}
                                                                                onChange={(e) => {
                                                                                    const newVal = parseFloat(e.target.value);
                                                                                    setFormData(prev => ({
                                                                                        ...prev,
                                                                                        virtual_try_on_calibration: {
                                                                                            ...prev.virtual_try_on_calibration,
                                                                                            [prev.virtual_try_on_target]: {
                                                                                                ...(prev.virtual_try_on_calibration?.[prev.virtual_try_on_target] || {}),
                                                                                                [slider.key]: newVal
                                                                                            }
                                                                                        }
                                                                                    }));
                                                                                }}
                                                                            />
                                                                            <div className="text-xs text-gray-400 mt-1 flex justify-between gap-3">
                                                                                <span>{slider.leftLabel}</span>
                                                                                <span>{val}</span>
                                                                                <span>{slider.rightLabel}</span>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                            {section.id === 'lips' && (() => {
                                                                const globalConfig = settings?.virtualTryOnSettings || {};
                                                                const currentTargetCalibration = formData.virtual_try_on_calibration?.[formData.virtual_try_on_target] || {};
                                                                const glossPlacement = currentTargetCalibration.lipGlossPlacement || globalConfig.lipGlossPlacement || 'both';
                                                                const glossIntensity = currentTargetCalibration.lipGlossIntensity ?? globalConfig.lipGlossIntensity ?? 52;

                                                                return (
                                                                    <div className="rounded-2xl border border-pink-100 bg-pink-50/60 p-4 space-y-4 dark:border-pink-900/40 dark:bg-pink-950/10">
                                                                        <div>
                                                                            <h5 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Brilho gloss dos lábios</h5>
                                                                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                                                Define onde o brilho especular aparece neste produto e com qual força.
                                                                            </p>
                                                                        </div>

                                                                        <div className="space-y-2">
                                                                            <label className="text-xs font-bold uppercase text-gray-500">Área do brilho</label>
                                                                            <div className="flex flex-wrap gap-2">
                                                                                {LIP_GLOSS_PLACEMENT_OPTIONS.map((option) => {
                                                                                    const isActive = glossPlacement === option.value;
                                                                                    return (
                                                                                        <button
                                                                                            key={option.value}
                                                                                            type="button"
                                                                                            onClick={() => {
                                                                                                setFormData(prev => ({
                                                                                                    ...prev,
                                                                                                    virtual_try_on_calibration: {
                                                                                                        ...prev.virtual_try_on_calibration,
                                                                                                        [prev.virtual_try_on_target]: {
                                                                                                            ...(prev.virtual_try_on_calibration?.[prev.virtual_try_on_target] || {}),
                                                                                                            lipGlossPlacement: option.value
                                                                                                        }
                                                                                                    }
                                                                                                }));
                                                                                            }}
                                                                                            className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                                                                                                isActive
                                                                                                    ? 'border-theme-primary bg-theme-primary/10 text-theme-primary'
                                                                                                    : 'border-gray-200 bg-white text-gray-600 hover:border-theme-primary/40 hover:text-theme-primary dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300'
                                                                                            }`}
                                                                                        >
                                                                                            {option.label}
                                                                                        </button>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        </div>

                                                                        <div>
                                                                            <label className="text-sm font-medium text-gray-600 block mb-1 dark:text-gray-300">Intensidade do brilho</label>
                                                                            <input
                                                                                type="range"
                                                                                min="0"
                                                                                max="100"
                                                                                step="1"
                                                                                className="w-full accent-theme-primary"
                                                                                value={glossIntensity}
                                                                                onChange={(e) => {
                                                                                    const newVal = Number(e.target.value);
                                                                                    setFormData(prev => ({
                                                                                        ...prev,
                                                                                        virtual_try_on_calibration: {
                                                                                            ...prev.virtual_try_on_calibration,
                                                                                            [prev.virtual_try_on_target]: {
                                                                                                ...(prev.virtual_try_on_calibration?.[prev.virtual_try_on_target] || {}),
                                                                                                lipGlossIntensity: newVal
                                                                                            }
                                                                                        }
                                                                                    }));
                                                                                }}
                                                                            />
                                                                            <div className="text-xs text-gray-400 mt-1 flex justify-between gap-3">
                                                                                <span>Sem brilho</span>
                                                                                <span>{glossIntensity}%</span>
                                                                                <span>Mais intenso</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })()}
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        )}
                                        {!!formData.virtual_try_on_custom_calibration && formData.virtual_try_on_target === 'auto' && (
                                            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg border border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-400">
                                                Selecione uma area principal da simulacao especifica acima para ajustar os controles individuais. Em modo Automatico, os valores padroes serao utilizados.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className={activeTab === 'observations' ? 'block space-y-8' : 'hidden'}>
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
                                <div className="space-y-2">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Observações</h3>
                                </div>
                                <div className="mt-6 space-y-2">
                                    <textarea
                                        className="min-h-[220px] w-full resize-y border rounded-lg p-3 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                        value={formData.observations || ''}
                                        onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                                        placeholder="Digite observações internas sobre o produto..."
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Tab: Media */}
                        <div className={activeTab === 'media' ? 'block space-y-8' : 'hidden'}>
                            {/* Images Section */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Imagens do Produto</label>
                                    <Button type="button" size="sm" variant="outline" onClick={addImage}>
                                        <Plus className="w-4 h-4 mr-2" /> Adicionar Imagem
                                    </Button>
                                </div>
                                
                                {formData.images.length === 0 && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 italic bg-gray-50 dark:bg-gray-950 p-4 rounded-lg text-center border border-dashed dark:border-gray-800">Nenhuma imagem adicionada.</p>
                                )}

                                <div className="flex flex-col gap-4">
                                {formData.images.map((img, index) => (
                                  <div key={index} className="flex flex-col rounded-xl border bg-gray-50/70 dark:bg-gray-950 dark:border-gray-800 shadow-sm overflow-hidden transition hover:shadow-lg">
                                    <div className="flex items-center gap-2 p-4">
                                        <button 
                                            type="button" 
                                            onClick={() => setExpandedImageIndex(expandedImageIndex === index ? null : index)}
                                            className="flex-1 flex items-center justify-between rounded-lg border px-3 py-2 text-left transition"
                                            style={selectionAccentStyles.selectedSurfaceStrong}
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                                                    Imagem {index + 1} {index === 0 && "(Principal)"}
                                                </span>
                                                <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                                    {expandedImageIndex === index ? 'Ativa • Clique para ocultar' : 'Clique para expandir'}
                                                </span>
                                            </span>
                                            <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${expandedImageIndex === index ? 'rotate-180' : ''}`} />
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => setConfirmDeleteImageIndex(index)}
                                            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 w-10 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className={expandedImageIndex === index ? 'block' : 'hidden'}>
                                    <div className={`relative aspect-video w-full bg-gray-50 dark:bg-gray-950 border-y border-gray-200 dark:border-gray-800 p-2 group`}>
                                      {img.url ? (
                                        <>
                                            <img 
                                                src={resolveImageUrl(img.url)} 
                                                alt={img.alt || ''} 
                                                className="w-full h-full object-contain cursor-pointer" 
                                                loading="lazy" 
                                                onClick={() => window.open(resolveImageUrl(img.url), '_blank')}
                                                title="Clique para expandir a imagem"
                                            />
                                            <div className="absolute top-4 right-4 flex gap-2 transition-opacity">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const input = document.getElementById(`upload-main-${index}`);
                                                        if (input) input.click();
                                                    }}
                                                    className="p-2 bg-white/90 hover:bg-white dark:bg-gray-900/90 dark:hover:bg-gray-900 rounded-lg shadow-md transition-colors"
                                                    style={selectionAccentStyles.accentText}
                                                    title="Alterar Imagem"
                                                >
                                                    <FileImage className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateImageField(index, 'url', '');
                                                    }}
                                                    className="p-2 bg-white/90 hover:bg-white dark:bg-gray-900/90 dark:hover:bg-gray-900 text-red-600 rounded-lg shadow-md transition-colors"
                                                    title="Remover Imagem Principal"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </>
                                      ) : (
                                        <div 
                                            className={`w-full h-full rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors ${uploadingImage ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                            onClick={() => {
                                                if (uploadingImage) return;
                                                const input = document.getElementById(`upload-main-${index}`);
                                                if (input) input.click();
                                            }}
                                        >
                                          <FileImage className="w-8 h-8 mb-2" />
                                          <span className="text-sm font-medium">Fazer Upload da Imagem</span>
                                        </div>
                                      )}
                                      <input
                                        id={`upload-main-${index}`}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleProductImageUpload(e, index, 'main')}
                                      />
                                    </div>
                                    <div className="flex items-center gap-3 px-3 py-4 border-b bg-gray-50/50 dark:bg-gray-950 dark:border-gray-800">
                                      <div className="h-16 w-16 rounded-lg border bg-white dark:bg-gray-900 dark:border-gray-800 flex items-center justify-center overflow-hidden relative group shrink-0">
                                        {img.thumb ? (
                                            <>
                                              <img 
                                                  src={resolveImageUrl(img.thumb)} 
                                                  alt="" 
                                                  className="w-full h-full object-contain cursor-pointer" 
                                                  loading="lazy" 
                                                  onClick={() => window.open(resolveImageUrl(img.thumb), '_blank')}
                                                  title="Clique para expandir a miniatura"
                                              />
                                            </>
                                        ) : (
                                          <Image className="w-5 h-5 text-gray-300 dark:text-gray-600" />
                                        )}
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Miniatura</p>
                                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-2">
                                          {img.thumb ? 'Miniatura gerada' : 'Nenhuma miniatura'}
                                        </p>
                                      </div>
                                      <input
                                        id={`upload-thumb-${index}`}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleProductImageUpload(e, index, 'thumb')}
                                      />
                                    </div>
                                    <div className="p-3 flex flex-col gap-3 bg-white dark:bg-gray-900">
                                      <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Texto alternativo</label>
                                        <input
                                          type="text"
                                          placeholder="Ex: Boneca de pano rosa"
                                          className="w-full border rounded-lg p-2 text-xs bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                          value={img.alt}
                                          onChange={(e) => updateImageField(index, 'alt', e.target.value)}
                                        />
                                      </div>
                                      <p className="text-[11px] text-gray-400 dark:text-gray-500">
                                        Clique na imagem acima para enviar a principal e na área da miniatura para enviar a thumbnail.
                                      </p>
                                      <details className="group rounded-lg border bg-gray-50 dark:bg-gray-950 dark:border-gray-800">
                                        <summary className="cursor-pointer list-none select-none px-3 py-2 text-[11px] font-semibold text-gray-600 dark:text-gray-300 flex items-center justify-between">
                                          <span>URLs da imagem</span>
                                          <span className="text-[10px] text-gray-400 dark:text-gray-500 group-open:hidden">Mostrar</span>
                                          <span className="text-[10px] text-gray-400 dark:text-gray-500 hidden group-open:inline">Ocultar</span>
                                        </summary>
                                        <div className="px-3 pb-3 pt-1 space-y-2">
                                          <div className="space-y-1">
                                            <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">URL da imagem</label>
                                            <input
                                              type="text"
                                              placeholder="Cole a URL principal..."
                                              className="w-full border rounded-lg p-2 text-xs bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                              value={img.url}
                                              onChange={(e) => updateImageField(index, 'url', e.target.value)}
                                            />
                                          </div>
                                          <div className="space-y-2">
                                            <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">URL da miniatura</label>
                                            <input
                                              type="text"
                                              placeholder="Cole a URL da miniatura..."
                                              className="w-full border rounded-lg p-2 text-xs bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-theme-primary"
                                              value={img.thumb}
                                              onChange={(e) => updateImageField(index, 'thumb', e.target.value)}
                                            />
                                            <div className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-white/90 p-2 dark:border-gray-800 dark:bg-gray-900/90">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  if (uploadingImage) return;
                                                  const input = document.getElementById(`upload-thumb-${index}`);
                                                  if (input) input.click();
                                                }}
                                                disabled={uploadingImage}
                                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                style={{ ...selectionAccentStyles.selectedSurface, ...selectionAccentStyles.accentText }}
                                              >
                                                <FileImage className="w-4.5 h-4.5" />
                                                {img.thumb ? 'Alterar Miniatura' : 'Upload de Miniatura'}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => updateImageField(index, 'thumb', '')}
                                                disabled={!img.thumb}
                                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Apagar Miniatura"
                                              >
                                                <Trash2 className="w-4.5 h-4.5" />
                                                Apagar Miniatura
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      </details>
                                    </div>
                                    </div>
                                  </div>
                                ))}
                                </div>
                            </div>

                            <div className="border-t pt-8"></div>

                            {/* Videos Section */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Vídeos do Produto (URL)</label>
                                    <Button type="button" size="sm" variant="outline" onClick={addVideo}>
                                        <Plus className="w-4 h-4 mr-2" /> Adicionar Vídeo
                                    </Button>
                                </div>
                                
                                {formData.videos.length === 0 && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 italic bg-gray-50 dark:bg-gray-950 p-4 rounded-lg text-center border border-dashed dark:border-gray-800">Nenhum vídeo adicionado.</p>
                                )}

                                <div className="flex flex-col gap-4">
                                {normalizeProductVideos(formData.videos).map((video, index) => (
                                    <div key={video.id || index} className="flex flex-col rounded-xl border bg-gray-50/70 dark:bg-gray-950 dark:border-gray-800 shadow-sm overflow-hidden transition hover:shadow-lg">
                                      <div className="flex items-center gap-2 p-4">
                                          <button 
                                              type="button" 
                                              onClick={() => setExpandedVideoIndex(expandedVideoIndex === index ? null : index)}
                                              className="flex-1 flex items-center justify-between rounded-lg border px-3 py-2 text-left transition"
                                              style={selectionAccentStyles.selectedSurfaceStrong}
                                          >
                                              <span className="min-w-0">
                                                  <span className="block truncate text-sm font-bold text-gray-800 dark:text-gray-100">
                                                      Vídeo {index + 1}
                                                  </span>
                                                  <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                                      {expandedVideoIndex === index ? 'Ativo • Clique para ocultar' : 'Clique para expandir'}
                                                  </span>
                                              </span>
                                              <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${expandedVideoIndex === index ? 'rotate-180' : ''}`} />
                                          </button>
                                          <button 
                                              type="button"
                                              onClick={() => setConfirmDeleteVideoIndex(index)}
                                              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 w-10 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                          >
                                              <Trash2 className="w-4 h-4" />
                                          </button>
                                      </div>
                                      
                                      <div className={expandedVideoIndex === index ? 'block' : 'hidden'}>
                                          <div className="aspect-video w-full max-w-[320px] mx-auto bg-slate-900 flex items-center justify-center border border-gray-200 dark:border-gray-800 relative overflow-hidden rounded-lg my-4 shadow-sm">
                                              {video.videoUrl ? (
                                              <div 
                                                  className="relative w-full h-full flex items-center justify-center group/video cursor-pointer"
                                                  onClick={() => setPreviewVideoUrl(video.videoUrl)}
                                              >
                                                  {(() => {
                                                      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                                      const match = String(video.videoUrl || '').match(regExp);
                                                      const ytId = (match && match[2].length === 11) ? match[2] : null;
                                                      
                                                      if (ytId) {
                                                          return <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt="Video Cover" className="absolute inset-0 w-full h-full object-contain bg-black" />;
                                                      } else {
                                                          return <video src={video.videoUrl} className="absolute inset-0 w-full h-full object-contain bg-black" preload="metadata" muted playsInline />;
                                                      }
                                                  })()}
                                                  
                                                  <div className="absolute inset-0 bg-black/40 group-hover/video:bg-black/20 transition-colors"></div>
                                                  <PlayCircle className="text-white w-12 h-12 opacity-80 group-hover/video:opacity-100 group-hover/video:scale-110 transition-all z-10 drop-shadow-lg" />
                                                  
                                                  {/* Hint */}
                                                  {String(video.videoUrl || '').includes('youtube.com') || String(video.videoUrl || '').includes('youtu.be') ? (
                                                  <span className="absolute bottom-2 right-2 text-[10px] text-white bg-red-600 px-1.5 py-0.5 rounded font-bold z-10 shadow">YOUTUBE</span>
                                                  ) : (
                                                  <span className="absolute bottom-2 right-2 text-[10px] text-white bg-blue-600 px-1.5 py-0.5 rounded font-bold z-10 shadow">VIDEO</span>
                                                  )}
                                              </div>
                                              ) : (
                                              <PlayCircle className="text-gray-600 w-8 h-8" />
                                              )}
                                          </div>
                                          <div className="p-4 flex flex-col gap-3 bg-white dark:bg-gray-900">
                                            <div className="space-y-2">
                                                <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">URL ou Enviar Vídeo</label>
                                                <div className="flex gap-3 items-center">
                                                    <div 
                                                        className={`h-12 px-4 rounded-lg border-2 border-dashed flex gap-2 items-center justify-center flex-shrink-0 transition-all shadow-sm ${uploadingImage ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                                        style={{ ...selectionAccentStyles.selectedSurfaceStrong, ...selectionAccentStyles.accentText }}
                                                        onClick={() => {
                                                            if (uploadingImage) return;
                                                            const input = document.getElementById(`upload-video-${index}`);
                                                            if (input) input.click();
                                                        }}
                                                        title="Fazer Upload de Vídeo do Computador"
                                                    >
                                                        <Video className="w-5 h-5" />
                                                        <span className="text-xs font-bold hidden sm:inline">Upload</span>
                                                    </div>
                                                    <div className="flex-1 relative">
                                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                            <LinkIcon className="h-4 w-4 text-gray-400" />
                                                        </div>
                                                        <input
                                                            type="text"
                                                            placeholder="Ou cole o link (Youtube/MP4)..."
                                                            className="w-full border rounded-lg py-2.5 pl-9 pr-3 text-sm bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-theme-primary transition-all shadow-sm"
                                                            value={video.videoUrl}
                                                            onChange={(e) => updateVideoUrl(index, e.target.value)}
                                                        />
                                                    </div>
                                                    <input
                                                        id={`upload-video-${index}`}
                                                        type="file"
                                                        accept="video/mp4,video/webm,video/ogg"
                                                        className="hidden"
                                                        onChange={(e) => handleProductVideoUpload(e, index)}
                                                    />
                                                </div>
                                            </div>
                                            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                              <input
                                                type="checkbox"
                                                className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                                checked={!!video.floatingPreviewEnabled}
                                                onChange={(e) => toggleVideoFloatingPreview(index, e.target.checked)}
                                              />
                                              Prévia solta
                                            </label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                              Quando habilitado, este vídeo sai da galeria principal e passa a aparecer no quadro flutuante arrastável da página do produto.
                                            </p>
                                            <div className="space-y-2">
                                              <label className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Tempo inicial da prévia solta (segundos)</label>
                                              <input
                                                type="number"
                                                min="1"
                                                max="30"
                                                step="1"
                                                value={video.previewDurationSeconds ?? 5}
                                                onChange={(e) => updateVideoPreviewDuration(index, e.target.value)}
                                                className="w-full rounded-lg border px-3 py-2 text-sm bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-theme-primary"
                                              />
                                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Define por quantos segundos o vídeo toca automaticamente no quadro flutuante antes de reiniciar. Em tela cheia ele reproduz completo.
                                              </p>
                                            </div>
                                          </div>
                                      </div>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>

                        <div className={activeTab === 'variations' ? 'block space-y-8' : 'hidden'}>
                            {renderColorsSectionForImage(
                                { editorId: 'variations-root', url: '', thumb: '' },
                                0,
                                {
                                    linkedColors: (formData.colors || []).map((color, index) => ({ color, index })),
                                    title: 'Variações do Produto',
                                    onAddColor: () => addColor(),
                                    showCardSizeSettings: true
                                }
                            )}
                        </div>

                        {/* Tab: Shipping */}
                        
                        <div className={activeTab === 'shipping' ? 'block' : 'hidden'}>
                            {hasVariations ? (
                                <div className="flex flex-col xl:flex-row gap-6 items-stretch">
                                    <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col xl:w-72 shrink-0">
                                        <label className="text-sm font-bold mb-4">Variações</label>
                                        <div className="space-y-2 overflow-y-auto max-h-[calc(100vh-300px)] custom-scrollbar pr-2">
                                            <div 
                                                onClick={() => setSelectedShippingVariationId('default')}
                                                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${selectedShippingVariationId === 'default' ? 'shadow-sm' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                                style={selectedShippingVariationId === 'default' ? { borderColor: 'rgba(104, 193, 31, 0.52)', backgroundColor: 'rgba(104, 193, 31, 0.14)' } : {}}
                                            >
                                                <span className={`text-sm font-medium ${selectedShippingVariationId === 'default' ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>Padrão do Produto</span>
                                                {selectedShippingVariationId === 'default' && <Check className="w-4 h-4" style={{ color: 'rgb(104, 193, 31)' }} />}
                                            </div>
                                            {formData.colors.map(color => {
                                                const vId = color.editorId || color.id || color.name;
                                                const isSelected = selectedShippingVariationId === vId;
                                                const rawOptionImagePath = color.imagePath || color.image_path || '';
                                                const linkedGalleryPaths = [
                                                    color.linkedImagePath,
                                                    color.linked_image_path,
                                                    color.thumbPath,
                                                    color.thumb_path
                                                ].filter(Boolean);
                                                const directOptionImagePath = linkedGalleryPaths.includes(rawOptionImagePath)
                                                    ? ''
                                                    : rawOptionImagePath;
                                                const shippingVariationPreview = {
                                                    ...color,
                                                    imagePath: directOptionImagePath,
                                                    colorHex: color.colorHex || color.color_hex || ''
                                                };

                                                return (
                                                    <div
                                                        key={vId}
                                                        onClick={() => setSelectedShippingVariationId(vId)}
                                                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'shadow-sm' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                                        style={isSelected ? { borderColor: 'rgba(104, 193, 31, 0.52)', backgroundColor: 'rgba(104, 193, 31, 0.14)' } : {}}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            {renderColorSwatch(shippingVariationPreview, { sizeClass: 'w-20 h-20', textClass: 'text-[9px]' })}
                                                            <span className={`text-sm font-medium ${isSelected ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>{color.name}</span>
                                                        </div>
                                                        {isSelected && <Check className="w-4 h-4" style={{ color: 'rgb(104, 193, 31)' }} />}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="flex-1 space-y-8 w-full">
                                        <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl p-4 flex items-center gap-3">
                                            <Truck className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                                            <p className="text-base font-medium text-indigo-900 dark:text-indigo-200">
                                                Editando frete para: <strong className="text-lg md:text-xl font-extrabold text-indigo-700 dark:text-indigo-300 ml-1">{selectedShippingVariationId === 'default' ? 'Padrão do Produto' : currentVariation?.name || 'Variação'}</strong>
                                            </p>
                                        </div>
                                        {renderShippingFormFields()}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-8">{renderShippingFormFields()}</div>
                            )}
                      </div>
                         {/* Tab: Details */}
                        <div className={activeTab === 'details' ? 'block space-y-8' : 'hidden'}>
                             <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                  <div className="max-w-2xl">
                                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Sessões retráteis do produto</h3>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3">
                                    <Button type="button" onClick={handleAddCustomContentSection}>
                                      <Plus className="w-4 h-4 mr-2" /> Adicionar Sessão
                                    </Button>
                                  </div>
                                </div>
                             </div>

                             <div className="space-y-4">
                               {editableContentSections.map((section) => {
                                 const isEditorExpanded = expandedContentSectionEditors[section.id] === true;
                                const sectionTypeLabel = section.type === 'specs'
                                  ? 'Sessão padrão: Especificações'
                                  : section.type === 'description'
                                    ? 'Sessão padrão: Descrição'
                                    : section.type === 'copy_image'
                                      ? 'Sessão padrão: Imagem Copy'
                                      : 'Sessão personalizada';

                                 return (
                                   <div key={section.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
                                     <div className="flex flex-col gap-4 border-b border-gray-200 bg-gray-50/80 p-4 dark:border-gray-800 dark:bg-gray-900/70 lg:flex-row lg:items-center lg:justify-between">
                                       <button
                                         type="button"
                                         onClick={() => toggleContentSectionEditor(section.id)}
                                         className="flex min-w-0 flex-1 items-start gap-3 text-left"
                                       >
                                         <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-white text-indigo-600 dark:border-indigo-900/60 dark:bg-gray-950 dark:text-indigo-300">
                                           {section.type === 'specs' ? <Layers className="h-4 w-4" /> : section.type === 'copy_image' ? <FileImage className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                                         </div>
                                         <div className="min-w-0 flex-1">
                                           <p className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">{section.title || 'Sem título'}</p>
                                           <p className="text-xs text-gray-500 dark:text-gray-400">{sectionTypeLabel}</p>
                                         </div>
                                         <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-gray-400 transition-transform ${isEditorExpanded ? 'rotate-180' : ''}`} />
                                       </button>

                                       <div className="flex flex-wrap items-center gap-3">
                                         <label className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
                                           <input
                                             type="checkbox"
                                             checked={!!section.enabled}
                                             onChange={(e) => handleContentSectionEnabledChange(section.id, e.target.checked)}
                                             className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                           />
                                           Exibir no site
                                         </label>
                                         <label className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
                                           <input
                                             type="checkbox"
                                             checked={!!section.locked}
                                             onChange={(e) => handleContentSectionLockedChange(section.id, e.target.checked)}
                                             className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                           />
                                           Travado
                                         </label>
                                         <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-950">
                                           <label className="text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sequência</label>
                                           <select
                                             value={section.sortOrder}
                                             onChange={(e) => handleContentSectionOrderChange(section.id, Number(e.target.value))}
                                             className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                           >
                                             {editableContentSections.map((_, position) => (
                                               <option key={`${section.id}-order-${position + 1}`} value={position + 1}>
                                                 {position + 1}
                                               </option>
                                             ))}
                                           </select>
                                         </div>
                                         {section.type === 'custom_text' ? (
                                           <button
                                             type="button"
                                             onClick={() => handleRemoveCustomContentSection(section.id)}
                                             className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50"
                                             title="Remover sessão"
                                           >
                                             <Trash2 className="h-4 w-4" />
                                           </button>
                                         ) : null}
                                       </div>
                                     </div>

                                     {isEditorExpanded ? (
                                       <div className="space-y-5 p-5">
                                         <div className="space-y-2">
                                           <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Título da sessão</label>
                                           <input
                                             type="text"
                                             value={section.title || ''}
                                             onChange={(e) => handleContentSectionTitleChange(section.id, e.target.value)}
                                             placeholder="Título visível na aba retrátil"
                                             className="w-full rounded-lg border p-2.5 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                           />
                                         </div>

                                         {section.type === 'specs' ? (
                                           <div className="space-y-4">
                                             <div className="flex justify-between items-center">
                                               <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Especificações Técnicas</label>
                                               <Button type="button" size="sm" variant="outline" onClick={addSpec}>
                                                 <Plus className="w-4 h-4 mr-2" /> Adicionar
                                               </Button>
                                             </div>
                                             <p className="text-xs text-gray-500 dark:text-gray-400">
                                               As dimensões e o volume do produto sem embalagem são preenchidos automaticamente pela aba "Dimensões do Produto".
                                             </p>
                                             <div className="space-y-2 rounded-xl border bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                                               {formData.specs && formData.specs.map((spec, index) => (
                                                 <div key={`${section.id}-spec-${index}`} className="flex gap-2">
                                                   <input
                                                     type="text"
                                                     placeholder="Nome (ex: Peso)"
                                                     className="flex-1 rounded-lg border p-2 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                                     value={spec.label}
                                                     onChange={(e) => updateSpec(index, 'label', e.target.value)}
                                                   />
                                                   <input
                                                     type="text"
                                                     placeholder="Valor (ex: 0,5 kg)"
                                                     className="flex-1 rounded-lg border p-2 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                                     value={spec.value}
                                                     onChange={(e) => updateSpec(index, 'value', e.target.value)}
                                                   />
                                                   <button
                                                     type="button"
                                                     onClick={() => removeSpec(index)}
                                                     className="rounded bg-red-100 p-2 text-red-600 transition-colors hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                                                   >
                                                     <Trash2 className="w-4 h-4" />
                                                   </button>
                                                 </div>
                                               ))}
                                               {(!formData.specs || formData.specs.length === 0) ? (
                                                 <p className="text-center text-sm italic text-gray-400 dark:text-gray-500">Nenhuma especificação.</p>
                                               ) : null}
                                             </div>
                                           </div>
                                         ) : null}

                                         {section.type === 'description' ? (
                                           <div className="space-y-2">
                                             <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Descrição Detalhada</label>
                                             <div
                                               className="relative flex h-48 w-full flex-col overflow-hidden rounded-lg border bg-white p-3 focus-within:ring-2 focus-within:ring-theme-primary dark:border-gray-800 dark:bg-gray-950"
                                               onClick={() => document.getElementById('product-desc-input')?.focus()}
                                             >
                                               <strong className="mb-1 block select-none text-gray-900 dark:text-gray-100">
                                                 {formData.name || 'Nome do Produto'}
                                               </strong>
                                               <textarea
                                                 id="product-desc-input"
                                                 className="w-full flex-1 resize-none bg-transparent p-0 text-gray-600 outline-none whitespace-pre-wrap dark:text-gray-300"
                                                 value={formData.description || ''}
                                                 onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                                 placeholder="Descreva o produto com detalhes..."
                                               />
                                             </div>
                                           </div>
                                         ) : null}

                                         {section.type === 'copy_image' ? (
                                           <div className="space-y-4">
                                             <input
                                               id="upload-copy-image"
                                               type="file"
                                               accept="image/*"
                                               className="hidden"
                                               onChange={handleCopyImageUpload}
                                               disabled={uploadingImage}
                                             />
                                             <div className="rounded-2xl border border-fuchsia-200 bg-fuchsia-50/40 p-5 dark:border-fuchsia-900/60 dark:bg-fuchsia-950/20">
                                               <div className="flex items-start gap-3 mb-4">
                                                 <div className="w-11 h-11 rounded-xl bg-white border border-fuchsia-200 text-fuchsia-600 flex items-center justify-center dark:bg-gray-950 dark:border-fuchsia-900/60">
                                                   <FileImage className="w-5 h-5" />
                                                 </div>
                                                 <div>
                                                   <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Imagem Copy</h3>
                                                   <p className="text-sm text-gray-600 dark:text-gray-400">Essa imagem agora faz parte das sessões retráteis do produto e respeita a sequência definida acima.</p>
                                                 </div>
                                               </div>
                                               <div className="space-y-4">
                                                 <div className="rounded-2xl border border-dashed border-fuchsia-300 bg-white/70 p-4 dark:border-fuchsia-900/60 dark:bg-gray-950/50">
                                                   {formData.copy_image_path ? (
                                                     <div className="space-y-4">
                                                       <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                                                         <img
                                                           src={resolveImageUrl(formData.copy_image_path)}
                                                           alt="Imagem Copy"
                                                           className="w-full max-h-[520px] object-contain bg-white dark:bg-gray-950"
                                                         />
                                                       </div>
                                                       <div className="flex flex-wrap gap-2">
                                                         <Button
                                                           type="button"
                                                           variant="outline"
                                                           onClick={() => {
                                                             if (uploadingImage) return;
                                                             const input = document.getElementById('upload-copy-image');
                                                             if (input) input.click();
                                                           }}
                                                           disabled={uploadingImage}
                                                         >
                                                           <FileImage className="w-4 h-4 mr-2" />
                                                           Trocar Imagem
                                                         </Button>
                                                         <Button
                                                           type="button"
                                                           variant="outline"
                                                           onClick={() => setFormData({ ...formData, copy_image_path: '' })}
                                                           disabled={!formData.copy_image_path}
                                                           className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                                                         >
                                                           <Trash2 className="w-4 h-4 mr-2" />
                                                           Excluir Imagem
                                                         </Button>
                                                       </div>
                                                     </div>
                                                   ) : (
                                                     <div className="flex flex-col items-center justify-center py-16 text-center">
                                                       <FileImage className="w-12 h-12 text-fuchsia-300 mb-3" />
                                                       <p className="text-sm font-bold text-gray-700 dark:text-gray-200">Nenhuma imagem copy cadastrada.</p>
                                                       <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Envie uma imagem para usar como conteúdo desta sessão retrátil.</p>
                                                       <Button
                                                         type="button"
                                                         className="mt-4 bg-theme-primary hover:bg-theme-primary/90 text-white"
                                                         onClick={() => {
                                                           if (uploadingImage) return;
                                                           const input = document.getElementById('upload-copy-image');
                                                           if (input) input.click();
                                                         }}
                                                         disabled={uploadingImage}
                                                       >
                                                         <Plus className="w-4 h-4 mr-2" />
                                                         Adicionar Imagem
                                                       </Button>
                                                     </div>
                                                   )}
                                                 </div>

                                                 <div className="space-y-2">
                                                   <label className="text-sm font-bold text-gray-700 dark:text-gray-300">URL da imagem copy</label>
                                                   <input
                                                     type="text"
                                                     className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                     placeholder="Cole a URL da imagem copy..."
                                                     value={formData.copy_image_path}
                                                     onChange={(e) => setFormData({ ...formData, copy_image_path: e.target.value })}
                                                   />
                                                 </div>
                                               </div>
                                             </div>
                                           </div>
                                         ) : null}

                                         {section.type === 'custom_text' ? (
                                           <div className="space-y-2">
                                             <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Conteúdo da sessão</label>
                                             <textarea
                                               rows={8}
                                               value={section.content || ''}
                                               onChange={(e) => handleContentSectionContentChange(section.id, e.target.value)}
                                               placeholder="Digite aqui o conteúdo desta sessão retrátil. Exemplo: Modo de Usar."
                                               className="w-full rounded-xl border p-3 text-sm outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                                             />
                                           </div>
                                         ) : null}
                                       </div>
                                     ) : null}
                                   </div>
                                 );
                               })}
                             </div>

                            <div className="rounded-2xl border border-gray-100 bg-gradient-to-r from-purple-50 to-white p-5 dark:border-gray-800 dark:from-purple-950/20 dark:to-gray-900">
                                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                                  <div>
                                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Estilo da descrição deste produto</h3>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      {hasIndividualDescriptionStyle
                                        ? 'Este produto ja tem um estilo proprio salvo. Use o botao ao lado para voltar ao estilo global.'
                                        : 'No momento este produto segue o estilo global das Configuracoes. Ao alterar qualquer campo abaixo, ele passa a usar um estilo proprio.'}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
                                      hasIndividualDescriptionStyle
                                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-900/60'
                                        : 'bg-white text-gray-600 border border-gray-200 dark:bg-gray-950 dark:text-gray-300 dark:border-gray-800'
                                    }`}>
                                      {hasIndividualDescriptionStyle ? 'Estilo individual ativo' : 'Usando estilo global'}
                                    </span>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={resetProductDescriptionStyleToGlobal}
                                      disabled={!hasIndividualDescriptionStyle}
                                      className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-900/60 dark:text-emerald-200 dark:hover:bg-emerald-950/40"
                                    >
                                      Usar estilo global
                                    </Button>
                                  </div>
                                </div>

                                <div className="mt-5 space-y-6">
                                  <div className="space-y-4">
                                    <div>
                                      <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Fonte</label>
                                      <select
                                        value={productDescriptionTextStyle.fontFamily}
                                        onChange={(e) => updateProductDescriptionStyle({ fontFamily: e.target.value })}
                                        className="w-full p-2.5 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                      >
                                        <option value='"DM Sans", sans-serif'>DM Sans</option>
                                        <option value='"Arial", sans-serif'>Arial</option>
                                        <option value='"Georgia", serif'>Georgia</option>
                                        <option value='"Times New Roman", serif'>Times New Roman</option>
                                        <option value='"Montserrat", sans-serif'>Montserrat</option>
                                        <option value='"Poppins", sans-serif'>Poppins</option>
                                      </select>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div>
                                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Tamanho (px)</label>
                                        <input
                                          type="number"
                                          min="10"
                                          max="48"
                                          step="1"
                                          value={productDescriptionFontSizeDraft}
                                          onChange={(e) => setProductDescriptionFontSizeDraft(e.target.value)}
                                          onBlur={commitProductDescriptionFontSizeDraft}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') e.currentTarget.blur();
                                          }}
                                          className="w-full p-2.5 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-theme-primary/20 focus:border-theme-primary outline-none dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-gray-500 mb-1 dark:text-gray-400">Cor</label>
                                        <input
                                          type="color"
                                          value={productDescriptionTextStyle.color}
                                          onChange={(e) => updateProductDescriptionStyle({ color: e.target.value })}
                                          className="h-11 w-16 rounded border border-gray-200 bg-white dark:border-gray-800"
                                        />
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-4">
                                      <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={Number(productDescriptionTextStyle.fontWeight) >= 700}
                                          onChange={(e) => updateProductDescriptionStyle({ fontWeight: e.target.checked ? 700 : 400 })}
                                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        Negrito
                                      </label>
                                      <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(productDescriptionTextStyle.italic)}
                                          onChange={(e) => updateProductDescriptionStyle({ italic: e.target.checked })}
                                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        Itálico
                                      </label>
                                      <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(productDescriptionTextStyle.uppercase)}
                                          onChange={(e) => updateProductDescriptionStyle({ uppercase: e.target.checked })}
                                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                                        />
                                        Maiúsculas
                                      </label>
                                    </div>
                                  </div>

                                  <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950/70">
                                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Prévia final do site</p>
                                    <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-[#f3f4f6] dark:border-gray-800 dark:bg-[#f3f4f6]">
                                      {previewContentSections.length > 0 ? (
                                        <div className="border-t border-gray-100 bg-gray-50/50">
                                          {previewContentSections.map((section) => {
                                            const isPreviewExpanded = !!section.locked || contentSectionsPreviewOpenId === section.id;

                                            return (
                                              <div key={`preview-${section.id}`} className="border-b border-gray-200 bg-white">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (section.locked) return;
                                                    setContentSectionsPreviewOpenId((current) => (current === section.id ? null : section.id));
                                                  }}
                                                  className={`flex w-full items-center justify-between gap-4 px-6 py-5 text-left lg:px-10 ${section.locked ? 'cursor-default' : ''}`}
                                                >
                                                  <div className="min-w-0">
                                                    <p className="text-lg font-bold text-gray-900">{section.title}</p>
                                                  </div>
                                                  {!section.locked ? (
                                                    <ChevronDown className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${isPreviewExpanded ? 'rotate-180' : ''}`} />
                                                  ) : null}
                                                </button>

                                                {isPreviewExpanded ? (
                                                  <div className="px-6 pb-6 lg:px-10 lg:pb-10">
                                                    {section.previewType === 'specs' ? (
                                                      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                                                        <table className="w-full text-left text-sm">
                                                          <thead className="bg-gray-50 text-gray-500">
                                                            <tr>
                                                              <th className="p-4 w-1/3">Propriedade</th>
                                                              <th className="p-4">Especificação</th>
                                                            </tr>
                                                          </thead>
                                                          <tbody className="divide-y divide-gray-100">
                                                            {section.previewContent.map((spec, index) => (
                                                              <tr key={`${section.id}-preview-spec-${index}`}>
                                                                <td className="p-4 font-bold text-gray-900">{spec.label}</td>
                                                                <td className="p-4 text-gray-700">{spec.value}</td>
                                                              </tr>
                                                            ))}
                                                          </tbody>
                                                        </table>
                                                      </div>
                                                    ) : section.previewType === 'copy_image' ? (
                                                      <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
                                                        <img
                                                          src={resolveImageUrl(section.previewContent)}
                                                          alt="Prévia da imagem copy"
                                                          className="max-h-[520px] w-full object-contain bg-white"
                                                        />
                                                      </div>
                                                    ) : (
                                                      <p className={`break-words ${productDescriptionPreviewClass}`} style={productDescriptionPreviewStyle}>
                                                        {section.previewContent}
                                                      </p>
                                                    )}
                                                  </div>
                                                ) : null}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ) : (
                                        <div className="p-8 text-center text-sm text-gray-500">
                                          Adicione conteúdo nas sessões acima para visualizar aqui exatamente como ficará na página do produto.
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                             </div>
                        </div>

                        {/* Tab: Product Dimensions */}
                        <div className={activeTab === 'product_dimensions' ? 'block space-y-8' : 'hidden'}>
                            {hasVariations ? (
                                <div className="flex flex-col xl:flex-row gap-6 items-stretch">
                                    <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col xl:w-72 shrink-0">
                                        <label className="text-sm font-bold mb-4">Variações</label>
                                        <div className="space-y-2 overflow-y-auto max-h-[calc(100vh-300px)] custom-scrollbar pr-2">
                                            <div
                                                onClick={() => setSelectedShippingVariationId('default')}
                                                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${selectedShippingVariationId === 'default' ? 'shadow-sm' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                                style={selectedShippingVariationId === 'default' ? { borderColor: 'rgba(104, 193, 31, 0.52)', backgroundColor: 'rgba(104, 193, 31, 0.14)' } : {}}
                                            >
                                                <span className={`text-sm font-medium ${selectedShippingVariationId === 'default' ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>Padrão do Produto</span>
                                                {selectedShippingVariationId === 'default' && <Check className="w-4 h-4" style={{ color: 'rgb(104, 193, 31)' }} />}
                                            </div>
                                            {formData.colors.map(color => {
                                                const vId = color.editorId || color.id || color.name;
                                                const isSelected = selectedShippingVariationId === vId;
                                                const rawOptionImagePath = color.imagePath || color.image_path || '';
                                                const linkedGalleryPaths = [
                                                    color.linkedImagePath,
                                                    color.linked_image_path,
                                                    color.thumbPath,
                                                    color.thumb_path
                                                ].filter(Boolean);
                                                const directOptionImagePath = linkedGalleryPaths.includes(rawOptionImagePath)
                                                    ? ''
                                                    : rawOptionImagePath;
                                                const productDimensionsPreview = {
                                                    ...color,
                                                    imagePath: directOptionImagePath,
                                                    colorHex: color.colorHex || color.color_hex || ''
                                                };

                                                return (
                                                    <div
                                                        key={vId}
                                                        onClick={() => setSelectedShippingVariationId(vId)}
                                                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'shadow-sm' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                                        style={isSelected ? { borderColor: 'rgba(104, 193, 31, 0.52)', backgroundColor: 'rgba(104, 193, 31, 0.14)' } : {}}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            {renderColorSwatch(productDimensionsPreview, { sizeClass: 'w-20 h-20', textClass: 'text-[9px]' })}
                                                            <span className={`text-sm font-medium ${isSelected ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>{color.name}</span>
                                                        </div>
                                                        {isSelected && <Check className="w-4 h-4" style={{ color: 'rgb(104, 193, 31)' }} />}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="flex-1">
                                        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-6 dark:border-gray-800 dark:bg-gray-950">
                                            <div className="mb-6">
                                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Dimensões do produto sem embalagem</h3>
                                                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                                    Preencha as medidas reais do item sem caixa para o produto inteiro ou para a variação selecionada.
                                                </p>
                                            </div>

                                            <div className="mb-6 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl p-4 flex items-center gap-3">
                                                <Package className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                                                <p className="text-base font-medium text-indigo-900 dark:text-indigo-200">
                                                    Editando dimensões para: <strong className="text-lg md:text-xl font-extrabold text-indigo-700 dark:text-indigo-300 ml-1">{selectedShippingVariationId === 'default' ? 'Padrão do Produto' : currentVariation?.name || 'Variação'}</strong>
                                                </p>
                                            </div>

                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between gap-3">
                                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">
                                                        Peso do produto (kg)
                                                    </label>
                                                    {productWeightInGramsLabel ? (
                                                        <label className="text-xs font-bold text-green-700 dark:text-green-300 whitespace-nowrap">
                                                            {productWeightInGramsLabel}
                                                        </label>
                                                    ) : null}
                                                </div>
                                                <div className="relative">
                                                    <WeightInput
                                                        className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                        value={currentProductDimensionsData.product_weight}
                                                        onChange={val => handleProductDimensionFieldChange('product_weight', val)}
                                                        placeholder="0,000"
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-gray-400 text-sm">kg</span>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Dimensões do produto (cm)</label>
                                                <div className="grid grid-cols-3 gap-4">
                                                    <div className="space-y-1">
                                                        <label className="text-xs text-gray-500 dark:text-gray-400">Altura</label>
                                                        <div className="relative">
                                                            <DimensionInput
                                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                                value={currentProductDimensionsData.product_height}
                                                                onChange={val => handleProductDimensionFieldChange('product_height', val)}
                                                                placeholder="0,0"
                                                            />
                                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-xs text-gray-500 dark:text-gray-400">Largura</label>
                                                        <div className="relative">
                                                            <DimensionInput
                                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                                value={currentProductDimensionsData.product_width}
                                                                onChange={val => handleProductDimensionFieldChange('product_width', val)}
                                                                placeholder="0,0"
                                                            />
                                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-xs text-gray-500 dark:text-gray-400">Profundidade</label>
                                                        <div className="relative">
                                                            <DimensionInput
                                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                                value={currentProductDimensionsData.product_depth}
                                                                onChange={val => handleProductDimensionFieldChange('product_depth', val)}
                                                                placeholder="0,0"
                                                            />
                                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                                                <p className="text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">Volume calculado automaticamente</p>
                                                <p className="mt-2 text-lg font-black text-indigo-700 dark:text-indigo-200">{productDimensionVolumeLabel}</p>
                                                <p className="mt-2 text-xs text-indigo-700/80 dark:text-indigo-300/80">
                                                    Quando altura, largura e profundidade estiverem preenchidas, o sistema adiciona automaticamente as linhas de dimensões e volume nas especificações técnicas do site.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-gray-100 bg-gray-50 p-6 dark:border-gray-800 dark:bg-gray-950">
                                    <div className="mb-6">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Dimensões do produto sem embalagem</h3>
                                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                            Preencha as medidas reais do item sem caixa. Esses dados são usados automaticamente nas Especificações Técnicas visíveis para o cliente no site.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-3">
                                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">
                                                Peso do produto (kg)
                                            </label>
                                            {productWeightInGramsLabel ? (
                                                <label className="text-xs font-bold text-green-700 dark:text-green-300 whitespace-nowrap">
                                                    {productWeightInGramsLabel}
                                                </label>
                                            ) : null}
                                        </div>
                                        <div className="relative">
                                            <WeightInput
                                                className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                value={currentProductDimensionsData.product_weight}
                                                onChange={val => handleProductDimensionFieldChange('product_weight', val)}
                                                placeholder="0,000"
                                            />
                                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">kg</span>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Dimensões do produto (cm)</label>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-500 dark:text-gray-400">Altura</label>
                                                <div className="relative">
                                                    <DimensionInput
                                                        className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                        value={currentProductDimensionsData.product_height}
                                                        onChange={val => handleProductDimensionFieldChange('product_height', val)}
                                                        placeholder="0,0"
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-500 dark:text-gray-400">Largura</label>
                                                <div className="relative">
                                                    <DimensionInput
                                                        className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                        value={currentProductDimensionsData.product_width}
                                                        onChange={val => handleProductDimensionFieldChange('product_width', val)}
                                                        placeholder="0,0"
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs text-gray-500 dark:text-gray-400">Profundidade</label>
                                                <div className="relative">
                                                    <DimensionInput
                                                        className="w-full border rounded-lg p-2.5 pr-8 focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                        value={currentProductDimensionsData.product_depth}
                                                        onChange={val => handleProductDimensionFieldChange('product_depth', val)}
                                                        placeholder="0,0"
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-gray-400 text-sm">cm</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                                        <p className="text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">Volume calculado automaticamente</p>
                                        <p className="mt-2 text-lg font-black text-indigo-700 dark:text-indigo-200">{productDimensionVolumeLabel}</p>
                                        <p className="mt-2 text-xs text-indigo-700/80 dark:text-indigo-300/80">
                                            Quando altura, largura e profundidade estiverem preenchidas, o sistema adiciona automaticamente as linhas de dimensões e volume nas especificações técnicas do site.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Tab: Kits */}
                        <div className={activeTab === 'kits' ? 'block space-y-8' : 'hidden'}>
                            <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">Composição do Kit</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Busque e adicione produtos para compor este kit.</p>
                                
                                <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col mb-8">
                                    <button
                                        type="button"
                                        onClick={() => setIsKitProductsExpanded((prev) => !prev)}
                                        className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/40"
                                    >
                                        <span className="min-w-0">
                                            <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">
                                                Produtos para adicionar
                                            </span>
                                            <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                                                {filteredKitProducts.length > 0
                                                    ? `${filteredKitProducts.length} ${filteredKitProducts.length === 1 ? 'produto disponível' : 'produtos disponíveis'} na lista`
                                                    : 'Nenhum produto disponível com os filtros atuais'}
                                            </span>
                                        </span>
                                        <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isKitProductsExpanded ? 'rotate-180' : ''}`} />
                                    </button>

                                    <div className={isKitProductsExpanded ? 'block mt-4' : 'hidden'}>
                                        <div className="flex gap-4 mb-6">
                                            <div className="flex-1 relative">
                                                <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
                                                <input
                                                    type="text"
                                                    placeholder="Buscar por nome ou SKU..."
                                                    className="w-full pl-10 pr-10 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
                                                    value={kitSearchTerm}
                                                    onChange={e => setKitSearchTerm(e.target.value)}
                                                />
                                                {kitSearchTerm && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setKitSearchTerm('')}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800/70 dark:hover:text-gray-200"
                                                        aria-label="Limpar busca"
                                                        title="Limpar"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                            <div className="w-64">
                                                <select
                                                    className="w-full py-2 px-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-primary bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                    value={kitSearchCategory}
                                                    onChange={e => setKitSearchCategory(e.target.value)}
                                                >
                                                    <option value="all">Todas as categorias</option>
                                                    {(categories || []).map(cat => (
                                                        <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="border rounded-xl overflow-hidden bg-white dark:bg-gray-900 dark:border-gray-800 max-h-96 overflow-y-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold sticky top-0">
                                                    <tr>
                                                        <th className="p-3">Produto</th>
                                                        <th className="p-3">SKU</th>
                                                        <th className="p-3">Custo Unit.</th>
                                                        <th className="p-3 text-right">Ação</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y dark:divide-gray-800">
                                                    {filteredKitProducts.map(product => (
                                                        <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                                            <td className="p-3 flex items-center gap-3">
                                                                {product.image && (
                                                                    <img src={product.image} alt={product.name} className="w-8 h-8 rounded object-cover" />
                                                                )}
                                                                <span className="font-medium text-gray-900 dark:text-gray-100">{product.name}</span>
                                                            </td>
                                                            <td className="p-3 text-gray-500 dark:text-gray-400">{product.sku}</td>
                                                            <td className="p-3 text-gray-900 dark:text-gray-100">
                                                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.supplierPrice ?? product.supplier_price ?? 0)}
                                                            </td>
                                                            <td className="p-3 text-right">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => handleAddKitItem(product)}
                                                                    className="h-8"
                                                                >
                                                                    <Plus className="w-4 h-4 mr-1" /> Adicionar
                                                                </Button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {filteredKitProducts.length === 0 && (
                                                        <tr>
                                                            <td colSpan="4" className="p-4 text-center text-gray-500">Nenhum produto encontrado</td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-6 grid gap-4 xl:grid-cols-2">
                                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                                        <div className="flex flex-col gap-3 md:flex-row">
                                            <input
                                                type="text"
                                                value={kitPresetName}
                                                onChange={(e) => setKitPresetName(e.target.value)}
                                                placeholder="Digite um nome para este kit"
                                                className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 outline-none transition focus:ring-2 focus:ring-theme-primary dark:border-indigo-800 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
                                            />
                                            <Button
                                                type="button"
                                                disabled={uploadingImage}
                                                onClick={handleSaveNamedKit}
                                                className={`bg-theme-primary hover:bg-theme-primary/90 text-white whitespace-nowrap ${uploadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            >
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                Salvar pelo nome
                                            </Button>
                                        </div>
                                        <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_10rem] md:items-start">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <label className={`inline-flex cursor-pointer items-center justify-center rounded-md border border-indigo-200 bg-white px-3 py-2 text-xs font-black text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-gray-950 dark:text-indigo-300 dark:hover:bg-indigo-950/60 ${uploadingImage ? 'pointer-events-none opacity-50' : ''}`}>
                                                    <Image className="mr-2 h-4 w-4" />
                                                    {kitPresetImage ? 'Trocar Imagem do Kit' : 'Adicionar Imagem ao Kit'}
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={handleKitPresetImageUpload}
                                                        disabled={uploadingImage}
                                                    />
                                                </label>
                                                {kitPresetImage ? (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => setKitPresetImage('')}
                                                        className="h-9 px-3 text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                                                    >
                                                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                                        Remover imagem
                                                    </Button>
                                                ) : null}
                                            </div>
                                            <div className="mx-auto w-40">
                                                <div className="aspect-square overflow-hidden rounded-xl border border-indigo-200 bg-white shadow-sm dark:border-indigo-800 dark:bg-gray-950">
                                                    {selectedSavedKitPreviewImage ? (
                                                        <img
                                                            src={resolveImageUrl(selectedSavedKitPreviewImage)}
                                                            alt={kitPresetName || selectedSavedKit?.name || 'Imagem do kit'}
                                                            className="h-full w-full object-contain"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-indigo-300 dark:text-indigo-700">
                                                            <Image className="h-8 w-8" />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                                        <div className="mb-4 flex items-center justify-between gap-3">
                                            <div>
                                                <h4 className="text-sm font-black uppercase tracking-wide text-gray-900 dark:text-gray-100">Kits salvos</h4>
                                            </div>
                                            <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300">
                                                {savedKits.length}
                                            </span>
                                        </div>

                                        <div className="space-y-3 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                                            {savedKits.length > 0 ? savedKits.map((savedKit) => {
                                                const isSelected = String(selectedSavedKitId) === String(savedKit.id);
                                                const savedKitPreviewImage = getSavedKitDisplayImage(savedKit);

                                                return (
                                                    <div
                                                        key={savedKit.id}
                                                        className={`rounded-xl border px-3 py-2.5 transition ${isSelected ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/30' : 'border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950/60'}`}
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    handleLoadSavedKit(savedKit);
                                                                }}
                                                                className="min-w-0 flex flex-1 items-center gap-3 text-left"
                                                            >
                                                                {savedKitPreviewImage ? (
                                                                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-indigo-200 bg-white dark:border-indigo-800 dark:bg-gray-950">
                                                                        <img
                                                                            src={resolveImageUrl(savedKitPreviewImage)}
                                                                            alt={savedKit.name}
                                                                            className="h-full w-full object-contain"
                                                                        />
                                                                    </div>
                                                                ) : null}
                                                                <div className="min-w-0">
                                                                    <p className="truncate text-sm font-black text-gray-900 dark:text-gray-100">{savedKit.name}</p>
                                                                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                                                        {savedKit.items.length} {savedKit.items.length === 1 ? 'item salvo' : 'itens salvos'}
                                                                    </p>
                                                                </div>
                                                            </button>

                                                            <div className="flex shrink-0 items-center gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => handleDeleteSavedKit(savedKit.id)}
                                                                    className="h-7 px-2.5 text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                                                                >
                                                                    Excluir
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            }) : (
                                                <div className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
                                                    Nenhum kit salvo ainda
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Produtos no Kit</h3>
                                    <span className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        {formData.kit_items?.length || 0} {formData.kit_items?.length === 1 ? 'item' : 'itens'}
                                    </span>
                                </div>
                                <div className="border rounded-xl overflow-hidden bg-white dark:bg-gray-900 dark:border-gray-800 max-h-[490px] overflow-y-auto custom-scrollbar">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold sticky top-0 z-10">
                                            <tr>
                                                <th className="p-3">Produto</th>
                                                <th className="p-3 w-24">Qtd</th>
                                                <th className="p-3">Custo Unit.</th>
                                                <th className="p-3">Subtotal</th>
                                                <th className="p-3 text-right">Remover</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y dark:divide-gray-800">
                                            {(formData.kit_items || []).map((item, index) => (
                                                <tr key={index}>
                                                    <td className="p-3 flex items-center gap-3">
                                                        {item.image && (
                                                            <img src={item.image} alt={item.name} className="w-8 h-8 rounded object-cover" />
                                                        )}
                                                        <div>
                                                            <p className="font-medium text-gray-900 dark:text-gray-100">{item.name}</p>
                                                            <p className="text-xs text-gray-500">{item.sku}</p>
                                                        </div>
                                                    </td>
                                                    <td className="p-3">
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            className="w-16 border rounded p-1 text-center focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                            value={item.quantity}
                                                            onChange={(e) => handleUpdateKitItemQty(index, e.target.value)}
                                                        />
                                                    </td>
                                                    <td className="p-3 text-gray-900 dark:text-gray-100">
                                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.supplier_price || item.price || 0)}
                                                    </td>
                                                    <td className="p-3 text-gray-900 dark:text-gray-100 font-bold">
                                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((item.supplier_price || item.price || 0) * (item.quantity || 1))}
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="ghost"
                                                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                                            onClick={() => handleRemoveKitItem(index)}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {(!formData.kit_items || formData.kit_items.length === 0) && (
                                                <tr>
                                                    <td colSpan="5" className="p-8 text-center text-gray-500">
                                                        Adicione produtos ao kit usando a busca acima
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                        {(formData.kit_items && formData.kit_items.length > 0) && (
                                            <tfoot className="bg-gray-50 dark:bg-gray-800 sticky bottom-0 z-10 shadow-[0_-1px_3px_rgba(0,0,0,0.1)]">
                                                <tr>
                                                    <td colSpan="3" className="p-3 text-right font-bold text-gray-600 dark:text-gray-300">Valor Total dos Produtos:</td>
                                                    <td className="p-3 font-black text-green-700 dark:text-green-300 text-lg">
                                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalKitValue)}
                                                    </td>
                                                    <td></td>
                                                </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Tab: Palette */}
                        <div className={activeTab === 'palette' ? 'block space-y-8' : 'hidden'}>
                            <div className="bg-gray-50 p-6 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6">
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Paleta de sombra</h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Adicione as cores para visualizar no estojo da paleta</p>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <Button type="button" onClick={addPaletteColor} className="btn-primary">
                                            <Plus className="w-4 h-4 mr-2" /> Adicionar Cor à Paleta
                                        </Button>
                                    </div>
                                </div>

                                <div className="mb-6 max-w-md space-y-2">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Nome da Paleta</label>
                                    <input
                                        type="text"
                                        className="w-full border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                        placeholder="Ex: Summer Glow"
                                        value={formData.palette_name || ''}
                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_name: e.target.value }))}
                                    />
                                </div>

                                {formData.palette_colors && formData.palette_colors.length > 0 && (
                                    <div className="space-y-4">
                                        {formData.palette_colors.map((color, index) => {
                                            const sectionKey = color.editorId || color.id || `palette-color-${index}`;
                                            const isExpanded = expandedPaletteSections[sectionKey] ?? false;
                                            const paletteColorsCount = formData.palette_colors.length;
                                            const isFirstPaletteColor = index === 0;
                                            const isLastPaletteColor = index === paletteColorsCount - 1;

                                            return (
                                                <div key={sectionKey} className="rounded-xl border border-gray-200 bg-white dark:bg-gray-900 dark:border-gray-700 overflow-hidden">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedPaletteSections((prev) => ({
                                                                ...prev,
                                                                [sectionKey]: !isExpanded
                                                            }))
                                                        }
                                                        className="w-full grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3 text-left rounded-lg border transition"
                                                        style={selectionAccentStyles.selectedSurfaceStrong}
                                                    >
                                                        <span className="min-w-0 flex items-center gap-3">
                                                            {renderColorSwatch(color, {
                                                                sizeClass: color.imagePath ? 'w-20 h-20' : 'w-16 h-16',
                                                                textClass: 'text-xs'
                                                            })}
                                                            <span className="min-w-0 flex-1">
                                                                <span className="block truncate text-base font-bold text-gray-800 dark:text-gray-100">
                                                                    {color.name?.trim() || `Cor ${index + 1}`}
                                                                </span>
                                                            </span>
                                                        </span>
                                                        <span className="flex min-w-[84px] flex-col items-center justify-center px-2 text-center">
                                                            <span className="text-[10px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                                                Status
                                                            </span>
                                                            <span className="text-sm font-extrabold leading-none" style={selectionAccentStyles.accentText}>
                                                                {color.isActive ? 'Ativa' : 'Inativa'}
                                                            </span>
                                                        </span>
                                                        <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                                    </button>
                                                    <div className={isExpanded ? 'block border-t border-gray-200 dark:border-gray-800' : 'hidden'}>
                                                        <div className="p-5 space-y-5 bg-gray-50/70 dark:bg-gray-950/20">
                                                            <div className="grid grid-cols-1 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.6fr)] gap-4 items-start">
                                                                <div className="space-y-4">
                                                                    <div className="space-y-2">
                                                                        <label className="text-xs font-bold text-gray-500 uppercase">Descrição da opção</label>
                                                                        <input
                                                                            type="text"
                                                                            className="w-full border-2 border-gray-200 dark:border-gray-700 rounded-xl p-3 text-base font-bold text-gray-900 focus:border-theme-primary focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:text-gray-100 transition-all"
                                                                            placeholder="Ex: Vermelho Intenso"
                                                                            value={color.name}
                                                                            onChange={(e) => updatePaletteColor(index, 'name', e.target.value)}
                                                                        />
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <label className="text-xs font-bold text-gray-500 uppercase">Cor sólida</label>
                                                                        <div className="flex items-center gap-3">
                                                                            <input
                                                                                type="color"
                                                                                className="h-11 w-14 cursor-pointer rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-950"
                                                                                value={color.colorHex}
                                                                                onChange={(e) => updatePaletteColor(index, 'colorHex', e.target.value)}
                                                                            />
                                                                            <input
                                                                                type="text"
                                                                                className="flex-1 border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                                                placeholder="#e5e7eb"
                                                                                value={color.colorHex}
                                                                                onChange={(e) => updatePaletteColor(index, 'colorHex', e.target.value)}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <label className="text-xs font-bold text-gray-500 uppercase">Imagem da opção</label>
                                                                    <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
                                                                        <div className="flex flex-col sm:flex-row gap-3 items-start">
                                                                            {color.imagePath ? (
                                                                                <div className="w-24 h-24 flex-shrink-0 flex items-center justify-center rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                                                                                    <img src={resolveImageUrl(color.imagePath)} alt="Amostra" className="w-full h-full object-cover rounded-xl" />
                                                                                </div>
                                                                            ) : (
                                                                                <div className="w-24 h-24 flex-shrink-0 flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 text-gray-400">
                                                                                    <Image className="w-8 h-8 opacity-50" />
                                                                                </div>
                                                                            )}
                                                                            <div className="flex-1 space-y-2 w-full">
                                                                                <input
                                                                                    type="file"
                                                                                    accept="image/*"
                                                                                    className="hidden"
                                                                                    id={`upload-palette-color-img-${index}`}
                                                                                    onChange={(e) => handlePaletteColorImageUpload(e, index)}
                                                                                    disabled={uploadingImage}
                                                                                />
                                                                                <input
                                                                                    type="text"
                                                                                    className="w-full border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-theme-primary outline-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                                                                                    placeholder="URL da imagem..."
                                                                                    value={color.imagePath}
                                                                                    onChange={(e) => updatePaletteColor(index, 'imagePath', e.target.value)}
                                                                                />
                                                                                <div className="flex gap-2 flex-wrap">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => {
                                                                                            if (uploadingImage) return;
                                                                                            const input = document.getElementById(`upload-palette-color-img-${index}`);
                                                                                            if (input) input.click();
                                                                                        }}
                                                                                        disabled={uploadingImage}
                                                                                        className="text-[11px] font-bold px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                                                                        style={{ ...selectionAccentStyles.selectedSurface, ...selectionAccentStyles.accentText }}
                                                                                    >
                                                                                        <FileImage className="w-3.5 h-3.5" />
                                                                                        {color.imagePath ? 'Alterar Imagem da Opção' : 'Upload de Imagem da Opção'}
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => updatePaletteColor(index, 'imagePath', '')}
                                                                                        disabled={!color.imagePath}
                                                                                        className="text-[11px] font-bold px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 rounded transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                                                                    >
                                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                                        Excluir Imagem da Opção
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="grid grid-cols-1 xl:grid-cols-[1fr_1fr] gap-4">
                                                                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:bg-gray-900 dark:border-gray-800">
                                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Formato da variação</label>
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <button type="button" onClick={() => updatePaletteColor(index, 'displayShape', 'round')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${color.displayShape === 'round' ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}>Redondo</button>
                                                                        <button type="button" onClick={() => updatePaletteColor(index, 'displayShape', 'square')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${color.displayShape === 'square' ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}>Quadrado</button>
                                                                        <button type="button" onClick={() => updatePaletteColor(index, 'displayShape', 'svg')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${color.displayShape === 'svg' ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}>SVG</button>
                                                                    </div>
                                                                </div>
                                                                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:bg-gray-900 dark:border-gray-800">
                                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Imagem dentro da variação</label>
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <button type="button" onClick={() => updatePaletteColor(index, 'imageFit', 'cover')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${color.imageFit === 'cover' ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}>Expandir</button>
                                                                        <button type="button" onClick={() => updatePaletteColor(index, 'imageFit', 'contain')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${color.imageFit === 'contain' ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}>Enquadrar</button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                                                                <div className="flex flex-wrap items-center gap-4">
                                                                    <label className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                                                                        <input type="checkbox" checked={color.isTextOnly} onChange={(e) => updatePaletteColor(index, 'isTextOnly', e.target.checked)} className="w-4 h-4 rounded text-theme-primary focus:ring-theme-primary" />
                                                                        Apenas Texto
                                                                    </label>
                                                                    <label className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                                                                        <input type="checkbox" checked={color.isActive} onChange={(e) => updatePaletteColor(index, 'isActive', e.target.checked)} className="w-4 h-4 rounded text-theme-primary focus:ring-theme-primary" />
                                                                        Ativo
                                                                    </label>
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                                                                        Ordem {index + 1} de {paletteColorsCount}
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => movePaletteColor(index, 'up')}
                                                                        disabled={isFirstPaletteColor}
                                                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-900"
                                                                        title="Mover opção para cima"
                                                                    >
                                                                        <ArrowUp className="h-3.5 w-3.5" />
                                                                        Subir
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => movePaletteColor(index, 'down')}
                                                                        disabled={isLastPaletteColor}
                                                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-900"
                                                                        title="Mover opção para baixo"
                                                                    >
                                                                        <ArrowUp className="h-3.5 w-3.5 rotate-180" />
                                                                        Descer
                                                                    </button>
                                                                    <button type="button" onClick={() => removePaletteColor(index)} className="p-2 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors ml-1" title="Remover opção">
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Preview Estojo da Paleta */}
                            {formData.palette_colors && formData.palette_colors.length > 0 && (
                                <div className="relative mt-8 p-6 bg-gray-50 rounded-xl border border-gray-100 dark:bg-gray-950 dark:border-gray-800">
                                    <div className="flex flex-col xl:flex-row gap-8 items-start">
                                        <div className="w-[160px] shrink-0 space-y-4 xl:sticky xl:top-4">
                                            <div className="w-[160px] space-y-2">
                                                <label className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        className="w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                                                        checked={formData.show_palette_color_names !== false}
                                                        onChange={(e) => setFormData(prev => ({ ...prev, show_palette_color_names: e.target.checked }))}
                                                    />
                                                    Exibir nome das cores
                                                </label>
                                            </div>
                                            <div className="space-y-3 w-[160px]">
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Visual da caixa</label>
                                                    <select
                                                        value={paletteCaseStyle}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_case_style: normalizePaletteCaseStyle(e.target.value) }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        <option value="classic">Preto</option>
                                                        <option value="acrylic">Acrílico</option>
                                                        <option value="glass">Vidro</option>
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Linhas da paleta</label>
                                                    <select
                                                        value={palettePreviewRows}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_preview_rows: Number(e.target.value) }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[1, 2, 3, 4, 5, 6].map((value) => (
                                                            <option key={`palette-rows-${value}`} value={value}>{value}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Colunas da paleta</label>
                                                    <select
                                                        value={palettePreviewColumns}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_preview_columns: Number(e.target.value) }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[1, 2, 3, 4, 5, 6].map((value) => (
                                                            <option key={`palette-columns-${value}`} value={value}>{value}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Tamanho da fonte</label>
                                                    <select
                                                        value={formData.palette_lid_text_size || '22'}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_size: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 56, 64, 72].map(size => (
                                                            <option key={`font-size-${size}`} value={String(size)}>{size}px</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Fonte do texto</label>
                                                    <select
                                                        value={normalizePaletteLidFontValue(formData.palette_lid_text_font)}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_font: e.target.value }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {PALETTE_LID_FONT_OPTIONS.map((fontOption) => (
                                                            <option key={`palette-lid-font-d-${fontOption.label}`} value={fontOption.value}>
                                                                {fontOption.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Cor da fonte</label>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="color"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="w-8 h-8 p-0 border-0 rounded cursor-pointer bg-transparent"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={formData.palette_lid_text_color || '#8f9197'}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_text_color: e.target.value }))}
                                                            className="flex-1 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 uppercase"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800 space-y-3">
                                                    <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 uppercase cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            className="w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                                                            checked={paletteLidTrimEnabled}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_trim_enabled: e.target.checked }))}
                                                        />
                                                        Friso da tampa
                                                    </label>
                                                    <div className={paletteLidTrimEnabled ? '' : 'opacity-50'}>
                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Cor do friso</label>
                                                        <div className="flex gap-2">
                                                            <input
                                                                type="color"
                                                                value={formData.palette_lid_trim_color || '#d28a6c'}
                                                                onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_trim_color: e.target.value }))}
                                                                className="w-8 h-8 p-0 border-0 rounded cursor-pointer bg-transparent"
                                                                disabled={!paletteLidTrimEnabled}
                                                            />
                                                            <input
                                                                type="text"
                                                                value={formData.palette_lid_trim_color || '#d28a6c'}
                                                                onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_trim_color: e.target.value }))}
                                                                className="flex-1 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 uppercase"
                                                                disabled={!paletteLidTrimEnabled}
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className={paletteLidTrimEnabled ? '' : 'opacity-50'}>
                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">Largura do friso</label>
                                                        <select
                                                            value={formData.palette_lid_trim_width !== undefined ? formData.palette_lid_trim_width : 4}
                                                            onChange={(e) => setFormData((prev) => ({ ...prev, palette_lid_trim_width: Number(e.target.value) }))}
                                                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                            disabled={!paletteLidTrimEnabled}
                                                        >
                                                            {[1, 2, 3, 4, 5, 6, 8, 10, 12].map(width => (
                                                                <option key={`trim-width-${width}`} value={width}>{width}px</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Espaçamento das cores</label>
                                                    <select
                                                        value={formData.palette_colors_gap !== undefined ? formData.palette_colors_gap : 20}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_colors_gap: Number(e.target.value) }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[0, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48].map(gap => (
                                                            <option key={`gap-${gap}`} value={gap}>{gap}px</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="w-[160px] rounded-xl border border-gray-200 bg-white p-3 dark:bg-gray-900 dark:border-gray-800">
                                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Espaçamento da borda</label>
                                                    <select
                                                        value={formData.palette_padding !== undefined ? formData.palette_padding : 24}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, palette_padding: Number(e.target.value) }))}
                                                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-theme-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                                    >
                                                        {[0, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64].map(padding => (
                                                            <option key={`padding-${padding}`} value={padding}>{padding}px</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                        <div
                                            className="relative flex flex-1 w-full justify-center pt-1 pb-3 sm:pb-4 xl:pt-0 overflow-x-auto"
                                            style={{ minHeight: `${paletteCasePreviewMinHeight}px` }}
                                        >
                                            <div
                                                className="flex flex-col items-center relative w-full shrink-0"
                                                style={{
                                                    width: `${paletteCaseMaxWidth}px`,
                                                    minWidth: `${paletteCaseMaxWidth}px`,
                                                    paddingTop: `${paletteCaseTopPadding}px`
                                                }}
                                            >
                                            {/* CONTAINER 3D DO ESTOJO */}
                                            <div ref={paletteCaseSceneRef} className="relative w-full" style={{ perspective: '1600px', transformStyle: 'preserve-3d' }}>
                                                
                                                {/* TAMPA (LID) ANIMADA */}
                                                <div
                                                    ref={paletteCaseLidRef}
                                                    className="absolute bottom-[calc(100%-1px)] left-0 right-0 z-30 cursor-pointer transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] origin-bottom"
                                                    role="button"
                                                    tabIndex={0}
                                                    aria-label={paletteLidOpen ? 'Fechar estojo' : 'Abrir estojo'}
                                                    title={paletteLidOpen ? 'Clique para fechar o estojo' : 'Clique para abrir o estojo'}
                                                    onClick={() => setPaletteLidOpen((prev) => !prev)}
                                                    onKeyDown={(event) => {
                                                        if (event.key === 'Enter' || event.key === ' ') {
                                                            event.preventDefault();
                                                            setPaletteLidOpen((prev) => !prev);
                                                        }
                                                    }}
                                                    style={{ 
                                                        height: '100%',
                                                        /* 
                                                          Aberta: rotateX(0deg) -> Fica em pé/esticada para cima. 
                                                          Como tem uma leve inclinação natural, usamos rotateX(15deg) para dar perspectiva
                                                          Fechada: rotateX(-180deg) -> Gira para a frente, cobrindo a base.
                                                        */
                                                        transform: paletteLidOpen
                                                            ? 'rotateX(15deg)'
                                                            : 'rotateX(-180deg) translateY(4px)',
                                                        zIndex: paletteLidOpen ? 10 : 40,
                                                        pointerEvents: 'auto',
                                                        transformStyle: 'preserve-3d'
                                                    }}
                                                >
                                                    {/* FACE INTERNA (Espelho) - Visível quando aberta */}
                                                    <div 
                                                        className="absolute inset-0 w-full h-full rounded-t-[16px] rounded-b-[4px] border border-[#050505] p-2.5 sm:p-3 transition-colors duration-700 overflow-hidden"
                                                        style={{
                                                            ...paletteCaseTheme.lidInner,
                                                            backfaceVisibility: 'hidden', // Esconde esta face quando gira 180deg
                                                            zIndex: 2
                                                        }}
                                                    >
                                                        {paletteLidTrimEnabled ? (
                                                            <div
                                                                className="absolute pointer-events-none"
                                                                style={{
                                                                    inset: `${Math.max(1, Math.ceil(paletteLidTrimWidth / 2))}px`,
                                                                    borderRadius: '14px 14px 6px 6px',
                                                                    border: `${paletteLidTrimWidth}px solid ${paletteLidTrimColor}`,
                                                                    boxShadow: '0 0 0 1px rgba(255,255,255,0.16), inset 0 0 10px rgba(255,255,255,0.08)',
                                                                    zIndex: 3
                                                                }}
                                                            />
                                                        ) : null}
                                                        <div
                                                            className="w-full h-full rounded-[8px] border border-[#111] relative overflow-visible"
                                                            style={{
                                                                ...paletteCaseTheme.lidMirrorFrame
                                                            }}
                                                        >
                                                            <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-bl from-white/10 to-transparent pointer-events-none" />
                                                            {paletteCaseStyle !== 'classic' ? (
                                                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                                    <span
                                                                        className={`max-w-full whitespace-nowrap px-5 font-semibold uppercase opacity-70 ${paletteLidTextSizeClass}`}
                                                                        style={{
                                                                            ...paletteCaseTheme.lidText,
                                                                            display: 'flex',
                                                                            justifyContent: 'center',
                                                                            gap: '0.24em',
                                                                            width: '100%',
                                                                            transform: 'scaleX(-1)',
                                                                            fontSize: `${paletteLidResolvedTextSizeInline}px`,
                                                                            fontFamily: paletteLidTextFontFamily,
                                                                            lineHeight: 1,
                                                                            letterSpacing: 'normal',
                                                                            marginLeft: 0,
                                                                            color: paletteLidTextColor || (paletteCaseStyle === 'glass' ? 'rgba(246,250,255,0.58)' : 'rgba(246,250,255,0.68)'),
                                                                            textShadow: paletteCaseStyle === 'glass'
                                                                                ? '0 1px 0 rgba(255,255,255,0.24), 0 -1px 0 rgba(94,120,153,0.12), 0 2px 8px rgba(145,184,228,0.08)'
                                                                                : paletteCaseTheme.lidText.textShadow,
                                                                            filter: 'none'
                                                                        }}
                                                                    >
                                                                        {Array.from(String(paletteLidLabel || '')).reverse().map((char, charIndex) => (
                                                                            <span
                                                                                key={`${char}-${charIndex}`}
                                                                                className="inline-block"
                                                                                style={char.toUpperCase() === 'C' ? { transform: 'scaleX(-1)' } : undefined}
                                                                            >
                                                                                {char === ' ' ? '\u00A0' : char}
                                                                            </span>
                                                                        ))}
                                                                    </span>
                                                                </div>
                                                            ) : null}
                                                        </div>
                                                    </div>

                                                    {/* FACE EXTERNA (Logo) - Visível quando fechada */}
                                                    <div 
                                                        className="absolute inset-0 w-full h-full rounded-b-[16px] rounded-t-[4px] border border-[#050505] p-2.5 sm:p-3 overflow-hidden"
                                                        style={{
                                                            ...paletteCaseTheme.lidOuter,
                                                            backfaceVisibility: 'hidden',
                                                            transform: 'rotateX(180deg)', // Gira 180deg em relação à face interna
                                                            zIndex: 1
                                                        }}
                                                    >
                                                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                                            <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-white/5 to-transparent" />
                                                            {paletteLidTrimEnabled ? (
                                                                <div
                                                                    className="absolute"
                                                                    style={{
                                                                        inset: `${Math.max(1, Math.ceil(paletteLidTrimWidth / 2))}px`,
                                                                        borderRadius: '8px',
                                                                        border: `${paletteLidTrimWidth}px solid ${paletteLidTrimColor}`,
                                                                        boxShadow: '0 0 0 1px rgba(255,255,255,0.12), inset 0 0 10px rgba(255,255,255,0.06)'
                                                                    }}
                                                                />
                                                            ) : null}
                                                            <span
                                                                className={`max-w-full whitespace-nowrap px-5 font-semibold uppercase opacity-95 ${paletteLidTextSizeClass}`}
                                                                style={{
                                                                    ...paletteCaseTheme.lidText,
                                                                    display: 'block',
                                                                    width: '100%',
                                                                    textAlign: 'center',
                                                                    fontSize: `${paletteLidResolvedTextSizeInline}px`,
                                                                    fontFamily: paletteLidTextFontFamily,
                                                                    lineHeight: 1,
                                                                    letterSpacing: '0.24em',
                                                                    marginRight: '-0.24em',
                                                                    color: paletteLidTextColor || paletteCaseTheme.lidText.color
                                                                }}
                                                            >
                                                                {paletteLidLabel}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* DOBRADIÇAS (HINGES) */}
                                                <div className="absolute -top-[4px] left-0 right-0 flex justify-center gap-12 sm:gap-20 z-20 pointer-events-none">
                                                    <div className="w-6 h-3 rounded-[2px] border" style={paletteCaseTheme.hinges} />
                                                    <div className="w-6 h-3 rounded-[2px] border" style={paletteCaseTheme.hinges} />
                                                </div>

                                                {/* BASE DO ESTOJO */}
                                                <div
                                                    className="w-full relative z-20 rounded-[16px] bg-[#1a1a1c] p-3 sm:p-4 border border-[#0a0a0a]"
                                                    ref={paletteCaseBaseRef}
                                                    style={paletteCaseTheme.base}
                                                >
                                                    {/* Fecho Frontal */}
                                                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-1.5 rounded-t-md" style={paletteCaseTheme.latch} />

                                                    {/* BANDEJA INTERNA */}
                                                    <div 
                                                        className="w-full relative overflow-hidden rounded-[10px] transition-all duration-700"
                                                        style={{
                                                            ...paletteCaseTheme.tray,
                                                            padding: `${formData.palette_padding !== undefined ? formData.palette_padding : 24}px`
                                                        }}
                                                    >
                                                        {/* Sombra projetada pela tampa quando meio fechada */}
                                                        <div 
                                                            className="absolute inset-0 pointer-events-none transition-opacity duration-700 z-50"
                                                            style={{
                                                                background: paletteCaseTheme.trayClosedShadow.background,
                                                                opacity: paletteLidOpen ? 0 : paletteCaseTheme.trayClosedShadow.closedOpacity
                                                            }}
                                                        />

                                                        {/* CAVIDADES DAS CORES */}
                                                        <div 
                                                            className="relative z-10 grid justify-items-center justify-center"
                                                            style={{ 
                                                                gridTemplateColumns: `repeat(${effectivePaletteColumns}, max-content)`,
                                                                gap: `${formData.palette_colors_gap !== undefined ? formData.palette_colors_gap : 20}px`
                                                            }}
                                                        >
                                                            {formData.palette_colors.map((color, idx) => {
                                                                const isRound = color.displayShape === 'round';
                                                                const isSquare = color.displayShape === 'square';
                                                                const bgImage = color.imagePath ? `url(${resolveImageUrl(color.imagePath)})` : 'none';
                                                                const bgColor = color.colorHex || '#444';
                                                                const radius = isRound ? '50%' : (isSquare ? '6px' : '0');

                                                                return (
                                                                    <div key={color.editorId || color.id || idx} className="flex flex-col items-center gap-2 relative group z-10">
                                                                        {/* Aro da Cavidade */}
                                                                        <div 
                                                                            className="p-[3px] sm:p-[4px]"
                                                                            style={{
                                                                                borderRadius: radius,
                                                                                border: paletteCaseStyle === 'acrylic' ? '1px solid rgba(255,255,255,0.26)' : 'none',
                                                                                ...paletteCaseTheme.cavityFrame
                                                                            }}
                                                                        >
                                                                            {/* Sombra / Pó */}
                                                                            <div 
                                                                                className="w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] relative transition-transform duration-300 group-hover:scale-[1.02]"
                                                                                style={{
                                                                                    backgroundColor: bgColor,
                                                                                    backgroundImage: bgImage,
                                                                                    backgroundSize: color.imageFit || 'cover',
                                                                                    backgroundPosition: 'center',
                                                                                    borderRadius: radius,
                                                                                    ...paletteCaseTheme.cavitySurface
                                                                                }}
                                                                                title={color.name}
                                                                            >
                                                                                <div 
                                                                                    className="absolute inset-0 pointer-events-none"
                                                                                    style={{
                                                                                        borderRadius: radius,
                                                                                        ...paletteCaseTheme.cavityGloss
                                                                                    }}
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                        {/* Rótulo */}
                                                                        {formData.show_palette_color_names !== false && (
                                                                            <span className="mt-1 w-full text-center text-[10px] font-bold uppercase tracking-wider transition-colors group-hover:opacity-90" style={{ color: paletteCaseTheme.labelColor }}>
                                                                                {color.name || `Cor ${idx + 1}`}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        </div>

                        {/* Right Sidebar for Categories */}
                        <div className={`w-full xl:w-80 shrink-0 flex-col gap-6 max-h-[calc(100vh-12rem)] sticky top-4 ${activeTab === 'general' ? 'flex' : 'hidden'}`}>
                            {/* Sidebar Category List */}
                            <div className="bg-gray-50 dark:bg-gray-950/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col flex-1 min-h-[250px]" ref={categoryListRef}>
                                <div className="flex justify-between items-center mb-4 shrink-0">
                                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Categoria <span className="text-red-500">*</span></label>
                                </div>
                                
                                <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                    <div 
                                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${!formData.category_id ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                        onClick={() => setFormData({...formData, category_id: ''})}
                                        style={!formData.category_id ? selectionAccentStyles.selectedSurface : undefined}
                                    >
                                        <span className={`text-sm font-medium ${!formData.category_id ? 'text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
                                            Sem categoria
                                        </span>
                                        {!formData.category_id && <Check className="w-4 h-4" style={selectionAccentStyles.accentText} />}
                                    </div>
                                    
                                    {visibleCategories.map(category => (
                                        <div 
                                            key={category.id}
                                            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${formData.category_id === String(category.id) ? 'border-indigo-200 bg-indigo-50 dark:border-indigo-900 dark:bg-indigo-950/50' : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/30'}`}
                                            onClick={() => setFormData({...formData, category_id: String(category.id)})}
                                            style={formData.category_id === String(category.id) ? selectionAccentStyles.selectedSurface : undefined}
                                        >
                                            <span className={`text-sm font-medium ${formData.category_id === String(category.id) ? 'text-gray-800 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                                                {category.name}
                                            </span>
                                            {formData.category_id === String(category.id) && <Check className="w-4 h-4" style={selectionAccentStyles.accentText} />}
                                        </div>
                                    ))}
                                </div>
                            </div>

                        </div>

                        {/* Floating Action Bar */}
                        <div className="fixed bottom-0 right-0 w-full md:w-[calc(100%-16rem)] bg-white dark:bg-gray-900 border-t p-4 flex justify-between gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-20 dark:border-gray-800">
                            <div>
                                {editingProduct && (
                                    <Button 
                                        type="button" 
                                        onClick={() => setConfirmDeleteProduct(true)}
                                        className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600 shadow-sm hover:shadow-md transition-all duration-300 group"
                                    >
                                        <Trash2 className="w-4 h-4 mr-2 group-hover:text-white transition-colors" /> Excluir Produto
                                    </Button>
                                )}
                            </div>
                            <div className="flex gap-3">
                                {editingProduct && (
                                    <Button 
                                        type="button" 
                                        onClick={handleDuplicateProduct}
                                        className="bg-theme-primary text-theme-primary-foreground border border-theme-primary hover:bg-theme-primary/90 hover:text-theme-primary-foreground hover:border-theme-primary shadow-sm hover:shadow-md transition-all duration-300 group"
                                    >
                                        <Copy className="w-4 h-4 mr-2 group-hover:text-theme-primary-foreground transition-colors" /> Duplicar Produto
                                    </Button>
                                )}
                                <Button type="button" variant="outline" onClick={() => { handleCloseModal(); }}>Cancelar</Button>
                                <Button type="submit" disabled={uploadingImage} className={`bg-theme-primary hover:bg-theme-primary/90 text-white min-w-[150px] ${uploadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    {uploadingImage ? 'Enviando...' : (editingProduct ? 'Salvar Alterações' : 'Criar Produto')}
                                </Button>
                            </div>
                        </div>
                    </form>
                </main>
            </div>
          </div>
        </div>
      )}
      {/* Video Preview Modal */}
      {previewVideoUrl && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 md:p-12">
          <button 
            onClick={() => setPreviewVideoUrl(null)}
            className="absolute top-4 right-4 text-white hover:text-red-500 transition-colors z-[70]"
          >
            <X className="w-8 h-8" />
          </button>
          
          <div className="w-full max-w-5xl aspect-video bg-black rounded-lg overflow-hidden shadow-2xl relative">
            {getYouTubeId(previewVideoUrl) ? (
              <iframe
                className="w-full h-full bg-black dark:bg-gray-900"
                src={`https://www.youtube-nocookie.com/embed/${getYouTubeId(previewVideoUrl)}?autoplay=1`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            ) : (
              <video 
                className="w-full h-full" 
                controls 
                autoPlay
                src={previewVideoUrl}
              >
                Seu navegador não suporta a exibição de vídeos.
              </video>
            )}
          </div>
        </div>
      )}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 w-full h-full rounded-none shadow-2xl p-6 flex flex-col animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-gray-100">{printPreviewTitle}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {printPreviewDescription}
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
              <iframe title={printPreviewTitle} srcDoc={printPreviewHtml} className="w-full h-full bg-white dark:bg-gray-900" />
            </div>

            <div className="flex gap-3 justify-end mt-4">
              <Button variant="outline" onClick={() => setIsPrintPreviewOpen(false)}>
                Cancelar
              </Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleConfirmProductsPrint}>
                Imprimir
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteProduct && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir produto?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir o produto {editingProduct?.name ? `"${editingProduct.name}"` : 'selecionado'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteProduct(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteProduct}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteBrand && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir marca?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir a marca {confirmDeleteBrand.name ? `"${confirmDeleteBrand.name}"` : 'selecionada'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteBrand(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteBrand}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteSupplier && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir fornecedor?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir o fornecedor {confirmDeleteSupplier.name ? `"${confirmDeleteSupplier.name}"` : 'selecionado'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteSupplier(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteSupplier}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteMeta && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">{confirmMetaTitle}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                {confirmMetaDescription}
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteMeta(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteMeta}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteSavedKit && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir kit salvo?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não poderá ser desfeita.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir o kit salvo {confirmDeleteSavedKit.name ? `"${confirmDeleteSavedKit.name}"` : 'selecionado'}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteSavedKit(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleConfirmDeleteSavedKit}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteImageIndex !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir imagem?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão da imagem.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir a imagem {confirmDeleteImageIndex + 1}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteImageIndex(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  removeImage(confirmDeleteImageIndex);
                  setConfirmDeleteImageIndex(null);
                }}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteVideoIndex !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 text-red-600">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black dark:text-gray-100">Excluir vídeo?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Confirme a exclusão do vídeo.</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl flex gap-3 border border-red-100 dark:border-red-800">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                Você está prestes a excluir o vídeo {confirmDeleteVideoIndex + 1}.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirmDeleteVideoIndex(null)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  removeVideo(confirmDeleteVideoIndex);
                  setConfirmDeleteVideoIndex(null);
                }}
              >
                Confirmar Exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Close Confirmation Modal */}
      {showCloseConfirmation && (
        <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4 transform transition-all scale-100">
             <div className="flex items-center gap-3 mb-4 text-amber-600">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                   <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Alterações não salvas</h3>
             </div>
             
             <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
               Você tem alterações pendentes neste produto. O que deseja fazer?
             </p>
             
             <div className="flex flex-col gap-3">
                <Button 
                    onClick={() => {
                        handleSubmit(undefined, { closeAfterSave: true });
                    }} 
                    className="bg-theme-primary hover:bg-theme-primary/90 w-full justify-center text-base py-5"
                >
                    Salvar Alterações
                </Button>
                
                <Button 
                    variant="outline" 
                    onClick={() => { closeProductModal({ refreshTable: shouldRefreshTableOnClose }); }}
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 w-full justify-center text-base py-5 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/30"
                >
                    Descartar e Sair
                </Button>
                
                 <Button 
                    variant="ghost" 
                    onClick={() => setShowCloseConfirmation(false)}
                    className="text-gray-500 hover:text-gray-700 w-full justify-center dark:text-gray-400 dark:hover:text-gray-200"
                >
                    Continuar Editando
                </Button>
             </div>
          </div>
        </div>
      )}
      {selectedBrandPreview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-6 py-5 dark:border-gray-800">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
                  {selectedBrandPreview.imagePath ? (
                    <img
                      src={resolveImageUrl(selectedBrandPreview.imagePath)}
                      alt={selectedBrandPreview.name}
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Sem img</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-xl font-black text-gray-900 dark:text-gray-100">
                    {selectedBrandPreview.name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedBrandPreviewProducts.length} produto(s) marcado(s) no `td` para esta marca
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedBrandPreview(null)}>
                <X size={20} />
              </Button>
            </div>

            <div className="max-h-[calc(85vh-150px)] overflow-y-auto p-6">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {selectedBrandPreviewProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className="group rounded-2xl border border-gray-200 bg-white p-4 text-left transition hover:border-theme-primary hover:shadow-md dark:border-gray-800 dark:bg-gray-950"
                    onClick={() => {
                      setSelectedBrandPreview(null);
                      handleEdit(product);
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
                        {product.imageThumb || product.image ? (
                          <img
                            src={resolveImageUrl(product.imageThumb || product.image)}
                            alt={product.name}
                            className="h-full w-full object-contain"
                            loading="lazy"
                          />
                        ) : (
                          <Package className="text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-bold text-gray-900 transition-colors group-hover:text-theme-primary dark:text-gray-100">
                            {product.name}
                          </p>
                          <span className="rounded-full bg-theme-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-theme-primary dark:bg-theme-primary/20 dark:text-theme-primary-foreground">
                            Selecionado
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          SKU: {product.sku || '-'}
                        </p>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                          Preço base: <span className="font-bold text-gray-900 dark:text-gray-100">R$ {Number(product.price || 0).toFixed(2)}</span>
                        </p>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                          Estoque: <span className="font-bold text-gray-900 dark:text-gray-100">{product.stock ?? 0} un</span>
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <Button variant="outline" onClick={() => setSelectedBrandPreview(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Bulk Category Modal */}
      {isBulkCategoryModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Alterar Categoria em Massa</h3>
              <Button variant="ghost" size="sm" onClick={() => setIsBulkCategoryModalOpen(false)}>
                <X size={20} />
              </Button>
            </div>
            
            <div className="bg-theme-primary/10 dark:bg-theme-primary/20 p-4 rounded-xl border border-theme-primary/20 dark:border-theme-primary/30">
              <p className="text-sm text-theme-primary dark:text-theme-primary/90 mb-2">
                Você está alterando a categoria de <strong>{selectedProducts.length}</strong> produtos.
              </p>
              <div className="flex items-center gap-2 text-xs text-theme-primary/80 dark:text-theme-primary/70">
                <AlertTriangle size={14} />
                <span>Esta ação atualizará todos os produtos selecionados.</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Nova Categoria</label>
              <select
                className="w-full border rounded-lg p-2.5 focus:ring-2 focus:ring-theme-primary outline-none bg-white dark:bg-gray-950 dark:border-gray-800 dark:text-gray-100"
                value={bulkCategoryId}
                onChange={(e) => setBulkCategoryId(e.target.value)}
              >
                <option value="">Selecione a categoria...</option>
                {visibleCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsBulkCategoryModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-theme-primary hover:bg-theme-primary/90 text-white"
                onClick={handleBulkCategoryUpdate}
                disabled={!bulkCategoryId}
              >
                Confirmar Alteração
              </Button>
            </div>
          </div>
        </div>
      )}

      {isBulkVirtualTryOnModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">Provador Virtual em Massa</h3>
              <Button variant="ghost" size="sm" onClick={() => setIsBulkVirtualTryOnModalOpen(false)}>
                <X size={20} />
              </Button>
            </div>

            <div className="bg-theme-primary/10 dark:bg-theme-primary/20 p-4 rounded-xl border border-theme-primary/20 dark:border-theme-primary/30">
              <p className="text-sm text-theme-primary dark:text-theme-primary/90 mb-2">
                Você está alterando a exibição do provador virtual de <strong>{selectedProducts.length}</strong> produtos.
              </p>
              <div className="flex items-center gap-2 text-xs text-theme-primary/80 dark:text-theme-primary/70">
                <AlertTriangle size={14} />
                <span>Esta ação atualizará todos os produtos selecionados.</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Exibir provador virtual nos produtos selecionados</label>
              <label className="flex items-start gap-3 rounded-xl border border-gray-200 dark:border-gray-800 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4 rounded text-theme-primary focus:ring-theme-primary"
                  checked={bulkVirtualTryOnEnabled}
                  onChange={(event) => setBulkVirtualTryOnEnabled(event.target.checked)}
                />
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-100">
                    {bulkVirtualTryOnEnabled ? 'Mostrar provador virtual' : 'Ocultar provador virtual'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Desmarque para remover o provador dos produtos selecionados, ou marque para exibi-lo.
                  </p>
                </div>
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setIsBulkVirtualTryOnModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-theme-primary hover:bg-theme-primary/90 text-white"
                onClick={handleBulkVirtualTryOnUpdate}
              >
                Confirmar Alteração
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
