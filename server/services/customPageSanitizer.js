const ALLOWED_TAGS = new Set([
  'a', 'b', 'blockquote', 'br', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'i', 'li', 'ol', 'p', 'span', 'strong', 'u', 'ul'
]);

const SELF_CLOSING_TAGS = new Set(['br']);
const ALLOWED_SCHEMES = ['http', 'https', 'mailto', 'tel'];
const ALLOWED_STYLE_PROPERTIES = new Set(['text-align', 'font-size', 'font-family', 'color']);
const ALLOWED_TEXT_ALIGN_VALUES = new Set(['left', 'center', 'right', 'justify']);
const ALLOWED_FONT_FAMILIES = new Map([
  ['arial, sans-serif', 'Arial, sans-serif'],
  ['calibri, "segoe ui", sans-serif', 'Calibri, "Segoe UI", sans-serif'],
  ['cambria, "times new roman", serif', 'Cambria, "Times New Roman", serif'],
  ['"segoe ui", sans-serif', '"Segoe UI", sans-serif'],
  ['tahoma, sans-serif', 'Tahoma, sans-serif'],
  ['verdana, sans-serif', 'Verdana, sans-serif'],
  ['"trebuchet ms", sans-serif', '"Trebuchet MS", sans-serif'],
  ['georgia, serif', 'Georgia, serif'],
  ['garamond, serif', 'Garamond, serif'],
  ['"times new roman", serif', '"Times New Roman", serif']
]);

const stripDangerousBlocks = (value) =>
  String(value ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*>[\s\S]*?<\/embed>/gi, '');

const stripTags = (value) => stripDangerousBlocks(value).replace(/<\/?[^>]+>/g, '');

const escapeAttribute = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const sanitizePlainText = (value) => stripTags(value).trim();

const sanitizeClassName = (value) =>
  String(value ?? '')
    .split(/\s+/)
    .map((token) => token.replace(/[^a-zA-Z0-9:_/-]/g, '').trim())
    .filter(Boolean)
    .join(' ');

const sanitizeHref = (value) => {
  const cleanHref = String(value ?? '').trim();
  const lowerHref = cleanHref.toLowerCase();
  const hasSafeHref = ALLOWED_SCHEMES.some((scheme) => lowerHref.startsWith(`${scheme}:`))
    || cleanHref.startsWith('/')
    || cleanHref.startsWith('#');

  return hasSafeHref ? cleanHref : '';
};

const sanitizeStyle = (value) => {
  const declarations = String(value ?? '')
    .split(';')
    .map((declaration) => declaration.trim())
    .filter(Boolean);

  const safeDeclarations = [];
  declarations.forEach((declaration) => {
    const [rawProperty, rawValue] = declaration.split(':');
    const property = String(rawProperty || '').trim().toLowerCase();
    const originalCssValue = String(rawValue || '').trim();
    const cssValue = originalCssValue.toLowerCase();

    if (!ALLOWED_STYLE_PROPERTIES.has(property)) return;

    if (property === 'text-align' && ALLOWED_TEXT_ALIGN_VALUES.has(cssValue)) {
      safeDeclarations.push(`${property}:${cssValue}`);
      return;
    }

    if (property === 'font-size' && /^([1-9]\d?)(px|rem|em|%)$/.test(cssValue)) {
      safeDeclarations.push(`${property}:${cssValue}`);
      return;
    }

    if (property === 'font-family') {
      const safeFontFamily = ALLOWED_FONT_FAMILIES.get(cssValue);
      if (safeFontFamily) {
        safeDeclarations.push(`${property}:${safeFontFamily}`);
      }
      return;
    }

    if (property === 'color' && /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|0?\.\d+|1)\s*\))$/i.test(originalCssValue)) {
      safeDeclarations.push(`${property}:${originalCssValue}`);
    }
  });

  return safeDeclarations.join(';');
};

