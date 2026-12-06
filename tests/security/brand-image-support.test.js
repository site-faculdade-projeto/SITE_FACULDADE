// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { beforeEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru().noPreserveCache();
const express = require('../../server/node_modules/express');

const state = {
  brandImageColumnExists: false,
  brands: [],
  deletedFiles: []
};

const buildApp = () => {
  const fsMock = {
    promises: {
      unlink: async (filePath) => {
        state.deletedFiles.push(String(filePath));
      },
      readdir: async () => ['still-used'],
      rmdir: async () => {}
    }
  };

  const dbMock = {
    async query(sql, params = []) {
      const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();

      if (normalized.includes('information_schema.columns') && params[0] === 'brands' && params[1] === 'image_path') {
        return [[{ count: state.brandImageColumnExists ? 1 : 0 }]];
      }
      if (normalized.includes('alter table brands add column image_path')) {
        state.brandImageColumnExists = true;
        return [{ affectedRows: 0 }];
      }
      if (normalized.includes('select id from admin_sessions')) return [[{ id: 1 }]];
      if (normalized.includes('update admin_sessions set last_active')) return [{ affectedRows: 1 }];
      if (normalized.includes('select id from admin_users where id = ? and is_active = 1')) return [[{ id: 1 }]];

      if (normalized.includes('select id, name, image_path from brands order by name')) {
        return [[...state.brands].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))];
      }
      if (normalized.includes('insert into brands (name, image_path) values (?, ?)')) {
        const [name, imagePath] = params;
        const nextId = state.brands.length ? Math.max(...state.brands.map((brand) => brand.id)) + 1 : 1;
        state.brands.push({ id: nextId, name, image_path: imagePath });
        return [{ insertId: nextId }];
      }
      if (normalized.includes('select id, image_path from brands where id = ?')) {
        const brand = state.brands.find((entry) => String(entry.id) === String(params[0]));
        return [[brand].filter(Boolean)];
      }
      if (normalized.includes('update brands set name = ?, image_path = ? where id = ?')) {
        const [name, imagePath, id] = params;
        state.brands = state.brands.map((entry) => (
          String(entry.id) === String(id)
            ? { ...entry, name, image_path: imagePath }
            : entry
        ));
        return [{ affectedRows: 1 }];
      }
      if (normalized.includes('select count(*) as count from products where brand_id = ?')) {
        return [[{ count: 0 }]];
      }
      if (normalized.includes('delete from brands where id = ?')) {
        state.brands = state.brands.filter((entry) => String(entry.id) !== String(params[0]));
        return [{ affectedRows: 1 }];
      }
      if (normalized.includes('(select count(*) from brands where image_path = ?)')) {
        const imagePath = params[0];
        const total = state.brands.filter((entry) => entry.image_path === imagePath).length;
        return [[{ total }]];
      }

      return [[]];
    }
  };

  const router = proxyquire('../../server/routes/products', {
    fs: fsMock,
    '../database': dbMock,
    '../jwt': {
      verifyAdminJwt: (_token, cb) => cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' })
    },
    '../services/stockAlertService': {
      processPendingStockAlertsForProduct: async () => {}
    }
  });

  const app = express();
  app.use(express.json());
  app.use('/api/products', router);
  return app;
};

describe('Suporte a imagem de marca', () => {
  beforeEach(() => {
    state.brandImageColumnExists = false;
    state.deletedFiles = [];
    state.brands = [
      { id: 1, name: 'Ruby Rose', image_path: '/uploads/products/brands/ruby-rose/ruby-rose-1.webp' }
    ];
  });

  it('lista marcas com image_path e cria marca persistindo a imagem', async () => {
    const app = buildApp();

    const listResponse = await request(app).get('/api/products/brands/all');
    expect(listResponse.status).toBe(200);
    expect(listResponse.body[0].image_path).toBe('/uploads/products/brands/ruby-rose/ruby-rose-1.webp');

    const createResponse = await request(app)
      .post('/api/products/brands')
      .set('Authorization', 'Bearer admin-ok')
      .send({
        name: 'Belle Angel',
        image_path: '/uploads/products/brands/belle-angel/belle-angel-1.webp'
      });

    expect(createResponse.status).toBe(200);
    expect(state.brands.some((brand) => brand.name === 'Belle Angel' && brand.image_path?.includes('belle-angel'))).toBe(true);
    expect(state.brandImageColumnExists).toBe(true);
  });

  it('atualiza a imagem da marca e remove o arquivo antigo sem referência', async () => {
    const app = buildApp();

    const updateResponse = await request(app)
      .put('/api/products/brands/1')
      .set('Authorization', 'Bearer admin-ok')
      .send({
        name: 'Ruby Rose Atualizada',
        image_path: '/uploads/products/brands/ruby-rose/ruby-rose-2.webp'
      });

    expect(updateResponse.status).toBe(200);
    expect(state.brands[0].name).toBe('Ruby Rose Atualizada');
    expect(state.brands[0].image_path).toBe('/uploads/products/brands/ruby-rose/ruby-rose-2.webp');
    expect(state.deletedFiles.some((filePath) => filePath.includes('ruby-rose-1.webp'))).toBe(true);
  });
});
