const PALETTE_LID_LETTER_WIDTH_EM = 0.68;
const PALETTE_LID_SPACE_WIDTH_EM = 0.4;
const PALETTE_LID_LETTER_SPACING_EM = 0.24;
const PALETTE_LID_HORIZONTAL_PADDING_PX = 40;

export const getPaletteLidAutoFontSize = ({
  baseFontSize = 22,
  label = '',
  containerWidth = 320,
  horizontalPadding = PALETTE_LID_HORIZONTAL_PADDING_PX
} = {}) => {
  const safeBaseFontSize = Math.max(12, Number(baseFontSize) || 22);
  const safeContainerWidth = Math.max(140, Number(containerWidth) || 320);
  const normalizedLabel = String(label || '').trim();

  if (!normalizedLabel) return safeBaseFontSize;

  const glyphs = Array.from(normalizedLabel);
  const weightedGlyphCount = glyphs.reduce((total, glyph) => (
    total + (glyph === ' ' ? PALETTE_LID_SPACE_WIDTH_EM : 1)
  ), 0);
  const spacingCount = Math.max(0, glyphs.length - 1);
  const estimatedWidthPerFontPixel = (
    weightedGlyphCount * PALETTE_LID_LETTER_WIDTH_EM
  ) + (
    spacingCount * PALETTE_LID_LETTER_SPACING_EM
  );

  if (estimatedWidthPerFontPixel <= 0) return safeBaseFontSize;

  const availableWidth = Math.max(80, safeContainerWidth - (Math.max(0, horizontalPadding) * 2));
  const fittedFontSize = availableWidth / estimatedWidthPerFontPixel;

  return Math.max(12, Math.min(safeBaseFontSize, Number(fittedFontSize.toFixed(2))));
};
