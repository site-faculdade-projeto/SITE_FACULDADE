import { DEFAULT_COLORS, TARGET_META } from './constants';

export const normalizeHex = (value) => {
  if (!value) return null;
  const trimmed = String(value).trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed) ? trimmed : null;
};

export const hexToRgba = (hex, alpha) => {
  const normalized = normalizeHex(hex) || DEFAULT_COLORS.lips;
  const raw = normalized.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((char) => char + char).join('') : raw;
  const int = parseInt(full, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const sourceTextFromProduct = (product) =>
  [
    product?.name,
    product?.category,
    product?.categoryName,
    product?.description
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

export const inferTargets = (product) => {
  const text = sourceTextFromProduct(product);
  const targets = [];
  const isLipLiner = /(contorno labial|lip liner|l[aá]pis labial|delineador labial|perfilador labial)/i.test(text);
  const isLipColor = /(batom|gloss|hidra l[áa]bios|lip tint|lipstick|labial|lip\b)/i.test(text);

  if (isLipLiner) targets.push('lip_liner');
  if (isLipColor && !isLipLiner) targets.push('lips');
  if (/(blush)/i.test(text)) targets.push('cheeks');
  if (/(sombra|palette|paleta)/i.test(text)) targets.push('eyeshadow');
  if (/(m[aá]scara|cilios|c[ií]lios)/i.test(text)) targets.push('lashes');
  if (/(sobrancelha)/i.test(text)) targets.push('brows');
  if (/(base|pele|p[oó] compacto|p[oó] transl[uú]cido|corretivo|contorno(?!\s+labial))/i.test(text)) targets.push('face');

  return [...new Set(targets.length ? targets : ['lips'])];
};

export const getActiveTargets = (product) => {
  const configuredTarget = product?.virtualTryOnTarget || product?.virtual_try_on_target || 'auto';
  if (configuredTarget && configuredTarget !== 'auto' && TARGET_META[configuredTarget]) {
    return [configuredTarget];
  }
  return inferTargets(product);
};

export const averagePoint = (points) => {
  if (!points.length) return null;
  const total = points.reduce((acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }), { x: 0, y: 0 });
  return { x: total.x / points.length, y: total.y / points.length };
};

export const buildPoints = (landmarks, indices, width, height) =>
  indices
    .map((index) => landmarks[index])
    .filter(Boolean)
    .map((point) => ({ x: point.x * width, y: point.y * height }));

export const smoothLandmarks = (currentLandmarks, previousLandmarks, smoothingFactor = 0.68) => {
  if (!currentLandmarks?.length) return currentLandmarks;
  if (!previousLandmarks?.length) return currentLandmarks;

  return currentLandmarks.map((point, index) => {
    const previous = previousLandmarks[index];
    if (!previous) return point;
    return {
      ...point,
      x: previous.x + (point.x - previous.x) * (1 - smoothingFactor),
      y: previous.y + (point.y - previous.y) * (1 - smoothingFactor),
      z: previous.z + ((point.z || 0) - (previous.z || 0)) * (1 - smoothingFactor)
    };
  });
};

export const detectGraphicsCapabilities = () => {
  if (typeof document === 'undefined') {
    return { webgl2: false, offscreenCanvas: false, backend: 'canvas-2d' };
  }

  const canvas = document.createElement('canvas');
  const webgl2 = !!canvas.getContext('webgl2');
  const offscreenCanvas = typeof window !== 'undefined' && typeof window.OffscreenCanvas !== 'undefined';

  return {
    webgl2,
    offscreenCanvas,
    backend: offscreenCanvas ? 'layered-canvas' : 'canvas-2d'
  };
};
