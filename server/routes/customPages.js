const express = require('express');
const router = express.Router();
const db = require('../database');
const {
  ensureAdminContext,
  requireAdminScreenPermission
} = require('../middleware/adminAccess');
const { sanitizeCustomPagePayload } = require('../services/customPageSanitizer');

let customPagesTableReady = false;

const slugify = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

const ensureCustomPagesTable = async () => {
  if (customPagesTableReady) return;

  await db.query(`
    CREATE TABLE IF NOT EXISTS custom_pages (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL,
      description TEXT NULL,
      seo_title VARCHAR(255) NULL,
      seo_description TEXT NULL,
      nav_label VARCHAR(120) NULL,
      nav_icon VARCHAR(500) NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      show_title TINYINT(1) NOT NULL DEFAULT 1,
      show_in_nav TINYINT(1) NOT NULL DEFAULT 0,
      blocks_json LONGTEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_custom_pages_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  const [navIconColumn] = await db.query(`SHOW COLUMNS FROM custom_pages LIKE 'nav_icon'`);
  if (!Array.isArray(navIconColumn) || navIconColumn.length === 0) {
    await db.query(`ALTER TABLE custom_pages ADD COLUMN nav_icon VARCHAR(500) NULL AFTER nav_label`);
  }

  const [showTitleColumn] = await db.query(`SHOW COLUMNS FROM custom_pages LIKE 'show_title'`);
  if (!Array.isArray(showTitleColumn) || showTitleColumn.length === 0) {
    await db.query(`ALTER TABLE custom_pages ADD COLUMN show_title TINYINT(1) NOT NULL DEFAULT 1 AFTER is_active`);
  }

  customPagesTableReady = true;
};

const parseBlocks = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const mapPageRow = (row) => ({
  id: row.id,
  title: row.title,
  slug: row.slug,
  description: row.description || '',
  seoTitle: row.seo_title || '',
  seoDescription: row.seo_description || '',
  navLabel: row.nav_label || '',
  navIcon: row.nav_icon || '',
  isActive: Boolean(row.is_active),
  showTitle: row.show_title !== 0,
  showInNav: Boolean(row.show_in_nav),
  blocks: parseBlocks(row.blocks_json),
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const validatePagePayload = (payload) => {
  if (!payload.title) {
    return 'Informe o título da página.';
  }

  if (!payload.slug) {
    return 'Informe o slug da página.';
  }

  if (!Array.isArray(payload.blocks) || payload.blocks.length === 0) {
    return 'Adicione pelo menos um bloco à página.';
  }

  return '';
};

router.get('/public', async (_req, res) => {
  try {
    await ensureCustomPagesTable();
    const [rows] = await db.query(
      `SELECT id, title, slug, description, seo_title, seo_description, nav_label, is_active, show_title, show_in_nav, blocks_json, created_at, updated_at
       , nav_icon
       FROM custom_pages
       WHERE is_active = 1
       ORDER BY show_in_nav DESC, updated_at DESC, id DESC`
    );

    return res.json(rows.map(mapPageRow));
  } catch (error) {
    console.error('Erro ao listar páginas públicas:', error);
    return res.status(500).json({ success: false, message: 'Erro ao carregar páginas.' });
  }
});

router.get('/public/:slug', async (req, res) => {
  try {
    await ensureCustomPagesTable();
    const normalizedSlug = slugify(req.params.slug);
    const [rows] = await db.query(
      `SELECT id, title, slug, description, seo_title, seo_description, nav_label, is_active, show_title, show_in_nav, blocks_json, created_at, updated_at
       , nav_icon
       FROM custom_pages
       WHERE slug = ? AND is_active = 1
       LIMIT 1`,
      [normalizedSlug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Página não encontrada.' });
    }

    return res.json(mapPageRow(rows[0]));
  } catch (error) {
    console.error('Erro ao buscar página pública:', error);
    return res.status(500).json({ success: false, message: 'Erro ao carregar página.' });
  }
});

router.get('/', ensureAdminContext, requireAdminScreenPermission('custom_pages'), async (_req, res) => {
  try {
    await ensureCustomPagesTable();
    const [rows] = await db.query(
      `SELECT id, title, slug, description, seo_title, seo_description, nav_label, is_active, show_title, show_in_nav, blocks_json, created_at, updated_at
       , nav_icon
       FROM custom_pages
       ORDER BY updated_at DESC, id DESC`
    );

    return res.json(rows.map(mapPageRow));
  } catch (error) {
    console.error('Erro ao listar páginas administrativas:', error);
    return res.status(500).json({ success: false, message: 'Erro ao carregar páginas.' });
  }
});

router.post('/', ensureAdminContext, requireAdminScreenPermission('custom_pages'), async (req, res) => {
  try {
    await ensureCustomPagesTable();
    const sanitized = sanitizeCustomPagePayload(req.body);
    const normalizedSlug = slugify(sanitized.slug || sanitized.title);
    const payload = {
      ...sanitized,
      slug: normalizedSlug,
      navLabel: sanitized.navLabel || sanitized.title
    };

    const validationError = validatePagePayload(payload);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const [existingRows] = await db.query(
      'SELECT id FROM custom_pages WHERE slug = ? LIMIT 1',
      [payload.slug]
    );
    if (existingRows.length > 0) {
      return res.status(409).json({ success: false, message: 'Já existe uma página com esse slug.' });
    }

    const [result] = await db.query(
      `INSERT INTO custom_pages (
        title, slug, description, seo_title, seo_description, nav_label, nav_icon, is_active, show_title, show_in_nav, blocks_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.title,
        payload.slug,
        payload.description || null,
        payload.seoTitle || null,
        payload.seoDescription || null,
        payload.navLabel || null,
        payload.navIcon || null,
        payload.isActive ? 1 : 0,
        payload.showTitle ? 1 : 0,
        payload.showInNav ? 1 : 0,
        JSON.stringify(payload.blocks)
      ]
    );

    const [rows] = await db.query(
      `SELECT id, title, slug, description, seo_title, seo_description, nav_label, is_active, show_title, show_in_nav, blocks_json, created_at, updated_at
       , nav_icon
       FROM custom_pages
       WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({ success: true, page: mapPageRow(rows[0]) });
  } catch (error) {
    console.error('Erro ao criar página customizada:', error);
    return res.status(500).json({ success: false, message: 'Erro ao criar página.' });
  }
});

router.put('/:id', ensureAdminContext, requireAdminScreenPermission('custom_pages'), async (req, res) => {
  try {
    await ensureCustomPagesTable();
    const pageId = Number(req.params.id);
    if (!Number.isInteger(pageId) || pageId <= 0) {
      return res.status(400).json({ success: false, message: 'Página inválida.' });
    }

    const sanitized = sanitizeCustomPagePayload(req.body);
    const normalizedSlug = slugify(sanitized.slug || sanitized.title);
    const payload = {
      ...sanitized,
      slug: normalizedSlug,
      navLabel: sanitized.navLabel || sanitized.title
    };

    const validationError = validatePagePayload(payload);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const [existingRows] = await db.query(
      'SELECT id FROM custom_pages WHERE slug = ? AND id <> ? LIMIT 1',
      [payload.slug, pageId]
    );
    if (existingRows.length > 0) {
      return res.status(409).json({ success: false, message: 'Já existe outra página com esse slug.' });
    }

    const [result] = await db.query(
      `UPDATE custom_pages
       SET
         title = ?,
         slug = ?,
         description = ?,
         seo_title = ?,
         seo_description = ?,
         nav_label = ?,
         nav_icon = ?,
         is_active = ?,
         show_title = ?,
         show_in_nav = ?,
         blocks_json = ?
       WHERE id = ?`,
      [
        payload.title,
        payload.slug,
        payload.description || null,
        payload.seoTitle || null,
        payload.seoDescription || null,
        payload.navLabel || null,
        payload.navIcon || null,
        payload.isActive ? 1 : 0,
        payload.showTitle ? 1 : 0,
        payload.showInNav ? 1 : 0,
        JSON.stringify(payload.blocks),
        pageId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Página não encontrada.' });
    }

    const [rows] = await db.query(
      `SELECT id, title, slug, description, seo_title, seo_description, nav_label, is_active, show_title, show_in_nav, blocks_json, created_at, updated_at
       , nav_icon
       FROM custom_pages
       WHERE id = ? LIMIT 1`,
      [pageId]
    );

    return res.json({ success: true, page: mapPageRow(rows[0]) });
  } catch (error) {
    console.error('Erro ao atualizar página customizada:', error);
    return res.status(500).json({ success: false, message: 'Erro ao atualizar página.' });
  }
});

router.delete('/:id', ensureAdminContext, requireAdminScreenPermission('custom_pages'), async (req, res) => {
  try {
    await ensureCustomPagesTable();
    const pageId = Number(req.params.id);
    if (!Number.isInteger(pageId) || pageId <= 0) {
      return res.status(400).json({ success: false, message: 'Página inválida.' });
    }

    const [result] = await db.query('DELETE FROM custom_pages WHERE id = ?', [pageId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Página não encontrada.' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('Erro ao remover página customizada:', error);
    return res.status(500).json({ success: false, message: 'Erro ao remover página.' });
  }
});

module.exports = router;
