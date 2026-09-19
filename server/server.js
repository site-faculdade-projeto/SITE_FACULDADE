﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('./database');
const cache = require('./cache');
const { verifyAdminJwtSync } = require('./jwt');
const { enqueueEvent, enqueuePerformanceMetric } = require('./services/eventService');
const {
  registerRateLimitEvent,
  register5xxEvent,
  registerHealthcheckFailure,
  registerHealthcheckSuccess
} = require('./services/alertService');
const { buildStatusSnapshot } = require('./services/statusService');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const productRoutes = require('./routes/products');
const settingsRoutes = require('./routes/settings');
const adminRoutes = require('./routes/admin');
const wishlistRoutes = require('./routes/wishlist');
const newsletterRoutes = require('./routes/newsletter');
const stockAlertRoutes = require('./routes/stockAlerts');
const shippingRoutes = require('./routes/shipping');
const paymentRoutes = require('./routes/payment');
const ordersRoutes = require('./routes/orders');
const cashbackRoutes = require('./routes/cashback');
const couponRoutes = require('./routes/coupons');
const walletRoutes = require('./routes/wallet');
const reviewRoutes = require('./routes/reviews');
const qaRoutes = require('./routes/qa');
const simulationRoutes = require('./routes/simulations');
const uploadRoutes = require('./routes/upload');
const searchRoutes = require('./routes/search');
const bannerRoutes = require('./routes/banners');
const customPagesRoutes = require('./routes/customPages');
const analyticsRoutes = require('./routes/analytics');
const erpRoutes = require('./routes/erp');
const olistRoutes = require('./routes/olist');
const artisanRoutes = require('./routes/artisan');
const adminArtisanRoutes = require('./routes/adminArtisan');
const publicArtisanRoutes = require('./routes/publicArtisan');
const path = require('path');
const fs = require('fs');

const envName = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.join(__dirname, `.env.${envName}`) });
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';
const frontendBuildPath = path.resolve(__dirname, 'public');
const frontendIndexFile = path.join(frontendBuildPath, 'index.html');
const hasFrontendBuild = fs.existsSync(frontendIndexFile);
const csrfCookieName = 'ArtesaoConectadoCsrf';
const csrfHeaderName = 'x-csrf-token';

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  maxAge: 24 * 60 * 60 * 1000 // 1 dia
};

const getIpAddress = req => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

const normalizeIp = (value) => String(value || '').trim().replace(/^::ffff:/, '');

const parseTimestamp = (value) => {
  if (!value) return null;
  const ts = new Date(value).getTime();
  return Number.isFinite(ts) ? ts : null;
};

const computeMaintenanceActive = (cfg) => {
  const manualEnabled = Boolean(cfg.maintenanceEnabled);
  const scheduleEnabled = Boolean(cfg.maintenanceScheduleEnabled);
  const startTs = parseTimestamp(cfg.maintenanceWindowStart);
  const endTs = parseTimestamp(cfg.maintenanceWindowEnd);
  const now = Date.now();
  const scheduleActive = scheduleEnabled && startTs !== null && now >= startTs && (endTs === null || now <= endTs);
  return manualEnabled || scheduleActive;
};

const ipv4ToInt = (ip) => {
  const parts = String(ip).split('.').map(v => Number(v));
  if (parts.length !== 4 || parts.some(v => !Number.isInteger(v) || v < 0 || v > 255)) return null;
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
};

const ipMatchesEntry = (ipAddress, rawEntry) => {
  const ip = normalizeIp(ipAddress);
  const entry = normalizeIp(rawEntry);
  if (!ip || !entry) return false;
  if (entry === '*' || entry === ip) return true;
  if (!entry.includes('/')) return false;
  const [baseIp, prefixRaw] = entry.split('/');
  const prefix = Number(prefixRaw);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
  const ipInt = ipv4ToInt(ip);
  const baseInt = ipv4ToInt(baseIp);
  if (ipInt === null || baseInt === null) return false;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return ((ipInt & mask) >>> 0) === ((baseInt & mask) >>> 0);
};

