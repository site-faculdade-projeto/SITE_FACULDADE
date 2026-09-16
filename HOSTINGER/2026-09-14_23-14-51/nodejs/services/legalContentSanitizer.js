const LEGAL_ALLOWED_TAGS = [
  'a', 'b', 'blockquote', 'br', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'i', 'li', 'ol', 'p', 'span', 'strong', 'u', 'ul'
];

const LEGAL_ALLOWED_SCHEMES = ['http', 'https', 'mailto', 'tel'];

const LEGAL_ALLOWED_TAGS_SET = new Set(LEGAL_ALLOWED_TAGS);
const SELF_CLOSING_TAGS = new Set(['br']);

const stripDangerousBlocks = (value) =>
  String(value ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed\b[^>]*>[\s\S]*?<\/embed>/gi, '');

const stripTags = (value) =>
  stripDangerousBlocks(value).replace(/<\/?[^>]+>/g, '');

const escapeAttribute = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const sanitizeClassName = (value) =>
  String(value ?? '')
    .split(/\s+/)
    .map((token) => token.replace(/[^a-zA-Z0-9:_/-]/g, '').trim())
    .filter(Boolean)
    .join(' ');

const sanitizeHref = (value) => {
  const cleanHref = String(value ?? '').trim();
  const lowerHref = cleanHref.toLowerCase();
  const hasSafeHref = LEGAL_ALLOWED_SCHEMES.some((scheme) => lowerHref.startsWith(`${scheme}:`))
    || cleanHref.startsWith('/')
    || cleanHref.startsWith('#');

  return hasSafeHref ? cleanHref : '';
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
  if (!LEGAL_ALLOWED_TAGS_SET.has(normalizedTag)) return '';

  if (isClosingTag) {
    return SELF_CLOSING_TAGS.has(normalizedTag) ? '' : `</${normalizedTag}>`;
  }

  const parsedAttributes = parseAttributes(rawAttributes);
  const safeAttributes = [];
  const safeClassName = sanitizeClassName(parsedAttributes.class || '');

  if (safeClassName) {
    safeAttributes.push(`class="${escapeAttribute(safeClassName)}"`);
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

const sanitizePlainText = (value) => stripTags(value).trim();

const sanitizeLegalHtml = (value) =>
  stripDangerousBlocks(value).replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (_match, closingSlash, tagName, rawAttributes) => {
    const trimmedAttributes = String(rawAttributes || '');
    const isClosingTag = closingSlash === '/';
    const isSelfClosingTag = /\/\s*$/.test(trimmedAttributes);
    return buildSanitizedTag(tagName, trimmedAttributes, isClosingTag, isSelfClosingTag);
  });

const sanitizeLegalSectionsPayload = (rawValue) => {
  if (rawValue === null || rawValue === undefined || rawValue === '') return rawValue ?? null;
  if (typeof rawValue !== 'string') return rawValue;

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return sanitizeLegalHtml(rawValue);
    }

    const sanitizedSections = parsed.map((section, index) => {
      const safeSection = section && typeof section === 'object' ? { ...section } : {};
      const fallbackId = `section-${index + 1}`;
      const rawId = String(safeSection.id || fallbackId).trim();
      const normalizedId = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || fallbackId;

      return {
        ...safeSection,
        id: normalizedId,
        title: sanitizePlainText(safeSection.title || ''),
        icon: sanitizePlainText(safeSection.icon || ''),
        content: sanitizeLegalHtml(safeSection.content || '')
      };
    });

    return JSON.stringify(sanitizedSections);
  } catch {
    return sanitizeLegalHtml(rawValue);
  }
};

const sanitizeLegalSettingsPayload = (payload = {}) => {
  if (!payload || typeof payload !== 'object') return payload;

  return {
    ...payload,
    privacyPolicyText: sanitizeLegalSectionsPayload(payload.privacyPolicyText),
    termsOfServiceText: sanitizeLegalSectionsPayload(payload.termsOfServiceText)
  };
};

module.exports = {
  sanitizeLegalSectionsPayload,
  sanitizeLegalSettingsPayload
};
