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
      { id: 2, name: 'Email', email: 'email@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 11:00:00' },
      { id: 3, name: 'Gestor', email: 'gestor@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 12:00:00' },
      { id: 4, name: 'Produtos', email: 'produtos@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 13:00:00' },
      { id: 5, name: 'Marketing', email: 'marketing@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 14:00:00' },
      { id: 6, name: 'Estoque', email: 'estoque@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 15:00:00' },
      { id: 7, name: 'Conteudo', email: 'conteudo@bibimix.com', role: 'editor', is_active: 1, created_at: '2026-08-10 16:00:00' }
    ],
    accessByAdminId: {
      2: { screens: [], functions: ['manage_settings_email'] },
      3: { screens: [], functions: ['manage_admin_users'] },
      4: { screens: ['products'], functions: [] },
      5: { screens: ['newsletter'], functions: [] },
      6: { screens: ['stock_alerts'], functions: [] },
      7: { screens: [], functions: ['manage_storefront_content'] }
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

    if (normalized.includes('select * from search_trends order by count desc, created_at desc')) {
      return [[
        { id: 901, term: 'batom vermelho', count: 10, active: 1 }
      ]];
    }

    if (normalized.startsWith('update site_settings set')) {
      state.settingsUpdates.push({ sql, params });
      return [{ affectedRows: 1 }];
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
      'email-settings-token': 2,
      'manage-admins-token': 3,
      'products-token': 4,
      'newsletter-token': 5,
      'stock-alerts-token': 6,
      'storefront-token': 7,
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
      'email-settings-token': 2,
      'manage-admins-token': 3,
      'products-token': 4,
      'newsletter-token': 5,
      'stock-alerts-token': 6,
      'storefront-token': 7,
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

  const bannersRoutes = proxyquire('../../server/routes/banners', {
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
  app.use('/api/banners', bannersRoutes);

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
    expect(response.body.admins).toHaveLength(7);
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
          screens: ['products'],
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
        name: 'Email',
        email: 'email@bibimix.com',
        role: 'superadmin',
        isActive: true,
        permissions: {
          screens: ['dashboard', 'products'],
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
      .set('Authorization', 'Bearer email-settings-token');

    expect(response.status).toBe(200);
    expect(response.body.smtp_host).toBe('smtp.hostinger.com');
    expect(response.body.smtp_pass).toBe('');
    expect(response.body.newsletter_smtp_host).toBe('smtp.news.com');
    expect(response.body.maintenanceTitle).toBeUndefined();
    expect(response.body.headerLogo).toBeUndefined();
  });

  it('bloqueia atualizacao de grupos nao autorizados em settings', async () => {
    const response = await request(app)
      .put('/api/settings')
      .set('Authorization', 'Bearer email-settings-token')
      .send({
        smtp_host: 'smtp.novo.com',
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
      .set('Authorization', 'Bearer email-settings-token')
      .send({
        smtp_host: 'smtp.novo.com'
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toMatch(/configurações atualizadas com sucesso/i);
    expect(dbMock.state.settingsUpdates).toHaveLength(1);
  });

  it('bloqueia upload de produto para admin sem permissao de produtos', async () => {
    const response = await request(app)
      .post('/api/upload/products')
      .set('Authorization', 'Bearer email-settings-token');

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
      .set('Authorization', 'Bearer email-settings-token');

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
      .set('Authorization', 'Bearer email-settings-token');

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
      .set('Authorization', 'Bearer email-settings-token')
      .send({
        id: 'banner-home',
        title: 'Banner Home'
      });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });
});
