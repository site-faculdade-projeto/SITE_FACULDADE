const toNormalizedString = (value) => String(value ?? '').trim().toLowerCase();

export const isActiveFlag = (value) => {
  if (value === null || value === undefined || value === '') return true;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = toNormalizedString(value);
  if (normalized === '0' || normalized === 'false' || normalized === 'no' || normalized === 'off') {
    return false;
  }
  if (normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on') {
    return true;
  }
  return Boolean(value);
};

export const isCategoryPublic = (category) => isActiveFlag(category?.is_active);
