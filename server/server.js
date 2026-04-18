const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('./database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const productRoutes = require('./routes/products');
const settingsRoutes = require('./routes/settings');
const adminRoutes = require('./routes/admin');
const wishlistRoutes = require('./routes/wishlist');
const newsletterRoutes = require('./routes/newsletter');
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
const path = require('path');

const envName = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.join(__dirname, `.env.${envName}`) });
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';
const csrfCookieName = 'bibiMixCsrf';
const csrfHeaderName = 'x-csrf-token';

const getIpAddress = req => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

let auditReady = false;
const ensureAuditLogsTable = async () => {
  if (auditReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT NULL,
      action VARCHAR(100) NOT NULL,
      details JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  auditReady = true;
};

const logAudit = async (action, details) => {
  try {
    await ensureAuditLogsTable();
    await db.query(
      'INSERT INTO audit_logs (admin_id, action, details) VALUES (?, ?, ?)',
      [null, action, JSON.stringify(details || {})]
    );
  } catch (error) {
    console.error('Erro ao registrar auditoria:', error);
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
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true, // Allow cookies
}));
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: async (req, res) => {
    const ipAddress = getIpAddress(req);
    await logAudit('RATE_LIMIT_EXCEEDED', {
      ipAddress,
      path: req.originalUrl,
      method: req.method,
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    });
    res.status(429).json({ success: false, message: 'Muitas requisições. Tente novamente em alguns minutos.' });
  }
}));
app.use((req, res, next) => {
  if (!req.path.startsWith('/api')) return next();
  const method = req.method ? req.method.toUpperCase() : 'GET';
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return next();
  if (req.path === '/api/auth/csrf') return next();
  const cookieToken = req.cookies ? req.cookies[csrfCookieName] : null;
  const headerToken = req.headers[csrfHeaderName] || req.headers[csrfHeaderName.toLowerCase()];
  if (!cookieToken || !headerToken) {
    return res.status(403).json({ success: false, message: 'CSRF token inválido.' });
  }
  const cookieValue = String(cookieToken);
  const headerValue = String(headerToken);
  if (cookieValue.length !== headerValue.length) {
    return res.status(403).json({ success: false, message: 'CSRF token inválido.' });
  }
  const cookieBuffer = Buffer.from(cookieValue);
  const headerBuffer = Buffer.from(headerValue);
  if (!crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
    return res.status(403).json({ success: false, message: 'CSRF token inválido.' });
  }
  return next();
});

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/newsletter', newsletterRoutes);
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

// Basic Health Check
app.get('/', (req, res) => {
  res.send('BibiMix API Running');
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message 
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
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
