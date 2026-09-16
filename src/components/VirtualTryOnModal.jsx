import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Image as ImageIcon,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Package,
  RefreshCcw,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Upload,
  Video,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import useResponsiveViewport from '@/hooks/useResponsiveViewport';
import { DEFAULT_COLORS, IMAGE_MODE, MODEL_PATH, TARGET_META, VIDEO_MODE, WASM_PATH } from '@/engine/virtualTryOn/constants';
import { detectGraphicsCapabilities, getActiveTargets, normalizeHex, smoothLandmarks } from '@/engine/virtualTryOn/detection';
import { FINISH_OPTIONS } from '@/engine/virtualTryOn/finishPresets';
import { LayeredMakeupRenderer } from '@/engine/virtualTryOn/renderer';
import { getPaletteCaseTheme, normalizePaletteCaseStyle } from '@/utils/paletteCaseTheme';
import { DEFAULT_PALETTE_LID_FONT_VALUE, getPaletteLidFontFamily, normalizePaletteLidFontValue } from '@/utils/paletteLidFonts';
import { getPaletteLidAutoFontSize } from '@/utils/paletteLidTextSizing';
import { getVirtualTryOnCatalogBackgroundStyle } from '@/utils/virtualTryOnCatalogBackground';
import { useData } from '@/context/DataContext';

const PINK = '#d61a77';

const hexToRgba = (hex, alpha) => {
  let c;
  if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
    c = hex.substring(1).split('');
    if (c.length === 3) {
      c = [c[0], c[0], c[1], c[1], c[2], c[2]];
    }
    c = '0x' + c.join('');
    return 'rgba(' + [(c >> 16) & 255, (c >> 8) & 255, c & 255].join(',') + ',' + alpha + ')';
  }
  return `rgba(242, 193, 78, ${alpha})`;
};

const BagPlusIcon = ({ className, style }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path d="M8 9V7a4 4 0 1 1 8 0v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6.5 9h11l-.7 8.4a2 2 0 0 1-1.99 1.83H9.19A2 2 0 0 1 7.2 17.4L6.5 9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 12v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M10 14h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const clampSettingNumber = (value, min, max, fallback) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

const LIVE_LIP_GEOMETRY_SLIDERS = [
  { key: 'lipsUpperCenterPull', label: 'Centro do Lábio Superior', min: -0.3, max: 0.3, step: 0.01, defaultValue: 0.1, leftLabel: 'Sobe', rightLabel: 'Desce' },
  { key: 'lipsUpperLateralPull', label: 'Laterais do Lábio Superior', min: -0.3, max: 0.3, step: 0.01, defaultValue: -0.06, leftLabel: 'Sobe', rightLabel: 'Desce' },
  { key: 'lipsUpperBottomEdgePull', label: 'Base do Lábio Superior', min: -0.3, max: 0.3, step: 0.01, defaultValue: 0.05, leftLabel: 'Sobe a base', rightLabel: 'Desce a base', className: 'sm:col-span-2' },
  { key: 'lipsLowerExpansion', label: 'Base do Lábio Inferior', min: -0.2, max: 0.2, step: 0.01, defaultValue: -0.07, leftLabel: 'Sobe', rightLabel: 'Desce' },
  { key: 'lipsSkinMaskPull', label: 'Limpeza da Pele ao Redor', min: -0.4, max: 0, step: 0.01, defaultValue: -0.15, leftLabel: 'Limpa mais', rightLabel: 'Limpa rente' }
];

const LIVE_CALIBRATION_SECTIONS = [
  {
    id: 'lips',
    title: 'Lábios',
    sliders: LIVE_LIP_GEOMETRY_SLIDERS
  },
  {
    id: 'lip_liner',
    title: 'Contorno Labial',
    sliders: [
      ...LIVE_LIP_GEOMETRY_SLIDERS,
      { key: 'lipLinerThickness', label: 'Espessura do Contorno Labial', min: 0.6, max: 1.8, step: 0.01, defaultValue: 1, leftLabel: 'Mais fina', rightLabel: 'Mais grossa' },
      { key: 'lipLinerSoftness', label: 'Suavidade', min: 0.6, max: 1.8, step: 0.01, defaultValue: 1, leftLabel: 'Mais definida', rightLabel: 'Mais esfumada' },
      { key: 'lipLinerRoundness', label: 'Arredondamento', min: 0.7, max: 1.6, step: 0.01, defaultValue: 1, leftLabel: 'Mais fiel', rightLabel: 'Mais arredondado' },
      { key: 'lipLinerCupidBowBoost', label: 'Destaque no Arco do Cupido', min: 0.5, max: 1.8, step: 0.01, defaultValue: 1, leftLabel: 'Mais suave', rightLabel: 'Mais marcado' },
      { key: 'lipLinerLowerCenterBoost', label: 'Destaque no Centro Inferior', min: 0.5, max: 1.8, step: 0.01, defaultValue: 1, leftLabel: 'Mais suave', rightLabel: 'Mais marcado' }
    ]
  },
  {
    id: 'cheeks',
    title: 'Blush / Bochechas',
    sliders: [
      { key: 'cheeksHorizontalOffset', label: 'Posição Horizontal', min: -0.2, max: 0.2, step: 0.01, defaultValue: 0, leftLabel: 'Mais para dentro', rightLabel: 'Mais para fora' },
      { key: 'cheeksVerticalOffset', label: 'Posição Vertical', min: -0.2, max: 0.2, step: 0.01, defaultValue: 0, leftLabel: 'Sobe', rightLabel: 'Desce' },
      { key: 'cheeksRadiusScale', label: 'Tamanho do Blush', min: 0.6, max: 1.5, step: 0.01, defaultValue: 1, leftLabel: 'Menor', rightLabel: 'Maior', className: 'sm:col-span-2' }
    ]
  },
  {
    id: 'eyeshadow',
    title: 'Olhos / Sombra',
    sliders: [
      { key: 'eyeshadowLift', label: 'Elevação da Sombra', min: -0.2, max: 0.2, step: 0.01, defaultValue: 0, leftLabel: 'Desce', rightLabel: 'Sobe' },
      { key: 'eyeshadowWidthScale', label: 'Largura da Sombra', min: 0.6, max: 1.5, step: 0.01, defaultValue: 1, leftLabel: 'Mais estreita', rightLabel: 'Mais larga' },
      { key: 'eyeshadowHeightScale', label: 'Altura da Sombra', min: 0.6, max: 1.5, step: 0.01, defaultValue: 1, leftLabel: 'Mais baixa', rightLabel: 'Mais alta', className: 'sm:col-span-2' },
      { key: 'eyeshadowOuterLowering', label: 'Queda no Canto Externo', min: -0.5, max: 0.5, step: 0.01, defaultValue: 0, leftLabel: 'Sobe mais', rightLabel: 'Desce mais' },
      { key: 'eyeshadowInnerLowering', label: 'Queda no Canto Interno', min: -0.5, max: 0.5, step: 0.01, defaultValue: 0, leftLabel: 'Sobe mais', rightLabel: 'Desce mais' },
      { key: 'eyeshadowInnerTopLowering', label: 'Queda da Curva Interna', min: -0.5, max: 0.5, step: 0.01, defaultValue: 0, leftLabel: 'Sobe mais', rightLabel: 'Desce mais' },
      { key: 'eyeshadowInnerBrowGap', label: 'Limite Interno na Sobrancelha', min: 0.05, max: 0.45, step: 0.01, defaultValue: 0.18, leftLabel: 'Avança mais', rightLabel: 'Segura mais' },
      { key: 'eyeshadowInnerSoftness', label: 'Suavidade no Início do Olho', min: 0, max: 0.8, step: 0.01, defaultValue: 0.35, leftLabel: 'Mais intensa', rightLabel: 'Mais suave' },
      { key: 'eyeshadowOuterSoftness', label: 'Suavidade no Fim do Olho', min: 0, max: 0.8, step: 0.01, defaultValue: 0.3, leftLabel: 'Mais intensa', rightLabel: 'Mais suave' },
      { key: 'eyeshadowEdgeSoftness', label: 'Suavidade da Borda', min: 0, max: 3, step: 0.01, defaultValue: 1, leftLabel: 'Mais dura', rightLabel: 'Mais esfumada' },
      { key: 'eyeshadowTextureScale', label: 'Tamanho da Textura', min: 0.2, max: 3, step: 0.01, defaultValue: 1, leftLabel: 'Menor', rightLabel: 'Maior' },
      { key: 'eyeshadowCenterIntensity', label: 'Intensidade no Meio da Sombra', min: 0.4, max: 1.8, step: 0.01, defaultValue: 1, leftLabel: 'Mais suave', rightLabel: 'Mais intensa', className: 'sm:col-span-2' }
    ]
  },
  {
    id: 'lashes',
    title: 'Cílios',
    sliders: [
      { key: 'lashesThicknessScale', label: 'Espessura', min: 0.5, max: 2, step: 0.01, defaultValue: 1, leftLabel: 'Mais fina', rightLabel: 'Mais grossa' },
      { key: 'lashesLift', label: 'Elevação', min: -0.2, max: 0.2, step: 0.01, defaultValue: 0, leftLabel: 'Desce', rightLabel: 'Sobe' }
    ]
  },
  {
    id: 'brows',
    title: 'Sobrancelhas',
    sliders: [
      { key: 'browsLift', label: 'Elevação', min: -0.2, max: 0.2, step: 0.01, defaultValue: 0, leftLabel: 'Desce', rightLabel: 'Sobe' },
      { key: 'browsWidthScale', label: 'Largura', min: 0.6, max: 1.5, step: 0.01, defaultValue: 1, leftLabel: 'Mais estreita', rightLabel: 'Mais larga' },
      { key: 'browsThicknessScale', label: 'Espessura', min: 0.6, max: 1.6, step: 0.01, defaultValue: 1, leftLabel: 'Mais fina', rightLabel: 'Mais grossa', className: 'sm:col-span-2' }
    ]
  },
  {
    id: 'face',
    title: 'Rosto / Pele',
    sliders: [
      { key: 'faceScale', label: 'Cobertura', min: 0.7, max: 1.2, step: 0.01, defaultValue: 1, leftLabel: 'Menor', rightLabel: 'Maior' },
      { key: 'faceVerticalOffset', label: 'Posição Vertical', min: -0.15, max: 0.15, step: 0.01, defaultValue: 0, leftLabel: 'Sobe', rightLabel: 'Desce' }
    ]
  }
];

const DEFAULT_LIVE_CALIBRATION_ORDER = LIVE_CALIBRATION_SECTIONS.map((section) => section.id);

const isEnabledFlag = (value, fallback = true) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'sim', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'nao', 'não', 'off'].includes(normalized)) return false;
  return fallback;
};

const normalizeCategoryShape = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'rounded') return 'rounded';
  if (normalized === 'rectangle_horizontal') return 'rectangle_horizontal';
  if (normalized === 'rectangle_vertical') return 'rectangle_vertical';
  if (normalized === 'svg') return 'svg';
  return 'round';
};

const normalizeCategoryImageFitMode = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'cover') return 'cover';
  return 'contain';
};

const normalizeCategoryDisplaySize = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 84;
  return Math.min(160, Math.max(56, Math.round(parsed)));
};

const normalizeCategoryDisplayDimension = (value, fallback = 84) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(220, Math.max(56, Math.round(parsed)));
};

const getCategoryDisplayDimensions = (value) => {
  const fallbackSize = normalizeCategoryDisplaySize(value?.displaySize ?? value?.display_size);
  return {
    width: normalizeCategoryDisplayDimension(value?.displayWidth ?? value?.display_width, fallbackSize),
    height: normalizeCategoryDisplayDimension(value?.displayHeight ?? value?.display_height, fallbackSize)
  };
};

const normalizeLiveCalibrationOrder = (order) => {
  const incomingOrder = Array.isArray(order)
    ? order.filter((id) => DEFAULT_LIVE_CALIBRATION_ORDER.includes(id))
    : [];
  const missingIds = DEFAULT_LIVE_CALIBRATION_ORDER.filter((id) => !incomingOrder.includes(id));
  return [...incomingOrder, ...missingIds];
};

const areLiveCalibrationSettingsEqual = (left, right) => {
  if (left === right) return true;
  if (!left || !right) return false;

  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return false;

  return leftKeys.every((key) => {
    const leftValue = left[key];
    const rightValue = right[key];
    if (Array.isArray(leftValue) || Array.isArray(rightValue)) {
      if (!Array.isArray(leftValue) || !Array.isArray(rightValue)) return false;
      if (leftValue.length !== rightValue.length) return false;
      return leftValue.every((item, index) => item === rightValue[index]);
    }
    return leftValue === rightValue;
  });
};

const getCategoryKey = (item) => {
  const categoryId = item?.categoryId ?? item?.category_id ?? item?.id;
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    return `category-${categoryId}`;
  }
  return String(item?.category || item?.categorySlug || item?.slug || item?.categoryName || item?.name || 'geral').trim();
};

const getNormalizedPaletteShades = (item) => {
  if (!Array.isArray(item?.palette_colors)) return [];
  return item.palette_colors
    .filter((color) => color && typeof color === 'object' && color?.isActive !== false)
    .map((color, index) => ({
      ...color,
      id: color?.id ?? color?.editorId ?? `palette-${item?.id ?? 'product'}-${index}`,
      isPaletteShade: true
    }));
};

const getProductTryOnShades = (item) => {
  const paletteShades = getNormalizedPaletteShades(item);
  if (paletteShades.length) return paletteShades;
  return Array.isArray(item?.colors)
    ? item.colors.filter((color) => color?.isActive !== false)
    : [];
};

const getTryOnShadesKey = (item) => (
  getProductTryOnShades(item)
    .map((shade) => [
      shade?.id,
      shade?.editorId,
      shade?.name,
      shade?.colorHex || shade?.color_hex,
      shade?.imagePath || shade?.image_path,
      shade?.isActive,
      shade?.isPaletteShade ? 'palette' : 'color'
    ].join(':'))
    .join('|')
);

const buildCatalogProduct = (item) => {
  const paletteColors = getNormalizedPaletteShades(item);
  return {
    ...item,
    images: item?.images || (item?.image ? [item.image] : []),
    colors: Array.isArray(item?.colors) ? item.colors : [],
    palette_colors: paletteColors,
    tryOnShades: paletteColors.length ? paletteColors : getProductTryOnShades(item),
    categoryName: item?.categoryName || item?.category || 'Geral',
    virtualTryOnEnabled: isEnabledFlag(item?.virtualTryOnEnabled ?? item?.virtual_try_on_enabled, true)
  };
};

const buildAppliedEntry = (item, shade) => ({
  productId: item.id,
  productName: item.name,
  categoryName: item.categoryName || item.category || 'Geral',
  image: item.images?.[0] || item.image || '',
  product: item,
  shade: shade || null
});
const getProductStateKey = (item) => {
  if (!item) return '';
  const imagesKey = (item.images || []).map((image) => String(image || '')).join('|');
  return [
    item?.id,
    item?.name,
    item?.categoryName || item?.category || '',
    item?.image || '',
    imagesKey,
    getTryOnShadesKey(item)
  ].join('||');
};
const getShadeStateKey = (shade) => {
  if (!shade) return '';
  return [
    shade?.id,
    shade?.name,
    shade?.colorHex || shade?.color_hex || '',
    shade?.imagePath || shade?.image_path || '',
    shade?.textureIntensity ?? shade?.texture_intensity ?? 100,
    shade?.textureOpacity ?? shade?.texture_opacity ?? 100
  ].join('||');
};
const areAppliedEntriesEquivalent = (left, right) => {
  if (!left || !right) return false;
  return (
    String(left.productId) === String(right.productId)
    && String(left.productName || '') === String(right.productName || '')
    && String(left.categoryName || '') === String(right.categoryName || '')
    && String(left.image || '') === String(right.image || '')
    && String(left.shade?.id || '') === String(right.shade?.id || '')
    && String(left.shade?.name || '') === String(right.shade?.name || '')
    && String(left.shade?.colorHex || left.shade?.color_hex || '') === String(right.shade?.colorHex || right.shade?.color_hex || '')
    && Number(left.shade?.textureIntensity ?? left.shade?.texture_intensity ?? 100) === Number(right.shade?.textureIntensity ?? right.shade?.texture_intensity ?? 100)
    && Number(left.shade?.textureOpacity ?? left.shade?.texture_opacity ?? 100) === Number(right.shade?.textureOpacity ?? right.shade?.texture_opacity ?? 100)
  );
};

const matchesCategory = (productItem, categoryKey) => getCategoryKey(productItem) === categoryKey;
const getShadeTexturePath = (shade) => shade?.imagePath || shade?.image_path || '';
const getSafeShade = (shade) => (
  shade && typeof shade === 'object' ? shade : {}
);
const getShadeDisplayMode = (shade) => {
  const safeShade = getSafeShade(shade);
  const shape = safeShade.displayShape || safeShade.display_shape || 'round';
  const svgPath = safeShade.displaySvgPath || safeShade.display_svg_path || '';
  if (shape === 'svg' && svgPath) return 'svg';
  return shape === 'square' ? 'square' : 'round';
};
const getShadeSvgPath = (shade) => {
  const safeShade = getSafeShade(shade);
  return safeShade.displaySvgPath || safeShade.display_svg_path || '';
};
const getShadeImageFitClass = (shade) => {
  const safeShade = getSafeShade(shade);
  return ((safeShade.imageFit || safeShade.image_fit || 'cover') === 'contain') ? 'object-contain' : 'object-cover';
};
const KNOWN_MEDIAPIPE_INFO_MESSAGE = 'Created TensorFlow Lite XNNPACK delegate for CPU.';

const withSuppressedMediapipeInfo = async (callback) => {
  if (typeof console === 'undefined') {
    return callback();
  }

  const methods = ['error', 'warn', 'log', 'info'];
  const originals = new Map();
  const shouldSuppress = (args) => args.some((arg) => (
    typeof arg === 'string' && arg.includes(KNOWN_MEDIAPIPE_INFO_MESSAGE)
  ));

  methods.forEach((method) => {
    const original = console[method];
    if (typeof original !== 'function') return;
    originals.set(method, original);
    console[method] = (...args) => {
      if (shouldSuppress(args)) return;
      original(...args);
    };
  });

  try {
    return await callback();
  } finally {
    originals.forEach((original, method) => {
      console[method] = original;
    });
  }
};

