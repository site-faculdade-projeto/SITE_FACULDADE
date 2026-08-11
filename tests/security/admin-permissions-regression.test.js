// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { beforeEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

const createDbMock = () => {
  const state = {
    settingsUpdates: [],
    admins: [
      { id: 1, name: 'Root', email: 'root@bibimix.com', role: 'superadmin', is_active: 1, created_at: '2026-08-10 10:00:00' },
      { id: 2, name: 'Financeiro', email: 'financeiro@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 11:00:00' },
      { id: 3, name: 'Gestor', email: 'gestor@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 12:00:00' },
      { id: 4, name: 'Produtos', email: 'produtos@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 13:00:00' },
      { id: 5, name: 'Marketing', email: 'marketing@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 14:00:00' },
      { id: 6, name: 'Estoque', email: 'estoque@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 15:00:00' },
      { id: 7, name: 'Integracoes', email: 'integracoes@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 16:00:00' },
      { id: 8, name: 'Cupons', email: 'cupons@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 17:00:00' },
      { id: 9, name: 'Frete', email: 'frete@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 18:00:00' },
      { id: 10, name: 'Cashback', email: 'cashback@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 19:00:00' },
      { id: 11, name: 'Conteudo', email: 'conteudo@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 20:00:00' }
    ],
    accessByAdminId: {
      2: { screens: ['payments'], functions: [] },
      3: { screens: [], functions: ['manage_admin_users'] },
      4: { screens: ['products'], functions: [] },
      5: { screens: ['newsletter'], functions: [] },
      6: { screens: ['stock_alerts'], functions: [] },
      7: { screens: [], functions: ['manage_integrations'] },
      8: { screens: ['coupons'], functions: [] },
      9: { screens: ['shipping_rules'], functions: [] },
      10: { screens: ['cashback_rules'], functions: [] },
      11: { screens: [], functions: ['manage_storefront_content'] }
    },
    settingsRow: {
      id: 1,
      smtp_host: 'smtp.hostinger.com',
      smtp_port: 465,
      smtp_user: 'mailer@bibimix.com',
      smtp_pass: 'smtp-secret',
      smtp_secure: 1,
      email_from: 'mailer@bibimix.com',
      newsletter_smtp_host: 'smtp.news.com',
      newsletter_smtp_port: 465,
      newsletter_smtp_user: 'news@bibimix.com',
      newsletter_smtp_pass: 'news-secret',
      newsletter_smtp_secure: 1,
      newsletter_email_from: 'news@bibimix.com',
      orders_smtp_host: 'smtp.orders.com',
      orders_smtp_port: 465,
      orders_smtp_user: 'orders@bibimix.com',
      orders_smtp_pass: 'orders-secret',
      orders_smtp_secure: 1,
      orders_email_from: 'orders@bibimix.com',
      orders_notification_email: 'pedidos@bibimix.com',
      mp_public_key: 'APP_USR_PUBLIC',
      mp_access_token: 'APP_USR_SECRET',
      siteName: 'BibiMix',
      contactEmail: 'contato@bibimix.com',
      headerLogo: '/uploads/visual/logo.png',
      headerBackground: JSON.stringify({ type: 'color', value: '#ffffff' }),
      navBackground: JSON.stringify({ type: 'color', value: '#000000' }),
      headerFrieze: JSON.stringify({ enabled: false }),
      footerLogo: '/uploads/visual/footer.png',
      footerBackground: JSON.stringify({ type: 'color', value: '#111111' }),
      footerTextColor: '#ffffff',
      instagramIcon: '',
      tiktokIcon: '',
      youtubeIcon: '',
      shopeeIcon: '',
      mercadolivreIcon: '',
      amazonIcon: '',
      instagramUrl: '',
      tiktokUrl: '',
      youtubeUrl: '',
      shopeeUrl: '',
      mercadolivreUrl: '',
      amazonUrl: '',
      homeButtonsEffects: JSON.stringify({}),
      productCardStyle: JSON.stringify({}),
      homeLooseCardsEnabled: 1,
      browserTabText: 'BibiMix',
      productAddButtonMode: 'text_icon',
      searchBarStyle: JSON.stringify({}),
      headerStarsEffect: JSON.stringify({}),
      googleOauthEnabled: 1,
      googleClientId: 'google-client-id',
      googleSupportEmail: 'google@bibimix.com',
      googleAllowedDomain: 'bibimix.com',
      maintenanceEnabled: 1,
      maintenanceTitle: 'Manutenção',
      maintenanceMessage: 'Painel em manutenção',
      maintenanceEstimatedEnd: null,
      maintenanceShowContact: 1,
      maintenanceContactEmail: 'seguranca@bibimix.com',
      maintenanceContactPhone: '',
      maintenanceCtaLabel: '',
      maintenanceCtaUrl: '',
      maintenanceScheduleEnabled: 0,
      maintenanceWindowStart: null,
      maintenanceWindowEnd: null,
      maintenanceIpWhitelist: '127.0.0.1',
      mainBackground: JSON.stringify({}),
      titlesStyle: JSON.stringify({}),
      themeColors: JSON.stringify({}),
      scrollbar: JSON.stringify({}),
      topBarItems: JSON.stringify([]),
      navItems: JSON.stringify([]),
      navHiddenIds: JSON.stringify([]),
      categoryShowcases: JSON.stringify([]),
      virtualTryOnSettings: JSON.stringify({ enabled: true }),
      privacyPolicyText: '<p>privacidade</p>',
      termsOfServiceText: '<p>termos</p>',
      created_at: '2026-08-10 10:00:00',
      updated_at: '2026-08-10 10:00:00'
    }
  };

  const query = async (sql, params = []) => {
    const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();

    if (normalized.includes('show columns from site_settings like')) {
      return [[{ Field: String(params[0] || '') }]];
    }

    if (normalized.startsWith('create table if not exists admin_access_control')) {
      return [{ affectedRows: 0 }];
    }

    if (normalized.includes('select id from admin_sessions where admin_id = ? and session_token = ?')) {
      const sessionToken = String(params[1] || '');
      if (sessionToken.startsWith('expired-session-')) {
        return [[]];
      }
      return [[{ id: 1 }]];
    }

    if (normalized.includes('update admin_sessions set last_active = current_timestamp where admin_id = ? and session_token = ?')) {
      return [{ affectedRows: 1 }];
    }

    if (normalized.includes('select id, role from admin_users where id = ? and is_active = 1')) {
      const adminId = Number(params[0]);
      const found = state.admins.find((admin) => admin.id === adminId && Number(admin.is_active) === 1);
      return [found ? [{ id: found.id, role: found.role }] : []];
    }

    if (normalized.includes('select id from admin_users where id = ? and is_active = 1')) {
      const adminId = Number(params[0]);
      const found = state.admins.find((admin) => admin.id === adminId && Number(admin.is_active) === 1);
      return [found ? [{ id: found.id }] : []];
    }

    if (normalized.includes('select id, name, email, role, is_active from admin_users where id = ?')) {
      const adminId = Number(params[0]);
      const found = state.admins.find((admin) => admin.id === adminId);
      return [found ? [{ ...found }] : []];
    }

    if (normalized.includes('select admin_id, screens_json, functions_json from admin_access_control where admin_id in (?)')) {
      const adminIds = Array.isArray(params[0]) ? params[0].map(Number) : [];
      const rows = adminIds
        .filter((id) => state.accessByAdminId[id])
        .map((id) => ({
          admin_id: id,
          screens_json: JSON.stringify(state.accessByAdminId[id].screens),
          functions_json: JSON.stringify(state.accessByAdminId[id].functions)
        }));
      return [rows];
    }

    if (normalized.includes('select id, name, email, role, is_active, created_at from admin_users')) {
      return [[...state.admins.map((admin) => ({ ...admin }))]];
    }

    if (normalized.includes('from site_settings limit 1')) {
      return [[{ ...state.settingsRow }]];
    }

    if (normalized.includes('from users where newsletter_optin = 1')) {
      return [[
        { id: 101, first_name: 'Ana', last_name: 'Silva', email: 'ana@cliente.com', created_at: '2026-08-10 09:00:00' }
      ]];
    }

    if (normalized.includes('select * from coupons order by created_at desc')) {
      return [[
        { id: 501, code: 'BEMVINDO', type: 'percentage', value: 10, status: 'active', created_at: '2026-08-10 08:00:00' }
      ]];
    }

    if (normalized.includes('select * from shipping_rules')) {
      return [[
        { id: 601, rule_type: 'weight', criteria: '1', method_name: 'PAC', price: 19.9, api_service: 'manual' }
      ]];
    }

    if (normalized.includes('select * from shipping_settings limit 1')) {
      return [[
        {
          free_shipping_enabled: 1,
          free_shipping_threshold: 199.9,
          pickup_enabled: 1,
          pickup_cost: 0,
          pickup_label: 'Retirada',
          melhor_envio_enabled: 0,
          melhor_envio_token: '',
          origin_cep: '01001000'
        }
      ]];
    }

    if (normalized.includes('select * from shipping_methods order by name asc')) {
      return [[
        { id: 701, name: 'PAC' },
        { id: 702, name: 'SEDEX' }
      ]];
    }

    if (normalized.includes('insert into cashback_rules')) {
      return [{ insertId: 801 }];
    }

    if (normalized.includes('select id, name, type, value, min_order_value, start_at, end_at, status from cashback_rules where id = ?')) {
      return [[
        {
          id: 801,
          name: 'Cashback Agosto',
          type: 'percentage',
          value: 15,
          min_order_value: 100,
          start_at: '2026-08-10 00:00:00',
          end_at: '2026-08-31 23:59:59',
          status: 'active'
        }
      ]];
    }

    if (normalized.includes('select * from search_trends order by count desc, created_at desc')) {
      return [[
        { id: 901, term: 'batom vermelho', count: 10, active: 1 }
      ]];
    }

    if (normalized.startsWith('update site_settings set')) {
      state.settingsUpdates.push({ sql, params });
      return [{ affectedRows: 1 }];
    }

    if (normalized.includes('from orders')) {
      return [[[]]];
    }

    return [[]];
  };

  return {
    state,
    query,
    getConnection: async () => ({
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
      query: async (sql, params = []) => {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();

        if (normalized.includes('insert into banners')) {
          return [{ affectedRows: 1, insertId: 'banner-1' }];
        }

        if (normalized.includes('select id, title, image, mobile_image, media_type')) {
          return [[
            {
              id: Array.isArray(params) ? params[0] : 'banner-1',
              title: 'Banner Home',
              image: '/uploads/banners/banner-home.webp',
              mobile_image: null,
              media_type: 'image',
              mobile_media_type: 'image',
              video_url: null,
              poster_url: null,
              mobile_video_url: null,
              mobile_poster_url: null,
              duration: 5,
              active: 1,
              gradient: null,
              bg_gradient: null,
              link_type: null,
              link_value: null,
              display_order: 1
            }
          ]];
        }

        if (normalized.includes('select count(*) as total from banners where')) {
          return [[{ total: 1 }]];
        }

        if (normalized.startsWith('update banners')) {
          return [{ affectedRows: 1 }];
        }

        if (normalized.startsWith('delete from banners where id = ?')) {
          return [{ affectedRows: 1 }];
        }

        return query(sql, params);
      }
    })
  };
};