const parseAttributes = (rawAttributes) => {
  const attributes = {};
  const attributeRegex = /([a-zA-Z0-9:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match = attributeRegex.exec(rawAttributes);

  while (match) {
    const [, rawName, , doubleQuotedValue, singleQuotedValue, bareValue] = match;
    attributes[String(rawName || '').toLowerCase()] = doubleQuotedValue ?? singleQuotedValue ?? bareValue ?? '';
    match = attributeRegex.exec(rawAttributes);
  }

  return attributes;
};

const buildSanitizedTag = (tagName, rawAttributes, isClosingTag, isSelfClosingTag) => {
  const normalizedTag = String(tagName || '').toLowerCase();
  if (!ALLOWED_TAGS.has(normalizedTag)) return '';

  if (isClosingTag) {
    return SELF_CLOSING_TAGS.has(normalizedTag) ? '' : `</${normalizedTag}>`;
  }

  const parsedAttributes = parseAttributes(rawAttributes);
  const safeAttributes = [];

  const safeClassName = sanitizeClassName(parsedAttributes.class || '');
  if (safeClassName) {
    safeAttributes.push(`class="${escapeAttribute(safeClassName)}"`);
  }

  const safeStyle = sanitizeStyle(parsedAttributes.style || '');
  if (safeStyle) {
    safeAttributes.push(`style="${escapeAttribute(safeStyle)}"`);
  }

  if (normalizedTag === 'a') {
    const safeHref = sanitizeHref(parsedAttributes.href || '');
    if (safeHref) {
      safeAttributes.push(`href="${escapeAttribute(safeHref)}"`);
    }

    const safeTarget = ['_blank', '_self', '_parent', '_top'].includes(parsedAttributes.target)
      ? parsedAttributes.target
      : '';
    if (safeTarget) {
      safeAttributes.push(`target="${safeTarget}"`);
    }

    safeAttributes.push('rel="noopener noreferrer nofollow"');
  }

  const serializedAttributes = safeAttributes.length ? ` ${safeAttributes.join(' ')}` : '';
  const shouldSelfClose = isSelfClosingTag || SELF_CLOSING_TAGS.has(normalizedTag);

  return shouldSelfClose
    ? `<${normalizedTag}${serializedAttributes}>`
    : `<${normalizedTag}${serializedAttributes}>`;
};

const sanitizeRichTextHtml = (value) =>
  stripDangerousBlocks(value).replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (_match, closingSlash, tagName, rawAttributes) => {
    const trimmedAttributes = String(rawAttributes || '');
    const isClosingTag = closingSlash === '/';
    const isSelfClosingTag = /\/\s*$/.test(trimmedAttributes);
    return buildSanitizedTag(tagName, trimmedAttributes, isClosingTag, isSelfClosingTag);
  });

const sanitizeBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
};

const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, numeric));
};

const sanitizeUrl = (value) => {
  const cleanValue = String(value || '').trim();
  if (!cleanValue) return '';
  if (cleanValue.startsWith('/')) return cleanValue;

  const lowerValue = cleanValue.toLowerCase();
  if (ALLOWED_SCHEMES.some((scheme) => lowerValue.startsWith(`${scheme}:`))) {
    return cleanValue;
  }

  return '';
};

const sanitizeObjectFit = (value, fallback = 'contain') => {
  const normalized = String(value || '').trim().toLowerCase();
  return ['contain', 'scale-down'].includes(normalized) ? normalized : fallback;
};

const sanitizeImagePosition = (value, fallback = 'right') => {
  const normalized = String(value || '').trim().toLowerCase();
  return ['left', 'right', 'top', 'bottom'].includes(normalized) ? normalized : fallback;
};

const sanitizeTextAlign = (value, fallback = 'left') => {
  const normalized = String(value || '').trim().toLowerCase();
  return ALLOWED_TEXT_ALIGN_VALUES.has(normalized) ? normalized : fallback;
};

const sanitizeBlockId = (value, fallback) =>
  String(value || fallback)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || fallback;

const sanitizeGalleryImage = (image, index) => {
  const safeImage = image && typeof image === 'object' ? image : {};
  return {
    id: sanitizeBlockId(safeImage.id, `gallery-image-${index + 1}`),
    url: String(safeImage.url || '').trim(),
    alt: sanitizePlainText(safeImage.alt || ''),
    caption: sanitizePlainText(safeImage.caption || ''),
    linkUrl: sanitizeUrl(safeImage.linkUrl || ''),
    openInNewTab: sanitizeBoolean(safeImage.openInNewTab, false),
    objectFit: sanitizeObjectFit(safeImage.objectFit, 'contain'),
    maxWidthPx: clampNumber(safeImage.maxWidthPx, 160, 2400, 1800),
    maxHeightPx: clampNumber(safeImage.maxHeightPx, 140, 2400, 1400),
    columnSpan: clampNumber(safeImage.columnSpan, 1, 4, 1),
    rowSpan: clampNumber(safeImage.rowSpan, 1, 4, 1)
  };
};

