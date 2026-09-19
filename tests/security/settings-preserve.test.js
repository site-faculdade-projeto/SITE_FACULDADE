﻿﻿﻿﻿// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

describe('Seguranca de configuracoes', () => {
  it('preserva configuracoes visuais ao salvar payload parcial em /api/settings', async () => {
    const currentSettings = {
      id: 1,
      smtp_host: 'smtp.antigo.com',
      smtp_port: 587,
      smtp_user: 'old-user',
      smtp_secure: 0,
      email_from: 'old@site.com',
      newsletter_smtp_host: 'newsletter.old.com',
      newsletter_smtp_port: 587,
      newsletter_smtp_user: 'news-old',
      newsletter_smtp_secure: 0,
      newsletter_email_from: 'news@site.com',
      orders_smtp_host: 'orders.old.com',
      orders_smtp_port: 587,
      orders_smtp_user: 'orders-old',
      orders_smtp_secure: 0,
      orders_email_from: 'orders@site.com',
      orders_notification_email: 'notify@site.com',
      mp_public_key: 'mp-old',
      site_name: 'Bela Amori',
      contact_email: 'contato@site.com',
      header_logo: '/uploads/visual/header-logo-old.webp',
      header_background: '{"type":"solid","solid":"#111111"}',
      nav_background: '{"type":"solid","solid":"#222222"}',
      header_frieze: '{"enabled":true}',
      scrollbar: '{"type":"gradient"}',
      home_button_effects: '{"variant":"classic"}',
      search_bar_style: '{"variant":"classic"}',
      header_stars_effect: '{"enabled":true}',
      main_background: '{"type":"solid","solid":"#333333"}',
      titles_style: '{"type":"solid","solid":"#444444"}',
      theme_colors: '{"primary":{"background":"#555555"}}',
      footer_logo: '/uploads/visual/footer-logo-old.webp',
      footer_background: '{"type":"solid","solid":"#666666"}',
      footer_text_color: '#ffffff',
      top_bar_items: '[]',
      nav_items: '[]',
      nav_hidden_ids: '[]',
      category_showcases: '[{"id":"show-1","categoryId":"cabelos","title":"Hero Old"}]',
      instagram_icon: '/uploads/visual/ig-old.webp',
      tiktok_icon: '/uploads/visual/tk-old.webp',
      youtube_icon: '/uploads/visual/yt-old.webp',
      shopee_icon: '/uploads/visual/shopee-old.webp',
      mercadolivre_icon: '/uploads/visual/ml-old.webp',
      amazon_icon: '/uploads/visual/amz-old.webp'
    };

    let capturedUpdateParams = null;

    const dbMock = {
      async query(sql, params = []) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('select id from admin_sessions')) return [[{ id: 1 }]];
        if (normalized.includes('update admin_sessions set last_active')) return [{ affectedRows: 1 }];
        if (normalized.includes('select id, name, email, role, is_active from admin_users')) {
          return [[{ id: 1, name: 'Admin', email: 'admin@test.com', role: 'superadmin', is_active: 1 }]];
        }
        if (normalized.includes('select id from admin_users where id = ? and is_active = 1')) return [[{ id: 1 }]];
        if (normalized.includes('select * from site_settings limit 1')) return [[currentSettings]];
        if (normalized.startsWith('update site_settings set')) {
          capturedUpdateParams = params;
          return [{ affectedRows: 1 }];
        }
        return [[]];
      }
    };

    const jwtMock = {
      verifyAdminJwt: (token, cb) => cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' })
    };
    const adminAccess = proxyquire('../../server/middleware/adminAccess', {
      '../database': dbMock,
      '../jwt': jwtMock
    });
    const settingsRoutes = proxyquire('../../server/routes/settings', {
      '../database': dbMock,
      '../jwt': jwtMock,
      '../middleware/adminAccess': adminAccess
    });

    const app = express();
    app.use(express.json());
    app.use('/api/settings', settingsRoutes);

    const response = await request(app)
      .put('/api/settings')
      .set('Authorization', 'Bearer token-admin-test')
      .send({
        smtp_host: 'smtp.novo.com'
      });

    expect(response.status).toBe(200);
    expect(capturedUpdateParams).toBeTruthy();
    expect(capturedUpdateParams[0]).toBe('smtp.novo.com');

    // header_logo e footer_logo devem ser preservados mesmo sem vir no payload
    expect(capturedUpdateParams).toContain('/uploads/visual/header-logo-old.webp');
    expect(capturedUpdateParams).toContain('/uploads/visual/footer-logo-old.webp');

    // outros visuais importantes tambem devem permanecer
    expect(capturedUpdateParams.some((value) => String(value).includes('#222222'))).toBe(true); // nav_background
    expect(capturedUpdateParams).toContain('/uploads/visual/ig-old.webp'); // instagram_icon
    expect(capturedUpdateParams.some((value) => String(value).includes('"Hero Old"'))).toBe(true);
  });
});