const createJwtMock = () => ({
  verifyAdminJwtSync: (token) => {
    const adminIdByToken = {
      'payments-token': 2,
      'manage-admins-token': 3,
      'products-token': 4,
      'newsletter-token': 5,
      'stock-alerts-token': 6,
      'integrations-token': 7,
      'coupons-token': 8,
      'shipping-token': 9,
      'cashback-token': 10,
      'storefront-token': 11,
      'expired-session-token': 3,
      'superadmin-token': 1
    };
    const adminId = adminIdByToken[token];
    if (!adminId) {
      throw new Error('invalid token');
    }

    return {
      id: adminId,
      adminId,
      isAdmin: true,
      sessionId: token === 'expired-session-token' ? `expired-session-${adminId}` : `session-${adminId}`
    };
  },
  verifyAdminJwt: (token, cb) => {
    const adminIdByToken = {
      'payments-token': 2,
      'manage-admins-token': 3,
      'products-token': 4,
      'newsletter-token': 5,
      'stock-alerts-token': 6,
      'integrations-token': 7,
      'coupons-token': 8,
      'shipping-token': 9,
      'cashback-token': 10,
      'storefront-token': 11,
      'expired-session-token': 3,
      'superadmin-token': 1
    };
    const adminId = adminIdByToken[token];
    if (!adminId) {
      cb(new Error('invalid token'));
      return;
    }

    cb(null, {
      id: adminId,
      adminId,
      isAdmin: true,
      sessionId: token === 'expired-session-token' ? `expired-session-${adminId}` : `session-${adminId}`
    });
  }
});

