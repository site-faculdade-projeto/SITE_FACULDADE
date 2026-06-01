const { registerAdminAnomalyAlert } = require('./alertService');

const mutationBuckets = new Map();

const ADMIN_LOGIN_ALLOWED_START_HOUR = Number(process.env.ADMIN_LOGIN_ALLOWED_START_HOUR || 6);
const ADMIN_LOGIN_ALLOWED_END_HOUR = Number(process.env.ADMIN_LOGIN_ALLOWED_END_HOUR || 22);
const ADMIN_MUTATION_WINDOW_MS = Number(process.env.ADMIN_MUTATION_WINDOW_MS || 5 * 60 * 1000);
const ADMIN_MUTATION_THRESHOLD = Number(process.env.ADMIN_MUTATION_THRESHOLD || 20);

const now = () => Date.now();

const isHourInsideRange = (hour, start, end) => {
  if (start === end) return true;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
};

const isUnusualAdminLoginHour = (date = new Date()) => {
  const hour = date.getHours();
  return !isHourInsideRange(hour, ADMIN_LOGIN_ALLOWED_START_HOUR, ADMIN_LOGIN_ALLOWED_END_HOUR);
};

const registerAdminLoginEvent = async (payload = {}) => {
  try {
    const loginDate = payload.loginAt ? new Date(payload.loginAt) : new Date();
    if (!isUnusualAdminLoginHour(loginDate)) {
      return { triggered: false };
    }

    const alertPayload = {
      type: 'ADMIN_LOGIN_UNUSUAL_HOUR',
      adminId: payload.adminId || null,
      email: payload.email || null,
      ipAddress: payload.ipAddress || null,
      userAgent: payload.userAgent || null,
      loginHour: loginDate.getHours(),
      source: payload.source || 'admin-auth'
    };
    await registerAdminAnomalyAlert(
      alertPayload,
      `ADMIN_LOGIN_UNUSUAL_HOUR_${payload.adminId || payload.email || 'unknown'}`
    );
    return { triggered: true, details: alertPayload };
  } catch (error) {
    console.error('Falha ao avaliar anomalia de login admin:', error);
    return { triggered: false };
  }
};

const registerAdminMutationEvent = async (payload = {}) => {
  try {
    if (!payload.adminId) return { triggered: false };
    const key = String(payload.adminId);
    const timestamps = mutationBuckets.get(key) || [];
    const cutoff = now() - ADMIN_MUTATION_WINDOW_MS;
    const next = timestamps.filter((ts) => ts >= cutoff);
    next.push(now());
    mutationBuckets.set(key, next);

    if (next.length < ADMIN_MUTATION_THRESHOLD) {
      return { triggered: false };
    }

    const alertPayload = {
      type: 'ADMIN_MASS_MUTATION',
      adminId: payload.adminId,
      adminRole: payload.adminRole || null,
      count: next.length,
      windowMs: ADMIN_MUTATION_WINDOW_MS,
      method: payload.method || null,
      path: payload.path || null,
      ipAddress: payload.ipAddress || null
    };
    await registerAdminAnomalyAlert(alertPayload, `ADMIN_MASS_MUTATION_${key}`);
    return { triggered: true, details: alertPayload };
  } catch (error) {
    console.error('Falha ao avaliar anomalia de mutações admin:', error);
    return { triggered: false };
  }
};

const registerAdminPermissionChangeEvent = async (payload = {}) => {
  try {
    const alertPayload = {
      type: 'ADMIN_PERMISSION_CHANGE',
      adminId: payload.adminId || null,
      actorRole: payload.actorRole || null,
      targetAdminId: payload.targetAdminId || null,
      oldRole: payload.oldRole || null,
      newRole: payload.newRole || null,
      oldIsActive: payload.oldIsActive,
      newIsActive: payload.newIsActive,
      ipAddress: payload.ipAddress || null
    };
    await registerAdminAnomalyAlert(
      alertPayload,
      `ADMIN_PERMISSION_CHANGE_${payload.adminId || 'unknown'}_${payload.targetAdminId || 'unknown'}`
    );
    return { triggered: true, details: alertPayload };
  } catch (error) {
    console.error('Falha ao enviar alerta de mudança de permissão admin:', error);
    return { triggered: false };
  }
};

module.exports = {
  isUnusualAdminLoginHour,
  registerAdminLoginEvent,
  registerAdminMutationEvent,
  registerAdminPermissionChangeEvent
};
