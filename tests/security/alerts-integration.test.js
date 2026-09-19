// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

process.env.NODE_ENV = 'test';

const createEmptyRouter = () => express.Router();

const createAuthRouterWithBoom = () => {
  const router = express.Router();
  router.get('/boom', () => {
    throw new Error('boom');
  });
  return router;
};

const createApp = ({ dbMock, alertSpy }) =>
  proxyquire('../../server/server', {
    './database': dbMock,
    './jwt': {
      verifyAdminJwtSync: () => ({ isAdmin: true })
    },
    './services/eventService': {
      enqueueEvent: async () => {},
      enqueuePerformanceMetric: async () => {}
    },
    './services/alertService': {
      registerRateLimitEvent: async () => {},
      register5xxEvent: async (payload) => {
        alertSpy.fiveXX.push(payload);
      },
      registerHealthcheckFailure: async (payload) => {
        alertSpy.healthFailure.push(payload);
      },
      registerHealthcheckSuccess: () => {
        alertSpy.healthSuccess += 1;
      }
    },
    './routes/auth': createAuthRouterWithBoom(),
    './routes/user': createEmptyRouter(),
    './routes/products': createEmptyRouter(),
    './routes/settings': createEmptyRouter(),
    './routes/admin': createEmptyRouter(),
    './routes/wishlist': createEmptyRouter(),
    './routes/newsletter': createEmptyRouter(),
    './routes/stockAlerts': createEmptyRouter(),
    './routes/shipping': createEmptyRouter(),
    './routes/payment': createEmptyRouter(),
    './routes/orders': createEmptyRouter(),
    './routes/cashback': createEmptyRouter(),
    './routes/coupons': createEmptyRouter(),
    './routes/wallet': createEmptyRouter(),
    './routes/reviews': createEmptyRouter(),
    './routes/qa': createEmptyRouter(),
    './routes/simulations': createEmptyRouter(),
    './routes/upload': createEmptyRouter(),
    './routes/search': createEmptyRouter(),
    './routes/banners': createEmptyRouter(),
    './routes/customPages': createEmptyRouter(),
    './routes/analytics': createEmptyRouter(),
    './routes/erp': createEmptyRouter(),
    './routes/olist': createEmptyRouter(),
    './routes/artisan': createEmptyRouter(),
    './routes/adminArtisan': createEmptyRouter(),
    './routes/publicArtisan': createEmptyRouter()
  });

describe('Alertas automáticos críticos', () => {
  it('dispara rotina de alerta em falha do health check', async () => {
    const alertSpy = { fiveXX: [], healthFailure: [], healthSuccess: 0 };
    const dbMock = {
      async query(sql) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('from site_settings')) return [[]];
        if (normalized.includes('select 1 as ok')) throw new Error('db unavailable');
        return [[]];
      }
    };
    const app = createApp({ dbMock, alertSpy });

    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(alertSpy.healthFailure.length).toBeGreaterThan(0);
  });

  it('dispara rotina de alerta quando ocorre erro 5xx em rota api', async () => {
    const alertSpy = { fiveXX: [], healthFailure: [], healthSuccess: 0 };
    const dbMock = {
      async query(sql) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('from site_settings')) return [[]];
        if (normalized.includes('select 1 as ok')) return [[{ ok: 1 }]];
        return [[]];
      }
    };
    const app = createApp({ dbMock, alertSpy });

    const response = await request(app).get('/api/auth/boom');
    expect(response.status).toBe(500);
    expect(alertSpy.fiveXX.length).toBeGreaterThan(0);
    expect(alertSpy.fiveXX[0].path).toContain('/api/auth/boom');
  });
});
