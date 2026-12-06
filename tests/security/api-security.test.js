﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.NODE_ENV = 'test';

const state = {
  nextOrderId: 100,
  nextUserId: 10,
  userSessions: new Map(),
  products: new Map(),
  lastInsertedUser: null
};

const dbMock = {
  async query(sql, params = []) {
    const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();

    if (normalized.includes('information_schema.columns')) return [[{ count: 1 }]];
    if (normalized.includes('information_schema.tables')) return [[{ count: 1 }]];
    if (normalized.includes('select id from user_sessions where user_id = ? and session_token = ?')) {
      const [userId, sessionToken] = params;
      const found = state.userSessions.get(String(userId)) === sessionToken;
      return [found ? [{ id: 1 }] : []];
    }
    if (normalized.includes('select id from user_sessions where user_id = ? limit 1')) {
      const [userId] = params;
      const found = state.userSessions.has(String(userId));
      return [found ? [{ id: 1 }] : []];
    }
    if (normalized.includes('delete from user_sessions where user_id = ? and session_token = ?')) {
      const [userId, sessionToken] = params;
      if (state.userSessions.get(String(userId)) === sessionToken) {
        state.userSessions.delete(String(userId));
      }
      return [{ affectedRows: 1 }];
    }
    if (normalized.includes('select id from users where id = ? limit 1')) return [[{ id: Number(params[0]) }]];
    if (normalized.includes('select id, price, promotional_price, stock, is_active, name from products where id in (?)')) {
      const ids = Array.isArray(params[0]) ? params[0] : [];
      const rows = ids.map((id) => state.products.get(Number(id))).filter(Boolean);
      return [rows];
    }
    if (normalized.includes('select id from addresses where user_id = ?')) return [[{ id: 1 }]];
    if (normalized.includes('update products set stock = stock - ? where id = ? and stock >= ?')) {
      const [quantity, productId] = params;
      const product = state.products.get(Number(productId));
      if (!product || Number(product.stock) < Number(quantity)) {
        return [{ affectedRows: 0 }];
      }
      product.stock -= Number(quantity);
      state.products.set(Number(productId), product);
      return [{ affectedRows: 1 }];
    }
    if (normalized.includes('update products set stock = stock + ? where id = ?')) {
      const [quantity, productId] = params;
      const product = state.products.get(Number(productId));
      if (product) {
        product.stock += Number(quantity);
        state.products.set(Number(productId), product);
      }
      return [{ affectedRows: 1 }];
    }
    if (normalized.includes('insert into order_items')) return [{ affectedRows: 1 }];
    if (normalized.includes('insert into payments')) return [{ affectedRows: 1 }];
    if (normalized.includes('update orders set status = ? where id = ?')) return [{ affectedRows: 1 }];
    if (normalized.includes('insert into antifraud_checks')) return [{ insertId: 1 }];
    if (normalized.includes('update antifraud_checks set order_id = ? where id = ?')) return [{ affectedRows: 1 }];
    if (normalized.includes('insert into audit_logs')) return [{ affectedRows: 1 }];
    if (normalized.includes('create table')) return [{ affectedRows: 0 }];
    if (normalized.includes('select id from users where email = ? or cpf = ?')) return [[]];
    if (normalized.includes('insert into users')) {
      state.nextUserId += 1;
      state.lastInsertedUser = params;
      return [{ insertId: state.nextUserId }];
    }
    if (normalized.includes('select smtp_host')) return [[]];
    if (normalized.includes('select * from users where email = ?')) return [[]];
    if (normalized.includes('select count(*) as count from orders where deleted_at is null')) return [[{ count: 0 }]];
    if (normalized.includes('from orders o') && normalized.includes('where o.user_id = ?')) return [[]];
    if (normalized.includes('where oi.order_id in (?)')) return [[]];
    if (normalized.includes('select * from admin_users where email = ?')) return [[]];
    if (normalized.includes('select id from admin_sessions')) return [[]];
    if (normalized.includes('select id, name, slug, is_active, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height from categories where is_active = 1 order by name')) {
      return [[{
        id: 1,
        name: 'Brinquedos',
        slug: 'brinquedos',
        is_active: 1,
        image_path: null,
        display_shape: 'round',
        display_svg_path: '',
        image_fit_mode: 'cover',
        display_size: 32,
        display_width: null,
        display_height: null
      }]];
    }
    if (normalized.includes('select id, name, slug, is_active, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height from categories order by name')) {
      return [[{
        id: 1,
        name: 'Brinquedos',
        slug: 'brinquedos',
        is_active: 1,
        image_path: null,
        display_shape: 'round',
        display_svg_path: '',
        image_fit_mode: 'cover',
        display_size: 32,
        display_width: null,
        display_height: null
      }]];
    }
    if (normalized.includes('select id, name, image_path from brands order by name')) {
      return [[{ id: 1, name: 'Bela Amori', image_path: '/uploads/products/brands/bela-amori/bela-amori.webp' }]];
    }
    return [[]];
  },
  async getConnection() {
    return {
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
      query: async (sql, params) => dbMock.query(sql, params)
    };
  }
};

