import { getApiBaseUrl } from './mediaUrl';

const SESSION_KEY = 'ArtesaoConectadoAnalyticsSessionId';
const CSRF_STORAGE_KEY = 'Artesão ConectadoCsrfToken';

const createSessionId = () => {
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now()}_${random}`;
};

export const getAnalyticsSessionId = () => {
  if (typeof window === 'undefined') return 'server';
  const existing = window.sessionStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const generated = createSessionId();
  window.sessionStorage.setItem(SESSION_KEY, generated);
  return generated;
};

const getStoredCsrfToken = () => {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage.getItem(CSRF_STORAGE_KEY) || '';
};

const ensureCsrfToken = async () => {
  if (typeof window === 'undefined') return '';
  const existing = getStoredCsrfToken();
  if (existing) return existing;

  try {
    const apiBase = getApiBaseUrl();
    const response = await fetch(`${apiBase}/api/auth/csrf`, {
      method: 'GET',
      credentials: 'include'
    });
    if (!response.ok) return '';
    const data = await response.json().catch(() => ({}));
    const csrfToken = String(data?.csrfToken || '').trim();
    if (csrfToken) {
      window.sessionStorage.setItem(CSRF_STORAGE_KEY, csrfToken);
    }
    return csrfToken;
  } catch (_) {
    return '';
  }
};

const postEvent = async (payload) => {
  const apiBase = getApiBaseUrl();
const endpoint = `${apiBase}/api/analytics/events`;
  const token = window.localStorage.getItem('Artesão ConectadoToken') || window.localStorage.getItem('ArtesaoConectadoToken');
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
