// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

describe('Seguranca da rota publica de settings', () => {
  it('nao expõe maintenanceIpWhitelist e preserva maintenanceBypass', async () => {
    const dbMock = {
      async query(sql) {
        const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalized.includes('information_schema.columns')) return [[{ count: 1 }]];
        if (normalized.includes('from site_settings')) {
          return [[{
            maintenanceEnabled: 1,
            maintenanceTitle: 'Manutencao',
            maintenanceMessage: 'Em breve',
            maintenanceEstimatedEnd: null,
            maintenanceShowContact: 1,
            maintenanceContactEmail: 'contato@site.com',
            maintenanceContactPhone: '11999999999',
            maintenanceCtaLabel: '',
            maintenanceCtaUrl: '',
            maintenanceScheduleEnabled: 0,
            maintenanceWindowStart: null,
            maintenanceWindowEnd: null,
            __maintenanceIpWhitelist: '127.0.0.1,10.0.0.0/8',
            googleOauthEnabled: 1,
            topBarItems: '[]',
            navItems: '[]',
            navHiddenIds: '[]',
            categoryShowcases: '[]',
            virtualTryOnSettings: null,
            navBackground: null,
            headerBackground: null,
            footerBackground: null,
            headerFrieze: null,
            scrollbar: null,
            homeButtonsEffects: null,
            productCardStyle: null,
            homeLooseCardsEnabled: 1,
            searchBarStyle: null,
            headerStarsEffect: null,
            mainBackground: null,
            titlesStyle: null,
            themeColors: null
          }]];
        }
        if (normalized.includes('select id, name, slug, is_active from categories')) {
          return [[{ id: 1, name: 'Make', slug: 'make', is_active: 1 }]];
        }
        return [[]];
      }
    };

    const settingsRoutes = proxyquire('../../server/routes/settings', {
      '../database': dbMock,
      '../jwt': {
        verifyAdminJwt: (_token, cb) => cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' })
      }
    });

    const app = express();
    app.use('/api/settings', settingsRoutes);

    const response = await request(app)
      .get('/api/settings/public')
      .set('x-forwarded-for', '127.0.0.1');

    expect(response.status).toBe(200);
    expect(response.body.maintenanceBypass).toBe(true);
    expect(response.body.__maintenanceIpWhitelist).toBeUndefined();
    expect(response.body.maintenanceIpWhitelist).toBeUndefined();
  });
});
