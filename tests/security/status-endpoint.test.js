// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

process.env.NODE_ENV = 'test';

const createRouterStub = () => express.Router();

const createApp = ({ dbMock, statusSnapshot }) =>
  proxyquire('../../server/server', {
    './database': dbMock,
    './services/statusService': {
      buildStatusSnapshot: async () => statusSnapshot
    },
    './services/alertService': {
      registerRateLimitEvent: async () => {},
      register5xxEvent: async () => {},
      registerHealthcheckFailure: async () => {},
      registerHealthcheckSuccess: () => {}
    },
    './jwt': {
      verifyAdminJwtSync: () => ({ isAdmin: true })
    },
    './routes/auth': createRouterStub(),
    './routes/user': createRouterStub(),
    './routes/products': createRouterStub(),
    './routes/settings': createRouterStub(),
    './routes/admin': createRouterStub(),
    './routes/wishlist': createRouterStub(),
    './routes/newsletter': createRouterStub(),
    './routes/stockAlerts': createRouterStub(),
    './routes/shipping': createRouterStub(),
    './routes/payment': createRouterStub(),
    './routes/orders': createRouterStub(),
    './routes/cashback': createRouterStub(),
    './routes/coupons': createRouterStub(),
    './routes/wallet': createRouterStub(),
    './routes/reviews': createRouterStub(),
    './routes/qa': createRouterStub(),
    './routes/simulations': createRouterStub(),
    './routes/upload': createRouterStub(),
    './routes/search': createRouterStub(),
    './routes/banners': createRouterStub(),
    './routes/customPages': createRouterStub(),
    './routes/analytics': createRouterStub(),
    './routes/erp': createRouterStub(),
    './routes/olist': createRouterStub(),
    './routes/artisan': createRouterStub(),
    './routes/adminArtisan': createRouterStub(),
    './routes/publicArtisan': createRouterStub()
  });

describe('Status endpoint detalhado', () => {
  it('retorna 200 com dependencias configuradas', async () => {
    const app = createApp({
      dbMock: { async query() { return [[]]; } },
      statusSnapshot: {
        ok: true,
        services: {
          database: 'ok',
          smtp: 'configured',
          payments: 'configured'
        }
      }
    });
    const response = await request(app).get('/api/status');
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.services.database).toBe('ok');
    expect(response.body.services.smtp).toBe('configured');
    expect(response.body.services.payments).toBe('configured');
  });

  it('retorna 503 quando banco esta indisponivel', async () => {
    const app = createApp({
      dbMock: { async query() { return [[]]; } },
      statusSnapshot: {
        ok: false,
        services: {
          database: 'down',
          smtp: 'not_configured',
          payments: 'not_configured'
        }
      }
    });
    const response = await request(app).get('/api/status');
    expect(response.status).toBe(503);
    expect(response.body.ok).toBe(false);
    expect(response.body.services.database).toBe('down');
  });
});
