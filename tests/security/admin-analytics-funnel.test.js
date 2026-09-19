// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

const createRouter = (dbMock) => {
  const jwtMock = {
    verifyAdminJwt: (token, cb) => cb(null, { isAdmin: true, adminId: 1, sessionId: 'session-ok' })
  };
  const adminAccess = proxyquire('../../server/middleware/adminAccess', {
    '../database': dbMock,
    '../jwt': jwtMock
  });

  return proxyquire('../../server/routes/admin', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../services/adminSecurityService': {
      registerAdminMutationEvent: async () => {},
      registerAdminPermissionChangeEvent: async () => {}
    },
    '../emailService': {
      sendCampaignEmail: async () => {}
    }
  });
};

describe('Admin analytics funnel summary', () => {
  it('retorna funil com taxas calculadas', async () => {
    const dbMock = {
      async query(sql) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('from admin_sessions')) return [[{ id: 1 }]];
        if (normalized.includes('update admin_sessions set last_active')) return [{ affectedRows: 1 }];
        if (normalized.includes('select id, name, email, role, is_active from admin_users')) {
          return [[{ id: 1, name: 'Admin', email: 'admin@test.com', role: 'superadmin', is_active: 1 }]];
        }
        if (normalized.includes('select id from admin_users where id = ? and is_active = 1')) return [[{ id: 1 }]];
        if (normalized.includes('select id, role from admin_users')) return [[{ id: 1, role: 'superadmin' }]];
        if (normalized.includes('from analytics_events') && normalized.includes("event_name = 'page_view'")) {
          return [[{
            pageViews: 100,
            productViews: 40,
            addToCart: 20,
            beginCheckout: 10,
            checkoutCompleted: 5
          }]];
        }
        return [[]];
      }
    };
    const app = express();
    app.use(express.json());
    app.use('/api/admin', createRouter(dbMock));

    const response = await request(app)
      .get('/api/admin/analytics/funnel-summary')
      .set('Authorization', 'Bearer token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.funnel.pageViews).toBe(100);
    expect(response.body.rates.productViewRate).toBe(40);
    expect(response.body.rates.addToCartRate).toBe(50);
    expect(response.body.rates.checkoutStartRate).toBe(50);
    expect(response.body.rates.checkoutSuccessRate).toBe(50);
  });
});
