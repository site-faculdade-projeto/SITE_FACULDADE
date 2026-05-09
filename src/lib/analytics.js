const SESSION_KEY = 'BelaAmoriAnalyticsSessionId';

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

const postEvent = async (payload) => {
  const endpoint = '/api/analytics/events';
  const token = window.localStorage.getItem('Bela AmoriToken') || window.localStorage.getItem('BelaAmoriToken');
  const headers = {
    'Content-Type': 'application/json',
    'X-Session-Id': getAnalyticsSessionId()
  };
  if (token) headers.Authorization = `Bearer ${token}`;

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

  if (options.beacon && navigator.sendBeacon) {
    try {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/analytics/events', blob);
      if (sent) return;
    } catch (_) {
      // Fallback to fetch.
    }
  }

  try {
    await postEvent(payload);
  } catch (error) {
    if (import.meta.env.DEV) {
      // Silent in production to avoid noisy console.
      console.debug('Falha ao enviar evento de analytics:', error?.message || error);
    }
  }
};
