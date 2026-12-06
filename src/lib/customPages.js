export const CUSTOM_PAGE_ROUTE_PREFIX = '/pagina';

const createId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const asInputText = (value) => String(value ?? '');

export const slugifyCustomPage = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

export const getCustomPagePath = (slug) => `${CUSTOM_PAGE_ROUTE_PREFIX}/${encodeURIComponent(String(slug || '').trim())}`;

export const createCustomPageBlock = (type = 'richText') => {
  if (type === 'mediaText') {
    return {
      id: createId('media-text'),
      type: 'mediaText',
      content: '<p>Adicione aqui o texto da seção.</p>',
      imageUrl: '',
      imageAlt: '',
      imagePosition: 'right',
      imageWidthPercent: 45,
      imageMaxWidthPx: 720,
      imageHeightPx: 520,
      objectFit: 'contain',
      textAlign: 'left',
      linkUrl: '',
      openInNewTab: false
    };
  }

  if (type === 'gallery') {
    return {
      id: createId('gallery'),
      type: 'gallery',
      title: 'Galeria',
      columnsDesktop: 3,
      columnsMobile: 1,
      gapPx: 16,
      images: [
        {
          id: createId('gallery-image'),
          url: '',
          alt: '',
          caption: '',
          linkUrl: '',
          openInNewTab: false,
          objectFit: 'contain',
          maxWidthPx: 1800,
          maxHeightPx: 1400,
          columnSpan: 1,
          rowSpan: 1
        }
      ]
    };
  }

  return {
    id: createId('rich-text'),
    type: 'richText',
    content: '<h2>Novo bloco</h2><p>Escreva aqui o conteúdo da página.</p>',
    textAlign: 'left',
    maxWidth: 'wide'
  };
};

const clampNumber = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, numeric));
};

const normalizeGalleryImage = (image, index) => ({
  id: String(image?.id || `gallery-image-${index + 1}`),
  url: asInputText(image?.url),
  alt: asInputText(image?.alt),
  caption: asInputText(image?.caption),
  linkUrl: asInputText(image?.linkUrl),
  openInNewTab: Boolean(image?.openInNewTab),
  objectFit: ['contain', 'scale-down'].includes(String(image?.objectFit || '').trim()) ? image.objectFit : 'contain',
  maxWidthPx: clampNumber(image?.maxWidthPx, 160, 2400, 1800),
  maxHeightPx: clampNumber(image?.maxHeightPx, 140, 2400, 1400),
  columnSpan: clampNumber(image?.columnSpan, 1, 4, 1),
  rowSpan: clampNumber(image?.rowSpan, 1, 4, 1)
});

export const normalizeCustomPageBlock = (block, index) => {
  const safeBlock = block && typeof block === 'object' ? block : {};
  const type = ['richText', 'mediaText', 'gallery'].includes(String(safeBlock.type || '').trim())
    ? safeBlock.type
    : 'richText';

  if (type === 'mediaText') {
    return {
      id: String(safeBlock.id || `media-text-${index + 1}`),
      type,
      content: asInputText(safeBlock.content),
      imageUrl: asInputText(safeBlock.imageUrl),
      imageAlt: asInputText(safeBlock.imageAlt),
      imagePosition: ['left', 'right', 'top', 'bottom'].includes(String(safeBlock.imagePosition || '').trim())
        ? safeBlock.imagePosition
        : 'right',
      imageWidthPercent: clampNumber(safeBlock.imageWidthPercent, 20, 80, 45),
      imageMaxWidthPx: clampNumber(safeBlock.imageMaxWidthPx, 160, 1600, 720),
      imageHeightPx: clampNumber(safeBlock.imageHeightPx, 140, 1200, 520),
      objectFit: ['contain', 'scale-down'].includes(String(safeBlock.objectFit || '').trim()) ? safeBlock.objectFit : 'contain',
      textAlign: ['left', 'center', 'right', 'justify'].includes(String(safeBlock.textAlign || '').trim())
        ? safeBlock.textAlign
        : 'left',
      linkUrl: asInputText(safeBlock.linkUrl),
      openInNewTab: Boolean(safeBlock.openInNewTab)
    };
  }

  if (type === 'gallery') {
    const images = Array.isArray(safeBlock.images) ? safeBlock.images : [];
    return {
      id: String(safeBlock.id || `gallery-${index + 1}`),
      type,
      title: asInputText(safeBlock.title),
      columnsDesktop: clampNumber(safeBlock.columnsDesktop, 1, 4, 3),
      columnsMobile: clampNumber(safeBlock.columnsMobile, 1, 2, 1),
      gapPx: clampNumber(safeBlock.gapPx, 0, 40, 16),
      images: images.map(normalizeGalleryImage)
    };
  }

  return {
    id: String(safeBlock.id || `rich-text-${index + 1}`),
    type: 'richText',
    content: String(safeBlock.content || ''),
    textAlign: ['left', 'center', 'right', 'justify'].includes(String(safeBlock.textAlign || '').trim())
      ? safeBlock.textAlign
      : 'left',
    maxWidth: ['narrow', 'wide', 'full'].includes(String(safeBlock.maxWidth || '').trim())
      ? safeBlock.maxWidth
      : 'wide'
  };
};

export const normalizeCustomPage = (page = {}) => {
  const blocks = Array.isArray(page.blocks) ? page.blocks : [];
  return {
    id: page.id || null,
    title: asInputText(page.title),
    slug: slugifyCustomPage(page.slug || page.title || ''),
    description: asInputText(page.description),
    seoTitle: asInputText(page.seoTitle),
    seoDescription: asInputText(page.seoDescription),
    navLabel: asInputText(page.navLabel || page.title || ''),
    navIcon: asInputText(page.navIcon),
    isActive: page.isActive !== false,
    showTitle: page.showTitle !== false,
    showInNav: Boolean(page.showInNav),
    blocks: blocks.map(normalizeCustomPageBlock)
  };
};

export const getVisibleCustomNavPages = (pages) =>
  (Array.isArray(pages) ? pages : [])
    .map(normalizeCustomPage)
    .filter((page) => page.isActive && page.showInNav && page.slug);