const createTestApp = () => {
  const dbMock = createDbMock();
  const jwtMock = createJwtMock();
  const adminAccess = proxyquire('../../server/middleware/adminAccess', {
    '../database': dbMock,
    '../jwt': jwtMock
  });

  const adminRoutes = proxyquire('../../server/routes/admin', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../services/adminSecurityService': {
      registerAdminMutationEvent: async () => {},
      registerAdminPermissionChangeEvent: async () => {}
    },
    '../emailService': {
      sendCampaignEmail: async () => ({ success: true })
    }
  });

  const settingsRoutes = proxyquire('../../server/routes/settings', {
    '../database': dbMock,
    '../middleware/adminAccess': adminAccess
  });

  const uploadRoutes = proxyquire('../../server/routes/upload', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess
  });

  const newsletterRoutes = proxyquire('../../server/routes/newsletter', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../emailService': {
      sendCampaignEmail: async () => ({ success: true })
    }
  });

  const stockAlertsRoutes = proxyquire('../../server/routes/stockAlerts', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../services/stockAlertService': {
      ensureStockAlertsTable: async () => {},
      subscribeToStockAlert: async () => ({ id: 1 }),
      listStockAlertSubscriptions: async () => [],
      getStockAlertStats: async () => ({ total: 3, pending: 2, sent: 1 }),
      updateStockAlertStatus: async () => {},
      sendNotificationForSubscription: async () => ({ delivered: true })
    }
  });

  const erpRoutes = proxyquire('../../server/routes/erp', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../services/erpIntegrationService': {
      getErpConfigOverview: async () => ({ success: true, providers: [{ provider: 'bling', connected: true }] }),
      getErpOverview: async () => ({ success: true, overview: {} }),
      getErpLogs: async () => ({ success: true, logs: [] }),
      startProviderOAuth: async () => ({ url: 'https://oauth.example.com' }),
      disconnectProviderConnection: async () => ({ success: true }),
      testActiveErpConnection: async () => ({ ok: true }),
      pullProductsFromActiveErp: async () => ({ pulled: 1 }),
      syncProductFromActiveErp: async () => ({ synced: true }),
      pushOrderToActiveErp: async () => ({ pushed: true }),
      syncOrderFromActiveErp: async () => ({ synced: true }),
      syncInvoiceFromActiveErp: async () => ({ synced: true }),
      reconcileColorMappingsFromActiveErp: async () => ({ updated: 1 })
    },
    '../services/blingIntegrationService': {
      handleOAuthCallback: async () => ({ success: true }),
      renderCallbackPage: () => '<html>ok</html>',
      validateWebhookRequest: () => ({ allowed: true }),
      registerWebhookEvent: async () => ({ id: 1 }),
      enqueueWebhookProcessing: async () => {}
    }
  });

  const olistRoutes = proxyquire('../../server/routes/olist', {
    '../database': {
      ...dbMock,
      getConnection: async () => ({
        query: async () => [[{ total: 0 }]],
        release: () => {}
      })
    },
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../services/olistIntegrationService': {
      getOlistConfig: () => ({
        enabled: true,
        baseUrl: 'https://api.olist.com',
        timeoutMs: 30000,
        autoCreateProducts: false,
        autoExportOrders: true,
        token: 'configured',
        webhookToken: 'configured',
        webhookIpAllowlist: []
      }),
      getWebhookUrls: () => ({ order: 'https://example.com/webhook' }),
      ensureSchema: async () => {},
      testOlistConnection: async () => ({ ok: true }),
      pushOrderToOlist: async () => ({ pushed: true }),
      pullProductsFromOlist: async () => ({ pulled: 1 }),
      syncProductFromOlist: async () => ({ synced: true }),
      syncOrderFromOlist: async () => ({ synced: true }),
      syncInvoiceFromOlist: async () => ({ synced: true }),
      isWebhookRequestAllowed: () => true,
      extractRemoteId: () => '123'
    }
  });

  const bannersRoutes = proxyquire('../../server/routes/banners', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess
  });

  const couponsRoutes = proxyquire('../../server/routes/coupons', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess
  });

  const shippingRoutes = proxyquire('../../server/routes/shipping', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess,
    '../services/melhorEnvio': {}
  });

  const cashbackRoutes = proxyquire('../../server/routes/cashback', {
    '../database': dbMock,
    '../jwt': jwtMock,
    '../middleware/adminAccess': adminAccess
  });

  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/newsletter', newsletterRoutes);
  app.use('/api/stock-alerts', stockAlertsRoutes);
  app.use('/api/erp', erpRoutes);
  app.use('/api/olist', olistRoutes);
  app.use('/api/banners', bannersRoutes);
  app.use('/api/coupons', couponsRoutes);
  app.use('/api/shipping', shippingRoutes);
  app.use('/api/cashback', cashbackRoutes);

  return {
    app,
    dbMock
  };
};

