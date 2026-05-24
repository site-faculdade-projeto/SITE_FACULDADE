export const FINISH_PRESETS = {
  natural: {
    label: 'Natural',
    alphaMultiplier: 1,
    blurMultiplier: 1,
    blendMode: 'multiply',
    glowStrength: 0,
    shineStrength: 0
  },
  matte: {
    label: 'Matte',
    alphaMultiplier: 1.08,
    blurMultiplier: 0.9,
    blendMode: 'multiply',
    glowStrength: 0,
    shineStrength: 0
  },
  velvet: {
    label: 'Velvet',
    alphaMultiplier: 1,
    blurMultiplier: 1.2,
    blendMode: 'soft-light',
    glowStrength: 0.04,
    shineStrength: 0
  },
  glow: {
    label: 'Glow',
    alphaMultiplier: 0.92,
    blurMultiplier: 1.3,
    blendMode: 'screen',
    glowStrength: 0.1,
    shineStrength: 0.06
  },
  glossy: {
    label: 'Glossy',
    alphaMultiplier: 0.96,
    blurMultiplier: 1.05,
    blendMode: 'overlay',
    glowStrength: 0.08,
    shineStrength: 0.12
  }
};

export const FINISH_OPTIONS = Object.entries(FINISH_PRESETS).map(([value, config]) => ({
  value,
  label: config.label
}));