const parseWhitelist = (rawValue) =>
  String(rawValue || '')
    .split(/[\n,;\r\t ]+/)
    .map(v => v.trim())
    .filter(Boolean);

const isUnknownColumnError = (error) => {
  const code = String(error?.code || '');
  const msg = String(error?.message || '').toLowerCase();
  return code === 'ER_BAD_FIELD_ERROR' || msg.includes('unknown column');
};

const MAINTENANCE_CACHE_KEY = 'maintenance_config';
const MAINTENANCE_CACHE_TTL_SECONDS = 15;
const DEFAULT_MAINTENANCE_CONFIG = Object.freeze({
  maintenanceEnabled: false,
  maintenanceScheduleEnabled: false,
  maintenanceWindowStart: null,
  maintenanceWindowEnd: null,
  maintenanceIpWhitelist: null,
  maintenanceTitle: null,
  maintenanceMessage: null,
  maintenanceEstimatedEnd: null,
  maintenanceShowContact: true,
  maintenanceContactEmail: null,
  maintenanceContactPhone: null,
  maintenanceCtaLabel: null,
  maintenanceCtaUrl: null
});

const loadMaintenanceConfig = async () => {
  const cachedConfig = cache.get(MAINTENANCE_CACHE_KEY);
  if (cachedConfig) {
    return cachedConfig;
  }
  try {
    const [rows] = await db.query(`
      SELECT
        maintenance_enabled AS maintenanceEnabled,
        maintenance_schedule_enabled AS maintenanceScheduleEnabled,
        maintenance_window_start AS maintenanceWindowStart,
        maintenance_window_end AS maintenanceWindowEnd,
        maintenance_ip_whitelist AS maintenanceIpWhitelist,
        maintenance_title AS maintenanceTitle,
        maintenance_message AS maintenanceMessage,
        maintenance_estimated_end AS maintenanceEstimatedEnd,
        maintenance_show_contact AS maintenanceShowContact,
        maintenance_contact_email AS maintenanceContactEmail,
        maintenance_contact_phone AS maintenanceContactPhone,
        maintenance_cta_label AS maintenanceCtaLabel,
        maintenance_cta_url AS maintenanceCtaUrl
      FROM site_settings
      LIMIT 1
    `);
    const row = rows[0] || {};
    const maintenanceConfig = {
      maintenanceEnabled: Boolean(Number(row.maintenanceEnabled ?? 0)),
      maintenanceScheduleEnabled: Boolean(Number(row.maintenanceScheduleEnabled ?? 0)),
      maintenanceWindowStart: row.maintenanceWindowStart || null,
      maintenanceWindowEnd: row.maintenanceWindowEnd || null,
      maintenanceIpWhitelist: row.maintenanceIpWhitelist || null,
      maintenanceTitle: row.maintenanceTitle || null,
      maintenanceMessage: row.maintenanceMessage || null,
      maintenanceEstimatedEnd: row.maintenanceEstimatedEnd || null,
      maintenanceShowContact: Boolean(Number(row.maintenanceShowContact ?? 1)),
      maintenanceContactEmail: row.maintenanceContactEmail || null,
      maintenanceContactPhone: row.maintenanceContactPhone || null,
      maintenanceCtaLabel: row.maintenanceCtaLabel || null,
      maintenanceCtaUrl: row.maintenanceCtaUrl || null
    };
    cache.set(MAINTENANCE_CACHE_KEY, maintenanceConfig, MAINTENANCE_CACHE_TTL_SECONDS);
    return maintenanceConfig;
  } catch (error) {
    if (!isUnknownColumnError(error)) {
      console.error('Erro ao carregar configuração de manutenção:', error);
    }
    const fallbackConfig = { ...DEFAULT_MAINTENANCE_CONFIG };
    cache.set(MAINTENANCE_CACHE_KEY, fallbackConfig, MAINTENANCE_CACHE_TTL_SECONDS);
    return fallbackConfig;
  }
};

