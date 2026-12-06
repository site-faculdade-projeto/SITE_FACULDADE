const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

const trimTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

const isLocalHost = (hostname) => LOCAL_HOSTS.has(String(hostname || '').toLowerCase());

const rewriteLocalhostUrlForCurrentHost = (value) => {
  if (typeof window === 'undefined') return value;
  try {
    const parsed = new URL(value);
    if (!isLocalHost(parsed.hostname)) return value;
    const currentOrigin = trimTrailingSlash(window.location.origin);
    if (!currentOrigin) return value;
    const current = new URL(currentOrigin);
    parsed.protocol = current.protocol;
    parsed.hostname = current.hostname;
    parsed.port = current.port;
    return parsed.toString();
  } catch {
    return value;
  }
};

export const getApiBaseUrl = () => {
  const envApiBase = trimTrailingSlash(import.meta.env.VITE_API_URL);
  const browserFallbackApiBase = typeof window !== 'undefined'
    ? trimTrailingSlash(window.location.origin)
    : 'http://localhost:5000';
  const preferredBase = envApiBase || browserFallbackApiBase;
  return trimTrailingSlash(rewriteLocalhostUrlForCurrentHost(preferredBase));
};

export const resolveMediaUrl = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:') || raw.startsWith('blob:')) return raw;

  if (/^https?:\/\//i.test(raw)) {
    return rewriteLocalhostUrlForCurrentHost(raw);
  }

  const apiBase = getApiBaseUrl();
  if (raw.startsWith('/')) {
    return `${apiBase}${raw}`;
  }
  return `${apiBase}/${raw}`;
};
