// @vitest-environment node
import request from 'supertest';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();
const express = require('../../server/node_modules/express');

describe('Seguranca do upload de SVG', () => {
  it('sanitiza o SVG antes de salvar mantendo o upload funcional', async () => {
    let persistedSvg = '';

    const fsMock = {
      existsSync: () => true,
      mkdirSync: () => {},
      promises: {
        writeFile: async (_filePath, content) => {
          persistedSvg = Buffer.isBuffer(content) ? content.toString('utf8') : String(content);
        },
        unlink: async () => {}
      }
    };

    const uploadRoutes = proxyquire('../../server/routes/upload', {
      fs: fsMock,
      '../database': {
        async query(sql) {
          const normalized = String(sql).replace(/\s+/g, ' ').trim().toLowerCase();
          if (normalized.includes('select id from admin_sessions')) return [[{ id: 1 }]];
          if (normalized.includes('update admin_sessions set last_active')) return [{ affectedRows: 1 }];
          if (normalized.includes('select id from admin_users where id = ? and is_active = 1')) return [[{ id: 1 }]];
          return [[]];
        }
      },
      '../jwt': {
        verifyAdminJwt: (token, cb) => cb(null, { id: 1, isAdmin: token === 'admin-ok', sessionId: 'sess-admin-1' })
      }
    });

    const app = express();
    app.use('/api/upload', uploadRoutes);

    const maliciousSvg = `
      <?xml version="1.0" encoding="UTF-8"?>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
        <script>alert('xss')</script>
        <foreignObject><div>bad</div></foreignObject>
        <rect width="10" height="10" fill="#fff" onclick="alert('x')" />
        <a href="javascript:alert('xss')"><text x="1" y="5">oi</text></a>
      </svg>
    `;

    const response = await request(app)
      .post('/api/upload/products-shape-svg')
      .set('Authorization', 'Bearer admin-ok')
      .field('category_slug', 'maquiagem')
      .field('product_slug', 'produto-seguro')
      .attach('image', Buffer.from(maliciousSvg), 'shape.svg');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.imageUrl).toContain('/uploads/products/maquiagem/produto-seguro/');
    expect(persistedSvg).toContain('<svg');
    expect(persistedSvg).toContain('<rect');
    expect(persistedSvg).not.toContain('<script');
    expect(persistedSvg).not.toContain('<foreignObject');
    expect(persistedSvg).not.toContain('onclick=');
    expect(persistedSvg).not.toContain('javascript:');
  });
});
