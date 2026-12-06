const COOKIE_CONSENT_STORAGE_KEY = 'ArtesaoConectadoCookieConsentV1';
const COOKIE_CONSENT_VERSION = 1;

const defaultPreferences = Object.freeze({
  essential: true,
  functional: false,
  analytics: false,
  marketing: false
});

const ensureBoolean = (value, fallback = false) => {
  if (typeof value === 'boolean') return value;
  return fallback;
};

const normalizePreferences = (input) => ({
  essential: true,
  functional: ensureBoolean(input?.functional, false),
  analytics: ensureBoolean(input?.analytics, false),
  marketing: ensureBoolean(input?.marketing, false)
});

export const COOKIE_CATEGORIES = Object.freeze({
  ESSENTIAL: 'essential',
  FUNCTIONAL: 'functional',
  ANALYTICS: 'analytics',
  MARKETING: 'marketing'
});

export const getDefaultCookiePreferences = () => ({ ...defaultPreferences });

export const readCookieConsent = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const preferences = normalizePreferences(parsed.preferences || parsed);
    return {
      version: Number(parsed.version) || COOKIE_CONSENT_VERSION,
      status: String(parsed.status || 'custom'),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      preferences
    };
  } catch {
    return null;
  }
};

export const writeCookieConsent = (payload) => {
  if (typeof window === 'undefined') return null;
  const preferences = normalizePreferences(payload?.preferences);
  const consent = {
    version: COOKIE_CONSENT_VERSION,
    status: String(payload?.status || 'custom'),
    updatedAt: new Date().toISOString(),
    preferences
  };
  localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
  window.dispatchEvent(new CustomEvent('cookie-consent-updated', { detail: consent }));
  return consent;
};

export const hasCookieConsent = () => Boolean(readCookieConsent());

export const isCookieCategoryAllowed = (category) => {
  const consent = readCookieConsent();
  if (!consent) {
    return category === COOKIE_CATEGORIES.ESSENTIAL;
  }
  if (category === COOKIE_CATEGORIES.ESSENTIAL) return true;
  return Boolean(consent.preferences?.[category]);
};

export const revokeCommonTrackingCookies = () => {
  if (typeof document === 'undefined') return;
  const names = [
    '_ga',
    '_gid',
    '_gat',
    '_fbp',
    '_gcl_au',
    '_hjSessionUser',
    '_hjSession'
  ];
  const hostname = window.location.hostname;
  const parts = hostname.split('.');
  const domainCandidates = [hostname];
  if (parts.length > 1) {
    domainCandidates.push(`.${parts.slice(-2).join('.')}`);
  }
  names.forEach((name) => {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    domainCandidates.forEach((domain) => {
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}`;
    });
  });
};

export const applyCookieConsentSideEffects = (consent) => {
  if (!consent?.preferences?.analytics || !consent?.preferences?.marketing) {
    revokeCommonTrackingCookies();
  }
};