const isAdminRequest = req => {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return false;
  try {
    const decoded = verifyAdminJwtSync(token);
    return Boolean(decoded?.isAdmin || decoded?.adminId || decoded?.role === 'admin');
  } catch {
    return false;
  }
};

app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", "data:", "https:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https:"],
      fontSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https:"],
      scriptSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  frameguard: { action: 'deny' },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  permissionsPolicy: {
    features: {
      accelerometer: [],
      camera: [],
      geolocation: [],
      gyroscope: [],
      magnetometer: [],
      microphone: [],
      midi: [],
      payment: [],
      usb: [],
      xrSpatialTracking: []
    }
  },
  crossOriginResourcePolicy: false,
  // Required for OAuth popup flows (Google GIS) to communicate with opener.
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  hsts: isProduction ? {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  } : false
}));
app.use((req, res, next) => {
  if (!isProduction) return next();
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (req.secure || forwardedProto === 'https') return next();
  const host = req.headers.host;
  return res.redirect(301, `https://${host}${req.originalUrl}`);
});
app.use(express.json({
  limit: '2mb', // Limite restrito para prevencao de DoS
  verify: (req, res, buf) => {
    if (buf && buf.length > 0) {
      req.rawBody = buf.toString('utf8');
    }
  }
}));
app.use(cookieParser());
const parseAllowedOrigins = (rawValue) =>
  String(rawValue || '')
    .split(/[,\s;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

const explicitAllowedOrigins = parseAllowedOrigins(process.env.FRONTEND_URL);
if (explicitAllowedOrigins.length === 0) {
  explicitAllowedOrigins.push('http://localhost:3000');
}

const isPrivateLanHost = (host) => {
  const normalized = String(host || '').trim();
  return /^192\.168\.\d{1,3}\.\d{1,3}$/.test(normalized)
    || /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized)
    || /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(normalized);
};

const isDevLocalOrigin = (origin) => {
  try {
    const parsed = new URL(origin);
    const host = String(parsed.hostname || '').toLowerCase();
    const protocolOk = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    if (!protocolOk) return false;
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true;
    return isPrivateLanHost(host);
  } catch {
    return false;
  }
};

app.use(cors({
  origin: (origin, callback) => {
    // Requests sem Origin (curl, health checks internos) continuam permitidos.
    if (!origin) return callback(null, true);
    if (explicitAllowedOrigins.includes(origin)) return callback(null, true);
    if (!isProduction && isDevLocalOrigin(origin)) return callback(null, true);
    return callback(new Error('Origem não permitida por CORS'));
  },
  credentials: true, // Allow cookies
}));
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - startedAt;
    const durationMs = Number(elapsedNs) / 1e6;
    enqueuePerformanceMetric({
      metricName: 'http_request',
      route: req.originalUrl?.split('?')[0] || req.path || '',
      method: req.method,
      durationMs,
      statusCode: res.statusCode,
      metadata: {
        contentLength: Number(res.getHeader('content-length') || 0) || 0
      }
    });
  });
  return next();
});
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const method = String(req.method || '').toUpperCase();
    const requestPath = String(req.originalUrl || req.path || '').split('?')[0];
    return (
      requestPath.startsWith('/api/admin/chat')
      || requestPath.startsWith('/api/auth/admin/verify')
      || (method === 'GET' && requestPath.startsWith('/api/auth/csrf'))
    );
  },
  handler: async (req, res) => {
    const ipAddress = getIpAddress(req);
    enqueueEvent({
      category: 'security',
      action: 'RATE_LIMIT_EXCEEDED',
      severity: 'warning',
      source: 'server-rate-limit',
      actorType: 'ip',
      actorId: ipAddress || null,
      ipAddress,
      userAgent: (req.headers['user-agent'] || '').slice(0, 255),
      details: {
        path: req.originalUrl,
        method: req.method
      }
    });
    await registerRateLimitEvent({
      ipAddress,
      path: req.originalUrl,
      method: req.method
    });
    res.status(429).json({ success: false, message: 'Muitas requisições. Tente novamente em alguns minutos.' });
  }
}));
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  const method = req.method ? req.method.toUpperCase() : 'GET';
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return next();
  if (req.path === '/api/auth/csrf') return next();
  if (req.path.startsWith('/api/admin/upload') || req.path.startsWith('/api/upload') || req.path.startsWith('/api/analytics/events')) return next(); // Bypasses CSRF for file uploads and analytics
  
  const cookieToken = req.cookies ? req.cookies[csrfCookieName] : null;
  const headerToken = req.headers[csrfHeaderName] || req.headers[csrfHeaderName.toLowerCase()];
  
  if (!cookieToken || !headerToken) {
    console.error(`CSRF Failed: Missing token. Cookie: ${!!cookieToken}, Header: ${!!headerToken}, Path: ${req.path}`);
    return res.status(403).json({ success: false, message: 'CSRF token ausente ou inválido.' });
  }
  const cookieValue = String(cookieToken);
  const headerValue = String(headerToken);
  if (cookieValue.length !== headerValue.length) {
    console.error(`CSRF Failed: Length mismatch. Path: ${req.path}`);
    return res.status(403).json({ success: false, message: 'CSRF token inválido.' });
  }
  const cookieBuffer = Buffer.from(cookieValue);
  const headerBuffer = Buffer.from(headerValue);
  if (!crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
    console.error(`CSRF Failed: Timing safe equal mismatch. Path: ${req.path}`);
    return res.status(403).json({ success: false, message: 'CSRF token inválido.' });
  }
  return next();
});
app.use(async (req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  if (['OPTIONS', 'HEAD'].includes(req.method?.toUpperCase())) return next();

  const maintenanceConfig = await loadMaintenanceConfig();
  const maintenanceActive = computeMaintenanceActive(maintenanceConfig);
  if (!maintenanceActive) return next();

  const requestIp = normalizeIp(getIpAddress(req));
  const whitelistEntries = parseWhitelist(maintenanceConfig.maintenanceIpWhitelist);
  const whitelistedIp = whitelistEntries.some(entry => ipMatchesEntry(requestIp, entry));
  if (whitelistedIp) return next();

  const bypassPaths = [
    '/api/settings/public',
    '/api/auth/csrf',
    '/api/auth/admin/login',
    '/api/auth/admin/login/verify-2fa',
    '/api/auth/admin/trusted-ips',
    '/api/auth/admin/trusted-ips/'
  ];
  const pathAllowed = bypassPaths.some(p => req.path === p || req.path.startsWith(p));
  if (pathAllowed) return next();
  if (req.path.startsWith('/api/admin') || req.path.startsWith('/api/settings') || req.path.startsWith('/api/upload')) return next();
  if (isAdminRequest(req)) return next();

  if (maintenanceConfig.maintenanceEstimatedEnd) {
    const retryAt = new Date(maintenanceConfig.maintenanceEstimatedEnd).getTime();
    if (Number.isFinite(retryAt) && retryAt > Date.now()) {
      res.set('Retry-After', String(Math.ceil((retryAt - Date.now()) / 1000)));
    }
  }
  return res.status(503).json({
    success: false,
    maintenance: true,
    message: maintenanceConfig.maintenanceMessage || 'Estamos em manutenção no momento.',
    maintenanceConfig: { ...maintenanceConfig, maintenanceActive }
  });
});

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  fallthrough: true,
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }
}));
app.use('/uploads', (req, res) => {
  res.status(404);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.type('text/plain; charset=utf-8');
  res.send('Upload not found');
});
if (hasFrontendBuild) {
  app.use(express.static(frontendBuildPath));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/stock-alerts', stockAlertRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/cashback-rules', cashbackRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/qa', qaRoutes);
app.use('/api/simulations', simulationRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/custom-pages', customPagesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/erp', erpRoutes);
app.use('/api/olist', olistRoutes);
app.use('/api/artisan', artisanRoutes);
app.use('/api/admin/artisan', adminArtisanRoutes);
app.use('/api/public/artisan', publicArtisanRoutes);

// Detailed API Health Check
// Initialize and patch DB on startup
const initializeDb = async () => {
  try {
    const ensureColumn = async (table, column, definition) => {
      const [rows] = await db.query(
        `SELECT COUNT(*) as count
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column]
      );

      if (rows[0].count === 0) {
        await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        console.log(`[Startup] Added ${table}.${column}.`);
      }
    };

    const getColumnIndexes = async (table, column) => {
      const [rows] = await db.query(
        `SELECT INDEX_NAME as indexName, NON_UNIQUE as nonUnique
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
         ORDER BY INDEX_NAME ASC`,
        [table, column]
      );
      return rows;
    };

    // Keep `users.cpf` nullable and ensure only one unique index exists.
    const cpfIndexes = await getColumnIndexes('users', 'cpf');
    const uniqueCpfIndexes = cpfIndexes.filter((row) => Number(row.nonUnique) === 0);
    const primaryCpfIndex = uniqueCpfIndexes.some((row) => row.indexName === 'cpf')
      ? 'cpf'
      : (uniqueCpfIndexes[0]?.indexName || null);

    for (const index of uniqueCpfIndexes) {
      if (index.indexName !== primaryCpfIndex) {
        await db.query(`ALTER TABLE users DROP INDEX ${index.indexName}`);
        console.log(`[Startup] Removed duplicate users.cpf index: ${index.indexName}.`);
      }
    }

    await db.query('ALTER TABLE users MODIFY cpf CHAR(11) NULL');

    if (!primaryCpfIndex) {
      await db.query('ALTER TABLE users ADD UNIQUE INDEX cpf (cpf)');
      console.log('[Startup] Added unique index users.cpf.');
    }

    console.log('[Startup] Verified users.cpf as nullable with a single unique index.');

    await db.query(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('[Startup] Verified suppliers table.');

    await db.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        session_token VARCHAR(255) NOT NULL,
        device_type VARCHAR(50),
        browser VARCHAR(100),
        os VARCHAR(100),
        ip_address VARCHAR(45),
        last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_sessions_user_token (user_id, session_token),
        INDEX idx_user_sessions_last_active (last_active),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('[Startup] Verified user_sessions table.');

    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sender_admin_id INT NOT NULL,
        recipient_admin_id INT NOT NULL,
        message_text TEXT NOT NULL,
        should_pop_on_recipient TINYINT(1) NOT NULL DEFAULT 1,
        read_at TIMESTAMP NULL DEFAULT NULL,
        sender_deleted_at TIMESTAMP NULL DEFAULT NULL,
        recipient_deleted_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_admin_chat_sender_recipient (sender_admin_id, recipient_admin_id, id),
        INDEX idx_admin_chat_recipient_unread (recipient_admin_id, read_at, id),
        INDEX idx_admin_chat_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('[Startup] Verified admin_chat_messages table.');
    await ensureColumn('admin_chat_messages', 'should_pop_on_recipient', 'TINYINT(1) NOT NULL DEFAULT 1');
    await ensureColumn('admin_chat_messages', 'sender_deleted_at', 'TIMESTAMP NULL DEFAULT NULL');
    await ensureColumn('admin_chat_messages', 'recipient_deleted_at', 'TIMESTAMP NULL DEFAULT NULL');
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_chat_typing_status (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sender_admin_id INT NOT NULL,
        recipient_admin_id INT NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_admin_chat_typing_pair (sender_admin_id, recipient_admin_id),
        INDEX idx_admin_chat_typing_recipient (recipient_admin_id, expires_at),
        INDEX idx_admin_chat_typing_sender (sender_admin_id, expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('[Startup] Verified admin_chat_typing_status table.');

    await ensureColumn('products', 'supplier_id', 'INT NULL');
    await ensureColumn('products', 'observations', 'TEXT NULL');
    await ensureColumn('products', 'saved_kits', 'LONGTEXT NULL');

    await db.query(`
      ALTER TABLE products
      ADD CONSTRAINT fk_products_supplier_id
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
    `).catch(() => {});
    
    // Check and add variation shipping fields to product_color_options
    await ensureColumn('product_color_options', 'packaging_type', 'VARCHAR(50) DEFAULT "envelope"');
    await ensureColumn('product_color_options', 'weight', 'DECIMAL(10,3) DEFAULT NULL');
    await ensureColumn('product_color_options', 'width', 'DECIMAL(10,2) DEFAULT NULL');
    await ensureColumn('product_color_options', 'height', 'DECIMAL(10,2) DEFAULT NULL');
    await ensureColumn('product_color_options', 'depth', 'DECIMAL(10,2) DEFAULT NULL');
    await ensureColumn('shipping_packages', 'image_path', 'VARCHAR(500) DEFAULT NULL');

    // Clear existing dummy CPFs
    await db.query('UPDATE users SET cpf = NULL WHERE cpf = "00000000000" OR (cpf LIKE "17%" AND length(cpf) = 11)');
  } catch (error) {
    console.log('[Startup] DB Patching info/error:', error.message);
  }
};
if (process.env.NODE_ENV !== 'test') {
  initializeDb();
}

app.get('/api/health', async (req, res) => {
  const startedAt = Date.now();
  try {
    await db.query('SELECT 1 AS ok');
    registerHealthcheckSuccess();
    return res.json({
      ok: true,
      uptimeSeconds: Math.floor(process.uptime()),
      responseTimeMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
      services: {
        database: 'ok'
      }
    });
  } catch (error) {
    enqueueEvent({
      category: 'system',
      action: 'HEALTHCHECK_FAILED',
      severity: 'error',
      source: 'healthcheck',
      actorType: 'system',
      details: {
        message: error?.message || 'unknown_error'
      }
    });
    await registerHealthcheckFailure({
      message: error?.message || 'healthcheck_failed'
    });
    return res.status(503).json({
      ok: false,
      uptimeSeconds: Math.floor(process.uptime()),
      responseTimeMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
      services: {
        database: 'down'
      }
    });
  }
});

// Detailed dependencies status
app.get('/api/status', async (req, res) => {
  const snapshot = await buildStatusSnapshot();
  if (snapshot.ok) {
    return res.json(snapshot);
  }
  return res.status(503).json(snapshot);
});

// Frontend SPA fallback for non-API routes
app.get(/^\/(?!api\/).*/, (req, res) => {
  if (!hasFrontendBuild) {
    return res.status(200).send('API online');
  }
  return res.sendFile(frontendIndexFile);
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  enqueueEvent({
    category: 'system',
    action: 'UNHANDLED_API_ERROR',
    severity: 'error',
    source: 'express-error-middleware',
    actorType: 'system',
    ipAddress: getIpAddress(req),
    userAgent: (req.headers['user-agent'] || '').slice(0, 255),
    details: {
      method: req.method,
      path: req.originalUrl,
      message: err?.message || 'internal_error'
    }
  });
  register5xxEvent({
    method: req.method,
    path: req.originalUrl,
    statusCode: 500
  });
  res.status(500).json({ 
    success: false, 
    message: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message 
  });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
  });

  // Keep process alive only in runtime mode
  setInterval(() => {}, 1000);

  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });

  process.on('exit', (code) => {
    console.log(`Process exited with code: ${code}`);
  });
}

module.exports = app;
