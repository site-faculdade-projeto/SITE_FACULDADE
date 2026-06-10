import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  Image as ImageIcon,
  Info,
  Loader2,
  RefreshCcw,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Upload,
  Video,
  X
} from 'lucide-react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Button } from '@/components/ui/button';
import { DEFAULT_COLORS, IMAGE_MODE, MODEL_PATH, TARGET_META, VIDEO_MODE, WASM_PATH } from '@/engine/virtualTryOn/constants';
import { detectGraphicsCapabilities, getActiveTargets, normalizeHex, smoothLandmarks } from '@/engine/virtualTryOn/detection';
import { FINISH_OPTIONS } from '@/engine/virtualTryOn/finishPresets';
import { LayeredMakeupRenderer } from '@/engine/virtualTryOn/renderer';
import { useData } from '@/context/DataContext';

const PINK = '#d61a77';

const LIVE_CALIBRATION_SECTIONS = [
  {
    id: 'lips',
    title: 'Lábios',
    sliders: [
      { key: 'lipsUpperCenterPull', label: 'Centro do Lábio Superior', min: -0.3, max: 0.3, step: 0.01, defaultValue: 0.1, leftLabel: 'Sobe', rightLabel: 'Desce' },
      { key: 'lipsUpperLateralPull', label: 'Laterais do Lábio Superior', min: -0.3, max: 0.3, step: 0.01, defaultValue: -0.06, leftLabel: 'Sobe', rightLabel: 'Desce' },
      { key: 'lipsUpperBottomEdgePull', label: 'Base do Lábio Superior', min: -0.3, max: 0.3, step: 0.01, defaultValue: 0.05, leftLabel: 'Sobe a base', rightLabel: 'Desce a base', className: 'sm:col-span-2' },
      { key: 'lipsLowerExpansion', label: 'Base do Lábio Inferior', min: -0.2, max: 0.2, step: 0.01, defaultValue: -0.07, leftLabel: 'Sobe', rightLabel: 'Desce' },
      { key: 'lipsSkinMaskPull', label: 'Limpeza da Pele ao Redor', min: -0.4, max: 0, step: 0.01, defaultValue: -0.15, leftLabel: 'Limpa mais', rightLabel: 'Limpa rente' }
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
      { key: 'eyeshadowInnerBrowGap', label: 'Limite Interno na Sobrancelha', min: 0.05, max: 0.45, step: 0.01, defaultValue: 0.18, leftLabel: 'Avança mais', rightLabel: 'Segura mais' },
      { key: 'eyeshadowInnerSoftness', label: 'Suavidade no Início do Olho', min: 0, max: 0.8, step: 0.01, defaultValue: 0.35, leftLabel: 'Mais intensa', rightLabel: 'Mais suave' },
      { key: 'eyeshadowOuterSoftness', label: 'Suavidade no Fim do Olho', min: 0, max: 0.8, step: 0.01, defaultValue: 0.3, leftLabel: 'Mais intensa', rightLabel: 'Mais suave' },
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

const getCategoryKey = (item) => String(item?.categoryName || item?.category || 'geral').trim();

const buildCatalogProduct = (item) => ({
  ...item,
  images: item?.images || (item?.image ? [item.image] : []),
  colors: item?.colors || [],
  categoryName: item?.categoryName || item?.category || 'Geral',
  virtualTryOnEnabled: item?.virtualTryOnEnabled !== false && item?.virtual_try_on_enabled !== false
});

const buildAppliedEntry = (item, shade) => ({
  productId: item.id,
  productName: item.name,
  categoryName: item.categoryName || item.category || 'Geral',
  image: item.images?.[0] || item.image || '',
  product: item,
  shade: shade || null
});

const matchesCategory = (productItem, categoryKey) => getCategoryKey(productItem) === categoryKey;
const getShadeTexturePath = (shade) => shade?.imagePath || shade?.image_path || '';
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

const VirtualTryOnModal = ({
  isOpen,
  onClose,
  product,
  selectedColor,
  resolveImageUrl,
  catalogProducts = [],
  onBuyProduct
}) => {
  const { settings } = useData();
  const [sourceMode, setSourceMode] = useState('photo');
  const [imageUrl, setImageUrl] = useState('');

  const defaultVirtualTryOnSettings = useMemo(() => ({
    lipsUpperLateralPull: -0.06,
    lipsUpperCenterPull: 0.10,
    lipsUpperBottomEdgePull: 0.05,
    lipsLowerExpansion: -0.07,
    lipsSkinMaskPull: -0.15,
    cheeksHorizontalOffset: 0,
    cheeksVerticalOffset: 0,
    cheeksRadiusScale: 1.15,
    eyeshadowLift: 0,
    eyeshadowWidthScale: 1,
    eyeshadowHeightScale: 1,
    eyeshadowInnerBrowGap: 0.18,
    eyeshadowInnerSoftness: 0.35,
    eyeshadowOuterSoftness: 0.3,
    eyeshadowCenterIntensity: 1,
    lashesThicknessScale: 1,
    lashesLift: 0,
    browsLift: 0,
    browsWidthScale: 1,
    browsThicknessScale: 1,
    faceScale: 1,
    faceVerticalOffset: 0,
    consentText: 'Ao iniciar o provador virtual, voce concorda com o uso da camera ou foto enviada para gerar a simulacao dos produtos. O resultado pode variar conforme iluminacao, qualidade da imagem e tom de pele.',
    consentReferenceImage: '',
    calibrationSectionOrder: DEFAULT_LIVE_CALIBRATION_ORDER
  }), []);

  const mergedDefaultVirtualTryOnSettings = useMemo(() => ({
    ...defaultVirtualTryOnSettings,
    ...(settings?.virtualTryOnSettings || {})
  }), [defaultVirtualTryOnSettings, settings?.virtualTryOnSettings]);

  const [isCompareEnabled, setIsCompareEnabled] = useState(true);
  const [isLiveCalibrationOpen, setIsLiveCalibrationOpen] = useState(false);
  const [isDraggingLiveCalibration, setIsDraggingLiveCalibration] = useState(false);
  const [isResizingLiveCalibration, setIsResizingLiveCalibration] = useState(false);
  const [liveCalibrationPanelOffset, setLiveCalibrationPanelOffset] = useState({ x: 0, y: 0 });
  const [liveCalibrationPanelSize, setLiveCalibrationPanelSize] = useState({ width: 360, height: 440 });
  const [intensity, setIntensity] = useState(100);
  const [finish, setFinish] = useState('natural');
  const [comparePosition, setComparePosition] = useState(54);
  const [isDraggingCompare, setIsDraggingCompare] = useState(false);
  const [isDraggingIntensity, setIsDraggingIntensity] = useState(false);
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
  const [liveVirtualTryOnSettings, setLiveVirtualTryOnSettings] = useState(mergedDefaultVirtualTryOnSettings);
  const [liveTargetIntensities, setLiveTargetIntensities] = useState({});
  const baseCanvasRef = useRef(null);
  const effectCanvasRef = useRef(null);
  const compareContainerRef = useRef(null);
  const liveCalibrationPanelRef = useRef(null);
  const liveCalibrationToggleButtonRef = useRef(null);
  const intensitySliderRef = useRef(null);
  const opacitySliderRef = useRef(null);
  const categoriesScrollRef = useRef(null);
  const productsScrollRef = useRef(null);
  const appliedProductsScrollRef = useRef(null);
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
  const dragScrollStateRef = useRef({ container: null, startX: 0, scrollLeft: 0, moved: false });
  const suppressClickAfterDragRef = useRef(false);
  const liveCalibrationDragRef = useRef({ startX: 0, startY: 0 });
  const liveCalibrationResizeRef = useRef({ startX: 0, startY: 0 });
  const liveCalibrationResizeDirectionRef = useRef(null);
  const liveCalibrationPanelSizeRef = useRef({ width: 360, height: 440 });
  const liveCalibrationPanelOffsetRef = useRef({ x: 0, y: 0 });
  const photoAnalysisCacheRef = useRef({ imageUrl: '', rawLandmarks: null, width: 0, height: 0 });
  const shadeTextureCacheRef = useRef(new Map());
  const capabilities = useMemo(() => detectGraphicsCapabilities(), []);
  const [shadeTextureCacheVersion, setShadeTextureCacheVersion] = useState(0);

  const mergedCatalog = useMemo(() => {
    const items = Array.isArray(catalogProducts) ? catalogProducts.map(buildCatalogProduct) : [];
    const existing = items.some((entry) => String(entry.id) === String(product.id));
    return existing ? items : [buildCatalogProduct(product), ...items];
  }, [catalogProducts, product]);

  const availableCatalog = useMemo(
    () => mergedCatalog.filter((item) => item.virtualTryOnEnabled !== false),
    [mergedCatalog]
  );

  const categories = useMemo(() => {
    const grouped = new Map();
    availableCatalog.forEach((item) => {
      const key = getCategoryKey(item);
      if (!grouped.has(key)) grouped.set(key, item);
    });
    return [...grouped.entries()].map(([key, sample]) => ({
      key,
      label: key,
      image: sample.image || sample.images?.[0] || '',
      sample
    }));
  }, [availableCatalog]);

  const categoryProducts = useMemo(
    () => availableCatalog.filter((item) => matchesCategory(item, selectedCategoryKey)),
    [availableCatalog, selectedCategoryKey]
  );

  const activeTargets = useMemo(() => getActiveTargets(activeProduct), [activeProduct]);
  const availableShades = useMemo(
    () => (activeProduct?.colors || []).filter((color) => color?.isActive !== false),
    [activeProduct]
  );

  const activeShade = useMemo(() => {
    return availableShades.find((shade) => String(shade.id) === String(selectedShadeId)) || availableShades[0] || selectedColor || null;
  }, [availableShades, selectedColor, selectedShadeId]);

  if (!rendererRef.current) {
    rendererRef.current = new LayeredMakeupRenderer();
  }

  useEffect(() => {
    if (!categories.some((item) => item.key === selectedCategoryKey) && categories[0]) {
      setSelectedCategoryKey(categories[0].key);
    }
  }, [categories, selectedCategoryKey]);

  useEffect(() => {
    setActiveProduct(buildCatalogProduct(product));
    setSelectedCategoryKey(getCategoryKey(product));
  }, [product]);

  useEffect(() => {
    setSelectedShadeId(selectedColor?.id || availableShades[0]?.id || null);
  }, [selectedColor, availableShades, activeProduct?.id]);

  useEffect(() => {
    if (activeTargets.length && !activeTargets.includes(activeTarget)) {
      setActiveTarget(activeTargets[0]);
    }
  }, [activeTargets, activeTarget]);

  useEffect(() => {
    if (!activeProduct?.id) return;
    setAppliedProducts((prev) => {
      const next = prev.filter((entry) => String(entry.productId) !== String(activeProduct.id));
      return [buildAppliedEntry(activeProduct, activeShade), ...next].slice(0, 8);
    });
  }, [activeProduct, activeShade]);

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
      areLiveCalibrationSettingsEqual(prev, mergedDefaultVirtualTryOnSettings)
        ? prev
        : mergedDefaultVirtualTryOnSettings
    ));
  }, [isOpen, mergedDefaultVirtualTryOnSettings]);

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
    const appliedEntry = appliedProducts.find((entry) => String(entry.productId) === String(activeProduct?.id));
    const rawOpacity = appliedEntry?.shade?.textureOpacity
      ?? appliedEntry?.shade?.texture_opacity
      ?? activeShade?.textureOpacity
      ?? activeShade?.texture_opacity
      ?? 100;
    return Math.max(0, Math.min(100, Number(rawOpacity) || 100));
  }, [activeProduct?.id, activeShade, appliedProducts]);

  const currentAppliedIntensity = useMemo(() => {
    const appliedEntry = appliedProducts.find((entry) => String(entry.productId) === String(activeProduct?.id));
    const rawIntensity = appliedEntry?.shade?.textureIntensity
      ?? appliedEntry?.shade?.texture_intensity
      ?? activeShade?.textureIntensity
      ?? activeShade?.texture_intensity
      ?? 100;
    return Math.max(0, Math.min(100, Number(rawIntensity) || 100));
  }, [activeProduct?.id, activeShade, appliedProducts]);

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

  useEffect(() => {
    setIntensity((prev) => (prev === currentAppliedIntensity ? prev : currentAppliedIntensity));
  }, [currentAppliedIntensity]);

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
      intensity,
      finish,
      virtualTryOnSettings: liveVirtualTryOnSettings,
      renderMode
    });
    return landmarks;
  }, [activeEffects, finish, intensity, liveVirtualTryOnSettings]);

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
            setError('Nenhum rosto foi encontrado no quadro atual da camera.');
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

  const handleIntensityDrag = useCallback((clientY) => {
    if (!intensitySliderRef.current) return;
    const rect = intensitySliderRef.current.getBoundingClientRect();
    const pct = ((rect.bottom - clientY) / rect.height) * 100;
    const nextIntensity = Math.min(100, Math.max(0, Math.round(pct)));
    setIntensity(nextIntensity);
    if (!activeProduct?.id) return;
    setAppliedProducts((prev) => prev.map((entry) => (
      String(entry.productId) === String(activeProduct.id)
        ? {
          ...entry,
          shade: {
            ...(entry.shade || {}),
            textureIntensity: nextIntensity,
            texture_intensity: nextIntensity
          }
        }
        : entry
    )));
  }, [activeProduct?.id]);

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
      scrollLeft: container.scrollLeft,
      moved: false
    };
    container.style.cursor = 'grabbing';
    event.preventDefault();
  }, []);

  const handleHorizontalClickCapture = useCallback((event) => {
    if (!suppressClickAfterDragRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickAfterDragRef.current = false;
  }, []);

  const buildHorizontalDragProps = useCallback((containerRef) => ({
    onMouseDown: (event) => startHorizontalDrag(containerRef, event),
    onClickCapture: handleHorizontalClickCapture,
    onDragStart: (event) => event.preventDefault()
  }), [handleHorizontalClickCapture, startHorizontalDrag]);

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
    if (!isDraggingIntensity) return undefined;

    const handleMouseMove = (event) => handleIntensityDrag(event.clientY);
    const handleTouchMove = (event) => {
      if (event.touches[0]) handleIntensityDrag(event.touches[0].clientY);
    };
    const stopDrag = () => setIsDraggingIntensity(false);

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
  }, [handleIntensityDrag, isDraggingIntensity]);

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
      if (state.moved) suppressClickAfterDragRef.current = true;
      state.container.style.cursor = 'grab';
      dragScrollStateRef.current = { container: null, startX: 0, scrollLeft: 0, moved: false };
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopHorizontalDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopHorizontalDrag);
    };
  }, []);

  const intensityKnobOffset = 4 + ((intensity / 100) * 98);
  const opacityKnobOffset = 4 + ((currentAppliedOpacity / 100) * 98);

  const selectCatalogProduct = useCallback(async (catalogItem) => {
    if (!catalogItem?.id) return;
    if (String(catalogItem.id) === String(activeProduct?.id)) return;

    if (String(catalogItem.id) === String(product.id)) {
      setActiveProduct(buildCatalogProduct(product));
      return;
    }

    try {
      setIsLoadingProduct(true);
      const response = await axios.get(`/api/products/${catalogItem.id}`);
      setActiveProduct(buildCatalogProduct(response.data));
    } catch (err) {
      console.error('Erro ao carregar produto do provador:', err);
      setError('Nao foi possivel carregar o produto selecionado.');
    } finally {
      setIsLoadingProduct(false);
    }
  }, [activeProduct?.id, product]);

  const removeAppliedProduct = (productId) => {
    setAppliedProducts((prev) => prev.filter((entry) => String(entry.productId) !== String(productId)));
  };

  const handleBuy = () => {
    if (typeof onBuyProduct === 'function') {
      if (appliedProducts.length > 0) {
        // Se houver múltiplos produtos aplicados, compramos todos os itens
        appliedProducts.forEach((entry) => {
          // Extraímos o objeto completo do produto com a cor embutida que já existe no carrinho virtual
          const catalogItem = catalogProducts.find(p => String(p.id) === String(entry.productId));
          if (catalogItem) {
            onBuyProduct(catalogItem, entry.shade, 1);
          }
        });
      } else {
        // Fallback: compra o produto atualmente ativo na tela (se não houver nada aplicado)
        onBuyProduct(activeProduct, activeShade, 1);
      }
      return;
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-white lg:bg-[#ececef] lg:p-0 overflow-hidden flex flex-col">
      <div className="w-full h-full w-screen mx-auto relative flex flex-col lg:block">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2 right-2 lg:top-4 lg:right-4 z-30 w-11 h-11 rounded-full bg-white lg:bg-[#b01362] text-gray-800 lg:text-white flex items-center justify-center shadow-lg"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 flex flex-col lg:flex-row items-stretch justify-center gap-0 lg:gap-4 lg:pt-4 lg:px-4 h-full overflow-hidden">
          {/* Camera/Image Area */}
          <div className="w-full lg:flex-1 h-[55vh] lg:h-full bg-black lg:rounded-sm overflow-hidden relative shrink-0">
            <div ref={compareContainerRef} className="relative w-full h-full">
              {(sourceMode === 'photo' && !imageUrl) ? (
                !hasAcceptedConsent ? (
                  <div className="w-full h-full overflow-y-auto px-6 py-8 text-white">
                    <div className="mx-auto flex min-h-full w-full max-w-[920px] flex-col justify-center gap-6">
                      <div className="rounded-3xl border border-white/10 bg-black/35 p-5 backdrop-blur-sm">
                        <div className="mb-4 flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
                            <Camera className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-xl font-bold">Antes de iniciar o provador</p>
                            <p className="text-sm text-white/70">Leia e confirme o consentimento para continuar.</p>
                          </div>
                        </div>

                        <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,1.2fr)_320px] lg:gap-6 lg:space-y-0">
                          <div className="space-y-5">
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

                          <div className="space-y-3">
                            <p className="text-sm font-semibold text-white/90">Posicao recomendada</p>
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
                              Mantenha o rosto de frente, com boa iluminacao e sem objetos cobrindo olhos, labios ou bochechas.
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
                  <canvas ref={baseCanvasRef} className="absolute inset-0 w-full h-full object-cover" />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: isCompareEnabled ? `inset(0 0 0 ${comparePosition}%)` : 'none' }}
                  >
                    <canvas ref={effectCanvasRef} className="absolute inset-0 w-full h-full object-cover" />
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
                  <div className="absolute left-3 bottom-8 lg:bottom-3 flex items-end gap-3 z-10">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-[10px] font-bold text-white/90">{intensity}%</span>
                      <button
                        ref={intensitySliderRef}
                        type="button"
                        onMouseDown={(event) => {
                          handleIntensityDrag(event.clientY);
                          setIsDraggingIntensity(true);
                        }}
                        onTouchStart={(event) => {
                          if (event.touches[0]) handleIntensityDrag(event.touches[0].clientY);
                          setIsDraggingIntensity(true);
                        }}
                        className="relative h-[122px] w-6 rounded-full bg-white/15 border border-white/30 p-1 touch-none"
                        aria-label="Controlar intensidade do efeito"
                      >
                        <div className="absolute inset-x-2 top-1 bottom-1 rounded-full bg-white/10" />
                        <div
                          className="absolute left-1/2 w-4 h-4 rounded-full bg-white text-[8px] font-bold text-gray-800 flex items-center justify-center shadow -translate-x-1/2"
                          style={{ bottom: `${intensityKnobOffset}px` }}
                        >
                          {Math.round(intensity / 10) * 10}
                        </div>
                      </button>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-[10px] font-bold text-white/90">{currentAppliedOpacity}%</span>
                      <button
                        ref={opacitySliderRef}
                        type="button"
                        onMouseDown={(event) => {
                          handleOpacityDrag(event.clientY);
                          setIsDraggingOpacity(true);
                        }}
                        onTouchStart={(event) => {
                          if (event.touches[0]) handleOpacityDrag(event.touches[0].clientY);
                          setIsDraggingOpacity(true);
                        }}
                        className="relative h-[122px] w-6 rounded-full bg-white/15 border border-white/30 p-1 touch-none"
                        aria-label="Controlar transparencia da cor aplicada"
                      >
                        <div className="absolute inset-x-2 top-1 bottom-1 rounded-full bg-white/10" />
                        <div
                          className="absolute left-1/2 w-4 h-4 rounded-full bg-white text-[8px] font-bold text-gray-800 flex items-center justify-center shadow -translate-x-1/2"
                          style={{ bottom: `${opacityKnobOffset}px` }}
                        >
                          {Math.round(currentAppliedOpacity / 10) * 10}
                        </div>
                      </button>
                    </div>
                  </div>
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
                  
                  {/* Chevron Down for Mobile Drawer handle effect */}
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-20 lg:hidden w-10 h-10 bg-white rounded-full border border-gray-200 flex items-center justify-center shadow-sm">
                    <ChevronDown className="w-5 h-5 text-gray-600" />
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

          {/* Controls Area */}
          <div className="w-full lg:w-[550px] lg:h-full flex-1 min-h-0 flex flex-col bg-[#ececef] lg:bg-transparent pt-4 lg:pt-0 shrink-0">
            <div className="h-11 flex items-center gap-3 px-4 lg:px-0 text-gray-900 shrink-0">
              <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center">
                <ArrowLeft className="w-6 h-6" />
              </button>
              <span className="font-medium text-[18px]">Voltar</span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 lg:px-0 flex flex-col gap-4 lg:gap-6 pb-6 lg:pb-0 lg:pt-8">
              <section className="rounded-md border bg-[#ececef] p-2.5 lg:w-full" style={{ borderColor: PINK }}>
                <h4 className="text-[15px] font-bold text-black mb-3">Categorias</h4>
                <div
                  ref={categoriesScrollRef}
                  className="flex gap-3 overflow-x-auto pb-1 hide-scrollbar cursor-grab select-none"
                  {...buildHorizontalDragProps(categoriesScrollRef)}
                >
                  {categories.map((category) => {
                    const selected = category.key === selectedCategoryKey;
                    return (
                      <button
                        key={category.key}
                        type="button"
                        onClick={() => setSelectedCategoryKey(category.key)}
                        className="shrink-0 w-[84px] flex flex-col items-center"
                      >
                        <div
                          className={`w-[84px] h-[84px] rounded-full border-2 overflow-hidden bg-white flex items-center justify-center shrink-0 ${selected ? 'shadow-md' : ''}`}
                          style={{ borderColor: selected ? PINK : '#d58ab1' }}
                        >
                          {category.image ? (
                            <img src={resolveImageUrl(category.image)} alt={category.label} className="w-[95%] h-[95%] object-contain" />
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
                </div>
              </section>

              <section className="rounded-md border bg-[#ececef] p-2.5 lg:w-full" style={{ borderColor: PINK }}>
                <h4 className="text-[15px] font-bold text-black mb-3">Produtos</h4>
                <div className="min-h-[172px]">
                  <div
                    ref={productsScrollRef}
                    className="flex gap-3 overflow-x-auto pb-2 hide-scrollbar cursor-grab select-none"
                    {...buildHorizontalDragProps(productsScrollRef)}
                  >
                    {categoryProducts.map((item) => {
                      const selected = String(item.id) === String(activeProduct?.id);
                      const itemImage = item.image || item.images?.[0] || '';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectCatalogProduct(item)}
                          className={`shrink-0 w-[148px] rounded-xl border-2 bg-white p-2 ${selected ? 'shadow-md' : ''}`}
                          style={{ borderColor: selected ? PINK : '#d9a1be' }}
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
                  </div>
                </div>

                <div className="flex items-center gap-3 overflow-x-auto hide-scrollbar pt-2">
                  {availableShades.map((shade) => {
                    const shadeHex = normalizeHex(shade.colorHex || shade.color_hex);
                    const selected = String(shade.id) === String(activeShade?.id);
                    return (
                      <button
                        key={shade.id || shade.name}
                        type="button"
                        onClick={() => setSelectedShadeId(shade.id)}
                        className="w-[42px] h-[42px] rounded-full border-2 shrink-0 overflow-hidden bg-white"
                        style={{ borderColor: selected ? PINK : '#d58ab1', backgroundColor: shade.imagePath ? 'white' : (shadeHex || 'white') }}
                      >
                        {shade.imagePath ? (
                          <img src={resolveImageUrl(shade.imagePath)} alt={shade.name} className="w-full h-full object-cover" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="min-h-[190px] flex flex-col lg:w-full">
                <div className="flex items-center justify-between mb-3 px-1">
                  <h4 className="text-[15px] font-bold text-black">Produtos aplicados</h4>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBuy}
                    className="h-[34px] min-w-[106px] rounded-[9px] border-2 bg-white px-5 text-[14px] font-medium text-gray-800"
                  >
                    Comprar
                  </Button>
                </div>

                <div
                  ref={appliedProductsScrollRef}
                  className="flex gap-2 overflow-x-auto hide-scrollbar cursor-grab select-none"
                  {...buildHorizontalDragProps(appliedProductsScrollRef)}
                >
                  {appliedProducts.map((entry) => {
                    const selected = String(entry.productId) === String(activeProduct?.id);
                    return (
                      <div
                        key={`${entry.productId}-${entry.shade?.id || 'default'}`}
                        className={`shrink-0 w-[242px] rounded-[8px] border bg-[#f7f7f8] p-3 ${selected ? 'shadow-sm' : ''}`}
                        style={{ borderColor: PINK }}
                      >
                        <button type="button" onClick={() => setActiveProduct(entry.product)} className="w-full text-left flex gap-3">
                          <div className="w-[58px] h-[78px] rounded-md bg-white border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                            {entry.image ? (
                              <img src={resolveImageUrl(entry.image)} alt={entry.productName} className="w-[95%] h-[95%] object-contain" />
                            ) : (
                              <Sparkles className="w-4 h-4 text-[#a51b64]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-medium text-gray-900 truncate">{entry.productName}</p>
                            <div className="flex items-center gap-2 mt-1 text-[12px] text-gray-700">
                              <span className="w-3 h-3 rounded-full border border-gray-300 inline-block" style={{ backgroundColor: normalizeHex(entry.shade?.colorHex || entry.shade?.color_hex) || '#8b5a3c' }} />
                              <span className="truncate">{entry.shade?.name || 'Padrao'}</span>
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 mt-3 text-gray-700">
                          <button type="button" onClick={handleBuy} className="w-7 h-7 rounded-full border border-gray-400 flex items-center justify-center">
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setActiveProduct(entry.product)} className="w-7 h-7 rounded-full border border-gray-400 flex items-center justify-center text-xs">
                            ↗
                          </button>
                          <button type="button" onClick={() => removeAppliedProduct(entry.productId)} className="w-7 h-7 rounded-full border border-gray-400 flex items-center justify-center">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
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
