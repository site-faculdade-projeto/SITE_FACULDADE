// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

const requireProductsApp = () => {
  const activeProduct = {
    id: 1,
    name: 'Produto Ativo',
    category_id: 10,
    category_name: 'Make',
    category_slug: 'make',
    brand_name: 'Marca Bela',
    brand_id: 3,
    supplier_name: 'Fornecedor Interno',
    supplier_id: 7,
    price: 100,
    promotional_price: 80,
    stock: 5,
    low_stock_alert_threshold: 2,
    sku: 'SKU-ATIVO',
    description: 'Descricao',
    description_style: null,
    content_sections: null,
    specs: null,
    rating_avg: 0,
    rating_count: 0,
    weight: 1,
    width: 2,
    height: 3,
    depth: 4,
    origin: 'BR',
    product_type: 'simple',
    shipping_category: 'default',
    fiscal_class: 'normal',
    supplier_price: 45,
    box_value: 120,
    box_quantity: 6,
    color_display_shape: 'round',
    color_display_svg_path: '/uploads/products/forma.svg',
    color_image_fit: 'cover',
    card_color_swatch_size: 32,
    virtual_try_on_enabled: 1,
    virtual_try_on_target: 'auto',
    copy_image_path: '',
    show_description: 1,
    show_details: 1,
    show_copy_image: 1,
    is_active: 1,
    main_image: '/uploads/products/ativo.webp',
    main_image_thumb: '/uploads/products/ativo-thumb.webp',
    main_image_alt: 'ativo',
    all_images: '/uploads/products/ativo.webp',
    all_thumbs: '/uploads/products/ativo-thumb.webp',
    all_alts: 'ativo'
  };

  const inactiveProduct = {
    ...activeProduct,
    id: 2,
    name: 'Produto Inativo',
    sku: 'SKU-INATIVO',
    is_active: 0
  };

  const dbMock = {
    async query(sql, params = []) {
      const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();

      if (normalized.includes('information_schema.columns')) return [[{ count: 1 }]];
      if (normalized.includes('information_schema.tables')) return [[{ count: 1 }]];
      if (normalized.includes('select id from admin_sessions')) return [[{ id: 1 }]];
      if (normalized.includes('select id from admin_users where id = ? and is_active = 1')) return [[{ id: 1 }]];

      if (normalized.startsWith('set session group_concat_max_len')) return [[{ ok: 1 }]];

      if (normalized.includes('from products p') && normalized.includes('where (? = 1 or (p.is_active = true')) {
        const showAll = Number(params[0]) === 1;
        return [[showAll ? activeProduct : activeProduct]];
      }

      if (normalized.includes('from products p') && normalized.includes('where p.id = ?')) {
        const productId = Number(params[0]);
        const showAll = Number(params[1]) === 1;
        if (productId === 2 && !showAll) return [[]];
        return [[productId === 2 ? inactiveProduct : activeProduct]];
      }

      if (normalized.includes('from product_color_options where product_id in')) {
        return [[{
          id: 11,
          product_id: 1,
          name: 'Cor A',
          color_hex: '#ffffff',
          price: 100,
          promotional_price: 80,
          stock: 3,
          low_stock_alert_threshold: 1,
          sku: 'COR-A',
          bling_product_id: 99901,
          olist_product_id: 99902,
          image_path: '/uploads/products/cor-a.webp',
          linked_image_path: '',
          thumb_path: '/uploads/products/cor-a-thumb.webp',
          alt_text: 'cor a',
          display_shape: 'round',
          display_svg_path: '/uploads/products/cor-a.svg',
          image_fit: 'cover',
          texture_preprocess_enabled: 0,
          texture_remove_lighting_enabled: 0,
          texture_uniform_brightness_enabled: 0,
          texture_opacity: 100,
          texture_intensity: 100,
          sort_order: 1,
          is_text_only: 0,
          is_active: 1
        }]];
      }

      if (normalized.includes('from product_videos where product_id in')) return [[[]]];
      if (normalized.includes('from product_images where product_id = ?')) {
        return [[{
          image_path: '/uploads/products/ativo.webp',
          thumb_path: '/uploads/products/ativo-thumb.webp',
          alt_text: 'ativo',
          is_main: 1
        }]];
      }
      if (normalized.includes('from product_color_options where product_id = ?')) {
        return [[{
          id: 11,
          name: 'Cor A',
          color_hex: '#ffffff',
          price: 100,
          promotional_price: 80,
          stock: 3,
          low_stock_alert_threshold: 1,
          sku: 'COR-A',
          bling_product_id: 99901,
          olist_product_id: 99902,
          image_path: '/uploads/products/cor-a.webp',
          linked_image_path: '',
          thumb_path: '/uploads/products/cor-a-thumb.webp',
          alt_text: 'cor a',
          display_shape: 'round',
          display_svg_path: '/uploads/products/cor-a.svg',
          image_fit: 'cover',
          texture_preprocess_enabled: 0,
          texture_remove_lighting_enabled: 0,
          texture_uniform_brightness_enabled: 0,
          texture_opacity: 100,
          texture_intensity: 100,
          sort_order: 1,
          is_text_only: 0,
          is_active: 1
        }]];
      }
      if (normalized.includes('from product_videos where product_id = ?')) return [[[]]];

      return [[]];
    }
  };

  const productsRoutes = proxyquire('../../server/routes/products', {
    '../database': dbMock,
    '../jwt': {
      verifyAdminJwt: (token, cb) => {
        if (token === 'admin-ok') {
          cb(null, { id: 1, isAdmin: true, sessionId: 'sess-admin-1' });
          return;
        }
        cb(new Error('token invalido'));
      }
    },
    '../services/stockAlertService': {
      processPendingStockAlertsForProduct: async () => {}
    }
  });

  const app = express();
  app.use(express.json());
  app.use('/api/products', productsRoutes);
  return app;
};

