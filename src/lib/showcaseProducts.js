export const SHOWCASE_PRODUCT_SOURCE_ECOMMERCE = 'ecommerce';
export const SHOWCASE_PRODUCT_SOURCE_ARTISAN = 'artisan';

export const buildShowcaseProductRef = (source, id) => {
  const normalizedSource = source === SHOWCASE_PRODUCT_SOURCE_ARTISAN
    ? SHOWCASE_PRODUCT_SOURCE_ARTISAN
    : SHOWCASE_PRODUCT_SOURCE_ECOMMERCE;
  const normalizedId = String(id || '').trim();
  if (!normalizedId) return '';
  return `${normalizedSource}:${normalizedId}`;
};

export const parseShowcaseProductRef = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (!raw.includes(':')) {
    return {
      source: SHOWCASE_PRODUCT_SOURCE_ECOMMERCE,
      id: raw
    };
  }

  const [source, ...rest] = raw.split(':');
  const normalizedId = rest.join(':').trim();
  if (!normalizedId) return null;

  return {
    source: source === SHOWCASE_PRODUCT_SOURCE_ARTISAN
      ? SHOWCASE_PRODUCT_SOURCE_ARTISAN
      : SHOWCASE_PRODUCT_SOURCE_ECOMMERCE,
    id: normalizedId
  };
};

export const normalizeShowcaseProductRefs = (refs, legacyProductIds = []) => {
  const rawRefs = Array.isArray(refs) ? refs : [];
  const next = rawRefs
    .map((ref) => {
      const parsed = parseShowcaseProductRef(ref);
      return parsed ? buildShowcaseProductRef(parsed.source, parsed.id) : '';
    })
    .filter(Boolean);

  if (next.length > 0) {
    return Array.from(new Set(next));
  }

  return Array.from(
    new Set(
      (Array.isArray(legacyProductIds) ? legacyProductIds : [])
        .map((id) => buildShowcaseProductRef(SHOWCASE_PRODUCT_SOURCE_ECOMMERCE, id))
        .filter(Boolean)
    )
  );
};

export const extractProductIdsBySource = (refs, source) => normalizeShowcaseProductRefs(refs)
  .map(parseShowcaseProductRef)
  .filter((entry) => entry?.source === source)
  .map((entry) => String(entry.id));

export const normalizeArtisanProductForShowcase = (product) => ({
  ...product,
  id: `artisan-${String(product?.id || '')}`,
  artisanId: String(product?.id || ''),
  category: String(product?.category_slug ?? product?.category_id ?? product?.category ?? ''),
  categoryId: String(product?.category_id ?? ''),
  categorySlug: String(product?.category_slug ?? ''),
  isArtisanProduct: true,
  imageThumb: String(product?.image || ''),
  image: String(product?.image || '')
});
