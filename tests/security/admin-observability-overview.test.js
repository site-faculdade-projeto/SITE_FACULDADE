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

describe('Admin observability overview', () => {
  it('retorna resumo consolidado quando tabelas existem', async () => {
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
        if (normalized.includes('from security_logs')) return [[{ total: 100, recent: 20 }]];
        if (normalized.includes('from system_logs')) return [[{ total: 50, criticalRecent: 3 }]];
        if (normalized.includes('from analytics_events') && normalized.includes('count(*) as total')) return [[{ total: 500, recent: 200 }]];
        if (normalized.includes('from performance_metrics') && normalized.includes('avg(duration_ms)')) return [[{ total: 80, avgDurationMs: 430.4, slowCount: 4 }]];
        if (normalized.includes('from performance_metrics') && normalized.includes('group by route')) return [[{ route: '/api/health', method: 'get', avgDurationMs: 900, hits: 10 }]];
        if (normalized.includes('from analytics_events') && normalized.includes('group by event_name')) return [[{ event_name: 'page_view', total: 120 }]];
        return [[]];
      }
    };
    const app = express();
    app.use(express.json());
    app.use('/api/admin', createRouter(dbMock));

    const response = await request(app)
      .get('/api/admin/observability/overview')
      .set('Authorization', 'Bearer token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.summary.securityLogsTotal).toBe(100);
    expect(response.body.summary.performanceAvgDurationMs24h).toBe(430.4);
    expect(response.body.slowRoutes.length).toBe(1);
    expect(response.body.topAnalyticsEvents.length).toBe(1);
  });

  it('retorna payload vazio quando tabelas ainda nao existem', async () => {
    const missingTableError = Object.assign(new Error('Table does not exist'), { code: 'ER_NO_SUCH_TABLE' });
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
        if (normalized.includes('from security_logs')) throw missingTableError;
        return [[]];
      }
    };
    const app = express();
    app.use(express.json());
    app.use('/api/admin', createRouter(dbMock));

    const response = await request(app)
      .get('/api/admin/observability/overview')
      .set('Authorization', 'Bearer token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.summary.securityLogsTotal).toBe(0);
    expect(response.body.slowRoutes).toEqual([]);
    expect(response.body.topAnalyticsEvents).toEqual([]);
  });
});