describe('Seguranca da API publica de produtos', () => {
  it('ignora show_all para publico e remove campos sensiveis da listagem', async () => {
    const app = requireProductsApp();

    const response = await request(app).get('/api/products?show_all=true');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('Produto Ativo');
    expect(response.body[0].supplierPrice).toBeUndefined();
    expect(response.body[0].boxValue).toBeUndefined();
    expect(response.body[0].boxQuantity).toBeUndefined();
    expect(response.body[0].fiscalClass).toBeUndefined();
    expect(response.body[0].supplierId).toBeUndefined();
    expect(response.body[0].colors[0].blingProductId).toBeUndefined();
    expect(response.body[0].colors[0].olistProductId).toBeUndefined();
    expect(response.body[0].stock).toBe(5);
    expect(response.body[0].lowStockAlertThreshold).toBe(2);
    expect(response.body[0].sku).toBe('SKU-ATIVO');
  });

  it('permite show_all para admin autenticado e preserva campos internos', async () => {
    const app = requireProductsApp();

    const response = await request(app)
      .get('/api/products?show_all=true')
      .set('Authorization', 'Bearer admin-ok');

    expect(response.status).toBe(200);
    expect(response.body[0].supplierPrice).toBe(45);
    expect(response.body[0].boxValue).toBe(120);
    expect(response.body[0].boxQuantity).toBe(6);
    expect(response.body[0].fiscalClass).toBe('normal');
    expect(response.body[0].supplierId).toBe(7);
    expect(response.body[0].colors[0].blingProductId).toBe(99901);
    expect(response.body[0].colors[0].olistProductId).toBe(99902);
  });

  it('bloqueia acesso publico a produto inativo mesmo com show_all=true', async () => {
    const app = requireProductsApp();

    const response = await request(app).get('/api/products/2?show_all=true');

    expect(response.status).toBe(404);
  });

  it('permite detalhe completo de produto inativo para admin autenticado', async () => {
    const app = requireProductsApp();

    const response = await request(app)
      .get('/api/products/2?show_all=true')
      .set('Authorization', 'Bearer admin-ok');

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Produto Inativo');
    expect(response.body.supplierPrice).toBe(45);
    expect(response.body.colors[0].blingProductId).toBe(99901);
  });
});
