const getImageValue = (value) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return value.url || value.src || value.path || value.thumb || '';
  }
  return '';
};

export const getCartItemProductImage = (item) => {
  if (!item || typeof item !== 'object') return '';

  const primaryGalleryImage = Array.isArray(item.images)
    ? getImageValue(item.images[0])
    : '';

  return (
    primaryGalleryImage
    || getImageValue(item.image)
    || getImageValue(item.imageThumb)
    || ''
  );
};
