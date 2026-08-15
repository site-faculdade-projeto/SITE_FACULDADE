const db = require('../database');
const { enqueueTask } = require('./eventQueue');

let observabilityReady = false;

const normalizeString = (value, fallback = '') => {
  if (value === undefined || value === null) return fallback;
  const parsed = String(value).trim();
  return parsed || fallback;
};

const safeJson = (value) => {
  try {
    return JSON.stringify(value ?? {});
  } catch {
    return JSON.stringify({ message: 'payload_not_serializable' });
  }
};

const ensureObservabilityTables = async () => {
  if (observabilityReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS system_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      action VARCHAR(120) NOT NULL,
      severity ENUM('info', 'warning', 'error', 'critical') NOT NULL DEFAULT 'info',
      source VARCHAR(120) NULL,
      actor_type VARCHAR(30) NULL,
      actor_id VARCHAR(120) NULL,
      ip_address VARCHAR(45) NULL,
      user_agent VARCHAR(255) NULL,
      details JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS security_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      action VARCHAR(120) NOT NULL,
      severity ENUM('info', 'warning', 'error', 'critical') NOT NULL DEFAULT 'warning',
      source VARCHAR(120) NULL,
      actor_type VARCHAR(30) NULL,
      actor_id VARCHAR(120) NULL,
      ip_address VARCHAR(45) NULL,
      user_agent VARCHAR(255) NULL,
      details JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT NULL,
      action VARCHAR(120) NOT NULL,
      entity_type VARCHAR(80) NULL,
      entity_id VARCHAR(120) NULL,
      old_value JSON NULL,
      new_value JSON NULL,
      ip_address VARCHAR(45) NULL,
      details JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS analytics_events (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      event_name VARCHAR(120) NOT NULL,
      actor_type VARCHAR(30) NULL,
      actor_id VARCHAR(120) NULL,
      session_id VARCHAR(120) NULL,
      page VARCHAR(255) NULL,
      metadata JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS performance_metrics (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      metric_name VARCHAR(120) NOT NULL,
      route VARCHAR(255) NULL,
      method VARCHAR(10) NULL,
      duration_ms DECIMAL(10, 2) NULL,
      status_code INT NULL,
      metadata JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  observabilityReady = true;
};

const writeLogByCategory = async (category, payload) => {
  const {
    action,
    severity,
    source,
    actorType,
    actorId,
    ipAddress,
    userAgent,
    details,
    adminId,
    entityType,
    entityId,
    oldValue,
    newValue
  } = payload;

  if (category === 'security') {
    await db.query(
      `INSERT INTO security_logs (action, severity, source, actor_type, actor_id, ip_address, user_agent, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [action, severity, source, actorType, actorId, ipAddress, userAgent, safeJson(details)]
    );
    return;
  }

  if (category === 'admin') {
    await db.query(
      `INSERT INTO admin_logs (admin_id, action, entity_type, entity_id, old_value, new_value, ip_address, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        adminId ?? null,
        action,
        entityType || null,
        entityId || null,
        safeJson(oldValue),
        safeJson(newValue),
        ipAddress || null,
        safeJson(details)
      ]
    );
    return;
  }

  await db.query(
    `INSERT INTO system_logs (action, severity, source, actor_type, actor_id, ip_address, user_agent, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [action, severity, source, actorType, actorId, ipAddress, userAgent, safeJson(details)]
  );
};

const recordEvent = async (input = {}) => {
  try {
    await ensureObservabilityTables();
    const category = normalizeString(input.category, 'system').toLowerCase();
    const action = normalizeString(input.action, 'UNSPECIFIED_EVENT');
    const severity = normalizeString(input.severity, category === 'security' ? 'warning' : 'info').toLowerCase();
    const source = normalizeString(input.source, 'api');
    const actorType = normalizeString(input.actorType, 'system');
    const actorId = input.actorId === undefined || input.actorId === null ? null : String(input.actorId);
    const ipAddress = normalizeString(input.ipAddress, null);
    const userAgent = normalizeString(input.userAgent, null);
    const details = input.details || {};

    await writeLogByCategory(category, {
      action,
      severity,
      source,
      actorType,
      actorId,
      ipAddress,
      userAgent,
      details,
      adminId: input.adminId,
      entityType: input.entityType,
      entityId: input.entityId,
      oldValue: input.oldValue,
      newValue: input.newValue
    });

    if (input.mirrorToAudit !== false) {
      await db.query(
        'INSERT INTO audit_logs (admin_id, action, details) VALUES (?, ?, ?)',
        [input.adminId || null, action, safeJson(details)]
      );
    }
  } catch (error) {
    console.error('Falha ao registrar evento:', error);
  }
};

const recordPerformanceMetric = async (input = {}) => {
  try {
    await ensureObservabilityTables();
    const metricName = normalizeString(input.metricName, 'http_request');
    const route = normalizeString(input.route, null);
    const method = normalizeString(input.method, null);
    const durationMsRaw = Number(input.durationMs);
    const durationMs = Number.isFinite(durationMsRaw) ? Number(durationMsRaw.toFixed(2)) : null;
    const statusCodeRaw = Number(input.statusCode);
    const statusCode = Number.isInteger(statusCodeRaw) ? statusCodeRaw : null;
    const metadata = input.metadata || {};

    await db.query(
      `INSERT INTO performance_metrics (metric_name, route, method, duration_ms, status_code, metadata)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [metricName, route, method, durationMs, statusCode, safeJson(metadata)]
    );
  } catch (error) {
    console.error('Falha ao registrar métrica de performance:', error);
  }
};

const enqueueEvent = (input = {}) =>
  enqueueTask(() => recordEvent(input), `recordEvent:${input?.action || 'UNKNOWN'}`);

const enqueuePerformanceMetric = (input = {}) =>
  enqueueTask(() => recordPerformanceMetric(input), `recordPerformance:${input?.metricName || 'http_request'}`);

module.exports = {
  recordEvent,
  recordPerformanceMetric,
  enqueueEvent,
  enqueuePerformanceMetric
};