const nodemailerMock = {
  createTransport: () => ({
    sendMail: async () => ({ accepted: ['ok@test.com'] })
  })
};

const createApp = () => {
  const authRoutes = proxyquire('../../server/routes/auth', {
    '../database': dbMock,
    nodemailer: nodemailerMock
  });
  const adminRoutes = proxyquire('../../server/routes/admin', {
    '../database': dbMock
  });
  const productsRoutes = proxyquire('../../server/routes/products', {
    '../database': dbMock
  });
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/products', productsRoutes);
  return app;
};

describe('Seguranca da API', { timeout: 15000 }, () => {
  beforeEach(() => {
    state.nextOrderId = 100;
    state.nextUserId = 10;
    state.userSessions.clear();
    state.products.clear();
    state.lastInsertedUser = null;
  });

  it('bloqueia acesso admin sem autenticacao', async () => {
    const app = createApp();
    const response = await request(app).get('/api/admin/users');
    expect(response.status).toBe(401);
  });

  it('bloqueia usuario comum em rota admin', async () => {
    const app = createApp();
    const { signUserJwt } = require('../../server/jwt');
    const userToken = signUserJwt({ id: 1, role: 'cliente', sessionId: 'sess-user' }, { expiresIn: '1h' });
    const response = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${userToken}`);
    expect(response.status).toBe(403);
  });

  it('rejeita token invalido em rota protegida', async () => {
    const app = createApp();
    const response = await request(app).get('/api/admin/users').set('Authorization', 'Bearer token-invalido');
    expect(response.status).toBe(403);
  });

  it('rejeita tentativa de SQL Injection em campos com validacao de email', async () => {
    const app = createApp();
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ataque SQL',
      email: "' OR 1=1 --",
      password: '12345678',
      cpf: '93541134780',
      gender: 'masculino',
      birthDate: '1990-01-01',
      phone: '14999999999',
      newsletter: false
    });
    expect(response.status).toBe(400);
  });

  it('escapa payload malicioso (XSS) no cadastro', async () => {
    const app = createApp();
    const response = await request(app).post('/api/auth/register').send({
      name: "<script>alert('hack')</script> Silva",
      email: 'seguranca@teste.com',
      password: 'senha12345',
      cpf: '93541134780',
      gender: 'masculino',
      birthDate: '1990-01-01',
      phone: '14999999999',
      newsletter: false
    });

    expect(response.status).toBe(201);
    expect(state.lastInsertedUser).toBeTruthy();
    expect(String(state.lastInsertedUser[0])).toContain('&lt;script&gt;');
  });

  it('retorna apenas campos minimos em categorias e marcas publicas', async () => {
    const app = createApp();
    const categories = await request(app).get('/api/products/categories/all');
    const brands = await request(app).get('/api/products/brands/all');
    expect(categories.status).toBe(200);
    expect(brands.status).toBe(200);
    expect(categories.body[0]).not.toHaveProperty('created_at');
    expect(brands.body[0]).not.toHaveProperty('internal_note');
  });

  it('ignora include_inactive sem sessao admin valida', async () => {
    const app = createApp();
    const categories = await request(app).get('/api/products/categories/all?include_inactive=true');
    expect(categories.status).toBe(200);
    expect(Array.isArray(categories.body)).toBe(true);
    expect(categories.body.every((category) => Number(category.is_active) === 1)).toBe(true);
  });
});
