// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

process.env.NODE_ENV = 'test';

const createRouterStub = () => {
  const router = express.Router();
  return router;
};

const createApp = (dbMock) =>
  proxyquire('../../server/server', {
    './database': dbMock,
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

describe('Health check detalhado', () => {
  it('retorna 200 quando o banco responde', async () => {
    const dbMock = {
      async query(sql) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('from site_settings')) return [[]];
        if (normalized.includes('select 1 as ok')) return [[{ ok: 1 }]];
        if (normalized.includes('create table')) return [{ affectedRows: 0 }];
        if (normalized.includes('insert into')) return [{ affectedRows: 1 }];
        return [[]];
      }
    };
    const app = createApp(dbMock);

    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.services.database).toBe('ok');
  });

  it('retorna 503 quando o banco falha no health check', async () => {
    const dbMock = {
      async query(sql) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('from site_settings')) return [[]];
        if (normalized.includes('select 1 as ok')) throw new Error('db down');
        if (normalized.includes('create table')) return [{ affectedRows: 0 }];
        if (normalized.includes('insert into')) return [{ affectedRows: 1 }];
        return [[]];
      }
    };
    const app = createApp(dbMock);

    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body.ok).toBe(false);
    expect(response.body.services.database).toBe('down');
  });
});
