// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru().noPreserveCache();

const originalEnv = { ...process.env };

const restoreEnv = () => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) {
      delete process.env[key];
    }
  }
  for (const [key, value] of Object.entries(originalEnv)) {
    process.env[key] = value;
  }
};

afterEach(() => {
  restoreEnv();
});

describe('Fallbacks seguros', () => {
  it('usa jsonTransport no auth em ambiente nao produtivo sem credenciais SMTP', async () => {
    process.env.NODE_ENV = 'test';
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    let capturedTransportConfig = null;
    const authRoutes = proxyquire('../../server/routes/auth', {
      nodemailer: {
        createTransport: (config) => {
          capturedTransportConfig = config;
          return { sendMail: async () => ({ accepted: [] }) };
        }
      },
      '../database': {
        async query() {
          return [[]];
        }
      },
      '../jwt': {
        signUserJwt: () => 'user-token',
        signAdminJwt: () => 'admin-token',
        verifyUserJwt: () => ({}),
        verifyAdminJwt: (_token, cb) => cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' })
      },
      '../services/adminSecurityService': {
        registerAdminLoginEvent: async () => ({ triggered: false, details: {} })
      }
    });

    const transport = await authRoutes.__private__.getTransporter();

    expect(transport).toBeTruthy();
    expect(capturedTransportConfig).toEqual({ jsonTransport: true });
  }, 15000);

  it('falha explicitamente no auth em producao sem credenciais SMTP', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    const authRoutes = proxyquire('../../server/routes/auth', {
      nodemailer: {
        createTransport: () => ({ sendMail: async () => ({ accepted: [] }) })
      },
      '../database': {
        async query() {
          return [[]];
        }
      },
      '../jwt': {
        signUserJwt: () => 'user-token',
        signAdminJwt: () => 'admin-token',
        verifyUserJwt: () => ({}),
        verifyAdminJwt: (_token, cb) => cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' })
      },
      '../services/adminSecurityService': {
        registerAdminLoginEvent: async () => ({ triggered: false, details: {} })
      }
    });

    await expect(authRoutes.__private__.getTransporter()).rejects.toThrow('SMTP não configurado para produção.');
  });

  it('nao usa mais o segredo fixo antigo do 2FA admin', () => {
    process.env.NODE_ENV = 'test';
    delete process.env.ADMIN_2FA_HASH_SECRET;
    delete process.env.JWT_SECRET;

    const authRoutes = proxyquire('../../server/routes/auth', {
      nodemailer: {
        createTransport: () => ({ sendMail: async () => ({ accepted: [] }) })
      },
      '../database': {
        async query() {
          return [[]];
        }
      },
      '../jwt': {
        signUserJwt: () => 'user-token',
        signAdminJwt: () => 'admin-token',
        verifyUserJwt: () => ({}),
        verifyAdminJwt: (_token, cb) => cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' })
      },
      '../services/adminSecurityService': {
        registerAdminLoginEvent: async () => ({ triggered: false, details: {} })
      }
    });

    const secret = authRoutes.__private__.getAdminTwoFactorHashSecret();
    expect(secret).toBeTruthy();
    expect(secret).not.toBe('Bela Amori-admin-2fa');
  });

  it('usa placeholder efemero no Mercado Pago fora de producao e falha em producao sem token', () => {
    process.env.NODE_ENV = 'test';
    delete process.env.MP_ACCESS_TOKEN;

    const paymentRoutes = proxyquire('../../server/routes/payment', {
      mercadopago: {
        MercadoPagoConfig: class MercadoPagoConfig {},
        Payment: class Payment {}
      },
      '../database': {},
      '../services/cashbackService': {
        calculateCashback: () => 0
      },
      '../services/erpIntegrationService': {
        scheduleOrderPush: async () => {}
      },
      '../services/stockAlertService': {
        processPendingStockAlertsForItems: async () => {}
      },
      '../jwt': {
        verifyUserJwt: (_token, cb) => cb(null, { id: 1, sessionId: 'sess-user-1' })
      },
      nodemailer: {
        createTransport: () => ({ sendMail: async () => ({ accepted: [] }) })
      }
    });

    const nonProdToken = paymentRoutes.__private__.resolveMercadoPagoAccessToken('');
    expect(nonProdToken).toContain('dev-mp-placeholder-');
    expect(nonProdToken).not.toBe('TEST-00000000-0000-0000-0000-000000000000');

    process.env.NODE_ENV = 'production';
    expect(() => paymentRoutes.__private__.resolveMercadoPagoAccessToken('')).toThrow('MP_ACCESS_TOKEN não configurado para produção.');
  });
});
