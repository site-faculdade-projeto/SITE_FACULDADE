export const DEFAULT_PALETTE_LID_FONT_VALUE = '"DM Sans", "Segoe UI", Arial, sans-serif';

export const PALETTE_LID_FONT_OPTIONS = [
  { label: 'DM Sans', value: '"DM Sans", "Segoe UI", Arial, sans-serif' },
  { label: 'Arial', value: 'Arial, "Helvetica Neue", Helvetica, sans-serif' },
  { label: 'Helvetica', value: 'Helvetica, Arial, sans-serif' },
  { label: 'Helvetica Neue', value: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Verdana, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { label: 'Gill Sans', value: '"Gill Sans", "Gill Sans MT", Calibri, sans-serif' },
  { label: 'Geneva', value: 'Geneva, Tahoma, sans-serif' },
  { label: 'Segoe UI', value: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif' },
  { label: 'Calibri', value: 'Calibri, "Segoe UI", sans-serif' },
  { label: 'Candara', value: 'Candara, Calibri, sans-serif' },
  { label: 'Optima', value: 'Optima, Segoe, "Segoe UI", Candara, sans-serif' },
  { label: 'Futura', value: 'Futura, "Trebuchet MS", Arial, sans-serif' },
  { label: 'Avenir Next', value: '"Avenir Next", Avenir, "Segoe UI", sans-serif' },
  { label: 'Avenir', value: 'Avenir, "Avenir Next", "Segoe UI", sans-serif' },
  { label: 'Century Gothic', value: '"Century Gothic", CenturyGothic, AppleGothic, sans-serif' },
  { label: 'Franklin Gothic', value: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif' },
  { label: 'Lucida Sans', value: '"Lucida Sans", "Lucida Sans Unicode", Geneva, Verdana, sans-serif' },
  { label: 'Arial Narrow', value: '"Arial Narrow", Arial, sans-serif' },
  { label: 'Corbel', value: 'Corbel, "Segoe UI", sans-serif' },
  { label: 'Sitka', value: '"Sitka Text", Cambria, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Garamond', value: 'Garamond, Baskerville, "Times New Roman", serif' },
  { label: 'Palatino', value: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  { label: 'Baskerville', value: 'Baskerville, "Times New Roman", serif' },
  { label: 'Cambria', value: 'Cambria, Georgia, serif' },
  { label: 'Didot', value: 'Didot, "Times New Roman", serif' },
  { label: 'Bodoni MT', value: '"Bodoni MT", Didot, "Times New Roman", serif' },
  { label: 'Book Antiqua', value: '"Book Antiqua", Palatino, serif' },
  { label: 'Constantia', value: 'Constantia, Georgia, serif' },
  { label: 'Rockwell', value: 'Rockwell, "Courier Bold", Georgia, serif' },
  { label: 'Perpetua', value: 'Perpetua, Baskerville, serif' },
  { label: 'Bookman', value: '"Bookman Old Style", Bookman, serif' },
  { label: 'Calisto MT', value: '"Calisto MT", Georgia, serif' },
  { label: 'Bell MT', value: '"Bell MT", Georgia, serif' },
  { label: 'Goudy Old Style', value: '"Goudy Old Style", Garamond, serif' },
  { label: 'Hoefler Text', value: '"Hoefler Text", Baskerville, serif' },
  { label: 'Charter', value: 'Charter, Georgia, serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
  { label: 'Consolas', value: 'Consolas, "Courier New", monospace' },
  { label: 'Lucida Console', value: '"Lucida Console", Monaco, monospace' },
  { label: 'Monaco', value: 'Monaco, Consolas, "Lucida Console", monospace' },
  { label: 'Andale Mono', value: '"Andale Mono", Consolas, monospace' },
  { label: 'Courier', value: 'Courier, "Courier New", monospace' },
  { label: 'Brush Script MT', value: '"Brush Script MT", "Segoe Script", cursive' },
  { label: 'Lucida Handwriting', value: '"Lucida Handwriting", "Brush Script MT", cursive' },
  { label: 'Segoe Script', value: '"Segoe Script", "Brush Script MT", cursive' },
  { label: 'Segoe Print', value: '"Segoe Print", "Comic Sans MS", cursive' },
  { label: 'Comic Sans MS', value: '"Comic Sans MS", "Comic Sans", cursive' },
  { label: 'Marker Felt', value: '"Marker Felt", "Comic Sans MS", cursive' },
  { label: 'Copperplate', value: 'Copperplate, "Copperplate Gothic Light", fantasy' },
  { label: 'Papyrus', value: 'Papyrus, fantasy' },
  { label: 'Impact', value: 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif' },
  { label: 'American Typewriter', value: '"American Typewriter", Georgia, serif' },
  { label: 'MS Reference Sans Serif', value: '"MS Reference Sans Serif", Arial, sans-serif' },
  { label: 'System UI', value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  { label: 'UI Sans', value: 'ui-sans-serif, system-ui, sans-serif' },
  { label: 'UI Serif', value: 'ui-serif, Georgia, serif' },
  { label: 'UI Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
  { label: 'Sans Serif', value: 'sans-serif' },
  { label: 'Serif', value: 'serif' },
  { label: 'Monospace', value: 'monospace' },
  { label: 'Cursive', value: 'cursive' },
  { label: 'Fantasy', value: 'fantasy' }
];

const LEGACY_FONT_VALUE_MAP = {
  sans: DEFAULT_PALETTE_LID_FONT_VALUE,
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'Consolas, "Courier New", monospace',
  cursive: '"Brush Script MT", "Segoe Script", cursive'
};

export const normalizePaletteLidFontValue = (value) => {
  const normalized = String(value || '').trim();
  if (!normalized) return DEFAULT_PALETTE_LID_FONT_VALUE;
  if (LEGACY_FONT_VALUE_MAP[normalized]) return LEGACY_FONT_VALUE_MAP[normalized];
  const matchedOption = PALETTE_LID_FONT_OPTIONS.find((option) => option.value === normalized);
  return matchedOption ? matchedOption.value : normalized;
};

export const getPaletteLidFontFamily = (value) => normalizePaletteLidFontValue(value);
