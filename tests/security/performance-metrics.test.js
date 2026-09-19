// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

process.env.NODE_ENV = 'test';

const createRouterStub = () => express.Router();

const createApp = (dbMock, performanceCalls) =>
  proxyquire('../../server/server', {
    './database': dbMock,
    './services/alertService': {
      registerRateLimitEvent: async () => {},
      register5xxEvent: async () => {},
      registerHealthcheckFailure: async () => {},
      registerHealthcheckSuccess: () => {}
    },
    './services/eventService': {
      enqueueEvent: async () => {},
      enqueuePerformanceMetric: async (payload) => {
        performanceCalls.push(payload);
      }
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

describe('Métricas de performance HTTP', () => {
  it('registra métrica para requisição de API', async () => {
    const performanceCalls = [];
    const dbMock = {
      async query(sql, params = []) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('from site_settings')) return [[]];
        if (normalized.includes('select 1 as ok')) return [[{ ok: 1 }]];
        if (normalized.includes('create table')) return [{ affectedRows: 0 }];
        if (normalized.includes('insert into')) return [{ affectedRows: 1 }];
        return [[]];
      }
    };
    const app = createApp(dbMock, performanceCalls);

    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(performanceCalls.length).toBeGreaterThan(0);
    const firstMetric = performanceCalls[0];
    expect(firstMetric.metricName).toBe('http_request');
    expect(firstMetric.route).toBe('/api/health');
    expect(firstMetric.method).toBe('GET');
    expect(Number(firstMetric.durationMs)).toBeGreaterThanOrEqual(0);
    expect(firstMetric.statusCode).toBe(200);
  });
});