const TryOnPaletteCase = ({
  productKey,
  shades,
  activeShadeId,
  onShadeSelect,
  resolveImageUrl,
  showShadeNames = true,
  previewRows = 2,
  previewColumns = 5,
  lidLabel = 'PALETA',
  lidTextSizeClass = '',
  lidTextSizeInline = 22,
  lidTextFontFamily = DEFAULT_PALETTE_LID_FONT_VALUE,
  lidTextColor = '',
  lidTrimEnabled = false,
  lidTrimColor = '#d28a6c',
  lidTrimWidth = 4,
  colorsGap = 20,
  palettePadding = 24,
  visualStyle = 'classic',
  selectionBorderColor = '#f2c14e',
  registerShadeRef
}) => {
  const [isLidOpen, setIsLidOpen] = useState(false);
  const [baseHeight, setBaseHeight] = useState(0);
  const [lidTopOverflow, setLidTopOverflow] = useState(0);
  const baseRef = useRef(null);
  const sceneRef = useRef(null);
  const lidRef = useRef(null);
  const openTimeoutRef = useRef(null);

  const normalizedRows = Math.max(1, Math.min(6, Number(previewRows) || 2));
  const normalizedColumns = Math.max(1, Math.min(6, Number(previewColumns) || 5));
  const colorCount = Array.isArray(shades) ? shades.length : 0;
  const effectiveColumns = colorCount > 0
    ? Math.min(normalizedColumns, Math.max(1, Math.ceil(colorCount / normalizedRows)))
    : normalizedColumns;
  const normalizedVisualStyle = normalizePaletteCaseStyle(visualStyle);
  const caseTheme = useMemo(() => getPaletteCaseTheme(normalizedVisualStyle), [normalizedVisualStyle]);
  const normalizedLidTrimWidth = Math.max(1, Math.min(12, Number(lidTrimWidth) || 4));
  const caseMaxWidth = Math.min(720, Math.max(300, (effectiveColumns * 84) + (Math.max(0, effectiveColumns - 1) * colorsGap) + (palettePadding * 2)));
  const resolvedLidTextSizeInline = useMemo(() => getPaletteLidAutoFontSize({
    baseFontSize: lidTextSizeInline,
    label: lidLabel,
    containerWidth: caseMaxWidth
  }), [caseMaxWidth, lidLabel, lidTextSizeInline]);
  const lidTrimOverflowAllowance = lidTrimEnabled ? Math.max(8, normalizedLidTrimWidth * 2) : 0;
  const lidOpenAngleInRadians = (15 * Math.PI) / 180;
  const lidOpenProjectedHeight = Math.ceil(baseHeight * Math.cos(lidOpenAngleInRadians));
  const caseTopPadding = Math.max(
    lidTrimOverflowAllowance,
    Math.max(0, lidTopOverflow - 2) + lidTrimOverflowAllowance,
    lidOpenProjectedHeight + lidTrimOverflowAllowance - 2
  );
  const casePreviewMinHeight = Math.max(320, baseHeight + caseTopPadding + 10 + lidTrimOverflowAllowance);

  useEffect(() => {
    if (openTimeoutRef.current) {
      window.clearTimeout(openTimeoutRef.current);
    }

    setIsLidOpen(false);
    // Espera a rolagem automática terminar antes de abrir a tampa.
    openTimeoutRef.current = window.setTimeout(() => {
      setIsLidOpen(true);
    }, 820);

    return () => {
      if (openTimeoutRef.current) {
        window.clearTimeout(openTimeoutRef.current);
        openTimeoutRef.current = null;
      }
    };
  }, [productKey]);

  useEffect(() => {
    const baseNode = baseRef.current;
    if (!baseNode) return undefined;

    const updateBaseHeight = () => {
      const nextHeight = Math.round(baseNode.getBoundingClientRect().height);
      setBaseHeight((currentHeight) => (currentHeight === nextHeight ? currentHeight : nextHeight));
    };

    updateBaseHeight();

    if (typeof ResizeObserver === 'undefined') {
      const frameId = window.requestAnimationFrame(updateBaseHeight);
      return () => window.cancelAnimationFrame(frameId);
    }

    const resizeObserver = new ResizeObserver(updateBaseHeight);
    resizeObserver.observe(baseNode);

    return () => {
      resizeObserver.disconnect();
    };
  }, [colorCount, effectiveColumns, showShadeNames]);

  useEffect(() => {
    const sceneNode = sceneRef.current;
    const lidNode = lidRef.current;
    if (!sceneNode || !lidNode) return undefined;

    let frameId = null;
    let timeoutId = null;
    const animationDurationMs = 820;
    const visualTopInset = 24;

    const measureOverflow = () => {
      const sceneRect = sceneNode.getBoundingClientRect();
      const lidRect = lidNode.getBoundingClientRect();
      const nextOverflow = Math.max(0, Math.ceil(sceneRect.top - lidRect.top) - visualTopInset);
      setLidTopOverflow((currentOverflow) => (currentOverflow === nextOverflow ? currentOverflow : nextOverflow));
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
  }, [isLidOpen, baseHeight, colorCount, effectiveColumns, lidTrimOverflowAllowance, palettePadding, colorsGap, showShadeNames]);

  return (
    <div
      className="relative flex justify-center pt-1 pb-1"
      style={{ minHeight: `${casePreviewMinHeight}px` }}
    >
      <div
        className="relative flex w-full flex-col items-center"
        style={{
          maxWidth: `${caseMaxWidth}px`,
          paddingTop: `${caseTopPadding}px`
        }}
      >
        <div ref={sceneRef} className="relative w-full" style={{ perspective: '1600px', transformStyle: 'preserve-3d' }}>
          <div
            ref={lidRef}
            className="absolute bottom-[calc(100%-1px)] left-0 right-0 z-30 cursor-pointer origin-bottom transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            role="button"
            tabIndex={0}
            aria-label={isLidOpen ? 'Fechar estojo' : 'Abrir estojo'}
            title={isLidOpen ? 'Clique para fechar o estojo' : 'Clique para abrir o estojo'}
            onClick={() => setIsLidOpen((prev) => !prev)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setIsLidOpen((prev) => !prev);
              }
            }}
            style={{
              height: '100%',
              transform: isLidOpen ? 'rotateX(15deg)' : 'rotateX(-180deg) translateY(4px)',
              zIndex: isLidOpen ? 10 : 40,
              pointerEvents: 'auto',
              transformStyle: 'preserve-3d'
            }}
          >
            <div
              className="absolute inset-0 h-full w-full overflow-hidden rounded-t-[16px] rounded-b-[4px] border border-[#050505] p-2.5 transition-colors duration-700 sm:p-3"
              style={{
                ...caseTheme.lidInner,
                backfaceVisibility: 'hidden',
                zIndex: 2
              }}
            >
              {lidTrimEnabled ? (
                <div
                  className="pointer-events-none absolute"
                  style={{
                    inset: `${Math.max(1, Math.ceil(normalizedLidTrimWidth / 2))}px`,
                    borderRadius: '14px 14px 6px 6px',
                    border: `${normalizedLidTrimWidth}px solid ${lidTrimColor}`,
                    boxShadow: '0 0 0 1px rgba(255,255,255,0.16), inset 0 0 10px rgba(255,255,255,0.08)',
                    zIndex: 3
                  }}
                />
              ) : null}
              <div
                className="relative h-full w-full overflow-visible rounded-[8px] border border-[#111]"
                style={caseTheme.lidMirrorFrame}
              >
                <div className="pointer-events-none absolute right-0 top-0 h-full w-full bg-gradient-to-bl from-white/10 to-transparent" />
                {normalizedVisualStyle !== 'classic' ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span
                      className={`max-w-full whitespace-nowrap px-5 font-semibold uppercase opacity-70 ${lidTextSizeClass}`}
                      style={{
                        ...caseTheme.lidText,
                        display: 'flex',
                        justifyContent: 'center',
                        gap: '0.24em',
                        width: '100%',
                        transform: 'scaleX(-1)',
                        fontSize: `${resolvedLidTextSizeInline}px`,
                        fontFamily: lidTextFontFamily,
                        lineHeight: 1,
                        letterSpacing: 'normal',
                        marginLeft: 0,
                        color: lidTextColor || (normalizedVisualStyle === 'glass' ? 'rgba(246,250,255,0.58)' : 'rgba(246,250,255,0.68)'),
                        textShadow: normalizedVisualStyle === 'glass'
                          ? '0 1px 0 rgba(255,255,255,0.24), 0 -1px 0 rgba(94,120,153,0.12), 0 2px 8px rgba(145,184,228,0.08)'
                          : caseTheme.lidText.textShadow,
                        filter: 'none'
                      }}
                    >
                      {Array.from(String(lidLabel || '')).reverse().map((char, charIndex) => (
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

            <div
              className="absolute inset-0 h-full w-full overflow-hidden rounded-b-[16px] rounded-t-[4px] border border-[#050505] p-2.5 sm:p-3"
              style={{
                ...caseTheme.lidOuter,
                backfaceVisibility: 'hidden',
                transform: 'rotateX(180deg)',
                zIndex: 1
              }}
            >
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-white/5 to-transparent" />
                {lidTrimEnabled ? (
                  <div
                    className="absolute"
                    style={{
                      inset: `${Math.max(1, Math.ceil(normalizedLidTrimWidth / 2))}px`,
                      borderRadius: '8px',
                      border: `${normalizedLidTrimWidth}px solid ${lidTrimColor}`,
                      boxShadow: '0 0 0 1px rgba(255,255,255,0.12), inset 0 0 10px rgba(255,255,255,0.06)'
                    }}
                  />
                ) : null}
                <span
                  className={`max-w-full whitespace-nowrap px-5 font-semibold uppercase opacity-95 ${lidTextSizeClass}`}
                  style={{
                    ...caseTheme.lidText,
                    display: 'block',
                    width: '100%',
                    textAlign: 'center',
                    fontSize: `${resolvedLidTextSizeInline}px`,
                    fontFamily: lidTextFontFamily,
                    lineHeight: 1,
                    letterSpacing: '0.24em',
                    marginRight: '-0.24em',
                    color: lidTextColor || caseTheme.lidText.color
                  }}
                >
                  {lidLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute -top-[4px] left-0 right-0 z-20 flex justify-center gap-12 sm:gap-20">
            <div className="h-3 w-6 rounded-[2px] border" style={caseTheme.hinges} />
            <div className="h-3 w-6 rounded-[2px] border" style={caseTheme.hinges} />
          </div>

          <div
            className="relative z-20 w-full rounded-[16px] border border-[#0a0a0a] bg-[#1a1a1c] p-3 sm:p-4"
            ref={baseRef}
            style={caseTheme.base}
          >
            <div className="absolute -bottom-1 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-t-md" style={caseTheme.latch} />

            <div
              className="relative w-full overflow-hidden rounded-[10px] transition-all duration-700"
              style={{
                ...caseTheme.tray,
                padding: `${palettePadding}px`
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 z-50 transition-opacity duration-700"
                style={{
                  background: caseTheme.trayClosedShadow.background,
                  opacity: isLidOpen ? 0 : caseTheme.trayClosedShadow.closedOpacity
                }}
              />

              <div
                className="relative z-10 grid justify-items-center justify-center"
                style={{ 
                  gridTemplateColumns: `repeat(${effectiveColumns}, max-content)`,
                  gap: `${colorsGap}px`
                }}
              >
                {shades.map((shade, idx) => {
                  const shadeDisplayMode = getShadeDisplayMode(shade);
                  const shadeSvgPath = getShadeSvgPath(shade);
                  const shadeImageFit = getShadeImageFitClass(shade) === 'object-contain' ? 'contain' : 'cover';
                  const shadeHex = normalizeHex(shade?.colorHex || shade?.color_hex) || '#444';
                  const shadeTexturePath = getShadeTexturePath(shade);
                  const isSelected = String(shade?.id) === String(activeShadeId);
                  const radius = shadeDisplayMode === 'round' ? '50%' : (shadeDisplayMode === 'square' ? '6px' : '0');
                  const svgMaskStyle = shadeDisplayMode === 'svg' && shadeSvgPath
                    ? {
                        WebkitMaskImage: `url("${resolveImageUrl(shadeSvgPath)}")`,
                        maskImage: `url("${resolveImageUrl(shadeSvgPath)}")`,
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                        WebkitMaskSize: 'contain',
                        maskSize: 'contain'
                      }
                    : null;

                  return (
                    <button
                      key={shade?.id ?? shade?.editorId ?? idx}
                      type="button"
                      ref={(node) => registerShadeRef?.(shade, idx, node)}
                      onClick={() => onShadeSelect(shade?.id)}
                      className="group relative z-10 flex flex-col items-center gap-2"
                    >
                      <div
                        className="p-[3px] sm:p-[4px]"
                        style={{
                          borderRadius: radius,
                          backgroundColor: caseTheme.cavityFrame.backgroundColor,
                          border: normalizedVisualStyle === 'acrylic' ? '1px solid rgba(255,255,255,0.26)' : 'none',
                          boxShadow: isSelected
                            ? `0 0 0 2px ${selectionBorderColor}, 0 0 14px ${hexToRgba(selectionBorderColor, 0.45)}, ${caseTheme.cavityFrame.boxShadow}`
                            : caseTheme.cavityFrame.boxShadow,
                          transition: 'box-shadow 220ms ease'
                        }}
                      >
                        <div
                          className="relative h-[64px] w-[64px] transition-transform duration-300 group-hover:scale-[1.02] sm:h-[76px] sm:w-[76px]"
                          title={shade?.name || `Cor ${idx + 1}`}
                          style={{
                            backgroundColor: shadeDisplayMode === 'svg' ? '#111' : shadeHex,
                            backgroundImage: shadeTexturePath && shadeDisplayMode !== 'svg' ? `url(${resolveImageUrl(shadeTexturePath)})` : 'none',
                            backgroundSize: shadeImageFit,
                            backgroundPosition: 'center',
                            borderRadius: radius,
                            ...caseTheme.cavitySurface
                          }}
                        >
                          {shadeDisplayMode === 'svg' && svgMaskStyle ? (
                            shadeTexturePath ? (
                              <img
                                src={resolveImageUrl(shadeTexturePath)}
                                alt={shade?.name || `Cor ${idx + 1}`}
                                className={`h-full w-full ${getShadeImageFitClass(shade)}`}
                                style={svgMaskStyle}
                              />
                            ) : (
                              <div className="h-full w-full" style={{ ...svgMaskStyle, backgroundColor: shadeHex }} />
                            )
                          ) : null}
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              borderRadius: radius,
                              ...caseTheme.cavityGloss
                            }}
                          />
                        </div>
                      </div>
                      {showShadeNames ? (
                        <span
                          className={`mt-1 w-full text-center text-[10px] font-bold uppercase tracking-wider transition-colors ${isSelected ? 'font-extrabold' : ''}`}
                          style={{ color: isSelected ? selectionBorderColor : caseTheme.labelColor }}
                        >
                          {shade?.name || `Cor ${idx + 1}`}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const VirtualTryOnModal = ({
  isOpen,
  onClose,
  product,
  selectedColor,
  resolveImageUrl,
  catalogProducts = [],
  onBuyProduct
}) => {
  const { toast } = useToast();
  const { settings, categories: categoryDefinitions } = useData();
  const addButtonIconType = String(settings?.homeButtonsEffects?.addIcon || 'shopping_cart');
  const addButtonIconUrl = String(settings?.homeButtonsEffects?.addIconUrl || '').trim();
  const addButtonIconSize = Math.max(14, Math.min(28, Number(settings?.homeButtonsEffects?.addIconSize) || 20));
  const addButtonIconMap = {
    shopping_cart: ShoppingCart,
    shopping_bag: BagPlusIcon,
    package: Package,
    gift: Gift
  };
  const isCustomAddButtonIcon = addButtonIconType === 'custom' && Boolean(addButtonIconUrl);
  const AddButtonIcon = addButtonIconMap[addButtonIconType] || ShoppingCart;
  const [sourceMode, setSourceMode] = useState('photo');
  const [imageUrl, setImageUrl] = useState('');

  const defaultVirtualTryOnSettings = useMemo(() => ({
    lipsUpperLateralPull: -0.06,
    lipsUpperCenterPull: 0.10,
    lipsUpperBottomEdgePull: 0.05,
    lipsLowerExpansion: -0.07,
    lipsSkinMaskPull: -0.15,
    lipGlossPlacement: 'both',
    lipGlossIntensity: 52,
    lipLinerThickness: 1,
    lipLinerSoftness: 1,
    lipLinerRoundness: 1,
    lipLinerCupidBowBoost: 1,
    lipLinerLowerCenterBoost: 1,
    cheeksHorizontalOffset: 0,
    cheeksVerticalOffset: 0,
    cheeksRadiusScale: 1.15,
    eyeshadowLift: 0,
    eyeshadowWidthScale: 1,
    eyeshadowHeightScale: 1,
    eyeshadowOuterLowering: 0,
    eyeshadowInnerLowering: 0,
    eyeshadowInnerTopLowering: 0,
    eyeshadowInnerBrowGap: 0.18,
    eyeshadowInnerSoftness: 0.35,
    eyeshadowOuterSoftness: 0.3,
    eyeshadowEdgeSoftness: 1,
    eyeshadowTextureScale: 1,
    eyeshadowCenterIntensity: 1,
    lashesThicknessScale: 1,
    lashesLift: 0,
    browsLift: 0,
    browsWidthScale: 1,
    browsThicknessScale: 1,
    faceScale: 1,
    faceVerticalOffset: 0,
    consentText: 'Ao iniciar o provador virtual, você concorda com o uso da câmera ou foto enviada para gerar a simulação dos produtos. O resultado pode variar conforme iluminação, qualidade da imagem e tom de pele.',
    consentReferenceImage: '',
    selectionBorderColor: '#f2c14e',
    catalogSectionBackgroundColor: '#ececef',
    catalogSectionBackgroundType: 'solid',
    catalogSectionGradientColor1: '#f8ecff',
    catalogSectionGradientColor2: '#ffd6e7',
    catalogSectionGradientColor1X: 18,
    catalogSectionGradientColor1Y: 18,
    catalogSectionGradientColor2X: 84,
    catalogSectionGradientColor2Y: 86,
    catalogSectionLightFocusX: 24,
    catalogSectionLightFocusY: 16,
    shadeIconSizePx: 42,
    buyEffectActionDelayMs: 1180,
    buyEffectFlightDurationMs: 1900,
    buyEffectFeedbackLeadMs: 160,
    buyEffectButtonFeedbackDurationMs: 2800,
    buyEffectRingDurationMs: 1320,
    buyEffectArcSpread: 18,
    buyEffectArcLiftBase: 42,
    buyEffectArcLiftStep: 12,
    buyEffectPeakSizeMultiplier: 1.7,
    buyEffectMidSizeMultiplier: 0.82,
    buyEffectPeakScale: 1.62,
    buyEffectMidScale: 1.08,
    buyEffectEndScale: 0.34,
    buyEffectStartOpacity: 0.98,
    buyEffectMidOpacity: 0.95,
    buyEffectLateOpacity: 0.88,
    buyEffectEndOpacity: 0.34,
    calibrationSectionOrder: DEFAULT_LIVE_CALIBRATION_ORDER
  }), []);

  const mergedDefaultVirtualTryOnSettings = useMemo(() => ({
    ...defaultVirtualTryOnSettings,
    ...(settings?.virtualTryOnSettings || {})
  }), [defaultVirtualTryOnSettings, settings?.virtualTryOnSettings]);

  const selectionBorderColor = mergedDefaultVirtualTryOnSettings.selectionBorderColor || '#f2c14e';
  const catalogSectionBackgroundStyle = useMemo(
    () => getVirtualTryOnCatalogBackgroundStyle(mergedDefaultVirtualTryOnSettings),
    [mergedDefaultVirtualTryOnSettings]
  );
  const buyEffectActionDelayMs = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectActionDelayMs, 0, 3000, 1180);
  const buyEffectFlightDurationMs = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectFlightDurationMs, 600, 4000, 1900);
  const buyEffectFeedbackLeadMs = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectFeedbackLeadMs, 0, 1200, 160);
  const buyEffectButtonFeedbackDurationMs = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectButtonFeedbackDurationMs, 400, 5000, 2800);
  const buyEffectRingDurationMs = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectRingDurationMs, 300, 3000, 1320);
  const buyEffectArcSpread = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectArcSpread, 0, 60, 18);
  const buyEffectArcLiftBase = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectArcLiftBase, 0, 120, 42);
  const buyEffectArcLiftStep = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectArcLiftStep, 0, 40, 12);
  const buyEffectPeakSizeMultiplier = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectPeakSizeMultiplier, 1, 2.4, 1.7);
  const buyEffectMidSizeMultiplier = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectMidSizeMultiplier, 0.4, 1.4, 0.82);
  const buyEffectPeakScale = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectPeakScale, 1, 2.4, 1.62);
  const buyEffectMidScale = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectMidScale, 0.4, 1.6, 1.08);
  const buyEffectEndScale = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectEndScale, 0.1, 1, 0.34);
  const buyEffectStartOpacity = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectStartOpacity, 0.1, 1, 0.98);
  const buyEffectMidOpacity = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectMidOpacity, 0.1, 1, 0.95);
  const buyEffectLateOpacity = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectLateOpacity, 0.1, 1, 0.88);
  const buyEffectEndOpacity = clampSettingNumber(mergedDefaultVirtualTryOnSettings.buyEffectEndOpacity, 0.1, 1, 0.34);
  const shadeIconSizePx = clampSettingNumber(mergedDefaultVirtualTryOnSettings.shadeIconSizePx, 24, 72, 42);
  const shadeRailItemWidth = Math.max(58, shadeIconSizePx + 16);
  const isMobileViewport = useResponsiveViewport(1023);

  const [isCompareEnabled, setIsCompareEnabled] = useState(true);
  const [isLiveCalibrationOpen, setIsLiveCalibrationOpen] = useState(false);
  const [isDraggingLiveCalibration, setIsDraggingLiveCalibration] = useState(false);
  const [isResizingLiveCalibration, setIsResizingLiveCalibration] = useState(false);
  const [liveCalibrationPanelOffset, setLiveCalibrationPanelOffset] = useState({ x: 0, y: 0 });
  const [liveCalibrationPanelSize, setLiveCalibrationPanelSize] = useState({ width: 360, height: 440 });
  const [finish, setFinish] = useState('natural');
  const [comparePosition, setComparePosition] = useState(54);
  const [isDraggingCompare, setIsDraggingCompare] = useState(false);
  const [desktopSidebarWidth, setDesktopSidebarWidth] = useState(550);
  const [isDraggingDesktopSplit, setIsDraggingDesktopSplit] = useState(false);
  const [mobileControlsHeight, setMobileControlsHeight] = useState(44);
  const [isDraggingMobileSplit, setIsDraggingMobileSplit] = useState(false);
  const [isCanvasFullscreen, setIsCanvasFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const zoomLevelRef = useRef(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDraggingPan, setIsDraggingPan] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const scrollContainerRef = useRef(null);
  const [isCanvasHidden, setIsCanvasHidden] = useState(false);
  const [buyButtonFxKey, setBuyButtonFxKey] = useState(0);
  const [isBuyButtonFeedbackActive, setIsBuyButtonFeedbackActive] = useState(false);
  const [flyingBuyProducts, setFlyingBuyProducts] = useState([]);
  const [isDraggingOpacity, setIsDraggingOpacity] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [error, setError] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [hasAcceptedConsent, setHasAcceptedConsent] = useState(false);
  const [isConsentChecked, setIsConsentChecked] = useState(false);
  const [activeTarget, setActiveTarget] = useState('lips');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState(getCategoryKey(product));
  const [activeProduct, setActiveProduct] = useState(buildCatalogProduct(product));
  const [selectedShadeId, setSelectedShadeId] = useState(selectedColor?.id || null);
  const [cameraPermissionError, setCameraPermissionError] = useState('');
  const [appliedProducts, setAppliedProducts] = useState([]);
  
  const effectiveVirtualTryOnSettings = useMemo(() => {
    const customCalibrations = {};
    
    if (product?.virtualTryOnCustomCalibration || product?.virtual_try_on_custom_calibration) {
      const target = product.virtualTryOnTarget || product.virtual_try_on_target || 'auto';
      const calib = product.virtualTryOnCalibration || product.virtual_try_on_calibration || {};
      if (target !== 'auto' && calib[target]) {
        Object.assign(customCalibrations, calib[target]);
      }
    }

    appliedProducts.forEach(entry => {
      const p = entry.product;
      if (p?.virtualTryOnCustomCalibration || p?.virtual_try_on_custom_calibration) {
        const target = p.virtualTryOnTarget || p.virtual_try_on_target || 'auto';
        const calib = p.virtualTryOnCalibration || p.virtual_try_on_calibration || {};
        if (target !== 'auto' && calib[target]) {
          Object.assign(customCalibrations, calib[target]);
        }
      }
    });

    return {
      ...mergedDefaultVirtualTryOnSettings,
      ...customCalibrations
    };
  }, [mergedDefaultVirtualTryOnSettings, product, appliedProducts]);

  const [liveVirtualTryOnSettings, setLiveVirtualTryOnSettings] = useState(effectiveVirtualTryOnSettings);
  const [liveTargetIntensities, setLiveTargetIntensities] = useState({});
  const [horizontalRailUi, setHorizontalRailUi] = useState({
    categories: { canScroll: false, canScrollLeft: false, canScrollRight: false },
    products: { canScroll: false, canScrollLeft: false, canScrollRight: false },
    shades: { canScroll: false, canScrollLeft: false, canScrollRight: false },
    appliedProducts: { canScroll: false, canScrollLeft: false, canScrollRight: false }
  });
  const baseCanvasRef = useRef(null);
  const effectCanvasRef = useRef(null);
  const clipWrapperRef = useRef(null);
  const compareContainerRef = useRef(null);
  const desktopSplitContainerRef = useRef(null);
  const liveCalibrationPanelRef = useRef(null);
  const liveCalibrationToggleButtonRef = useRef(null);
  const opacitySliderRef = useRef(null);
  const categoriesScrollRef = useRef(null);
  const productsScrollRef = useRef(null);
  const appliedProductsScrollRef = useRef(null);
  const shadesScrollRef = useRef(null);
  const controlsPanelScrollRef = useRef(null);
  const paletteSectionRef = useRef(null);
  const buyButtonRef = useRef(null);
  const buyButtonIconRef = useRef(null);
  const imageRef = useRef(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraCaptureInputRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const rendererRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const landmarkerModeRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const smoothedLandmarksRef = useRef(null);
  const photoRenderInFlightRef = useRef(false);
  const dragScrollStateRef = useRef({
    container: null,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    moved: false,
    inputType: null,
    touchAxis: null
  });
  const suppressClickAfterDragUntilRef = useRef(0);
  const desktopSplitDragRef = useRef({ startX: 0, startWidth: 550 });
  const mobileSplitDragRef = useRef({ startY: 0, startHeight: 44 });
  const lastVisibleMobileControlsHeightRef = useRef(44);
  const liveCalibrationDragRef = useRef({ startX: 0, startY: 0 });
  const liveCalibrationResizeRef = useRef({ startX: 0, startY: 0 });
  const liveCalibrationResizeDirectionRef = useRef(null);
  const liveCalibrationPanelSizeRef = useRef({ width: 360, height: 440 });
  const liveCalibrationPanelOffsetRef = useRef({ x: 0, y: 0 });
  const photoAnalysisCacheRef = useRef({ imageUrl: '', rawLandmarks: null, width: 0, height: 0 });
  const shadeTextureCacheRef = useRef(new Map());
  const productPreviewRefs = useRef(new Map());
  const shadeOptionRefs = useRef(new Map());
  const selectedShadeByProductRef = useRef(new Map());
  const pendingShadeRevealRef = useRef(null);
  const pendingPaletteScrollProductRef = useRef(null);
  const hasAutoScrolledPaletteOnOpenRef = useRef(false);
  const skipNextAppliedProductSyncRef = useRef(false);
  const buyActionTimeoutRef = useRef(null);
  const buyFeedbackStartTimeoutRef = useRef(null);
  const buyFeedbackTimeoutRef = useRef(null);
  const hasInitializedDesktopSplitRef = useRef(false);
  const hasUserAdjustedDesktopSplitRef = useRef(false);
  const capabilities = useMemo(() => detectGraphicsCapabilities(), []);
  const [shadeTextureCacheVersion, setShadeTextureCacheVersion] = useState(0);

  const baseProductSyncKey = useMemo(() => {
    const productImagesKey = (product?.images || []).map((image) => String(image || '')).join('|');
    return [
      product?.id,
      product?.name,
      getCategoryKey(product),
      product?.image || '',
      productImagesKey,
      getTryOnShadesKey(product)
    ].join('||');
  }, [product]);
  const baseCatalogProduct = useMemo(() => buildCatalogProduct(product), [baseProductSyncKey, product]);
  const mergedCatalog = useMemo(() => {
    const items = Array.isArray(catalogProducts) ? catalogProducts.map(buildCatalogProduct) : [];
    const existing = items.some((entry) => String(entry.id) === String(baseCatalogProduct.id));
    return existing ? items : [baseCatalogProduct, ...items];
  }, [baseCatalogProduct, catalogProducts]);

  const availableCatalog = useMemo(
    () => mergedCatalog.filter((item) => isEnabledFlag(item.virtualTryOnEnabled, true)),
    [mergedCatalog]
  );
  const renderBuyButtonIcon = useCallback((className) => {
    const iconStyle = { width: `${addButtonIconSize}px`, height: `${addButtonIconSize}px` };
    if (isCustomAddButtonIcon) {
      return (
        <img
          src={resolveImageUrl(addButtonIconUrl)}
          alt=""
          className={`${className} object-contain`}
          style={iconStyle}
          loading="lazy"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        />
      );
    }
    const shouldFillIcon = addButtonIconType === 'shopping_cart';
    return <AddButtonIcon className={`${className} ${shouldFillIcon ? 'fill-white text-white' : 'text-white'}`} style={iconStyle} />;
  }, [AddButtonIcon, addButtonIconSize, addButtonIconType, addButtonIconUrl, isCustomAddButtonIcon, resolveImageUrl]);
  const setAppliedProductPreviewRef = useCallback((productId, node) => {
    const key = String(productId || '');
    if (!key) return;
    if (node) {
      productPreviewRefs.current.set(key, node);
    } else {
      productPreviewRefs.current.delete(key);
    }
  }, []);

  const categoryMetadataByKey = useMemo(() => {
    const entries = Array.isArray(categoryDefinitions) ? categoryDefinitions : [];
    return entries.reduce((map, category) => {
      map.set(getCategoryKey(category), category);
      return map;
    }, new Map());
  }, [categoryDefinitions]);

  const categories = useMemo(() => {
    const grouped = new Map();
    availableCatalog.forEach((item) => {
      const key = getCategoryKey(item);
      if (!grouped.has(key)) grouped.set(key, item);
    });
    return [...grouped.entries()].map(([key, sample]) => ({
      key,
      label: categoryMetadataByKey.get(key)?.name || sample.categoryName || sample.category || 'Geral',
      image: categoryMetadataByKey.get(key)?.image_path || sample.image || sample.images?.[0] || '',
      displayShape: normalizeCategoryShape(categoryMetadataByKey.get(key)?.display_shape),
      displaySvgPath: categoryMetadataByKey.get(key)?.display_svg_path || '',
      imageFitMode: normalizeCategoryImageFitMode(categoryMetadataByKey.get(key)?.image_fit_mode),
      displaySize: normalizeCategoryDisplaySize(categoryMetadataByKey.get(key)?.display_size),
      displayWidth: getCategoryDisplayDimensions(categoryMetadataByKey.get(key) || {}).width,
      displayHeight: getCategoryDisplayDimensions(categoryMetadataByKey.get(key) || {}).height,
      sample
    }));
  }, [availableCatalog, categoryMetadataByKey]);

  const categoryProducts = useMemo(
    () => availableCatalog.filter((item) => matchesCategory(item, selectedCategoryKey)),
    [availableCatalog, selectedCategoryKey]
  );

  const activeTargets = useMemo(() => getActiveTargets(activeProduct), [activeProduct]);
  const availableShades = useMemo(
    () => activeProduct?.tryOnShades || getProductTryOnShades(activeProduct),
    [activeProduct]
  );
  const activeProductHasPalette = useMemo(
    () => Array.isArray(activeProduct?.palette_colors) && activeProduct.palette_colors.length > 0,
    [activeProduct]
  );
  const activePaletteRows = useMemo(
    () => Math.max(1, Math.min(6, Number(activeProduct?.palette_preview_rows) || 2)),
    [activeProduct]
  );
  const activePaletteColumns = useMemo(
    () => Math.max(1, Math.min(6, Number(activeProduct?.palette_preview_columns) || 5)),
    [activeProduct]
  );
  const activePaletteCaseStyle = useMemo(
    () => normalizePaletteCaseStyle(activeProduct?.palette_case_style),
    [activeProduct?.palette_case_style]
  );
  const paletteLidLabel = useMemo(
    () => String(activeProduct?.palette_name || '').trim() || String(settings?.siteName || '').trim() || 'PALETA',
    [activeProduct?.palette_name, settings?.siteName]
  );
  
  const paletteLidTextSizeClass = '';
  const paletteLidTextSizeInline = useMemo(() => {
    return Number(activeProduct?.palette_lid_text_size || 22);
  }, [activeProduct?.palette_lid_text_size]);

  const paletteLidTextFontFamily = useMemo(() => {
    return getPaletteLidFontFamily(normalizePaletteLidFontValue(activeProduct?.palette_lid_text_font));
  }, [activeProduct?.palette_lid_text_font]);

  const paletteLidTextColor = useMemo(
    () => activeProduct?.palette_lid_text_color || '',
    [activeProduct?.palette_lid_text_color]
  );
  const paletteLidTrimEnabled = useMemo(
    () => activeProduct?.palette_lid_trim_enabled === true,
    [activeProduct?.palette_lid_trim_enabled]
  );
  const paletteLidTrimColor = useMemo(
    () => activeProduct?.palette_lid_trim_color || '#d28a6c',
    [activeProduct?.palette_lid_trim_color]
  );
  const paletteLidTrimWidth = useMemo(
    () => Math.max(1, Math.min(12, Number(activeProduct?.palette_lid_trim_width) || 4)),
    [activeProduct?.palette_lid_trim_width]
  );

  const availableShadeIdsKey = useMemo(
    () => availableShades.map((shade) => String(shade?.id ?? '')).join('|'),
    [availableShades]
  );
  const activeAppliedEntry = useMemo(
    () => appliedProducts.find((entry) => String(entry.productId) === String(activeProduct?.id)) || null,
    [activeProduct?.id, appliedProducts]
  );
  const activeProductStateKey = useMemo(() => getProductStateKey(activeProduct), [activeProduct]);

  const activeShade = useMemo(() => {
    return availableShades.find((shade) => String(shade.id) === String(selectedShadeId)) || availableShades[0] || selectedColor || null;
  }, [availableShades, selectedColor, selectedShadeId]);
  const activeShadeStateKey = useMemo(() => getShadeStateKey(activeShade), [activeShade]);
  const getShadeAvailableStock = useCallback((shade, productContext = null) => {
    const fallbackProduct = productContext || activeProduct;
    const productStock = Number(fallbackProduct?.stock);
    const resolvedProductStock = Number.isFinite(productStock) && productStock >= 0 ? productStock : 0;

    if (shade && (shade.id !== undefined || shade.name || shade.colorHex || shade.color_hex)) {
      if (shade?.isPaletteShade) {
        return resolvedProductStock;
      }
      const shadeStock = Number(shade.stock);
      return Number.isFinite(shadeStock) && shadeStock >= 0 ? shadeStock : resolvedProductStock;
    }

    return resolvedProductStock;
  }, [activeProduct]);
  const isShadeOutOfStock = useCallback((shade, productContext = null) => (
    getShadeAvailableStock(shade, productContext) <= 0
  ), [getShadeAvailableStock]);
  const appliedBuyEntries = useMemo(() => (
    appliedProducts.map((entry) => ({
      productId: entry.productId,
      image: entry.image || entry.product?.image || entry.product?.images?.[0] || '',
      product: entry.product || catalogProducts.find((item) => String(item.id) === String(entry.productId)) || null,
      shade: entry.shade || null
    }))
  ), [appliedProducts, catalogProducts]);
  const unavailableBuyEntries = useMemo(() => (
    appliedBuyEntries
      .filter(({ product, shade }) => isShadeOutOfStock(shade, product))
      .map(({ product, shade }) => ({
        productId: product?.id,
        product,
        shade,
        label: [product?.name, shade?.name].filter(Boolean).join(' - ') || shade?.name || product?.name || 'Item selecionado'
      }))
  ), [appliedBuyEntries, isShadeOutOfStock]);
  const availableBuyEntries = useMemo(() => (
    appliedBuyEntries.filter(({ product, shade }) => !isShadeOutOfStock(shade, product))
  ), [appliedBuyEntries, isShadeOutOfStock]);
  const hasAppliedProducts = appliedBuyEntries.length > 0;
  const hasBuyableAppliedProducts = availableBuyEntries.length > 0;
  const isBuyButtonDisabled = !hasAppliedProducts || !hasBuyableAppliedProducts;
  const unavailableShadesLabel = unavailableBuyEntries.map((entry) => entry.label).join(', ');

  if (!rendererRef.current) {
    rendererRef.current = new LayeredMakeupRenderer();
  }

  useEffect(() => {
    if (!isDraggingPan) return undefined;

    const handleMouseMove = (event) => {
      event.preventDefault();
      if (!scrollContainerRef.current) return;
      const dx = event.clientX - panStartRef.current.x;
      const dy = event.clientY - panStartRef.current.y;
      scrollContainerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
      scrollContainerRef.current.scrollTop = panStartRef.current.scrollTop - dy;
    };

    const handleTouchMove = (event) => {
      if (event.touches[0] && scrollContainerRef.current) {
        if (event.cancelable) event.preventDefault();
        const dx = event.touches[0].clientX - panStartRef.current.x;
        const dy = event.touches[0].clientY - panStartRef.current.y;
        scrollContainerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
        scrollContainerRef.current.scrollTop = panStartRef.current.scrollTop - dy;
      }
    };

    const stopDrag = () => setIsDraggingPan(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', stopDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopDrag);
    };
  }, [isDraggingPan]);

  useEffect(() => {
    if (!categories.some((item) => item.key === selectedCategoryKey) && categories[0]) {
      setSelectedCategoryKey(categories[0].key);
    }
  }, [categories, selectedCategoryKey]);

  useEffect(() => {
    setActiveProduct((prev) => (getProductStateKey(prev) === baseProductSyncKey ? prev : baseCatalogProduct));
    setSelectedCategoryKey((prev) => {
      const nextCategoryKey = getCategoryKey(product);
      return prev === nextCategoryKey ? prev : nextCategoryKey;
    });
  }, [baseCatalogProduct, baseProductSyncKey, product?.id]);

  useEffect(() => {
    if (!isOpen) return;

    const nextCategoryKey = getCategoryKey(product);
    const nextShadeId = selectedColor?.id ?? baseCatalogProduct?.tryOnShades?.[0]?.id ?? null;

    setSelectedCategoryKey((prev) => (prev === nextCategoryKey ? prev : nextCategoryKey));
    setActiveProduct((prev) => (
      getProductStateKey(prev) === baseProductSyncKey
        ? prev
        : baseCatalogProduct
    ));

    if (baseCatalogProduct?.id && nextShadeId !== null && nextShadeId !== undefined && nextShadeId !== '') {
      selectedShadeByProductRef.current.set(String(baseCatalogProduct.id), nextShadeId);
    }

    setSelectedShadeId((prev) => (String(prev) === String(nextShadeId) ? prev : nextShadeId));
  }, [baseCatalogProduct, baseProductSyncKey, isOpen, product, selectedColor?.id]);

  useEffect(() => {
    const rememberedShadeId = selectedShadeByProductRef.current.get(String(activeProduct?.id || ''));
    const appliedShadeId = activeAppliedEntry?.shade?.id;
    const preferredShadeId = (
      rememberedShadeId !== undefined && rememberedShadeId !== null && rememberedShadeId !== ''
        ? rememberedShadeId
        : appliedShadeId !== undefined && appliedShadeId !== null && appliedShadeId !== ''
          ? appliedShadeId
          : String(activeProduct?.id) === String(product?.id)
          ? (selectedColor?.id || null)
          : null
    );
    const matchedPreferredShade = preferredShadeId !== null
      ? availableShades.find((shade) => String(shade.id) === String(preferredShadeId))
      : null;
    const nextShadeId = matchedPreferredShade?.id ?? availableShades[0]?.id ?? null;

    if (activeProduct?.id && nextShadeId !== null && nextShadeId !== undefined && nextShadeId !== '') {
      selectedShadeByProductRef.current.set(String(activeProduct.id), nextShadeId);
    }
    setSelectedShadeId((prev) => (String(prev) === String(nextShadeId) ? prev : nextShadeId));
  }, [activeAppliedEntry?.shade?.id, activeProduct?.id, availableShadeIdsKey, baseCatalogProduct.id, selectedColor?.id]);

  useEffect(() => {
    if (activeTargets.length && !activeTargets.includes(activeTarget)) {
      setActiveTarget(activeTargets[0]);
    }
  }, [activeTargets, activeTarget]);

  useEffect(() => {
    if (!activeProduct?.id) return;
    if (activeShade?.id !== undefined && activeShade?.id !== null && activeShade?.id !== '') {
      selectedShadeByProductRef.current.set(String(activeProduct.id), activeShade.id);
    }
    if (skipNextAppliedProductSyncRef.current) {
      skipNextAppliedProductSyncRef.current = false;
      return;
    }
    const nextEntry = buildAppliedEntry(activeProduct, activeShade);
    if (activeAppliedEntry && areAppliedEntriesEquivalent(activeAppliedEntry, nextEntry)) {
      return;
    }
    setAppliedProducts((prev) => {
      const existingIndex = prev.findIndex((entry) => String(entry.productId) === String(activeProduct.id));
      const isEquivalent = existingIndex >= 0 && areAppliedEntriesEquivalent(prev[existingIndex], nextEntry);

      if (existingIndex >= 0) {
        if (isEquivalent) {
          return prev;
        }
        return prev.map((entry, index) => (index === existingIndex ? nextEntry : entry));
      }

      return [nextEntry, ...prev].slice(0, 8);
    });
  }, [activeAppliedEntry, activeProduct, activeProductStateKey, activeShade, activeShadeStateKey]);

  const handleShadeSelection = useCallback((shadeId) => {
    if (activeProduct?.id && shadeId !== undefined && shadeId !== null && shadeId !== '') {
      selectedShadeByProductRef.current.set(String(activeProduct.id), shadeId);
    }
    const resolvedShade = availableShades.find((shade) => String(shade?.id) === String(shadeId)) || null;
    if (activeProduct?.id && resolvedShade) {
      const nextEntry = buildAppliedEntry(activeProduct, resolvedShade);
      setAppliedProducts((prev) => {
        const existingIndex = prev.findIndex((entry) => String(entry.productId) === String(activeProduct.id));
        const isEquivalent = existingIndex >= 0 && areAppliedEntriesEquivalent(prev[existingIndex], nextEntry);

        if (existingIndex >= 0) {
          if (isEquivalent) {
            return prev;
          }
          return prev.map((entry, index) => (index === existingIndex ? nextEntry : entry));
        }

        return [nextEntry, ...prev].slice(0, 8);
      });
    }
    setSelectedShadeId(shadeId);
  }, [activeProduct, activeProduct?.id, availableShades]);
  const renderShadeSwatch = useCallback((shade, { isSelected = false } = {}) => {
    const safeShade = getSafeShade(shade);
    const isOutOfStock = getShadeAvailableStock(safeShade) <= 0;
    const shadeHex = normalizeHex(safeShade.colorHex || safeShade.color_hex);
    const shadeTexturePath = getShadeTexturePath(safeShade);
    const shadeDisplayMode = getShadeDisplayMode(safeShade);
    const shadeImageFitClass = getShadeImageFitClass(safeShade);
    const shadeSvgPath = getShadeSvgPath(safeShade);
    const shadeSvgMaskStyle = shadeDisplayMode === 'svg' && shadeSvgPath
      ? {
          WebkitMaskImage: `url("${resolveImageUrl(shadeSvgPath)}")`,
          maskImage: `url("${resolveImageUrl(shadeSvgPath)}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain'
        }
      : null;
    const isSvgDisplay = shadeDisplayMode === 'svg' && shadeSvgMaskStyle;
    const roundedClass = shadeDisplayMode === 'square'
      ? 'rounded-xl'
      : (shadeDisplayMode === 'svg' ? '' : 'rounded-full');
    const buttonClassName = isSvgDisplay
      ? 'relative overflow-visible bg-transparent transition-shadow p-0 border-0'
      : `relative border-2 overflow-hidden bg-white transition-shadow ${roundedClass}`;
    const buttonSizeStyle = {
      width: `${shadeIconSizePx}px`,
      height: `${shadeIconSizePx}px`
    };
    const svgAssetStyle = isSvgDisplay
      ? {
          ...shadeSvgMaskStyle,
          filter: isSelected ? `drop-shadow(0 0 3px ${selectionBorderColor}) drop-shadow(0 0 6px ${selectionBorderColor})` : 'none'
        }
      : null;

    if (isSvgDisplay) {
      return (
        <button
          type="button"
          onClick={() => handleShadeSelection(shade.id)}
          className={buttonClassName}
          style={{
            ...buttonSizeStyle,
            animation: isSelected ? 'virtual-try-on-shade-glow-pulse 2.1s ease-in-out infinite' : 'none'
          }}
        >
          {isOutOfStock ? (
            <span className="pointer-events-none absolute inset-[3px] z-10 flex items-center justify-center overflow-hidden">
              <span className="h-[1.5px] w-[88%] -rotate-45 bg-red-600" />
            </span>
          ) : null}
          {shadeTexturePath ? (
            <img
              src={resolveImageUrl(shadeTexturePath)}
              alt={shade.name || 'Cor'}
              className={`w-full h-full ${shadeImageFitClass}`}
              style={svgAssetStyle}
            />
          ) : (
            <span className="block w-full h-full" style={{ ...svgAssetStyle, backgroundColor: shadeHex || '#ffffff' }} />
          )}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleShadeSelection(shade.id)}
        className={buttonClassName}
        style={{
          ...buttonSizeStyle,
          borderColor: isSelected ? selectionBorderColor : '#d58ab1',
          backgroundColor: shadeTexturePath ? 'white' : (shadeHex || 'white'),
          animation: isSelected ? 'virtual-try-on-shade-glow-pulse 2.1s ease-in-out infinite' : 'none'
        }}
      >
        {isOutOfStock ? (
          <span className={`pointer-events-none absolute inset-[3px] z-10 flex items-center justify-center overflow-hidden ${roundedClass}`}>
            <span className="h-[1.5px] w-[88%] -rotate-45 bg-red-600" />
          </span>
        ) : null}
        {shadeTexturePath ? (
          <img src={resolveImageUrl(shadeTexturePath)} alt={shade.name || 'Cor'} className={`w-full h-full ${shadeImageFitClass}`} />
        ) : null}
      </button>
    );
  }, [getShadeAvailableStock, handleShadeSelection, resolveImageUrl, selectionBorderColor, shadeIconSizePx]);

  const scrollToShadeOption = useCallback((shadeId, behavior = 'smooth') => {
    if (shadeId === undefined || shadeId === null || shadeId === '') return;
    const shadeElement = shadeOptionRefs.current.get(String(shadeId));
    if (!shadeElement) return;

    shadeElement.scrollIntoView({ behavior, inline: 'center', block: 'nearest' });
  }, []);

  const handleAppliedProductSelection = useCallback((entry) => {
    const rememberedShadeId = entry?.shade?.id || null;
    if (entry?.productId && rememberedShadeId) {
      selectedShadeByProductRef.current.set(String(entry.productId), rememberedShadeId);
    }
    pendingShadeRevealRef.current = rememberedShadeId ? String(rememberedShadeId) : null;
    // Selecionar um item ja aplicado nao deve reaplicar nem reescrever a simulacao.
    skipNextAppliedProductSyncRef.current = true;
    setActiveProduct(entry.product);
    setSelectedShadeId(rememberedShadeId);
  }, []);

  useEffect(() => {
    const pendingShadeId = pendingShadeRevealRef.current;
    if (!pendingShadeId) return undefined;
    if (String(activeShade?.id || '') !== String(pendingShadeId)) return undefined;
    if (typeof window === 'undefined') {
      pendingShadeRevealRef.current = null;
      return undefined;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      scrollToShadeOption(pendingShadeId, 'smooth');
      
      // Retentativa curta para garantir que, caso o pr-10/pl-10 (botões laterais) 
      // apareça e mude o scrollWidth, a rolagem alcance o novo limite.
      setTimeout(() => {
        scrollToShadeOption(pendingShadeId, 'smooth');
      }, 250);

      pendingShadeRevealRef.current = null;
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [activeShadeStateKey, activeProductStateKey, scrollToShadeOption]);

  useEffect(() => {
    if (!isOpen || faceLandmarkerRef.current) return undefined;
    let cancelled = false;

    const initialize = async () => {
      try {
        setIsModelLoading(true);
        setError('');
        const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
        const landmarker = await withSuppressedMediapipeInfo(() => FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_PATH,
            delegate: 'GPU'
          },
          runningMode: IMAGE_MODE,
          numFaces: 1,
          outputFaceBlendshapes: false
        }));
        if (!cancelled) {
          faceLandmarkerRef.current = landmarker;
          landmarkerModeRef.current = IMAGE_MODE;
        }
      } catch (err) {
        console.error('Erro ao carregar provador virtual:', err);
        if (!cancelled) setError('Nao foi possivel carregar o motor do provador virtual.');
      } finally {
        if (!cancelled) setIsModelLoading(false);
      }
    };

    initialize();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsLiveCalibrationOpen(false);
      setLiveCalibrationPanelOffset((prev) => (prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 }));
      setLiveCalibrationPanelSize((prev) => (prev.width === 360 && prev.height === 440 ? prev : { width: 360, height: 440 }));
      setLiveTargetIntensities((prev) => (Object.keys(prev || {}).length ? {} : prev));
      setIsDraggingOpacity(false);
      return;
    }
    setLiveVirtualTryOnSettings((prev) => (
      areLiveCalibrationSettingsEqual(prev, effectiveVirtualTryOnSettings)
        ? prev
        : effectiveVirtualTryOnSettings
    ));
  }, [isOpen, effectiveVirtualTryOnSettings]);

  useEffect(() => {
    liveCalibrationPanelSizeRef.current = liveCalibrationPanelSize;
  }, [liveCalibrationPanelSize]);

  useEffect(() => {
    liveCalibrationPanelOffsetRef.current = liveCalibrationPanelOffset;
  }, [liveCalibrationPanelOffset]);

  const stopCamera = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause?.();
      videoRef.current.srcObject = null;
    }
    lastVideoTimeRef.current = -1;
    smoothedLandmarksRef.current = null;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setImageLoaded(false);
      setCameraPermissionError('');
      setSourceMode('photo');
      setHasAcceptedConsent(false);
      setIsConsentChecked(false);
    }
  }, [isOpen, stopCamera]);

  const consentText = useMemo(() => (
    mergedDefaultVirtualTryOnSettings?.consentText
    || defaultVirtualTryOnSettings.consentText
  ), [defaultVirtualTryOnSettings.consentText, mergedDefaultVirtualTryOnSettings]);

  const consentReferenceImage = useMemo(() => (
    mergedDefaultVirtualTryOnSettings?.consentReferenceImage || ''
  ), [mergedDefaultVirtualTryOnSettings]);

  const resolvedColor = useMemo(() => {
    const mapped = normalizeHex(activeShade?.colorHex || activeShade?.color_hex);
    return mapped || DEFAULT_COLORS[activeTarget] || '#b93b62';
  }, [activeTarget, activeShade]);

  useEffect(() => {
    const cache = shadeTextureCacheRef.current;
    const texturePaths = [...new Set(
      appliedProducts
        .map((entry) => getShadeTexturePath(entry.shade))
        .filter(Boolean)
    )];

    texturePaths.forEach((path) => {
      const resolvedPath = resolveImageUrl(path);
      if (!resolvedPath || cache.has(resolvedPath)) return;

      const image = new window.Image();
      image.decoding = 'async';
      cache.set(resolvedPath, { status: 'loading', image: null });

      image.onload = () => {
        cache.set(resolvedPath, { status: 'loaded', image });
        setShadeTextureCacheVersion((current) => current + 1);
      };

      image.onerror = () => {
        cache.set(resolvedPath, { status: 'error', image: null });
        setShadeTextureCacheVersion((current) => current + 1);
      };

      image.src = resolvedPath;
    });
  }, [appliedProducts, resolveImageUrl]);

  const ensureLandmarkerMode = useCallback(async (mode) => {
    if (!faceLandmarkerRef.current) return false;
    if (landmarkerModeRef.current === mode) return true;
    await faceLandmarkerRef.current.setOptions({ runningMode: mode });
    landmarkerModeRef.current = mode;
    return true;
  }, []);

  const activeEffects = useMemo(() => {
    return [...appliedProducts].reverse().map(entry => {
      const targets = getActiveTargets(entry.product);
      const target = targets.length ? targets[0] : 'lips';
      const colorHex = entry.shade?.colorHex || entry.shade?.color_hex;
      const color = normalizeHex(colorHex) || DEFAULT_COLORS[target] || '#b93b62';
      const texturePath = getShadeTexturePath(entry.shade);
      const resolvedTexturePath = texturePath ? resolveImageUrl(texturePath) : '';
      const textureCacheEntry = resolvedTexturePath ? shadeTextureCacheRef.current.get(resolvedTexturePath) : null;
      return {
        target,
        color,
        intensity: liveTargetIntensities[target] ?? 100,
        hasTextureSource: Boolean(resolvedTexturePath),
        texturePath,
        textureImage: textureCacheEntry?.status === 'loaded' ? textureCacheEntry.image : null,
        texturePreprocessEnabled: !!(entry.shade?.texturePreprocessEnabled ?? entry.shade?.texture_preprocess_enabled),
        textureRemoveLightingEnabled: !!(entry.shade?.textureRemoveLightingEnabled ?? entry.shade?.texture_remove_lighting_enabled ?? entry.shade?.texturePreprocessEnabled ?? entry.shade?.texture_preprocess_enabled),
        textureUniformBrightnessEnabled: !!(entry.shade?.textureUniformBrightnessEnabled ?? entry.shade?.texture_uniform_brightness_enabled ?? entry.shade?.texturePreprocessEnabled ?? entry.shade?.texture_preprocess_enabled),
        textureOpacity: Math.max(0, Math.min(100, Number(entry.shade?.textureOpacity ?? entry.shade?.texture_opacity) || 100)),
        opacity: Math.max(0, Math.min(100, Number(entry.shade?.textureOpacity ?? entry.shade?.texture_opacity) || 100))
      };
    });
  }, [appliedProducts, liveTargetIntensities, resolveImageUrl, shadeTextureCacheVersion]);

  const currentAppliedOpacity = useMemo(() => {
    const rawOpacity = activeAppliedEntry?.shade?.textureOpacity
      ?? activeAppliedEntry?.shade?.texture_opacity
      ?? activeShade?.textureOpacity
      ?? activeShade?.texture_opacity
      ?? 100;
    return Math.max(0, Math.min(100, Number(rawOpacity) || 100));
  }, [activeAppliedEntry, activeShade]);

  const visibleLiveCalibrationTargets = useMemo(() => {
    const targetIds = [...new Set(activeEffects.map((effect) => effect.target))];
    return targetIds.length ? targetIds : activeTargets;
  }, [activeEffects, activeTargets]);

  const liveCalibrationSections = useMemo(() => {
    const orderedIds = normalizeLiveCalibrationOrder(liveVirtualTryOnSettings?.calibrationSectionOrder);
    return orderedIds
      .map((sectionId) => LIVE_CALIBRATION_SECTIONS.find((section) => section.id === sectionId))
      .filter((section) => section && visibleLiveCalibrationTargets.includes(section.id));
  }, [liveVirtualTryOnSettings?.calibrationSectionOrder, visibleLiveCalibrationTargets]);

  useEffect(() => {
    if (!visibleLiveCalibrationTargets.length) return;
    setLiveTargetIntensities((prev) => {
      const next = {};
      visibleLiveCalibrationTargets.forEach((target) => {
        next[target] = prev?.[target] ?? 100;
      });
      const changed = visibleLiveCalibrationTargets.some((target) => next[target] !== prev?.[target])
        || Object.keys(prev || {}).length !== Object.keys(next).length;
      return changed ? next : prev;
    });
  }, [visibleLiveCalibrationTargets]);

  const drawBaseFrame = useCallback((source, width, height) => {
    if (!baseCanvasRef.current) return;
    const canvas = baseCanvasRef.current;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
  }, []);

  const renderEffectFrame = useCallback(async (source, rawLandmarks, width, height, smoothingFactor, renderMode = 'video') => {
    if (!effectCanvasRef.current || !rawLandmarks?.length) return null;
    const landmarks = smoothLandmarks(rawLandmarks, smoothedLandmarksRef.current, smoothingFactor);
    smoothedLandmarksRef.current = landmarks;
    rendererRef.current.renderFrame({
      outputCanvas: effectCanvasRef.current,
      source,
      landmarks,
      width,
      height,
      effects: activeEffects,
      intensity: 100,
      finish,
      virtualTryOnSettings: liveVirtualTryOnSettings,
      renderMode
    });
    return landmarks;
  }, [activeEffects, finish, liveVirtualTryOnSettings]);

  useEffect(() => {
    const renderPreview = async () => {
      if (
        sourceMode !== 'photo' ||
        !imageLoaded ||
        !imageRef.current ||
        !faceLandmarkerRef.current ||
        photoRenderInFlightRef.current
      ) {
        return;
      }
      photoRenderInFlightRef.current = true;
      const hasCachedPhotoLandmarks = (
        photoAnalysisCacheRef.current.imageUrl === imageUrl &&
        photoAnalysisCacheRef.current.rawLandmarks?.length
      );
      try {
        if (!hasCachedPhotoLandmarks) {
          setIsRendering(true);
        }
        setError('');
        const image = imageRef.current;
        const width = image.naturalWidth || image.width;
        const height = image.naturalHeight || image.height;
        drawBaseFrame(image, width, height);
        let rawLandmarks = null;
        if (hasCachedPhotoLandmarks) {
          rawLandmarks = photoAnalysisCacheRef.current.rawLandmarks;
        } else {
          await ensureLandmarkerMode(IMAGE_MODE);
          const result = await withSuppressedMediapipeInfo(() => faceLandmarkerRef.current.detect(image));
          rawLandmarks = result?.faceLandmarks?.[0] || null;
          photoAnalysisCacheRef.current = {
            imageUrl,
            rawLandmarks,
            width,
            height
          };
        }
        const landmarks = await renderEffectFrame(image, rawLandmarks, width, height, 0.72, 'photo');
        if (!landmarks) setError('Nao foi possivel identificar um rosto nitido na foto enviada.');
      } catch (err) {
        console.error('Erro ao renderizar simulacao:', err);
        setError('Falha ao aplicar a simulacao na foto.');
      } finally {
        photoRenderInFlightRef.current = false;
        if (!hasCachedPhotoLandmarks) {
          setIsRendering(false);
        }
      }
    };

    renderPreview();
  }, [drawBaseFrame, ensureLandmarkerMode, imageLoaded, imageUrl, renderEffectFrame, sourceMode]);

  const startCamera = useCallback(async () => {
    if (!isOpen) return;
    const isLiveCameraSupported = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
    const isSecureForCamera = typeof window !== 'undefined' && (window.isSecureContext || ['localhost', '127.0.0.1'].includes(window.location.hostname));

    if (!isLiveCameraSupported || !isSecureForCamera) {
      setCameraPermissionError('Camera ao vivo no celular exige HTTPS. Abrindo a camera para capturar uma foto.');
      setError('');
      setSourceMode('photo');
      cameraCaptureInputRef.current?.click();
      return;
    }

    try {
      setCameraPermissionError('');
      setError('');
      setIsCameraLoading(true);
      setSourceMode('camera');
      if (imageUrl?.startsWith('blob:')) URL.revokeObjectURL(imageUrl);
      setImageUrl('');
      setImageLoaded(false);
      stopCamera();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1440 } },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      console.error('Erro ao iniciar camera:', err);
      const mediaErrorName = String(err?.name || '');
      if (mediaErrorName === 'NotAllowedError' || mediaErrorName === 'PermissionDeniedError') {
        setCameraPermissionError('Permissao da camera negada. No celular, permita a camera no navegador e prefira abrir o site em HTTPS.');
      } else if (mediaErrorName === 'NotFoundError' || mediaErrorName === 'DevicesNotFoundError') {
        setCameraPermissionError('Nenhuma camera foi encontrada neste dispositivo.');
      } else {
        setCameraPermissionError('Nao foi possivel acessar a camera. No celular, use HTTPS ou capture uma foto pelo botao da camera.');
      }
      setSourceMode('photo');
    } finally {
      setIsCameraLoading(false);
    }
  }, [imageUrl, isOpen, stopCamera]);

  const loadImageFile = useCallback((file) => {
    if (!file) return;
    if (imageUrl?.startsWith('blob:')) URL.revokeObjectURL(imageUrl);
    stopCamera();
    setSourceMode('photo');
    setError('');
    setCameraPermissionError('');
    smoothedLandmarksRef.current = null;
    photoAnalysisCacheRef.current = { imageUrl: '', rawLandmarks: null, width: 0, height: 0 };
    setImageLoaded(false);
    setImageUrl(URL.createObjectURL(file));
  }, [imageUrl, stopCamera]);

  useEffect(() => {
    if (!isOpen || sourceMode !== 'camera' || !videoRef.current || !faceLandmarkerRef.current) return undefined;
    let cancelled = false;

    const loop = async () => {
      if (cancelled || !videoRef.current || !faceLandmarkerRef.current) return;
      const video = videoRef.current;
      if (video.readyState < 2) {
        animationFrameRef.current = requestAnimationFrame(loop);
        return;
      }

      try {
        await ensureLandmarkerMode(VIDEO_MODE);
        const nowInMs = performance.now();
        const mediaTime = video.currentTime;
        if (mediaTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = mediaTime;
          const width = video.videoWidth || 1080;
          const height = video.videoHeight || 1440;
          drawBaseFrame(video, width, height);
          const result = await withSuppressedMediapipeInfo(() => faceLandmarkerRef.current.detectForVideo(video, nowInMs));
          const rawLandmarks = result?.faceLandmarks?.[0];

          if (rawLandmarks) {
            setError('');
            await renderEffectFrame(video, rawLandmarks, width, height, 0.82, 'video');
          } else {
            setError('Nenhum rosto foi encontrado no quadro atual da câmera.');
          }
        }
      } catch (err) {
        console.error('Erro no loop da camera:', err);
        setError('Falha ao processar a camera em tempo real.');
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    loop();
    return () => {
      cancelled = true;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [drawBaseFrame, ensureLandmarkerMode, isOpen, renderEffectFrame, sourceMode]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (imageUrl?.startsWith('blob:')) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl, stopCamera]);

  const handleCompareDrag = useCallback((clientX) => {
    if (!compareContainerRef.current) return;
    const rect = compareContainerRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setComparePosition(Math.min(96, Math.max(4, pct)));
  }, []);

  const updateClipPath = useCallback(() => {
    if (!clipWrapperRef.current) return;
    if (!isCompareEnabled) {
      clipWrapperRef.current.style.clipPath = 'none';
      return;
    }
    if (!scrollContainerRef.current) return;
    
    const container = scrollContainerRef.current;
    const { scrollLeft, scrollWidth, clientWidth } = container;
    
    if (scrollWidth === 0) return;
    
    const sliderPixelPos = clientWidth * (comparePosition / 100);
    const clipPct = ((scrollLeft + sliderPixelPos) / scrollWidth) * 100;
    
    clipWrapperRef.current.style.clipPath = `inset(0 0 0 ${clipPct}%)`;
  }, [comparePosition, isCompareEnabled]);

  const applyZoom = useCallback((nextZoom, anchorPoint = null) => {
    const clampedZoom = Math.min(Math.max(1, nextZoom), 3);
    const container = scrollContainerRef.current;

    if (!container) {
      zoomLevelRef.current = clampedZoom;
      setZoomLevel(clampedZoom);
      return;
    }

    const oldZoom = zoomLevelRef.current;
    if (clampedZoom === oldZoom) return;

    const { scrollLeft, scrollTop, clientWidth, clientHeight } = container;
    const anchorX = anchorPoint?.x ?? clientWidth / 2;
    const anchorY = anchorPoint?.y ?? clientHeight / 2;
    const zoomRatio = clampedZoom / oldZoom;

    // Atualiza o tamanho interno antes do próximo paint para manter o scroll coerente.
    const innerDiv = container.firstElementChild;
    if (innerDiv) {
      innerDiv.style.width = `${clampedZoom * 100}%`;
      innerDiv.style.height = `${clampedZoom * 100}%`;
    }

    zoomLevelRef.current = clampedZoom;
    setZoomLevel(clampedZoom);

    requestAnimationFrame(() => {
      const currentContainer = scrollContainerRef.current;
      if (!currentContainer) return;

      if (clampedZoom === 1) {
        currentContainer.scrollLeft = 0;
        currentContainer.scrollTop = 0;
        return;
      }

      const nextScrollLeft = ((scrollLeft + anchorX) * zoomRatio) - anchorX;
      const nextScrollTop = ((scrollTop + anchorY) * zoomRatio) - anchorY;
      const maxScrollLeft = Math.max(0, currentContainer.scrollWidth - currentContainer.clientWidth);
      const maxScrollTop = Math.max(0, currentContainer.scrollHeight - currentContainer.clientHeight);

      currentContainer.scrollLeft = Math.min(Math.max(0, nextScrollLeft), maxScrollLeft);
      currentContainer.scrollTop = Math.min(Math.max(0, nextScrollTop), maxScrollTop);
    });
  }, []);

  useEffect(() => {
    updateClipPath();
    
    // Força atualizações após a renderização inicial e durante animações de entrada
    const timeout1 = setTimeout(updateClipPath, 50);
    const timeout2 = setTimeout(updateClipPath, 200);
    const timeout3 = setTimeout(updateClipPath, 500);
    
    let observer;
    if (scrollContainerRef.current) {
      observer = new ResizeObserver(() => {
        updateClipPath();
      });
      observer.observe(scrollContainerRef.current);
      if (scrollContainerRef.current.firstElementChild) {
        observer.observe(scrollContainerRef.current.firstElementChild);
      }
    }
    
    return () => {
      clearTimeout(timeout1);
      clearTimeout(timeout2);
      clearTimeout(timeout3);
      if (observer) observer.disconnect();
    };
  }, [updateClipPath, zoomLevel, imageLoaded, isCompareEnabled, isRendering]);

  const handleOpacityDrag = useCallback((clientY) => {
    if (!opacitySliderRef.current || !activeProduct?.id) return;
    const rect = opacitySliderRef.current.getBoundingClientRect();
    const pct = Math.min(100, Math.max(0, Math.round(((rect.bottom - clientY) / rect.height) * 100)));
    setAppliedProducts((prev) => prev.map((entry) => (
      String(entry.productId) === String(activeProduct.id)
        ? {
          ...entry,
          shade: {
            ...(entry.shade || {}),
            textureOpacity: pct,
            texture_opacity: pct
          }
        }
        : entry
    )));
  }, [activeProduct?.id]);

  const clampDesktopSidebarWidth = useCallback((value) => {
    const container = desktopSplitContainerRef.current;
    if (!container) return Math.max(320, Math.round(value));

    const containerRect = container.getBoundingClientRect();
    const dividerWidth = 16;
    const minCanvasWidth = 120;
    const minSidebarWidth = 320;
    const maxSidebarWidth = Math.max(minSidebarWidth, containerRect.width - minCanvasWidth - dividerWidth);

    return Math.min(maxSidebarWidth, Math.max(minSidebarWidth, Math.round(value)));
  }, []);

  const handleDesktopSplitDrag = useCallback((clientX) => {
    const nextWidth = desktopSplitDragRef.current.startWidth - (clientX - desktopSplitDragRef.current.startX);
    setDesktopSidebarWidth(clampDesktopSidebarWidth(nextWidth));
  }, [clampDesktopSidebarWidth]);

  const startDesktopSplitDrag = useCallback((clientX) => {
    desktopSplitDragRef.current = {
      startX: clientX,
      startWidth: desktopSidebarWidth
    };
    hasUserAdjustedDesktopSplitRef.current = true;
    setIsDraggingDesktopSplit(true);
  }, [desktopSidebarWidth]);

  const clampMobileControlsHeight = useCallback((value) => {
    const container = desktopSplitContainerRef.current;
    if (!container) return Math.min(68, Math.max(18, Math.round(value)));

    const containerRect = container.getBoundingClientRect();
    const minPreviewHeight = 220;
    const minControlsHeight = 150;
    const dividerHeight = 40;
    const maxControlsPercent = ((containerRect.height - minPreviewHeight - dividerHeight) / Math.max(containerRect.height, 1)) * 100;
    const minControlsPercent = (minControlsHeight / Math.max(containerRect.height, 1)) * 100;

    return Math.min(
      Math.max(Math.round(maxControlsPercent), 18),
      Math.max(Math.round(minControlsPercent), Math.min(68, Math.max(18, Math.round(value))))
    );
  }, []);

  const handleMobileSplitDrag = useCallback((clientY) => {
    const container = desktopSplitContainerRef.current;
    if (!container) return;

    const deltaY = clientY - mobileSplitDragRef.current.startY;
    const containerHeight = Math.max(container.getBoundingClientRect().height, 1);
    const maxControlsPercent = clampMobileControlsHeight(100);
    const nextHeight = mobileSplitDragRef.current.startHeight - ((deltaY / containerHeight) * 100);

    const fullscreenThresholdPercent = Math.max(8, Math.round((90 / containerHeight) * 100));
    if (nextHeight <= fullscreenThresholdPercent) {
      setMobileControlsHeight(clampMobileControlsHeight(nextHeight));
      setIsDraggingMobileSplit(false);
      setIsCanvasHidden(false);
      setIsCanvasFullscreen(true);
      return;
    }

    const hideCanvasThresholdPercent = maxControlsPercent + Math.max(8, Math.round((70 / containerHeight) * 100));
    if (nextHeight >= hideCanvasThresholdPercent) {
      const clampedHeight = clampMobileControlsHeight(nextHeight);
      lastVisibleMobileControlsHeightRef.current = clampedHeight;
      setMobileControlsHeight(clampedHeight);
      setIsDraggingMobileSplit(false);
      setIsCanvasFullscreen(false);
      setIsCanvasHidden(true);
      return;
    }

    const clampedHeight = clampMobileControlsHeight(nextHeight);
    lastVisibleMobileControlsHeightRef.current = clampedHeight;
    setMobileControlsHeight(clampedHeight);
  }, [clampMobileControlsHeight]);

  const startMobileSplitDrag = useCallback((clientY) => {
    mobileSplitDragRef.current = {
      startY: clientY,
      startHeight: mobileControlsHeight
    };
    setIsCanvasFullscreen(false);
    setIsCanvasHidden(false);
    setIsDraggingMobileSplit(true);
  }, [mobileControlsHeight]);

  const handleReplaceImage = useCallback(() => {
    if (imageUrl?.startsWith('blob:')) URL.revokeObjectURL(imageUrl);
    stopCamera();
    setError('');
    setCameraPermissionError('');
    setSourceMode('photo');
    smoothedLandmarksRef.current = null;
    setImageLoaded(false);
    setImageUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  }, [imageUrl, stopCamera]);

  const updateLiveVirtualTryOnSetting = useCallback((key, value) => {
    setLiveVirtualTryOnSettings((prev) => ({
      ...defaultVirtualTryOnSettings,
      ...(prev || {}),
      [key]: value
    }));
  }, [defaultVirtualTryOnSettings]);

  const renderLiveCalibrationSlider = useCallback((slider) => {
    const currentValue = liveVirtualTryOnSettings?.[slider.key] ?? slider.defaultValue;
    return (
      <div key={slider.key} className={slider.className || ''}>
        <label className="block mb-1 text-[12px] font-semibold text-white/95">
          {slider.label}
        </label>
        <input
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={currentValue}
          onChange={(event) => updateLiveVirtualTryOnSetting(slider.key, Number(event.target.value))}
          className="w-full accent-[#d61a77]"
        />
        <div className="mt-1 flex justify-between gap-2 text-[10px] text-white/65">
          <span>{slider.leftLabel}</span>
          <span>{currentValue}</span>
          <span>{slider.rightLabel}</span>
        </div>
      </div>
    );
  }, [liveVirtualTryOnSettings, updateLiveVirtualTryOnSetting]);

  const handleLiveCalibrationPanelDrag = useCallback((clientX, clientY) => {
    const panel = liveCalibrationPanelRef.current;
    const container = compareContainerRef.current;
    if (!panel || !container) return;

    const deltaX = clientX - liveCalibrationDragRef.current.startX;
    const deltaY = clientY - liveCalibrationDragRef.current.startY;
    if (deltaX === 0 && deltaY === 0) return;

    const panelRect = panel.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const clampedDeltaX = Math.min(Math.max(deltaX, containerRect.left - panelRect.left), containerRect.right - panelRect.right);
    const clampedDeltaY = Math.min(Math.max(deltaY, containerRect.top - panelRect.top), containerRect.bottom - panelRect.bottom);

    setLiveCalibrationPanelOffset((prev) => ({
      x: prev.x + clampedDeltaX,
      y: prev.y + clampedDeltaY
    }));

    liveCalibrationDragRef.current.startX = clientX;
    liveCalibrationDragRef.current.startY = clientY;
  }, []);

  const startLiveCalibrationDrag = useCallback((clientX, clientY) => {
    liveCalibrationDragRef.current.startX = clientX;
    liveCalibrationDragRef.current.startY = clientY;
    setIsDraggingLiveCalibration(true);
  }, []);

  const handleLiveCalibrationPanelResize = useCallback((clientX, clientY) => {
    const container = compareContainerRef.current;
    if (!container) return;
    const direction = liveCalibrationResizeDirectionRef.current;
    if (!direction) return;

    const deltaX = clientX - liveCalibrationResizeRef.current.startX;
    const deltaY = clientY - liveCalibrationResizeRef.current.startY;
    if (deltaX === 0 && deltaY === 0) return;

    const containerRect = container.getBoundingClientRect();
    const minWidth = 280;
    const minHeight = 220;
    const maxWidth = Math.max(280, Math.min(560, containerRect.width - 24));
    const maxHeight = Math.max(220, Math.min(containerRect.height - 24, window.innerHeight * 0.72));

    let nextWidth = liveCalibrationPanelSizeRef.current.width;
    let nextHeight = liveCalibrationPanelSizeRef.current.height;
    let nextOffsetX = liveCalibrationPanelOffsetRef.current.x;
    let nextOffsetY = liveCalibrationPanelOffsetRef.current.y;

    if (direction.includes('right')) {
      nextWidth = Math.min(Math.max(nextWidth + deltaX, minWidth), maxWidth);
    }
    if (direction.includes('left')) {
      const desiredWidth = nextWidth - deltaX;
      const clampedWidth = Math.min(Math.max(desiredWidth, minWidth), maxWidth);
      const appliedDeltaX = nextWidth - clampedWidth;
      nextWidth = clampedWidth;
      nextOffsetX += appliedDeltaX;
    }
    if (direction.includes('bottom')) {
      nextHeight = Math.min(Math.max(nextHeight + deltaY, minHeight), maxHeight);
    }
    if (direction.includes('top')) {
      const desiredHeight = nextHeight - deltaY;
      const clampedHeight = Math.min(Math.max(desiredHeight, minHeight), maxHeight);
      const appliedDeltaY = nextHeight - clampedHeight;
      nextHeight = clampedHeight;
      nextOffsetY += appliedDeltaY;
    }

    liveCalibrationPanelSizeRef.current = { width: nextWidth, height: nextHeight };
    liveCalibrationPanelOffsetRef.current = { x: nextOffsetX, y: nextOffsetY };
    setLiveCalibrationPanelSize(liveCalibrationPanelSizeRef.current);
    setLiveCalibrationPanelOffset(liveCalibrationPanelOffsetRef.current);

    liveCalibrationResizeRef.current.startX = clientX;
    liveCalibrationResizeRef.current.startY = clientY;
  }, []);

  const startLiveCalibrationResize = useCallback((direction, clientX, clientY) => {
    liveCalibrationResizeDirectionRef.current = direction;
    liveCalibrationResizeRef.current.startX = clientX;
    liveCalibrationResizeRef.current.startY = clientY;
    setIsResizingLiveCalibration(true);
  }, []);

  const startHorizontalDrag = useCallback((containerRef, event) => {
    if (event.button !== 0) return;
    const container = containerRef.current;
    if (!container) return;
    dragScrollStateRef.current = {
      container,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: container.scrollLeft,
      moved: false,
      inputType: 'mouse',
      touchAxis: null
    };
    container.style.cursor = 'grabbing';
    event.preventDefault();
  }, []);

  const startHorizontalTouchDrag = useCallback((containerRef, event) => {
    const touch = event.touches?.[0];
    const container = containerRef.current;
    if (!touch || !container) return;

    dragScrollStateRef.current = {
      container,
      startX: touch.clientX,
      startY: touch.clientY,
      scrollLeft: container.scrollLeft,
      moved: false,
      inputType: 'touch',
      touchAxis: null
    };
  }, []);

  const handleHorizontalClickCapture = useCallback((event) => {
    if (Date.now() > suppressClickAfterDragUntilRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickAfterDragUntilRef.current = 0;
  }, []);

  const buildHorizontalDragProps = useCallback((containerRef) => ({
    onMouseDown: (event) => startHorizontalDrag(containerRef, event),
    onTouchStart: (event) => startHorizontalTouchDrag(containerRef, event),
    onTouchMove: (event) => {
      const touch = event.touches?.[0];
      const state = dragScrollStateRef.current;
      if (!touch || state.inputType !== 'touch' || !state.container) return;

      const deltaX = touch.clientX - state.startX;
      const deltaY = touch.clientY - state.startY;

      if (!state.touchAxis) {
        if (Math.abs(deltaX) < 6 && Math.abs(deltaY) < 6) return;
        state.touchAxis = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical';
      }

      if (state.touchAxis !== 'horizontal') return;

      if (Math.abs(deltaX) > 4) state.moved = true;
      state.container.scrollLeft = state.scrollLeft - deltaX;
      event.preventDefault();
    },
    onTouchEnd: () => {
      const state = dragScrollStateRef.current;
      if (state.inputType !== 'touch' || !state.container) return;
      if (state.moved) suppressClickAfterDragUntilRef.current = Date.now() + 220;
      dragScrollStateRef.current = {
        container: null,
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        moved: false,
        inputType: null,
        touchAxis: null
      };
    },
    onTouchCancel: () => {
      dragScrollStateRef.current = {
        container: null,
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        moved: false,
        inputType: null,
        touchAxis: null
      };
    },
    onClickCapture: handleHorizontalClickCapture,
    onDragStart: (event) => event.preventDefault()
  }), [handleHorizontalClickCapture, startHorizontalDrag, startHorizontalTouchDrag]);
  const updateHorizontalRailUi = useCallback((railKey, container) => {
    if (!container) return;
    const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
    const nextState = {
      canScroll: maxScrollLeft > 2,
      canScrollLeft: container.scrollLeft > 2,
      canScrollRight: container.scrollLeft < (maxScrollLeft - 2)
    };
    setHorizontalRailUi((prev) => {
      const currentState = prev[railKey];
      if (
        currentState?.canScroll === nextState.canScroll
        && currentState?.canScrollLeft === nextState.canScrollLeft
        && currentState?.canScrollRight === nextState.canScrollRight
      ) {
        return prev;
      }
      return { ...prev, [railKey]: nextState };
    });
  }, []);
  const scrollHorizontalRail = useCallback((containerRef, direction) => {
    const container = containerRef.current;
    if (!container) return;
    const amount = Math.max(120, Math.round(container.clientWidth * 0.72)) * direction;
    container.scrollBy({ left: amount, behavior: 'smooth' });
  }, []);
  const renderHorizontalRail = useCallback((railKey, containerRef, railClassName, children, wrapperClassName = '') => {
    const railUi = horizontalRailUi[railKey] || { canScroll: false, canScrollLeft: false, canScrollRight: false };
    const railInsetClass = `${railUi.canScrollLeft ? 'pl-10' : ''} ${railUi.canScrollRight ? 'pr-10' : ''}`.trim();
    const railNavButtonClassName = 'absolute top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9a1be] bg-white/95 text-[#a51b64] shadow-md backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:border-theme-primary/40 hover:bg-white hover:text-theme-primary hover:shadow-lg hover:shadow-theme-primary/25 active:scale-95 touch-manipulation sm:h-8 sm:w-8';
    return (
      <div className={`relative ${wrapperClassName}`}>
        {railUi.canScrollLeft ? (
          <button
            type="button"
            onClick={() => scrollHorizontalRail(containerRef, -1)}
            className={`${railNavButtonClassName} left-1`}
            aria-label="Rolar para a esquerda"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
        <div
          ref={containerRef}
          className={`virtual-try-on-scroll-rail ${railInsetClass} ${railClassName}`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', touchAction: 'pan-y' }}
          {...buildHorizontalDragProps(containerRef)}
        >
          {children}
        </div>
        {railUi.canScrollRight ? (
          <button
            type="button"
            onClick={() => scrollHorizontalRail(containerRef, 1)}
            className={`${railNavButtonClassName} right-1`}
            aria-label="Rolar para a direita"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    );
  }, [buildHorizontalDragProps, horizontalRailUi, scrollHorizontalRail]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const rails = [
      ['categories', categoriesScrollRef],
      ['products', productsScrollRef],
      ['shades', shadesScrollRef],
      ['appliedProducts', appliedProductsScrollRef]
    ];
    const cleanups = [];

    rails.forEach(([railKey, containerRef]) => {
      const container = containerRef.current;
      if (!container) return;

      const syncRailUi = () => updateHorizontalRailUi(railKey, container);
      syncRailUi();
      const animationFrameId = window.requestAnimationFrame(syncRailUi);
      const delayedSyncId = window.setTimeout(syncRailUi, 180);

      container.addEventListener('scroll', syncRailUi, { passive: true });
      const resizeObserver = typeof window.ResizeObserver !== 'undefined'
        ? new window.ResizeObserver(syncRailUi)
        : null;
      resizeObserver?.observe(container);
      window.addEventListener('resize', syncRailUi);

      const railImages = Array.from(container.querySelectorAll('img'));
      railImages.forEach((image) => {
        if (image.complete) return;
        image.addEventListener('load', syncRailUi);
        image.addEventListener('error', syncRailUi);
      });

      cleanups.push(() => {
        window.cancelAnimationFrame(animationFrameId);
        window.clearTimeout(delayedSyncId);
        container.removeEventListener('scroll', syncRailUi);
        resizeObserver?.disconnect();
        window.removeEventListener('resize', syncRailUi);
        railImages.forEach((image) => {
          image.removeEventListener('load', syncRailUi);
          image.removeEventListener('error', syncRailUi);
        });
      });
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [
    appliedProducts,
    availableShades,
    categories,
    categoryProducts,
    isCanvasFullscreen,
    isCanvasHidden,
    isMobileViewport,
    isOpen,
    updateHorizontalRailUi
  ]);

  useEffect(() => {
    if (!isDraggingCompare) return undefined;

    const handleMouseMove = (event) => handleCompareDrag(event.clientX);
    const handleTouchMove = (event) => handleCompareDrag(event.touches[0].clientX);
    const stopDrag = () => setIsDraggingCompare(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', stopDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopDrag);
    };
  }, [handleCompareDrag, isDraggingCompare]);

  useEffect(() => {
    if (!isDraggingOpacity) return undefined;

    const handleMouseMove = (event) => handleOpacityDrag(event.clientY);
    const handleTouchMove = (event) => {
      if (event.touches[0]) handleOpacityDrag(event.touches[0].clientY);
    };
    const stopDrag = () => setIsDraggingOpacity(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', stopDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopDrag);
    };
  }, [handleOpacityDrag, isDraggingOpacity]);

  useEffect(() => {
    if (!isDraggingDesktopSplit) return undefined;

    const handleMouseMove = (event) => handleDesktopSplitDrag(event.clientX);
    const handleTouchMove = (event) => {
      if (event.touches[0]) handleDesktopSplitDrag(event.touches[0].clientX);
    };
    const stopDrag = () => setIsDraggingDesktopSplit(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', stopDrag);

    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopDrag);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [handleDesktopSplitDrag, isDraggingDesktopSplit]);

  useEffect(() => {
    if (!isDraggingMobileSplit) return undefined;

    const handleMouseMove = (event) => handleMobileSplitDrag(event.clientY);
    const handleTouchMove = (event) => {
      if (event.touches[0]) handleMobileSplitDrag(event.touches[0].clientY);
    };
    const stopDrag = () => setIsDraggingMobileSplit(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', stopDrag);

    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopDrag);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [handleMobileSplitDrag, isDraggingMobileSplit]);

  useEffect(() => {
    if (!isCanvasFullscreen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsCanvasFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isCanvasFullscreen]);

  useEffect(() => {
    if (!isDraggingLiveCalibration) return undefined;

    const handleMouseMove = (event) => handleLiveCalibrationPanelDrag(event.clientX, event.clientY);
    const handleTouchMove = (event) => {
      if (event.touches[0]) {
        handleLiveCalibrationPanelDrag(event.touches[0].clientX, event.touches[0].clientY);
      }
    };
    const stopDrag = () => setIsDraggingLiveCalibration(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', stopDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopDrag);
    };
  }, [handleLiveCalibrationPanelDrag, isDraggingLiveCalibration]);

  useEffect(() => {
    if (!isResizingLiveCalibration) return undefined;

    const handleMouseMove = (event) => handleLiveCalibrationPanelResize(event.clientX, event.clientY);
    const handleTouchMove = (event) => {
      if (event.touches[0]) {
        handleLiveCalibrationPanelResize(event.touches[0].clientX, event.touches[0].clientY);
      }
    };
    const stopResize = () => {
      liveCalibrationResizeDirectionRef.current = null;
      setIsResizingLiveCalibration(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopResize);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', stopResize);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopResize);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', stopResize);
    };
  }, [handleLiveCalibrationPanelResize, isResizingLiveCalibration]);

  useEffect(() => {
    const handleMouseMove = (event) => {
      const state = dragScrollStateRef.current;
      if (!state.container) return;
      const deltaX = event.clientX - state.startX;
      if (Math.abs(deltaX) > 4) state.moved = true;
      state.container.scrollLeft = state.scrollLeft - deltaX;
    };

    const stopHorizontalDrag = () => {
      const state = dragScrollStateRef.current;
      if (!state.container) return;
      if (state.moved) suppressClickAfterDragUntilRef.current = Date.now() + 220;
      state.container.style.cursor = 'grab';
      dragScrollStateRef.current = {
        container: null,
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        moved: false,
        inputType: null,
        touchAxis: null
      };
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopHorizontalDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopHorizontalDrag);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      hasInitializedDesktopSplitRef.current = false;
      hasUserAdjustedDesktopSplitRef.current = false;
      setDesktopSidebarWidth(550);
      return;
    }

    const syncSidebarWidth = () => {
      const container = desktopSplitContainerRef.current;
      if (!container) {
        setDesktopSidebarWidth((current) => clampDesktopSidebarWidth(current));
        return;
      }

      if (!hasUserAdjustedDesktopSplitRef.current) {
        const dividerWidth = 16;
        const centeredWidth = (container.getBoundingClientRect().width - dividerWidth) / 2;
        hasInitializedDesktopSplitRef.current = true;
        setDesktopSidebarWidth(clampDesktopSidebarWidth(centeredWidth));
        return;
      }

      setDesktopSidebarWidth((current) => clampDesktopSidebarWidth(current));
    };

    syncSidebarWidth();
    const rafId = window.requestAnimationFrame(syncSidebarWidth);
    let resizeObserver;
    if (typeof window.ResizeObserver !== 'undefined' && desktopSplitContainerRef.current) {
      resizeObserver = new window.ResizeObserver(syncSidebarWidth);
      resizeObserver.observe(desktopSplitContainerRef.current);
    }
    window.addEventListener('resize', syncSidebarWidth);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncSidebarWidth);
    };
  }, [clampDesktopSidebarWidth, isOpen]);

  const opacityKnobOffset = 4 + ((currentAppliedOpacity / 100) * 98);
  const getAppliedShadeIdForProduct = useCallback((productId) => {
    const appliedEntry = appliedProducts.find((entry) => String(entry.productId) === String(productId));
    return appliedEntry?.shade?.id ?? null;
  }, [appliedProducts]);

  const scrollPaletteSectionIntoView = useCallback((behavior = 'smooth') => {
    const container = controlsPanelScrollRef.current;
    const paletteNode = paletteSectionRef.current;
    if (!container || !paletteNode) return;

    const containerRect = container.getBoundingClientRect();
    const paletteRect = paletteNode.getBoundingClientRect();
    const currentScrollTop = container.scrollTop;
    const topPadding = 12;
    const targetScrollTop = currentScrollTop + (paletteRect.top - containerRect.top) - topPadding;

    container.scrollTo({
      top: Math.max(0, targetScrollTop),
      behavior
    });
  }, []);

  const selectCatalogProduct = useCallback(async (catalogItem, options = {}) => {
    const { applyToTryOn = true, loadProductDetails = true } = options;
    if (!catalogItem?.id) return;
    if (String(catalogItem.id) === String(activeProduct?.id)) return;
    pendingPaletteScrollProductRef.current = String(catalogItem.id);
    const preservedShadeId = getAppliedShadeIdForProduct(catalogItem.id);
    const shouldSkipInitialAppliedSync = !applyToTryOn || preservedShadeId !== null;

    if (String(catalogItem.id) === String(baseCatalogProduct.id)) {
      skipNextAppliedProductSyncRef.current = shouldSkipInitialAppliedSync;
      if (preservedShadeId !== null) {
        setSelectedShadeId(preservedShadeId);
      }
      setActiveProduct(baseCatalogProduct);
      return;
    }

    try {
      skipNextAppliedProductSyncRef.current = shouldSkipInitialAppliedSync;
      if (preservedShadeId !== null) {
        setSelectedShadeId(preservedShadeId);
      }
      const nextCatalogProduct = buildCatalogProduct(catalogItem);
      setActiveProduct(nextCatalogProduct);
      if (!loadProductDetails) {
        return;
      }
      setIsLoadingProduct(true);
      const response = await axios.get(`/api/products/${catalogItem.id}`);
      const nextProduct = buildCatalogProduct(response.data);
      skipNextAppliedProductSyncRef.current = shouldSkipInitialAppliedSync;
      setActiveProduct(nextProduct);
      if (preservedShadeId !== null) {
        const resolvedShade = (nextProduct.tryOnShades || getProductTryOnShades(nextProduct))
          .find((shade) => String(shade.id) === String(preservedShadeId));
        if (resolvedShade) {
          setSelectedShadeId(resolvedShade.id);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar produto do provador:', err);
      setError('Nao foi possivel carregar o produto selecionado.');
    } finally {
      setIsLoadingProduct(false);
    }
  }, [activeProduct?.id, baseCatalogProduct, getAppliedShadeIdForProduct]);

  useEffect(() => {
    if (!isOpen) {
      hasAutoScrolledPaletteOnOpenRef.current = false;
      pendingPaletteScrollProductRef.current = null;
      return undefined;
    }
    if (hasAutoScrolledPaletteOnOpenRef.current) return undefined;
    if (!activeProductHasPalette || isLoadingProduct) return undefined;
    if (typeof window === 'undefined') {
      hasAutoScrolledPaletteOnOpenRef.current = true;
      return undefined;
    }

    let timeoutId = null;
    const frameId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(() => {
        scrollPaletteSectionIntoView('smooth');
        hasAutoScrolledPaletteOnOpenRef.current = true;
      }, 320);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [activeProductHasPalette, isLoadingProduct, isOpen, scrollPaletteSectionIntoView]);

  useEffect(() => {
    const pendingProductId = pendingPaletteScrollProductRef.current;
    if (!pendingProductId) return undefined;
    if (String(activeProduct?.id || '') !== String(pendingProductId)) return undefined;
    if (!activeProductHasPalette || isLoadingProduct) return undefined;
    if (typeof window === 'undefined') {
      pendingPaletteScrollProductRef.current = null;
      return undefined;
    }

    let timeoutId = null;
    const frameId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(() => {
        scrollPaletteSectionIntoView('smooth');
        pendingPaletteScrollProductRef.current = null;
      }, 260);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [activeProduct?.id, activeProductHasPalette, isLoadingProduct, scrollPaletteSectionIntoView]);

  useEffect(() => {
    if (!categoryProducts.length) return;

    const activeProductIsInSelectedCategory = categoryProducts.some(
      (item) => String(item.id) === String(activeProduct?.id)
    );

    if (activeProductIsInSelectedCategory) return;
    selectCatalogProduct(categoryProducts[0], { applyToTryOn: false, loadProductDetails: false });
  }, [activeProduct?.id, categoryProducts, selectCatalogProduct]);

  const removeAppliedProduct = (productId) => {
    setAppliedProducts((prev) => prev.filter((entry) => String(entry.productId) !== String(productId)));
  };

  const handleBuy = () => {
    if (!hasAppliedProducts) {
      return;
    }
    if (!hasBuyableAppliedProducts) {
      toast({
        title: 'Sem estoque',
        description: unavailableShadesLabel
          ? `As seguintes cores estao indisponiveis no momento: ${unavailableShadesLabel}.`
          : 'A cor selecionada esta indisponivel no momento.',
        variant: 'destructive'
      });
      return;
    }
    if (typeof onBuyProduct === 'function') {
      availableBuyEntries.forEach((entry) => {
        if (entry.product) {
          onBuyProduct(entry.product, entry.shade, 1);
        }
      });
      if (unavailableBuyEntries.length > 0) {
        toast({
          title: 'Compra parcial realizada',
          description: `${unavailableShadesLabel} sem estoque. Apenas os itens disponiveis foram adicionados ao carrinho.`,
          variant: 'default'
        });
      }
      return;
    }
    onClose();
  };

  const handleBuyWithFeedback = useCallback(() => {
    if (!hasAppliedProducts) {
      return;
    }
    if (!hasBuyableAppliedProducts) {
      toast({
        title: 'Sem estoque',
        description: unavailableShadesLabel
          ? `As seguintes cores estao indisponiveis no momento: ${unavailableShadesLabel}.`
          : 'A cor selecionada esta indisponivel no momento.',
        variant: 'destructive'
      });
      return;
    }
    const targetNode = buyButtonIconRef.current || buyButtonRef.current;
    const targetRect = targetNode?.getBoundingClientRect?.();
    const buyEntries = availableBuyEntries;

    setIsBuyButtonFeedbackActive(false);

    if (buyActionTimeoutRef.current) {
      window.clearTimeout(buyActionTimeoutRef.current);
    }
    if (buyFeedbackStartTimeoutRef.current) {
      window.clearTimeout(buyFeedbackStartTimeoutRef.current);
    }
    if (buyFeedbackTimeoutRef.current) {
      window.clearTimeout(buyFeedbackTimeoutRef.current);
    }

    if (targetRect) {
      const nextFlyingProducts = buyEntries
        .map((entry, index) => {
          const sourceNode = productPreviewRefs.current.get(String(entry.productId || ''));
          const sourceRect = sourceNode?.getBoundingClientRect?.();
          const imagePath = entry.image || entry.product?.image || entry.product?.images?.[0] || '';
          if (!imagePath || !sourceRect) return null;
          return {
            id: `${Date.now()}-${entry.productId || index}`,
            src: resolveImageUrl(imagePath),
            from: {
              x: sourceRect.left,
              y: sourceRect.top,
              width: sourceRect.width,
              height: sourceRect.height
            },
            to: {
              x: targetRect.left + (targetRect.width / 2) - 16,
              y: targetRect.top + (targetRect.height / 2) - 16,
              width: 32,
              height: 32
            },
            arcOffsetX: (index - ((buyEntries.length - 1) / 2)) * buyEffectArcSpread,
            arcLift: buyEffectArcLiftBase + (index % 3) * buyEffectArcLiftStep
          };
        })
        .filter(Boolean);
      setFlyingBuyProducts(nextFlyingProducts);
    } else {
      setFlyingBuyProducts([]);
    }

    buyFeedbackStartTimeoutRef.current = window.setTimeout(() => {
      setBuyButtonFxKey((prev) => prev + 1);
      setIsBuyButtonFeedbackActive(true);
      setFlyingBuyProducts([]);
    }, targetRect ? Math.max(buyEffectFlightDurationMs - buyEffectFeedbackLeadMs, 0) : 0);

    buyActionTimeoutRef.current = window.setTimeout(() => {
      handleBuy();
    }, buyEffectActionDelayMs);
  }, [
    activeProduct,
    availableBuyEntries,
    buyEffectActionDelayMs,
    buyEffectArcLiftBase,
    buyEffectArcLiftStep,
    buyEffectArcSpread,
    buyEffectFeedbackLeadMs,
    buyEffectFlightDurationMs,
    handleBuy,
    hasAppliedProducts,
    hasBuyableAppliedProducts,
    resolveImageUrl,
    toast,
    unavailableShadesLabel
  ]);

  useEffect(() => {
    if (!isBuyButtonFeedbackActive) return undefined;
    buyFeedbackTimeoutRef.current = window.setTimeout(() => {
      setIsBuyButtonFeedbackActive(false);
    }, buyEffectButtonFeedbackDurationMs);
    return () => {
      if (buyFeedbackTimeoutRef.current) {
        window.clearTimeout(buyFeedbackTimeoutRef.current);
      }
    };
  }, [buyButtonFxKey, buyEffectButtonFeedbackDurationMs, flyingBuyProducts, isBuyButtonFeedbackActive]);

  useEffect(() => () => {
    if (buyActionTimeoutRef.current) {
      window.clearTimeout(buyActionTimeoutRef.current);
    }
    if (buyFeedbackStartTimeoutRef.current) {
      window.clearTimeout(buyFeedbackStartTimeoutRef.current);
    }
    if (buyFeedbackTimeoutRef.current) {
      window.clearTimeout(buyFeedbackTimeoutRef.current);
    }
  }, []);

  const buyButtonRingGradientId = `virtual-try-on-buy-button-ring-${buyButtonFxKey}`;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-white lg:bg-[#ececef] lg:p-0 overflow-hidden flex flex-col">
      <style>{`
        @keyframes virtual-try-on-product-glow-pulse {
          0%, 100% {
            border-color: ${hexToRgba(selectionBorderColor, 0.82)};
            box-shadow:
              inset 0 0 0 1px ${hexToRgba(selectionBorderColor, 0.18)},
              0 0 0 1px ${hexToRgba(selectionBorderColor, 0.2)},
              0 0 10px ${hexToRgba(selectionBorderColor, 0.12)};
          }
          50% {
            border-color: ${hexToRgba(selectionBorderColor, 1)};
            box-shadow:
              inset 0 0 0 1px ${hexToRgba(selectionBorderColor, 0.42)},
              0 0 0 2px ${hexToRgba(selectionBorderColor, 0.42)},
              0 0 14px ${hexToRgba(selectionBorderColor, 0.18)};
          }
        }

        @keyframes virtual-try-on-shade-glow-pulse {
          0%, 100% {
            border-color: ${hexToRgba(selectionBorderColor, 0.8)};
            box-shadow:
              inset 0 0 0 1px ${hexToRgba(selectionBorderColor, 0.16)},
              0 0 0 1px ${hexToRgba(selectionBorderColor, 0.16)},
              0 0 6px ${hexToRgba(selectionBorderColor, 0.08)};
          }
          50% {
            border-color: ${hexToRgba(selectionBorderColor, 1)};
            box-shadow:
              inset 0 0 0 1px ${hexToRgba(selectionBorderColor, 0.34)},
              0 0 0 2px ${hexToRgba(selectionBorderColor, 0.28)},
              0 0 8px ${hexToRgba(selectionBorderColor, 0.14)};
          }
        }

        @keyframes virtual-try-on-buy-button-gold-glow {
          0% {
            box-shadow:
              0 8px 18px rgba(18, 183, 106, 0.2),
              0 0 0 0 rgba(255, 214, 102, 0);
          }
          35% {
            box-shadow:
              0 5px 14px rgba(18, 183, 106, 0.18),
              0 0 0 5px rgba(255, 214, 102, 0.22);
          }
          100% {
            box-shadow:
              0 12px 24px rgba(18, 183, 106, 0.22),
              0 0 0 14px rgba(255, 214, 102, 0);
          }
        }

        .virtual-try-on-scroll-rail::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      `}</style>
      <AnimatePresence>
        {flyingBuyProducts.map((flyingProduct, index) => (
          <motion.div
            key={`flying-${flyingProduct.id ?? 'no-id'}-${index}`}
            className="pointer-events-none fixed z-[140] overflow-hidden"
            initial={{
              x: flyingProduct.from.x,
              y: flyingProduct.from.y,
              width: flyingProduct.from.width,
              height: flyingProduct.from.height,
              opacity: 0.98,
              scale: 1,
              rotate: 0
            }}
            animate={{
              x: [
                flyingProduct.from.x,
                flyingProduct.from.x + ((flyingProduct.to.x - flyingProduct.from.x) * 0.34) + flyingProduct.arcOffsetX,
                flyingProduct.from.x + ((flyingProduct.to.x - flyingProduct.from.x) * 0.76) + (flyingProduct.arcOffsetX * 0.3),
                flyingProduct.to.x
              ],
              y: [
                flyingProduct.from.y,
                Math.min(
                  flyingProduct.from.y - (flyingProduct.arcLift + 56),
                  flyingProduct.to.y - 96
                ),
                Math.min(
                  flyingProduct.from.y - Math.max(56, flyingProduct.arcLift * 0.62),
                  flyingProduct.to.y - 28
                ),
                flyingProduct.to.y
              ],
              width: [
                flyingProduct.from.width,
                Math.max(flyingProduct.from.width * buyEffectPeakSizeMultiplier, flyingProduct.from.width + 54),
                Math.max(86, flyingProduct.from.width * buyEffectMidSizeMultiplier),
                flyingProduct.to.width
              ],
              height: [
                flyingProduct.from.height,
                Math.max(flyingProduct.from.height * buyEffectPeakSizeMultiplier, flyingProduct.from.height + 54),
                Math.max(86, flyingProduct.from.height * buyEffectMidSizeMultiplier),
                flyingProduct.to.height
              ],
              opacity: [buyEffectStartOpacity, 1, buyEffectMidOpacity, buyEffectLateOpacity, buyEffectEndOpacity],
              scale: [1, buyEffectPeakScale, buyEffectMidScale, 0.64, buyEffectEndScale],
              rotate: [0, -8 + index, 2 + index, 8, 12]
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: buyEffectFlightDurationMs / 1000, ease: [0.2, 0.88, 0.2, 1] }}
          >
            <img
              src={flyingProduct.src}
              alt=""
              className="h-full w-full object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.2)]"
            />
          </motion.div>
        ))}
      </AnimatePresence>
      <div className="w-full h-full w-screen mx-auto relative flex flex-col lg:block">
        <button
          type="button"
          onClick={onClose}
          className={`${isCanvasFullscreen ? 'hidden' : 'flex'} absolute top-2 right-2 lg:top-4 lg:right-4 z-30 w-11 h-11 rounded-full bg-white lg:bg-[#b01362] text-gray-800 lg:text-white items-center justify-center shadow-lg`}
        >
          <X className="w-5 h-5" />
        </button>

        <div
          ref={desktopSplitContainerRef}
          className="flex-1 flex flex-col lg:flex-row items-stretch justify-center gap-0 lg:gap-0 lg:pt-4 lg:px-4 h-full overflow-hidden"
          style={{
            '--virtual-try-on-sidebar-width': `${desktopSidebarWidth}px`,
            '--virtual-try-on-mobile-controls-height': `${mobileControlsHeight}%`
          }}
        >
          {/* Camera/Image Area */}
          <div
            className={`${isCanvasHidden && isMobileViewport ? 'hidden' : ''} ${isCanvasFullscreen ? 'fixed inset-0 z-40 h-screen w-screen rounded-none' : 'w-full lg:flex-1 lg:min-w-0 shrink-0 lg:rounded-sm'} bg-black overflow-hidden relative`}
            style={isMobileViewport && !isCanvasFullscreen ? {
              height: `calc(100% - var(--virtual-try-on-mobile-controls-height) - 24px)`
            } : undefined}
          >
            {isCanvasFullscreen && (
              <div className="absolute top-4 right-4 z-30">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setIsCanvasFullscreen(false)}
                  className="h-10 w-10 rounded-full border border-white/20 bg-black/35 text-white/85 shadow-sm backdrop-blur-sm hover:bg-black/50 hover:text-white"
                  title="Sair da tela cheia"
                  aria-label="Sair da tela cheia"
                >
                  <Minimize2 className="h-4 w-4" />
                </Button>
              </div>
            )}
            <div ref={compareContainerRef} className="relative w-full h-full">
              {(sourceMode === 'photo' && !imageUrl) ? (
                !hasAcceptedConsent ? (
                  <div className="w-full h-full overflow-y-auto px-6 py-8 text-white">
                    <div className="mx-auto flex min-h-full w-full max-w-[920px] flex-col justify-center gap-6">
                      <div className="rounded-3xl border border-white/10 bg-black/35 p-5 backdrop-blur-sm">
                        <div className="flex flex-wrap items-start gap-6">
                          <div className="min-w-0 flex-[1_1_360px] space-y-5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
                                <Camera className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="text-xl font-bold">Antes de iniciar o provador</p>
                                <p className="text-sm text-white/70">Leia e confirme o consentimento para continuar.</p>
                              </div>
                            </div>

                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                              <p className="whitespace-pre-line text-left text-sm leading-6 text-white/90">
                                {consentText}
                              </p>
                            </div>

                            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:bg-white/10">
                              <input
                                type="checkbox"
                                checked={isConsentChecked}
                                onChange={(event) => setIsConsentChecked(event.target.checked)}
                                className="mt-1 h-5 w-5 rounded border-white/30 bg-transparent accent-[#d61a77]"
                              />
                              <span className="text-sm leading-6 text-white/90">
                                Li e concordo com a mensagem acima para usar o provador virtual.
                              </span>
                            </label>

                            <div className="flex flex-col gap-3 sm:max-w-[260px]">
                              <Button
                                type="button"
                                disabled={!isConsentChecked}
                                onClick={() => setHasAcceptedConsent(true)}
                                className="rounded-xl font-bold btn-primary disabled:opacity-50"
                              >
                                Experimentar
                              </Button>
                            </div>
                          </div>

                          <div className="w-full flex-[1_1_320px] space-y-3 max-w-full lg:max-w-[320px]">
                            <p className="text-center text-sm font-semibold text-white/90">Posição recomendada</p>
                            {consentReferenceImage ? (
                              <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/10">
                                <img
                                  src={resolveImageUrl(consentReferenceImage)}
                                  alt="Referencia de posicionamento para o provador virtual"
                                  className="h-[320px] w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex h-[320px] items-center justify-center rounded-3xl border border-dashed border-white/20 bg-white/5 p-6 text-center text-sm text-white/60">
                                Adicione no Admin uma foto de referencia para orientar a posicao do rosto.
                              </div>
                            )}
                            <p className="text-xs leading-5 text-white/65">
                              Mantenha o rosto de frente, com boa iluminação e sem objetos cobrindo olhos, lábios ou bochechas.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white px-8 text-center">
                    <Camera className="w-12 h-12 mb-4" />
                    <p className="text-xl font-bold mb-2">Envie sua foto ou use a camera</p>
                    <p className="text-sm text-white/70 mb-5">Rosto de frente, boa luz e sem obstrucoes trazem melhor resultado.</p>
                    <div className="flex flex-col gap-3 w-full max-w-[240px]">
                      <Button onClick={() => fileInputRef.current?.click()} className="rounded-xl font-bold btn-primary">
                        <Upload className="w-4 h-4 mr-2" />
                        Escolher foto
                      </Button>
                      <Button type="button" variant="outline" onClick={startCamera} className="rounded-xl border-white/20 bg-white/10 text-white hover:bg-white/15">
                        <Video className="w-4 h-4 mr-2" />
                        Usar camera
                      </Button>
                    </div>
                  </div>
                )
              ) : (
                <>
                  <video ref={videoRef} className="hidden" playsInline muted />
                  <img ref={imageRef} src={imageUrl} alt="Foto para provador virtual" className="hidden" onLoad={() => setImageLoaded(true)} />
                  
                  <div 
                    ref={scrollContainerRef}
                    className={`absolute inset-0 overflow-auto overscroll-none touch-pan-x touch-pan-y ${zoomLevel > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    onWheel={(e) => {
                      if (!e.shiftKey) return;

                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const intensity = e.deltaMode === 1
                        ? 0.24
                        : Math.min(0.32, Math.max(0.12, Math.abs(e.deltaY) * 0.01));
                      const delta = e.deltaY > 0 ? -intensity : intensity;

                      applyZoom(zoomLevelRef.current + delta, {
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top
                      });
                    }}
                    onMouseDown={(e) => {
                      if (zoomLevel > 1 && !isDraggingCompare) {
                        e.preventDefault();
                        panStartRef.current = { 
                          x: e.clientX, 
                          y: e.clientY, 
                          scrollLeft: scrollContainerRef.current?.scrollLeft || 0, 
                          scrollTop: scrollContainerRef.current?.scrollTop || 0 
                        };
                        setIsDraggingPan(true);
                      }
                    }}
                    onTouchStart={(e) => {
                      if (zoomLevel > 1 && !isDraggingCompare && e.touches[0]) {
                        panStartRef.current = { 
                          x: e.touches[0].clientX, 
                          y: e.touches[0].clientY,
                          scrollLeft: scrollContainerRef.current?.scrollLeft || 0, 
                          scrollTop: scrollContainerRef.current?.scrollTop || 0 
                        };
                        setIsDraggingPan(true);
                      }
                    }}
                    onScroll={updateClipPath}
                  >
                    <div 
                      className="relative origin-center flex items-center justify-center"
                      style={{ 
                        width: `${zoomLevel * 100}%`, 
                        height: `${zoomLevel * 100}%`,
                        minWidth: '100%',
                        minHeight: '100%'
                      }}
                    >
                      <canvas ref={baseCanvasRef} className="absolute inset-0 w-full h-full object-contain" />
                      <div
                        ref={clipWrapperRef}
                        className="absolute inset-0 overflow-hidden"
                      >
                        <canvas ref={effectCanvasRef} className="absolute inset-0 w-full h-full object-contain" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="absolute top-4 left-4 z-10 flex items-center gap-3 bg-black/40 backdrop-blur-md rounded-full px-4 py-2 shadow-sm border border-white/20">
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-white text-[11px] font-bold uppercase tracking-wider">Zoom</span>
                      <span className="text-white/70 text-[9px] tracking-wide mt-[1px]">Shift+Scroll</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.05"
                      value={zoomLevel}
                      onChange={(e) => {
                        applyZoom(parseFloat(e.target.value));
                      }}
                      className="w-24 accent-[#d61a77]"
                    />
                  </div>
                  
                  {isCompareEnabled && (
                    <div className="absolute inset-y-0 z-10" style={{ left: `${comparePosition}%` }}>
                      <div className="absolute top-0 bottom-0 w-[2px] bg-white -translate-x-1/2" />
                      <button
                        type="button"
                        onMouseDown={() => setIsDraggingCompare(true)}
                        onTouchStart={() => setIsDraggingCompare(true)}
                        className="absolute left-1/2 bottom-[2rem] lg:bottom-[11rem] -translate-x-1/2 w-8 h-8 rounded-full bg-white border border-gray-300 shadow-md flex items-center justify-center"
                      >
                        <span className="text-gray-500 font-bold text-sm">{'<>'}</span>
                      </button>
                    </div>
                  )}
                  {isLiveCalibrationOpen && liveCalibrationSections.length > 0 && (
                    <div
                      ref={liveCalibrationPanelRef}
                      className="absolute right-4 bottom-[9.75rem] lg:bottom-[10.5rem] z-20 overflow-y-auto overflow-x-hidden rounded-2xl border border-white/15 bg-black/75 shadow-2xl backdrop-blur-md"
                      style={{
                        width: `${liveCalibrationPanelSize.width}px`,
                        maxWidth: '92vw',
                        height: `${liveCalibrationPanelSize.height}px`,
                        maxHeight: '72vh',
                        transform: `translate(${liveCalibrationPanelOffset.x}px, ${liveCalibrationPanelOffset.y}px)`
                      }}
                    >
                      {[
                        { direction: 'top', className: 'absolute left-3 right-3 top-0 h-2 -translate-y-1/2 cursor-ns-resize' },
                        { direction: 'bottom', className: 'absolute left-3 right-3 bottom-0 h-2 translate-y-1/2 cursor-ns-resize' },
                        { direction: 'left', className: 'absolute top-3 bottom-3 left-0 w-2 -translate-x-1/2 cursor-ew-resize' },
                        { direction: 'right', className: 'absolute top-3 bottom-3 right-0 w-2 translate-x-1/2 cursor-ew-resize' },
                        { direction: 'top-left', className: 'absolute left-0 top-0 h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize' },
                        { direction: 'top-right', className: 'absolute right-0 top-0 h-4 w-4 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize' },
                        { direction: 'bottom-left', className: 'absolute bottom-0 left-0 h-4 w-4 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize' },
                        { direction: 'bottom-right', className: 'absolute bottom-0 right-0 h-4 w-4 translate-x-1/2 translate-y-1/2 cursor-nwse-resize' }
                      ].map((handle) => (
                        <div
                          key={handle.direction}
                          className={handle.className}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            startLiveCalibrationResize(handle.direction, event.clientX, event.clientY);
                          }}
                          onTouchStart={(event) => {
                            if (!event.touches[0]) return;
                            event.stopPropagation();
                            startLiveCalibrationResize(handle.direction, event.touches[0].clientX, event.touches[0].clientY);
                          }}
                        />
                      ))}

                      <div
                        className={`sticky top-0 z-10 flex items-center justify-between gap-3 rounded-t-2xl bg-inherit px-3 py-2.5 backdrop-blur-md ${isDraggingLiveCalibration ? 'cursor-grabbing' : 'cursor-grab'}`}
                        onMouseDown={(event) => {
                          event.preventDefault();
                          startLiveCalibrationDrag(event.clientX, event.clientY);
                        }}
                        onTouchStart={(event) => {
                          if (!event.touches[0]) return;
                          startLiveCalibrationDrag(event.touches[0].clientX, event.touches[0].clientY);
                        }}
                      >
                        <h4 className="text-sm font-bold text-white">Ajustes</h4>
                        <button
                          type="button"
                          onClick={() => setIsLiveCalibrationOpen(false)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/90"
                          aria-label="Fechar ajustes"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-3 px-3 pb-3">
                        {liveCalibrationSections.map((section) => (
                          <div key={section.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                            <div className="mb-3">
                              <div className="mb-2 flex items-center justify-between gap-3">
                                <h5 className="text-sm font-bold text-white">{section.title}</h5>
                                <span className="text-[11px] font-bold text-white/75">
                                  {liveTargetIntensities[section.id] ?? 100}%
                                </span>
                              </div>
                              <label className="mb-1 block text-[12px] font-semibold text-white/95">
                                Intensidade do Grupo
                              </label>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                step="1"
                                value={liveTargetIntensities[section.id] ?? 100}
                                onChange={(event) => {
                                  const value = Number(event.target.value);
                                  setLiveTargetIntensities((prev) => ({ ...prev, [section.id]: value }));
                                }}
                                className="w-full accent-[#d61a77]"
                              />
                              <div className="mt-1 flex justify-between gap-2 text-[10px] text-white/65">
                                <span>Mais fraca</span>
                                <span>{liveTargetIntensities[section.id] ?? 100}</span>
                                <span>Mais forte</span>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {section.sliders.map(renderLiveCalibrationSlider)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="absolute right-4 bottom-8 lg:bottom-4 flex flex-col gap-3 z-10">
                    {!isCanvasFullscreen && (
                      <button
                        type="button"
                        onClick={() => setIsCanvasFullscreen(true)}
                        className="w-10 h-10 rounded-full shadow flex items-center justify-center transition-colors bg-white text-gray-700"
                        title="Ver canvas em tela cheia"
                        aria-label="Ver canvas em tela cheia"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      ref={liveCalibrationToggleButtonRef}
                      type="button"
                      onClick={() => setIsLiveCalibrationOpen((prev) => !prev)}
                      disabled={liveCalibrationSections.length === 0}
                      className={`w-10 h-10 rounded-full shadow flex items-center justify-center transition-colors ${
                        isLiveCalibrationOpen ? 'bg-white text-gray-700' : 'bg-[#d61a77] text-white'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                      title="Abrir ajustes em tempo real"
                      aria-label="Abrir ajustes em tempo real"
                    >
                      <SlidersHorizontal className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCompareEnabled(prev => !prev)}
                      className={`w-10 h-10 rounded-full shadow flex items-center justify-center transition-colors ${
                        isCompareEnabled ? 'bg-white text-gray-700' : 'bg-[#d61a77] text-white'
                      }`}
                      title={isCompareEnabled ? 'Desativar divisória' : 'Habilitar divisória'}
                    >
                      <SplitSquareHorizontal className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleReplaceImage}
                      className="w-10 h-10 rounded-full bg-white text-gray-700 shadow flex items-center justify-center"
                      title="Trocar imagem atual"
                      aria-label="Trocar imagem atual"
                    >
                      <RefreshCcw className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {(isModelLoading || isRendering || isCameraLoading || isLoadingProduct) && (
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center z-20">
                  <div className="flex items-center gap-3 text-white font-bold text-sm">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {isLoadingProduct ? 'Carregando produto...' : isCameraLoading ? 'Iniciando camera...' : 'Aplicando simulacao...'}
                  </div>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                loadImageFile(file);
              }}
            />

            <input
              ref={cameraCaptureInputRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                loadImageFile(file);
              }}
            />
          </div>

          {!isCanvasFullscreen && !isCanvasHidden && (
            <div
              className={`flex lg:hidden relative h-6 shrink-0 items-center justify-center ${isDraggingMobileSplit ? 'cursor-ns-resize' : 'cursor-ns-resize'}`}
              onMouseDown={(event) => {
                event.preventDefault();
                startMobileSplitDrag(event.clientY);
              }}
              onTouchStart={(event) => {
                if (!event.touches[0]) return;
                startMobileSplitDrag(event.touches[0].clientY);
              }}
              aria-hidden="true"
            >
              <div className="absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-gray-300" />
              <div className="relative z-10 flex h-3 w-16 items-center justify-center rounded-full border border-gray-300 bg-white shadow-sm">
                <div className="h-[3px] w-8 rounded-full bg-gray-400" />
              </div>
            </div>
          )}

          {!isCanvasFullscreen && (
            <div
              className={`hidden lg:flex relative w-4 shrink-0 items-center justify-center ${isDraggingDesktopSplit ? 'cursor-ew-resize' : 'cursor-ew-resize'}`}
              onMouseDown={(event) => {
                event.preventDefault();
                startDesktopSplitDrag(event.clientX);
              }}
              onTouchStart={(event) => {
                if (!event.touches[0]) return;
                startDesktopSplitDrag(event.touches[0].clientX);
              }}
              aria-hidden="true"
            >
              <div className="absolute inset-y-6 left-1/2 w-px -translate-x-1/2 bg-gray-300" />
              <div className="relative z-10 flex h-16 w-3 items-center justify-center rounded-full border border-gray-300 bg-white shadow-sm">
                <div className="h-8 w-[3px] rounded-full bg-gray-400" />
              </div>
            </div>
          )}

          {/* Controls Area */}
          {!isCanvasFullscreen && (
            <div
              className="w-full lg:w-[var(--virtual-try-on-sidebar-width)] lg:basis-[var(--virtual-try-on-sidebar-width)] lg:flex-none lg:h-full min-h-0 flex flex-col bg-[#ececef] lg:bg-transparent pt-4 lg:pt-0 shrink-0"
              style={isMobileViewport ? {
                height: isCanvasHidden ? '100%' : 'var(--virtual-try-on-mobile-controls-height)'
              } : undefined}
            >
            <div className="h-11 flex items-center gap-3 px-4 lg:px-0 text-gray-900 shrink-0">
              <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center">
                <ArrowLeft className="w-6 h-6" />
              </button>
              <span className="font-medium text-[18px]">Voltar</span>
            </div>

            {isCanvasHidden && isMobileViewport && (
              <div className="px-4 pb-3 lg:hidden">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCanvasHidden(false);
                    setMobileControlsHeight(clampMobileControlsHeight(lastVisibleMobileControlsHeightRef.current || 44));
                  }}
                  className="w-full rounded-xl border-[#d9a1be] bg-white text-[#a51b64] hover:bg-[#fff3f8]"
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Mostrar visualização
                </Button>
              </div>
            )}

            <div ref={controlsPanelScrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 lg:px-0 flex flex-col gap-4 lg:gap-6 pb-6 lg:pb-0 lg:pt-8">
              <section className="rounded-md border p-2.5 lg:w-full" style={{ borderColor: PINK, ...catalogSectionBackgroundStyle }}>
                <h4 className="text-[15px] font-bold text-black mb-3">Categorias</h4>
                {renderHorizontalRail(
                  'categories',
                  categoriesScrollRef,
                  'flex gap-3 overflow-x-auto pb-1 hide-scrollbar cursor-grab select-none',
                  <>
                  {categories.map((category) => {
                    const selected = category.key === selectedCategoryKey;
                    const categoryShape = normalizeCategoryShape(category.displayShape);
                    const categoryFitMode = normalizeCategoryImageFitMode(category.imageFitMode);
                    const { width: categoryDisplayWidth, height: categoryDisplayHeight } = getCategoryDisplayDimensions(category);
                    const categoryAsset = categoryShape === 'svg' && category.displaySvgPath
                      ? category.displaySvgPath
                      : category.image;
                    const wrapperShapeClass = categoryShape === 'round' ? 'rounded-full' : 'rounded-[24px]';
                    const assetClass = categoryShape === 'svg' && category.displaySvgPath
                      ? 'w-full h-full object-contain p-2'
                      : `w-full h-full ${categoryFitMode === 'cover' ? 'object-cover' : 'object-contain'}`;
                    return (
                      <button
                        key={category.key}
                        type="button"
                        onClick={() => setSelectedCategoryKey(category.key)}
                        className="shrink-0 flex flex-col items-center"
                        style={{ width: `${categoryDisplayWidth}px` }}
                      >
                        <div
                          className={`border-2 overflow-hidden bg-white flex items-center justify-center shrink-0 ${wrapperShapeClass} ${selected ? 'shadow-md' : ''}`}
                          style={{
                            width: `${categoryDisplayWidth}px`,
                            height: `${categoryDisplayHeight}px`,
                            borderColor: selected ? PINK : '#d58ab1'
                          }}
                        >
                          {categoryAsset ? (
                            <img src={resolveImageUrl(categoryAsset)} alt={category.label} className={assetClass} />
                          ) : (
                            <Sparkles className="w-6 h-6 text-[#a51b64]" />
                          )}
                        </div>
                        <span className="block mt-2 text-[13px] text-gray-700 w-full text-center leading-tight break-words whitespace-normal px-1">
                          {category.label}
                        </span>
                      </button>
                    );
                  })}
                  </>
                )}
              </section>

              <section className="rounded-md border p-2.5 lg:w-full" style={{ borderColor: PINK, ...catalogSectionBackgroundStyle }}>
                <h4 className="text-[15px] font-bold text-black mb-3">Produtos</h4>
                <div className="min-h-[172px]">
                  {renderHorizontalRail(
                    'products',
                    productsScrollRef,
                    'flex gap-3 overflow-x-auto pb-2 hide-scrollbar cursor-grab select-none',
                    <>
                    {categoryProducts.map((item, index) => {
                      const selected = String(item.id) === String(activeProduct?.id);
                      const itemImage = item.image || item.images?.[0] || '';
                      return (
                        <button
                          key={`category-product-${item.id ?? 'no-id'}-${index}`}
                          type="button"
                          onClick={() => selectCatalogProduct(item)}
                          className={`relative shrink-0 w-[148px] rounded-xl border-2 bg-white p-2 transition-shadow ${selected ? 'shadow-md' : ''}`}
                          style={{
                            borderColor: selected ? selectionBorderColor : '#d9a1be',
                            animation: selected ? 'virtual-try-on-product-glow-pulse 1.7s ease-in-out infinite' : 'none'
                          }}
                        >
                          <div className="h-[116px] rounded-md overflow-hidden bg-[#f8f2f5] flex items-center justify-center">
                            {itemImage ? (
                              <img src={resolveImageUrl(itemImage)} alt={item.name} className="w-[95%] h-[95%] object-contain" />
                            ) : (
                              <Sparkles className="w-6 h-6 text-[#a51b64]" />
                            )}
                          </div>
                          <span className="block mt-2 text-[13px] text-gray-800 text-center line-clamp-2">{item.name}</span>
                        </button>
                      );
                    })}
                    </>
                  )}
                </div>

                {activeProductHasPalette ? (
                  <div ref={paletteSectionRef} className="mt-2">
                    <TryOnPaletteCase
                      productKey={`${activeProduct?.id || 'product'}-${availableShadeIdsKey}`}
                      shades={availableShades}
                      activeShadeId={activeShade?.id}
                      onShadeSelect={handleShadeSelection}
                      resolveImageUrl={resolveImageUrl}
                      showShadeNames={activeProduct?.show_palette_color_names !== false}
                      previewRows={activePaletteRows}
                      previewColumns={activePaletteColumns}
                      lidLabel={paletteLidLabel}
                      lidTextSizeClass={paletteLidTextSizeClass}
                      lidTextSizeInline={paletteLidTextSizeInline}
                      lidTextFontFamily={paletteLidTextFontFamily}
                      lidTextColor={paletteLidTextColor}
                      lidTrimEnabled={paletteLidTrimEnabled}
                      lidTrimColor={paletteLidTrimColor}
                      lidTrimWidth={paletteLidTrimWidth}
                      colorsGap={activeProduct?.palette_colors_gap !== undefined ? activeProduct.palette_colors_gap : 20}
                      palettePadding={activeProduct?.palette_padding !== undefined ? activeProduct.palette_padding : 24}
                      visualStyle={activePaletteCaseStyle}
                      selectionBorderColor={selectionBorderColor}
                      registerShadeRef={(shade, index, node) => {
                        const shadeKey = String(shade?.id ?? shade?.name ?? index);
                        if (!shadeKey) return;
                        if (node) {
                          shadeOptionRefs.current.set(shadeKey, node);
                        } else {
                          shadeOptionRefs.current.delete(shadeKey);
                        }
                      }}
                    />
                  </div>
                ) : renderHorizontalRail(
                  'shades',
                  shadesScrollRef,
                  'flex items-start gap-3 overflow-x-auto pt-2 hide-scrollbar cursor-grab select-none',
                  <>
                  {availableShades.map((shade, index) => {
                    const selected = String(shade.id) === String(activeShade?.id);
                    const isOutOfStock = isShadeOutOfStock(shade, activeProduct);
                    return (
                      <div
                        key={`shade-${shade.id ?? 'no-id'}-${shade.name ?? 'no-name'}-${index}`}
                        ref={(node) => {
                          const shadeKey = String(shade.id ?? shade.name ?? index);
                          if (!shadeKey) return;
                          if (node) {
                            shadeOptionRefs.current.set(shadeKey, node);
                          } else {
                            shadeOptionRefs.current.delete(shadeKey);
                          }
                        }}
                        className="shrink-0 flex flex-col items-center"
                        style={{ width: `${shadeRailItemWidth}px` }}
                      >
                        {renderShadeSwatch(shade, { isSelected: selected })}
                        <span className={`mt-1 text-center text-[10px] leading-tight break-words ${selected ? 'font-semibold' : 'text-gray-700'}`} style={selected ? { color: selectionBorderColor } : undefined}>
                          {shade.name || 'Cor'}
                        </span>
                      </div>
                    );
                  })}
                  </>,
                  'mt-2'
                )}
              </section>

              <section className="min-h-[190px] flex flex-col lg:w-full">
                <div className="flex items-center justify-between mb-3 px-1">
                  <h4 className="text-[15px] font-bold text-black">Produtos aplicados</h4>
                  <Button
                    ref={buyButtonRef}
                    type="button"
                    onClick={handleBuyWithFeedback}
                    disabled={isBuyButtonDisabled}
                    className={`relative h-[40px] min-w-[126px] overflow-visible rounded-full border border-[#f0aacb] px-5 text-[14px] font-semibold transition-all duration-300 ${isBuyButtonDisabled ? 'cursor-not-allowed bg-gray-300 text-gray-600 hover:bg-gray-300' : 'bg-primary text-primary-foreground hover:scale-[1.02] hover:bg-primary/90 active:scale-[0.98]'} ${isBuyButtonFeedbackActive ? 'translate-y-[1px] scale-[0.985]' : ''}`}
                    style={{
                      animation: isBuyButtonFeedbackActive ? `virtual-try-on-buy-button-gold-glow ${Math.max(0.3, buyEffectRingDurationMs / 1000)}s cubic-bezier(0.22,1,0.36,1)` : 'none'
                    }}
                  >
                    <AnimatePresence>
                      {isBuyButtonFeedbackActive ? (
                        <>
                          <motion.svg
                            key={`buy-button-ring-${buyButtonFxKey}`}
                            className="pointer-events-none absolute inset-[-2px] h-[calc(100%+4px)] w-[calc(100%+4px)] overflow-visible"
                            viewBox="0 0 126 40"
                            preserveAspectRatio="none"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 1, 1, 0] }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: buyEffectRingDurationMs / 1000, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <defs>
                              <linearGradient id={buyButtonRingGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="rgba(255,229,145,0.08)" />
                                <stop offset="26%" stopColor="rgba(255,246,214,0.96)" />
                                <stop offset="55%" stopColor="rgba(255,212,92,1)" />
                                <stop offset="80%" stopColor="rgba(255,244,210,0.92)" />
                                <stop offset="100%" stopColor="rgba(255,229,145,0.08)" />
                              </linearGradient>
                            </defs>
                            <motion.rect
                              x="1.4"
                              y="1.4"
                              width="123.2"
                              height="37.2"
                              rx="18.6"
                              fill="none"
                              stroke={`url(#${buyButtonRingGradientId})`}
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              pathLength="1"
                              initial={{ strokeDasharray: '0.16 0.84', strokeDashoffset: 1.04, opacity: 0 }}
                              animate={{
                                strokeDasharray: ['0.16 0.84', '0.24 0.76', '0.18 0.82'],
                                strokeDashoffset: [1.04, 0.42, -0.06],
                                opacity: [0, 1, 1, 0]
                              }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: buyEffectRingDurationMs / 1000, ease: [0.22, 1, 0.36, 1] }}
                              style={{
                                filter: 'drop-shadow(0 0 4px rgba(255,221,120,0.9)) drop-shadow(0 0 10px rgba(255,205,90,0.42))'
                              }}
                            />
                          </motion.svg>
                          <motion.span
                            className="pointer-events-none absolute inset-0 rounded-full"
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: [0, 0.82, 0.35, 0], scale: [0.94, 1.01, 1.05, 1.08] }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: Math.max(0.3, buyEffectRingDurationMs / 1000), ease: [0.22, 1, 0.36, 1] }}
                            style={{
                              background: 'radial-gradient(circle at 50% 50%, rgba(255,231,171,0.34) 0%, rgba(255,210,96,0.22) 42%, rgba(255,210,96,0) 74%)',
                              filter: 'blur(2px)'
                            }}
                          />
                          <motion.span
                            className="pointer-events-none absolute inset-[1px] rounded-full"
                            initial={{ opacity: 0, x: '-32%' }}
                            animate={{ opacity: [0, 0.95, 0], x: ['-32%', '8%', '34%'] }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: Math.max(0.24, buyEffectRingDurationMs / 1000 * 0.82), ease: [0.22, 1, 0.36, 1] }}
                            style={{
                              background: 'linear-gradient(105deg, rgba(255,255,255,0) 24%, rgba(255,241,193,0.16) 40%, rgba(255,220,126,0.92) 50%, rgba(255,247,219,0.48) 58%, rgba(255,255,255,0) 72%)',
                              mixBlendMode: 'screen'
                            }}
                          />
                        </>
                      ) : null}
                    </AnimatePresence>
                    <span className="relative z-10 flex items-center gap-2">
                      <motion.span
                        ref={buyButtonIconRef}
                        animate={isBuyButtonFeedbackActive ? { y: [0, -4, 0], scale: [1, 1.14, 0.95, 1], rotate: [0, -7, 5, 0] } : { y: 0, scale: 1, rotate: 0 }}
                        transition={{ duration: Math.max(0.2, buyEffectRingDurationMs / 1000 * 0.62), ease: [0.22, 1, 0.36, 1] }}
                        className="flex shrink-0 items-center justify-center"
                      >
                        {renderBuyButtonIcon('h-4 w-4 shrink-0')}
                      </motion.span>
                      <span>{hasAppliedProducts ? (hasBuyableAppliedProducts ? 'Comprar' : 'Indisponível') : 'Comprar'}</span>
                    </span>
                  </Button>
                </div>
                {renderHorizontalRail(
                  'appliedProducts',
                  appliedProductsScrollRef,
                  'flex gap-2 overflow-x-auto hide-scrollbar cursor-grab select-none',
                  <>
                  {appliedProducts.map((entry) => {
                    const selected = String(entry.productId) === String(activeProduct?.id);
                    const isEntryOutOfStock = isShadeOutOfStock(entry.shade, entry.product);
                    const entryUsesPalette = Array.isArray(entry.product?.palette_colors) && entry.product.palette_colors.length > 0;
                    return (
                      <div
                        key={entryUsesPalette ? String(entry.productId) : `${entry.productId}-${entry.shade?.id || 'default'}`}
                        className={`relative shrink-0 w-[242px] rounded-[8px] border bg-[#f7f7f8] p-3 transition-shadow ${selected ? 'shadow-md' : ''}`}
                        style={{
                          borderColor: selected ? selectionBorderColor : '#d9a1be',
                          animation: selected ? 'virtual-try-on-product-glow-pulse 1.7s ease-in-out infinite' : 'none'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => removeAppliedProduct(entry.productId)}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full border border-gray-400 bg-white flex items-center justify-center text-gray-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAppliedProductSelection(entry)}
                          className="w-full min-h-[118px] text-left flex items-stretch gap-3"
                        >
                          <div className="w-[92px] self-stretch rounded-md bg-white border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                            {entry.image ? (
                              <img
                                ref={(node) => setAppliedProductPreviewRef(entry.productId, node)}
                                src={resolveImageUrl(entry.image)}
                                alt={entry.productName}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <Sparkles className="w-4 h-4 text-[#a51b64]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 pt-6">
                            <p className="text-[14px] font-medium text-gray-900 truncate">{entry.productName}</p>
                            {!entryUsesPalette ? (
                              <div className="flex items-center gap-2 mt-1 text-[12px] text-gray-700">
                                <span className="w-3 h-3 rounded-full border border-gray-300 inline-block" style={{ backgroundColor: normalizeHex(entry.shade?.colorHex || entry.shade?.color_hex) || '#8b5a3c' }} />
                                <span className="truncate">{entry.shade?.name || 'Padrao'}</span>
                              </div>
                            ) : null}
                            {isEntryOutOfStock ? (
                              <p className="mt-1 text-[11px] font-semibold text-red-600">Indisponível</p>
                            ) : null}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                  </>,
                  'mt-1'
                )}
              </section>
            </div>
            </div>
          )}
        </div>

        {(error || cameraPermissionError) && (
          <div className="absolute left-1/2 bottom-5 -translate-x-1/2 max-w-[760px] rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center gap-3 shadow">
            <Info className="w-4 h-4 shrink-0" />
            <span>{cameraPermissionError || error}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default VirtualTryOnModal;
