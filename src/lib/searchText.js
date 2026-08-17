const DIACRITICS_REGEX = /[\u0300-\u036f]/g;
const NON_ALPHANUMERIC_REGEX = /[^a-z0-9\s]/gi;
const MULTISPACE_REGEX = /\s+/g;
const COMPACT_SPACES_REGEX = /\s+/g;
const SHORT_WORD_MAX_LENGTH = 5;
const MEDIUM_WORD_MAX_LENGTH = 9;

const clampInteger = (value, min, max, fallback) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

export const getDefaultSearchMatchingOptions = () => ({
  ignoreAccents: true,
  ignoreSpecialCharacters: true,
  ignoreWordSeparators: true,
  fuzzyEnabled: true,
  fuzzyShortWordDistance: 1,
  fuzzyMediumWordDistance: 2,
  fuzzyLongWordDistance: 3
});

export const normalizeSearchMatchingOptions = (value) => {
  const defaults = getDefaultSearchMatchingOptions();
  const next = { ...defaults, ...(value || {}) };
  return {
    ignoreAccents: next.ignoreAccents !== false,
    ignoreSpecialCharacters: next.ignoreSpecialCharacters !== false,
    ignoreWordSeparators: next.ignoreWordSeparators !== false,
    fuzzyEnabled: next.fuzzyEnabled !== false,
    fuzzyShortWordDistance: clampInteger(next.fuzzyShortWordDistance, 0, 2, defaults.fuzzyShortWordDistance),
    fuzzyMediumWordDistance: clampInteger(next.fuzzyMediumWordDistance, 0, 3, defaults.fuzzyMediumWordDistance),
    fuzzyLongWordDistance: clampInteger(next.fuzzyLongWordDistance, 0, 4, defaults.fuzzyLongWordDistance)
  };
};

export const normalizeSearchText = (value, options) => {
  const settings = normalizeSearchMatchingOptions(options);
  let normalized = String(value || '');

  if (settings.ignoreAccents) {
    normalized = normalized.normalize('NFD').replace(DIACRITICS_REGEX, '');
  }

  if (settings.ignoreSpecialCharacters) {
    normalized = normalized.replace(NON_ALPHANUMERIC_REGEX, ' ');
  }

  return normalized
    .toLowerCase()
    .replace(MULTISPACE_REGEX, ' ')
    .trim();
};

const getFuzzyThreshold = (value, options) => {
  const settings = normalizeSearchMatchingOptions(options);
  const length = String(value || '').length;
  if (length <= 2) return 0;
  if (length <= SHORT_WORD_MAX_LENGTH) return settings.fuzzyShortWordDistance;
  if (length <= MEDIUM_WORD_MAX_LENGTH) return settings.fuzzyMediumWordDistance;
  return settings.fuzzyLongWordDistance;
};

const getLevenshteinDistanceWithinLimit = (left, right, limit) => {
  if (left === right) return 0;
  if (Math.abs(left.length - right.length) > limit) return limit + 1;

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let smallestInRow = current[0];

    for (let column = 1; column <= right.length; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      const nextValue = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + substitutionCost
      );
      current[column] = nextValue;
      if (nextValue < smallestInRow) smallestInRow = nextValue;
    }

    if (smallestInRow > limit) return limit + 1;

    for (let column = 0; column <= right.length; column += 1) {
      previous[column] = current[column];
    }
  }

  return previous[right.length];
};

const isFuzzyTokenMatch = (sourceToken, queryToken, options) => {
  if (!sourceToken || !queryToken) return false;
  if (sourceToken.includes(queryToken) || queryToken.includes(sourceToken)) return true;

  const threshold = Math.min(getFuzzyThreshold(sourceToken, options), getFuzzyThreshold(queryToken, options));
  if (threshold <= 0) return false;

  return getLevenshteinDistanceWithinLimit(sourceToken, queryToken, threshold) <= threshold;
};

export const matchesSearchText = (source, query, options) => {
  const settings = normalizeSearchMatchingOptions(options);
  const normalizedSource = normalizeSearchText(source, settings);
  const normalizedQuery = normalizeSearchText(query, settings);

  if (!normalizedQuery) return true;
  if (!normalizedSource) return false;
  if (normalizedSource.includes(normalizedQuery)) return true;

  const compactSource = settings.ignoreWordSeparators ? normalizedSource.replace(COMPACT_SPACES_REGEX, '') : normalizedSource;
  const compactQuery = settings.ignoreWordSeparators ? normalizedQuery.replace(COMPACT_SPACES_REGEX, '') : normalizedQuery;
  if (settings.ignoreWordSeparators && compactQuery && compactSource.includes(compactQuery)) return true;

  if (settings.fuzzyEnabled && settings.ignoreWordSeparators && compactQuery && isFuzzyTokenMatch(compactSource, compactQuery, settings)) return true;

  const sourceTokens = normalizedSource.split(' ').filter(Boolean);
  const queryTokens = normalizedQuery.split(' ').filter(Boolean);
  return queryTokens.length > 0 && queryTokens.every((queryToken) => (
    sourceTokens.some((sourceToken) => (
      settings.fuzzyEnabled
        ? isFuzzyTokenMatch(sourceToken, queryToken, settings)
        : sourceToken.includes(queryToken)
    ))
  ));
};

export const getSearchRelevanceScore = (source, query, options) => {
  const settings = normalizeSearchMatchingOptions(options);
  const normalizedSource = normalizeSearchText(source, settings);
  const normalizedQuery = normalizeSearchText(query, settings);

  if (!normalizedQuery) return 0;
  if (!normalizedSource) return 9999;

  if (normalizedSource === normalizedQuery) return 1;
  if (normalizedSource.startsWith(normalizedQuery)) return 2;

  const sourceTokens = normalizedSource.split(' ').filter(Boolean);
  const queryTokens = normalizedQuery.split(' ').filter(Boolean);
  if (queryTokens.length === 1 && sourceTokens.includes(queryTokens[0])) return 3;

  if (normalizedSource.includes(normalizedQuery)) return 4;

  const compactSource = settings.ignoreWordSeparators ? normalizedSource.replace(COMPACT_SPACES_REGEX, '') : normalizedSource;
  const compactQuery = settings.ignoreWordSeparators ? normalizedQuery.replace(COMPACT_SPACES_REGEX, '') : normalizedQuery;
  
  if (settings.ignoreWordSeparators && compactQuery && compactSource.includes(compactQuery)) return 5;

  if (!settings.fuzzyEnabled) return 9999;
  
  if (queryTokens.length > 0) {
      let allFuzzyMatch = true;
      let totalDistance = 0;
      
      for (const queryToken of queryTokens) {
          let tokenBestDistance = 9999;
          const threshold = getFuzzyThreshold(queryToken, settings);
          
          for (const sourceToken of sourceTokens) {
              if (sourceToken === queryToken) {
                  tokenBestDistance = 0;
                  break;
              }
              if (sourceToken.includes(queryToken)) {
                  tokenBestDistance = 0.5;
                  continue;
              }
              
              const distance = getLevenshteinDistanceWithinLimit(sourceToken, queryToken, threshold);
              if (distance <= threshold && distance < tokenBestDistance) {
                  tokenBestDistance = distance;
              }
          }
          
          if (tokenBestDistance > threshold && tokenBestDistance !== 0.5) {
              allFuzzyMatch = false;
              break;
          }
          totalDistance += tokenBestDistance;
      }
      
      if (allFuzzyMatch) {
          return 10 + totalDistance;
      }
  }

  return 9999;
};
