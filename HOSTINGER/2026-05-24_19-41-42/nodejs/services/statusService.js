const db = require('../database');

const hasValue = (value) => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
};

const getSettingsSnapshot = async () => {
  try {
    const [rows] = await db.query(
      `SELECT
        smtp_host, smtp_port, smtp_user, smtp_pass,
        orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass,
        mp_access_token, mp_public_key
       FROM site_settings
       LIMIT 1`
    );
    return rows[0] || {};
  } catch (error) {
    return {};
  }
};

const buildStatusSnapshot = async () => {
  const startedAt = Date.now();
  const snapshot = {
    ok: false,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    responseTimeMs: 0,
    services: {
      database: 'down',
      smtp: 'not_configured',
      payments: 'not_configured'
    }
  };

  try {
    await db.query('SELECT 1 AS ok');
    snapshot.services.database = 'ok';
  } catch (error) {
    snapshot.services.database = 'down';
  }

  const settings = await getSettingsSnapshot();
  const hasSmtp =
    (hasValue(settings.smtp_host) && hasValue(settings.smtp_user) && hasValue(settings.smtp_pass)) ||
    (hasValue(settings.orders_smtp_host) && hasValue(settings.orders_smtp_user) && hasValue(settings.orders_smtp_pass));
  const hasPayment = hasValue(settings.mp_access_token) && hasValue(settings.mp_public_key);

  snapshot.services.smtp = hasSmtp ? 'configured' : 'not_configured';
  snapshot.services.payments = hasPayment ? 'configured' : 'not_configured';
  snapshot.ok = snapshot.services.database === 'ok';
  snapshot.responseTimeMs = Date.now() - startedAt;

  return snapshot;
};

module.exports = {
  buildStatusSnapshot
};
