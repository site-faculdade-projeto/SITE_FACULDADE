const DEFAULT_SOLID_COLOR = '#ececef';

const normalizeHexColor = (value, fallback = DEFAULT_SOLID_COLOR) => {
  const rawValue = String(value || '').trim();
  const hexValue = rawValue.startsWith('#') ? rawValue.slice(1) : rawValue;

  if (/^[0-9a-fA-F]{3}$/.test(hexValue)) {
    const expanded = hexValue
      .split('')
      .map((char) => `${char}${char}`)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(hexValue)) {
    return `#${hexValue.toLowerCase()}`;
  }

  return fallback;
};

const hexToRgba = (hex, alpha) => {
  const normalizedHex = normalizeHexColor(hex, DEFAULT_SOLID_COLOR).slice(1);
  const colorValue = parseInt(normalizedHex, 16);

  return `rgba(${(colorValue >> 16) & 255}, ${(colorValue >> 8) & 255}, ${colorValue & 255}, ${alpha})`;
};

const clampPercent = (value, fallback) => {
  const parsedValue = Number(value);
  if (!Number.isFinite(parsedValue)) return fallback;
  return Math.min(100, Math.max(0, parsedValue));
};

export const getVirtualTryOnCatalogBackgroundConfig = (settings = {}) => ({
  backgroundType: settings.catalogSectionBackgroundType === 'gradient' ? 'gradient' : 'solid',
  solidColor: normalizeHexColor(settings.catalogSectionBackgroundColor, DEFAULT_SOLID_COLOR),
  gradientColor1: normalizeHexColor(settings.catalogSectionGradientColor1, '#f8ecff'),
  gradientColor2: normalizeHexColor(settings.catalogSectionGradientColor2, '#ffd6e7'),
  gradientColor1X: clampPercent(settings.catalogSectionGradientColor1X, 18),
  gradientColor1Y: clampPercent(settings.catalogSectionGradientColor1Y, 18),
  gradientColor2X: clampPercent(settings.catalogSectionGradientColor2X, 84),
  gradientColor2Y: clampPercent(settings.catalogSectionGradientColor2Y, 86),
  lightFocusX: clampPercent(settings.catalogSectionLightFocusX, 24),
  lightFocusY: clampPercent(settings.catalogSectionLightFocusY, 16)
});

export const getVirtualTryOnCatalogBackgroundStyle = (settings = {}) => {
  const backgroundConfig = getVirtualTryOnCatalogBackgroundConfig(settings);

  if (backgroundConfig.backgroundType !== 'gradient') {
    return {
      backgroundColor: backgroundConfig.solidColor
    };
  }

  return {
    backgroundColor: backgroundConfig.solidColor,
    backgroundImage: [
      `radial-gradient(circle at ${backgroundConfig.lightFocusX}% ${backgroundConfig.lightFocusY}%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.34) 16%, rgba(255,255,255,0.08) 30%, rgba(255,255,255,0) 46%)`,
      `radial-gradient(circle at ${backgroundConfig.gradientColor1X}% ${backgroundConfig.gradientColor1Y}%, ${hexToRgba(backgroundConfig.gradientColor1, 0.88)} 0%, ${hexToRgba(backgroundConfig.gradientColor1, 0.46)} 28%, ${hexToRgba(backgroundConfig.gradientColor1, 0.12)} 45%, ${hexToRgba(backgroundConfig.gradientColor1, 0)} 62%)`,
      `radial-gradient(circle at ${backgroundConfig.gradientColor2X}% ${backgroundConfig.gradientColor2Y}%, ${hexToRgba(backgroundConfig.gradientColor2, 0.8)} 0%, ${hexToRgba(backgroundConfig.gradientColor2, 0.42)} 26%, ${hexToRgba(backgroundConfig.gradientColor2, 0.1)} 44%, ${hexToRgba(backgroundConfig.gradientColor2, 0)} 60%)`,
      `linear-gradient(180deg, ${hexToRgba(backgroundConfig.solidColor, 0.98)} 0%, ${hexToRgba(backgroundConfig.solidColor, 1)} 100%)`
    ].join(', '),
    backgroundRepeat: 'no-repeat'
  };
};
