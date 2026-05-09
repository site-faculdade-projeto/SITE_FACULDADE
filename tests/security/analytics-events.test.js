// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

const createAnalyticsRouter = ({ dbMock, jwtMock }) =>
  proxyquire('../../server/routes/analytics', {
    '../database': dbMock,
    '../jwt': jwtMock
  });

describe('Analytics events API', () => {
  it('aceita evento válido e retorna 202', async () => {
    const inserts = [];
    const dbMock = {
      async query(sql, params = []) {
        if (String(sql).toLowerCase().includes('insert into analytics_events')) {
          inserts.push(params);
          return [{ affectedRows: 1 }];
        }
        return [[]];
      }
    };
    const jwtMock = {
      verifyUserJwtSync: () => ({ id: 123 }),
      verifyAdminJwtSync: () => {
        throw new Error('invalid admin token');
      }
    };
    const app = express();
    app.use(express.json());
    app.use('/api/analytics', createAnalyticsRouter({ dbMock, jwtMock }));

    const response = await request(app)
      .post('/api/analytics/events')
      .set('Authorization', 'Bearer user-token')
      .send({
        event_name: 'page_view',
        page: '/checkout',
        metadata: { from: 'test' }
      });

    expect(response.status).toBe(202);
    expect(response.body.success).toBe(true);
    expect(response.body.accepted).toBe(1);
    expect(inserts.length).toBe(1);
    expect(inserts[0][0]).toBe('page_view');
    expect(inserts[0][1]).toBe('user');
  });

  it('rejeita evento inválido com 400', async () => {
    const dbMock = {
      async query() {
        return [[]];
      }
    };
    const jwtMock = {
      verifyUserJwtSync: () => {
        throw new Error('invalid user token');
      },
      verifyAdminJwtSync: () => {
        throw new Error('invalid admin token');
      }
    };
    const app = express();
    app.use(express.json());
    app.use('/api/analytics', createAnalyticsRouter({ dbMock, jwtMock }));

    const response = await request(app)
      .post('/api/analytics/events')
      .send({
        event_name: '!!',
        metadata: { from: 'test' }
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});
