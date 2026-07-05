﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿// @vitest-environment node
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
  lastInsertedUser: null,
  lastOrderInsertValues: null
};
const paymentCalls = [];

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
    if (normalized.includes('select * from coupons where id = ?')) return [[]];
    if (normalized.includes('select count(*) as count from coupon_usages')) return [[{ count: 0 }]];
    if (normalized.includes('select balance_available from user_wallets')) return [[{ balance_available: 0 }]];
    if (normalized.includes('select id from addresses where user_id = ?')) return [[{ id: 1 }]];
    if (normalized.includes('insert into orders')) {
      state.lastOrderInsertValues = params;
      state.nextOrderId += 1;
      return [{ insertId: state.nextOrderId }];
    }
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
    if (normalized.includes('insert into wallet_transactions')) return [{ affectedRows: 1 }];
    if (normalized.includes('update user_wallets set balance_available = balance_available - ? where user_id = ?')) return [{ affectedRows: 1 }];
    if (normalized.includes('select * from cashback_rules')) return [[]];
    if (normalized.includes('select mp_access_token from site_settings limit 1')) return [[]];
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
    if (normalized.includes('select * from wallet_transactions')) return [[]];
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
    if (normalized.includes('select id, name, type, value, min_order_value, start_at, end_at, status from cashback_rules order by created_at desc')) {
      return [[{
        id: 1,
        name: 'Cashback Base',
        type: 'PERCENTUAL',
        value: 5,
        min_order_value: 50,
        start_at: '2025-01-01',
        end_at: '2025-12-31',
        status: 'active'
      }]];
    }
    if (normalized.includes('from product_questions q')) {
      return [[{
        id: 900,
        product_id: 1,
        user_id: 77,
        question: 'Produto funciona bem?',
        status: 'PUBLISHED',
        created_at: '2025-01-01T00:00:00.000Z',
        first_name: 'Maria',
        last_name: 'Silva',
        answer_id: 901,
        answer: 'Sim, funciona.',
        answer_created_at: '2025-01-02T00:00:00.000Z',
        helpful_up_count: 1,
        helpful_down_count: 0,
        admin_name: 'Admin',
        user_vote: null
      }]];
    }
    if (normalized.includes('from product_reviews r') && normalized.includes('where r.product_id = ? and r.status = \'approved\'')) {
      return [[{
        id: 910,
        product_id: 1,
        user_id: 77,
        order_id: 123,
        rating: 5,
        title: 'Otimo',
        comment: 'Produto excelente.',
        created_at: '2025-01-01T00:00:00.000Z',
        first_name: 'Joao',
        media: []
      }]];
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

const mercadopagoMock = {
  MercadoPagoConfig: class MercadoPagoConfig {},
  Payment: class Payment {
    async create(data) {
      paymentCalls.push(data);
      return { id: 'mp-test-id', status: 'approved' };
    }
  }
};

const createApp = () => {
  const authRoutes = proxyquire('../../server/routes/auth', {
    '../database': dbMock,
    nodemailer: nodemailerMock
  });
  const adminRoutes = proxyquire('../../server/routes/admin', {
    '../database': dbMock
  });
  const paymentRoutes = proxyquire('../../server/routes/payment', {
    '../database': dbMock,
    mercadopago: mercadopagoMock,
    nodemailer: nodemailerMock
  });
  const ordersRoutes = proxyquire('../../server/routes/orders', {
    '../database': dbMock
  });
  const productsRoutes = proxyquire('../../server/routes/products', {
    '../database': dbMock
  });
  const cashbackRoutes = proxyquire('../../server/routes/cashback', {
    '../database': dbMock
  });
  const qaRoutes = proxyquire('../../server/routes/qa', {
    '../database': dbMock
  });
  const reviewsRoutes = proxyquire('../../server/routes/reviews', {
    '../database': dbMock
  });
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/payment', paymentRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/products', productsRoutes);
  app.use('/api/cashback-rules', cashbackRoutes);
  app.use('/api/qa', qaRoutes);
  app.use('/api/reviews', reviewsRoutes);
  return app;
};

describe('Seguranca da API', { timeout: 15000 }, () => {
  beforeEach(() => {
    state.nextOrderId = 100;
    state.nextUserId = 10;
    state.userSessions.clear();
    state.products.clear();
    state.lastInsertedUser = null;
    state.lastOrderInsertValues = null;
    paymentCalls.length = 0;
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
    const response = await request(app).get('/api/orders').set('Authorization', 'Bearer token-invalido');
    expect(response.status).toBe(403);
  });

  it('invalida sessao apos logout do usuario', async () => {
    const app = createApp();
    const { signUserJwt } = require('../../server/jwt');
    state.userSessions.set('7', 'sess-7');
    const token = signUserJwt({ id: 7, role: 'cliente', sessionId: 'sess-7' }, { expiresIn: '1h' });

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logout.status).toBe(200);

    const payment = await request(app)
      .post('/api/payment/process')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(payment.status).toBe(403);
  });

  it('recalcula total no backend e ignora manipulacao de preco enviada pelo frontend', async () => {
    const app = createApp();
    const { signUserJwt } = require('../../server/jwt');
    state.userSessions.set('42', 'sess-42');
    state.products.set(1, {
      id: 1,
      name: 'Produto Seguro',
      price: 100,
      promotional_price: null,
      stock: 10,
      is_active: 1
    });
    const token = signUserJwt({ id: 42, role: 'cliente', sessionId: 'sess-42' }, { expiresIn: '1h' });

    const response = await request(app)
      .post('/api/payment/process')
      .set('Authorization', `Bearer ${token}`)
      .send({
        transaction_amount: 1,
        subtotal: 1,
        payment_method_id: 'pix',
        payer: {
          email: 'user@test.com',
          identification: { type: 'CPF', number: '93541134780' }
        },
        items: [{ id: 1, title: 'Produto Seguro', quantity: 1, unit_price: 1 }],
        shipping: { cost: 0, method: 'Padrao' }
      });

    expect(response.status).toBe(200);
    expect(paymentCalls.length).toBe(1);
    expect(paymentCalls[0].body.transaction_amount).toBe(100);
    expect(state.lastOrderInsertValues).toBeTruthy();
    expect(state.lastOrderInsertValues[2]).toBe(100);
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

  it('nao expoe user_id em perguntas publicas', async () => {
    const app = createApp();
    const response = await request(app).get('/api/qa/product/1');
    expect(response.status).toBe(200);
    expect(response.body.questions[0]).not.toHaveProperty('user_id');
    expect(response.body.questions[0]).toHaveProperty('author_name');
  });

  it('nao expoe order_id e user_id em reviews publicas', async () => {
    const app = createApp();
    const response = await request(app).get('/api/reviews/product/1');
    expect(response.status).toBe(200);
    expect(response.body.reviews[0]).not.toHaveProperty('user_id');
    expect(response.body.reviews[0]).not.toHaveProperty('order_id');
    expect(response.body.reviews[0]).toHaveProperty('author_name');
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

  it('nao retorna metadados desnecessarios em regras de cashback publicas', async () => {
    const app = createApp();
    const response = await request(app).get('/api/cashback-rules');
    expect(response.status).toBe(200);
    expect(response.body[0]).not.toHaveProperty('created_at');
    expect(response.body[0]).toHaveProperty('status');
  });
});