describe('Regressao de permissoes administrativas', () => {
  let app;
  let dbMock;

  beforeEach(() => {
    const testApp = createTestApp();
    app = testApp.app;
    dbMock = testApp.dbMock;
  });

  it('permite que admin com funcao de administradores visualize a lista de admins', async () => {
    const response = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', 'Bearer manage-admins-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.admins)).toBe(true);
    expect(response.body.admins).toHaveLength(11);
  });

  it('retorna 401 quando a rota administrativa é chamada sem token', async () => {
    const response = await request(app).get('/api/admin/admins');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/token de autenticação não fornecido/i);
  });

  it('retorna 403 quando a rota administrativa recebe token inválido', async () => {
    const response = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', 'Bearer token-invalido');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/token inválido|token invalido/i);
  });

  it('retorna 403 quando a sessão administrativa está expirada', async () => {
    const response = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', 'Bearer expired-session-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/sessão expirada|sessao expirada/i);
  });

  it('bloqueia admin sem permissao de pedidos ao tentar acessar pedidos pela API direta', async () => {
    const response = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', 'Bearer manage-admins-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/não possui permissão|nao possui permissao/i);
  });

  it('bloqueia tentativa de criar super admin via payload por admin que não é super admin', async () => {
    const response = await request(app)
      .post('/api/admin/admins')
      .set('Authorization', 'Bearer manage-admins-token')
      .send({
        name: 'Ataque',
        email: 'ataque@bibimix.com',
        password: '123456',
        role: 'superadmin',
        permissions: {
          screens: ['orders'],
          functions: ['authorize_admin_access']
        }
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/superadministradores/i);
  });

  it('bloqueia tentativa de promover admin existente via payload por admin que não é super admin', async () => {
    const response = await request(app)
      .put('/api/admin/admins/2')
      .set('Authorization', 'Bearer manage-admins-token')
      .send({
        name: 'Financeiro',
        email: 'financeiro@bibimix.com',
        role: 'superadmin',
        isActive: true,
        permissions: {
          screens: ['dashboard', 'orders'],
          functions: ['authorize_admin_access']
        }
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/superadministradores/i);
  });

  it('filtra o retorno de settings para expor apenas o grupo autorizado ao admin limitado', async () => {
    const response = await request(app)
      .get('/api/settings')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(200);
    expect(response.body.mp_public_key).toBe('APP_USR_PUBLIC');
    expect(response.body.mp_access_token).toBe('__configured__');
    expect(response.body.smtp_host).toBeUndefined();
    expect(response.body.maintenanceTitle).toBeUndefined();
    expect(response.body.headerLogo).toBeUndefined();
  });

  it('bloqueia atualizacao de grupos nao autorizados em settings', async () => {
    const response = await request(app)
      .put('/api/settings')
      .set('Authorization', 'Bearer payments-token')
      .send({
        mp_public_key: 'APP_USR_PUBLIC_NEW',
        maintenanceEnabled: true
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.forbiddenGroups).toContain('security');
    expect(dbMock.state.settingsUpdates).toHaveLength(0);
  });

  it('permite atualizar apenas o grupo autorizado em settings', async () => {
    const response = await request(app)
      .put('/api/settings')
      .set('Authorization', 'Bearer payments-token')
      .send({
        mp_public_key: 'APP_USR_PUBLIC_NEW'
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toMatch(/configurações atualizadas com sucesso/i);
    expect(dbMock.state.settingsUpdates).toHaveLength(1);
  });

  it('bloqueia upload de produto para admin sem permissao de produtos', async () => {
    const response = await request(app)
      .post('/api/upload/products')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite listar assinantes da newsletter para admin autorizado', async () => {
    const response = await request(app)
      .get('/api/newsletter/subscribers')
      .set('Authorization', 'Bearer newsletter-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.subscribers).toHaveLength(1);
  });

  it('bloqueia acesso de newsletter para admin sem a tela autorizada', async () => {
    const response = await request(app)
      .get('/api/newsletter/subscribers')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite carregar estatisticas de avisos de estoque para admin autorizado', async () => {
    const response = await request(app)
      .get('/api/stock-alerts/admin/stats')
      .set('Authorization', 'Bearer stock-alerts-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.stats.total).toBe(3);
  });

  it('bloqueia avisos de estoque para admin sem permissao da tela', async () => {
    const response = await request(app)
      .get('/api/stock-alerts/admin/stats')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite acessar configuracao ERP para admin com permissão de integrações', async () => {
    const response = await request(app)
      .get('/api/erp/config')
      .set('Authorization', 'Bearer integrations-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.providers).toEqual([{ provider: 'bling', connected: true }]);
  });

  it('bloqueia ERP para admin sem permissão de integrações', async () => {
    const response = await request(app)
      .get('/api/erp/config')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite acessar configuracao Olist para admin com permissão de integrações', async () => {
    const response = await request(app)
      .get('/api/olist/config')
      .set('Authorization', 'Bearer integrations-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.config.enabled).toBe(true);
    expect(response.body.config.tokenConfigured).toBe(true);
  });

  it('bloqueia Olist para admin sem permissão de integrações', async () => {
    const response = await request(app)
      .get('/api/olist/config')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite listar cupons para admin com a tela autorizada', async () => {
    const response = await request(app)
      .get('/api/coupons')
      .set('Authorization', 'Bearer coupons-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.coupons).toHaveLength(1);
  });

  it('bloqueia cupons para admin sem a tela autorizada', async () => {
    const response = await request(app)
      .get('/api/coupons')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite listar regras de frete para admin com a tela autorizada', async () => {
    const response = await request(app)
      .get('/api/shipping')
      .set('Authorization', 'Bearer shipping-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.weightRules).toHaveLength(1);
    expect(response.body.data.shippingMethods).toHaveLength(2);
  });

  it('bloqueia regras de frete para admin sem a tela autorizada', async () => {
    const response = await request(app)
      .get('/api/shipping')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite criar regra de cashback para admin com a tela autorizada', async () => {
    const response = await request(app)
      .post('/api/cashback')
      .set('Authorization', 'Bearer cashback-token')
      .send({
        name: 'Cashback Agosto',
        type: 'percentage',
        value: 15,
        min_order_value: 100,
        start_at: '2026-08-10 00:00:00',
        end_at: '2026-08-31 23:59:59',
        status: 'active'
      });

    expect(response.status).toBe(201);
    expect(response.body.id).toBe(801);
    expect(response.body.name).toBe('Cashback Agosto');
  });

  it('bloqueia criação de cashback para admin sem a tela autorizada', async () => {
    const response = await request(app)
      .post('/api/cashback')
      .set('Authorization', 'Bearer payments-token')
      .send({
        name: 'Cashback Agosto',
        type: 'percentage',
        value: 15
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite criar banner para admin com permissão de conteúdo', async () => {
    const response = await request(app)
      .post('/api/banners')
      .set('Authorization', 'Bearer storefront-token')
      .send({
        id: 'banner-home',
        title: 'Banner Home',
        type: 'image',
        image: '/uploads/banners/banner-home.webp',
        active: true,
        order: 1
      });

    expect(response.status).toBe(201);
    expect(response.body.id).toBe('banner-home');
    expect(response.body.title).toBe('Banner Home');
  });

  it('bloqueia criação de banner para admin sem permissão de conteúdo', async () => {
    const response = await request(app)
      .post('/api/banners')
      .set('Authorization', 'Bearer payments-token')
      .send({
        id: 'banner-home',
        title: 'Banner Home'
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('permite listar search trends para admin com permissão de conteúdo', async () => {
    const response = await request(app)
      .get('/api/admin/search-trends')
      .set('Authorization', 'Bearer storefront-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.trends).toHaveLength(1);
  });

  it('bloqueia search trends para admin sem permissão de conteúdo', async () => {
    const response = await request(app)
      .get('/api/admin/search-trends')
      .set('Authorization', 'Bearer payments-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });
});
