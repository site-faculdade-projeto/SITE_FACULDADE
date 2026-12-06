import { getApiBaseUrl } from './mediaUrl';

const trimTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

const SESSION_KEYS = [
  'ArtesaoConectadoAnalyticsSessionId',
  'BelaAmoriAnalyticsSessionId'
];

const CSRF_STORAGE_KEYS = [
  'Artesão ConectadoCsrfToken',
  'ArtesaoConectadoCsrfToken',
  'Bela AmoriCsrfToken',
  'BelaAmoriCsrfToken'
];

const TOKEN_STORAGE_KEYS = [
  'Artesão ConectadoToken',
  'ArtesaoConectadoToken',
  'Bela AmoriToken',
  'BelaAmoriToken'
];

const getStorageValue = (storage, keys) => {
  for (const key of keys) {
    const value = storage.getItem(key);
    if (value) return value;
  }
  return '';
};

const setStorageValue = (storage, keys, value) => {
  keys.forEach((key) => storage.setItem(key, value));
};

const buildApiUrl = (path) => {
  const apiBase = trimTrailingSlash(getApiBaseUrl());
  if (typeof window === 'undefined') return `${apiBase}${path}`;
  const origin = trimTrailingSlash(window.location.origin);
  if (origin && apiBase === origin) return path;
  return `${apiBase}${path}`;
};

const createSessionId = () => {
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now()}_${random}`;
};

export const getAnalyticsSessionId = () => {
  if (typeof window === 'undefined') return 'server';
  const existing = getStorageValue(window.sessionStorage, SESSION_KEYS);
  if (existing) return existing;
  const generated = createSessionId();
  setStorageValue(window.sessionStorage, SESSION_KEYS, generated);
  return generated;
};

const getStoredCsrfToken = () => {
  if (typeof window === 'undefined') return '';
  return getStorageValue(window.sessionStorage, CSRF_STORAGE_KEYS);
};

const ensureCsrfToken = async () => {
  if (typeof window === 'undefined') return '';
  const existing = getStoredCsrfToken();
  if (existing) return existing;

  try {
    const response = await fetch(buildApiUrl('/api/auth/csrf'), {
      method: 'GET',
      credentials: 'include'
    });
    if (!response.ok) return '';
    const data = await response.json().catch(() => ({}));
    const csrfToken = String(data?.csrfToken || '').trim();
    if (csrfToken) {
      setStorageValue(window.sessionStorage, CSRF_STORAGE_KEYS, csrfToken);
    }
    return csrfToken;
  } catch (_) {
    return '';
  }
};

const postEvent = async (payload) => {
  const endpoint = buildApiUrl('/api/analytics/events');
  const token = getStorageValue(window.localStorage, TOKEN_STORAGE_KEYS);
  const csrfToken = await ensureCsrfToken();
  const headers = {
    'Content-Type': 'application/json',
    'X-Session-Id': getAnalyticsSessionId()
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

  await fetch(endpoint, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
    keepalive: true
  });
};

export const trackEvent = async (eventName, metadata = {}, options = {}) => {
  if (typeof window === 'undefined') return;
  const payload = {
    event_name: String(eventName || '').trim(),
    page: window.location.pathname,
    session_id: getAnalyticsSessionId(),
    metadata
  };
  if (!payload.event_name) return;

  try {
    await postEvent(payload);
  } catch (error) {
    if (import.meta.env.DEV) {
      // Silent in production to avoid noisy console.
      console.debug('Falha ao enviar evento de analytics:', error?.message || error);
    }
  }
};
