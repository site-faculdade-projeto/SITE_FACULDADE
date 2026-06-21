const nodemailer = require('nodemailer');
const db = require('../database');

const cooldownByKey = new Map();
const counters = {
  fiveXX: [],
  rateLimit: [],
  healthConsecutiveFailures: 0
};

const ALERT_COOLDOWN_MS = Number(process.env.ALERT_COOLDOWN_MS || 5 * 60 * 1000);
const ALERT_5XX_THRESHOLD = Number(process.env.ALERT_5XX_THRESHOLD || 10);
const ALERT_5XX_WINDOW_MS = Number(process.env.ALERT_5XX_WINDOW_MS || 5 * 60 * 1000);
const ALERT_RATE_LIMIT_THRESHOLD = Number(process.env.ALERT_RATE_LIMIT_THRESHOLD || 20);
const ALERT_RATE_LIMIT_WINDOW_MS = Number(process.env.ALERT_RATE_LIMIT_WINDOW_MS || 5 * 60 * 1000);
const ALERT_HEALTHCHECK_FAILURE_THRESHOLD = Number(process.env.ALERT_HEALTHCHECK_FAILURE_THRESHOLD || 3);

const now = () => Date.now();

const pruneWindow = (entries, windowMs) => {
  const limit = now() - windowMs;
  return entries.filter((ts) => ts >= limit);
};

const canSendByCooldown = (key) => {
  const lastSentAt = cooldownByKey.get(key) || 0;
  if ((now() - lastSentAt) < ALERT_COOLDOWN_MS) return false;
  cooldownByKey.set(key, now());
  return true;
};

const getAlertEmailSettings = async () => {
  const [rows] = await db.query(
    `SELECT
      orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from,
      smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from,
      orders_notification_email
     FROM site_settings
     LIMIT 1`
  );
  return rows[0] || null;
};

const sendEmailAlert = async ({ subject, content }) => {
  try {
    const settings = await getAlertEmailSettings();
    const host = settings?.orders_smtp_host || settings?.smtp_host;
    const port = Number(settings?.orders_smtp_port || settings?.smtp_port || 587);
    const user = settings?.orders_smtp_user || settings?.smtp_user;
    const pass = settings?.orders_smtp_pass || settings?.smtp_pass;
    const secure = Boolean(settings?.orders_smtp_secure ?? settings?.smtp_secure ?? (port === 465));
    const from = settings?.orders_email_from || settings?.email_from || user;
    const to = process.env.ALERT_TO_EMAIL || settings?.orders_notification_email || settings?.email_from;

    if (!host || !to) {
      return false;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
      tls: { rejectUnauthorized: false }
    });

    await transporter.sendMail({
      from,
      to,
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; color: #111;">
          <h2 style="margin-bottom: 8px;">Alerta Crítico - Monitoramento Interno</h2>
          <pre style="white-space: pre-wrap; background: #f6f8fa; padding: 12px; border-radius: 8px;">${content}</pre>
        </div>
      `
    });
    return true;
  } catch (error) {
    console.error('Falha ao enviar alerta crítico por email:', error.message);
    return false;
  }
};

const serializeAlert = (type, payload) =>
  JSON.stringify(
    {
      type,
      timestamp: new Date().toISOString(),
      ...payload
    },
    null,
    2
  );

const triggerAlert = async (type, payload, cooldownKey = type) => {
  if (!canSendByCooldown(cooldownKey)) return false;
  return sendEmailAlert({
    subject: `[ALERTA] ${type}`,
    content: serializeAlert(type, payload)
  });
};

const registerRateLimitEvent = async (payload = {}) => {
  counters.rateLimit.push(now());
  counters.rateLimit = pruneWindow(counters.rateLimit, ALERT_RATE_LIMIT_WINDOW_MS);
  if (counters.rateLimit.length >= ALERT_RATE_LIMIT_THRESHOLD) {
    await triggerAlert('RATE_LIMIT_SPIKE', {
      count: counters.rateLimit.length,
      windowMs: ALERT_RATE_LIMIT_WINDOW_MS,
      path: payload.path || null,
      method: payload.method || null,
      ipAddress: payload.ipAddress || null
    });
  }
};

const register5xxEvent = async (payload = {}) => {
  counters.fiveXX.push(now());
  counters.fiveXX = pruneWindow(counters.fiveXX, ALERT_5XX_WINDOW_MS);
  if (counters.fiveXX.length >= ALERT_5XX_THRESHOLD) {
    await triggerAlert('HTTP_5XX_SPIKE', {
      count: counters.fiveXX.length,
      windowMs: ALERT_5XX_WINDOW_MS,
      path: payload.path || null,
      method: payload.method || null,
      statusCode: payload.statusCode || 500
    });
  }
};

const registerHealthcheckFailure = async (payload = {}) => {
  counters.healthConsecutiveFailures += 1;
  if (counters.healthConsecutiveFailures >= ALERT_HEALTHCHECK_FAILURE_THRESHOLD) {
    await triggerAlert(
      'HEALTHCHECK_FAILURE',
      {
        consecutiveFailures: counters.healthConsecutiveFailures,
        message: payload.message || 'healthcheck_failed'
      },
      'HEALTHCHECK_FAILURE'
    );
  }
};

const registerHealthcheckSuccess = () => {
  counters.healthConsecutiveFailures = 0;
};

const registerAdminAnomalyAlert = async (payload = {}, cooldownKey = 'ADMIN_SECURITY_ANOMALY') => {
  const type = payload.type || 'ADMIN_SECURITY_ANOMALY';
  return triggerAlert(type, payload, cooldownKey);
};

module.exports = {
  registerRateLimitEvent,
  register5xxEvent,
  registerHealthcheckFailure,
  registerHealthcheckSuccess,
  registerAdminAnomalyAlert
};