const sanitizeBlock = (block, index) => {
  const safeBlock = block && typeof block === 'object' ? block : {};
  const fallbackId = `custom-page-block-${index + 1}`;
  const normalizedType = ['richText', 'mediaText', 'gallery'].includes(safeBlock.type)
    ? safeBlock.type
    : 'richText';

  if (normalizedType === 'mediaText') {
    return {
      id: sanitizeBlockId(safeBlock.id, fallbackId),
      type: 'mediaText',
      content: sanitizeRichTextHtml(safeBlock.content || ''),
      imageUrl: String(safeBlock.imageUrl || '').trim(),
      imageAlt: sanitizePlainText(safeBlock.imageAlt || ''),
      imagePosition: sanitizeImagePosition(safeBlock.imagePosition, 'right'),
      imageWidthPercent: clampNumber(safeBlock.imageWidthPercent, 20, 80, 45),
      imageMaxWidthPx: clampNumber(safeBlock.imageMaxWidthPx, 160, 1600, 720),
      imageHeightPx: clampNumber(safeBlock.imageHeightPx, 140, 1200, 520),
      objectFit: sanitizeObjectFit(safeBlock.objectFit, 'contain'),
      textAlign: sanitizeTextAlign(safeBlock.textAlign, 'left'),
      linkUrl: sanitizeUrl(safeBlock.linkUrl || ''),
      openInNewTab: sanitizeBoolean(safeBlock.openInNewTab, false)
    };
  }

  if (normalizedType === 'gallery') {
    const rawImages = Array.isArray(safeBlock.images) ? safeBlock.images : [];
    return {
      id: sanitizeBlockId(safeBlock.id, fallbackId),
      type: 'gallery',
      title: sanitizePlainText(safeBlock.title || ''),
      columnsDesktop: clampNumber(safeBlock.columnsDesktop, 1, 4, 3),
      columnsMobile: clampNumber(safeBlock.columnsMobile, 1, 2, 1),
      gapPx: clampNumber(safeBlock.gapPx, 0, 40, 16),
      images: rawImages.map((image, imageIndex) => sanitizeGalleryImage(image, imageIndex))
    };
  }

  return {
    id: sanitizeBlockId(safeBlock.id, fallbackId),
    type: 'richText',
    content: sanitizeRichTextHtml(safeBlock.content || ''),
    textAlign: sanitizeTextAlign(safeBlock.textAlign, 'left'),
    maxWidth: ['narrow', 'wide', 'full'].includes(String(safeBlock.maxWidth || '').trim())
      ? safeBlock.maxWidth
      : 'wide'
  };
};

const sanitizeCustomPagePayload = (payload = {}) => {
  const safePayload = payload && typeof payload === 'object' ? payload : {};
  const rawBlocks = Array.isArray(safePayload.blocks) ? safePayload.blocks : [];

  return {
    title: sanitizePlainText(safePayload.title || ''),
    slug: sanitizePlainText(safePayload.slug || ''),
    description: sanitizePlainText(safePayload.description || ''),
    seoTitle: sanitizePlainText(safePayload.seoTitle || ''),
    seoDescription: sanitizePlainText(safePayload.seoDescription || ''),
    navLabel: sanitizePlainText(safePayload.navLabel || ''),
    navIcon: String(safePayload.navIcon || '').trim(),
    isActive: sanitizeBoolean(safePayload.isActive, true),
    showTitle: sanitizeBoolean(safePayload.showTitle, true),
    showInNav: sanitizeBoolean(safePayload.showInNav, false),
    blocks: rawBlocks.map((block, index) => sanitizeBlock(block, index))
  };
};

module.exports = {
  sanitizeCustomPagePayload
};
