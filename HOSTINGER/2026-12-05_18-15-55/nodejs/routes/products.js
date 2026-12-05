const express = require('express');
const router = express.Router();
const db = require('../database');
const cache = require('../cache');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminScreenPermission } = require('../middleware/adminAccess');

const hasColumn = async (tableName, columnName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return Number(rows?.[0]?.count || 0) > 0;
};

const ensureCategoryDisplaySupport = async () => {
  const categoryColumns = [
    ['image_path', 'VARCHAR(255) NULL'],
    ['display_shape', "VARCHAR(20) DEFAULT 'round'"],
    ['display_svg_path', 'VARCHAR(255) NULL'],
    ['image_fit_mode', "VARCHAR(20) DEFAULT 'contain'"],
    ['display_size', 'INT DEFAULT 84'],
    ['display_width', 'INT DEFAULT 84'],
    ['display_height', 'INT DEFAULT 84']
  ];

  for (const [columnName, definition] of categoryColumns) {
    const exists = await hasColumn('categories', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE categories ADD COLUMN ${columnName} ${definition}`);
    }
  }
};

const normalizeCategoryDisplayShape = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'rounded') return 'rounded';
  if (normalized === 'rectangle_horizontal') return 'rectangle_horizontal';
  if (normalized === 'rectangle_vertical') return 'rectangle_vertical';
  if (normalized === 'svg') return 'svg';
  return 'round';
};

const normalizeCategoryImageFitMode = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'cover' ? 'cover' : 'contain';
};

const normalizeCategoryDisplaySize = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 84;
  return Math.min(160, Math.max(56, Math.round(parsed)));
};

const normalizeCategoryDisplayDimension = (value, fallback = 84) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(220, Math.max(56, Math.round(parsed)));
};

const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Token inválido.' });
    }
    if (!decoded?.isAdmin && !decoded?.adminId) {
      return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }

    try {
      const adminId = decoded.adminId || decoded.id;
      const sessionId = decoded.sessionId;
      if (!sessionId) {
        return res.status(403).json({ success: false, message: 'Sessão inválida.' });
      }

      const [sessions] = await db.query(
        'SELECT id FROM admin_sessions WHERE admin_id = ? AND session_token = ? AND revoked_at IS NULL AND expires_at > NOW()',
        [adminId, sessionId]
      );
      if (sessions.length === 0) {
        return res.status(403).json({ success: false, message: 'Sessão expirada.' });
      }

      await db.query(
        'UPDATE admin_sessions SET last_active = CURRENT_TIMESTAMP WHERE admin_id = ? AND session_token = ?',
        [adminId, sessionId]
      );

      const [admins] = await db.query('SELECT id FROM admin_users WHERE id = ? AND is_active = 1', [adminId]);
      if (admins.length === 0) {
        return res.status(403).json({ success: false, message: 'Administrador não encontrado ou inativo.' });
      }

      req.adminId = adminId;
      next();
    } catch (dbError) {
      console.error('Database error in auth middleware:', dbError);
      return res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
    }
  });
};

const hasValidAdminSession = async (req) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return false;

    const decoded = await new Promise((resolve, reject) => {
      verifyAdminJwt(token, (err, payload) => {
        if (err) return reject(err);
        resolve(payload);
      });
    });
    if (!decoded?.isAdmin && !decoded?.adminId) return false;

    const adminId = decoded.adminId || decoded.id;
    const sessionId = decoded.sessionId;
    if (!adminId || !sessionId) return false;

    const [sessions] = await db.query(
      'SELECT id FROM admin_sessions WHERE admin_id = ? AND session_token = ? AND revoked_at IS NULL AND expires_at > NOW()',
      [adminId, sessionId]
    );
    if (sessions.length === 0) return false;

    const [admins] = await db.query(
      'SELECT id FROM admin_users WHERE id = ? AND is_active = 1',
      [adminId]
    );
    return admins.length > 0;
  } catch {
    return false;
  }
};

router.get('/categories/all', async (req, res) => {
  try {
    await ensureCategoryDisplaySupport();
    const wantsInactive = req.query.include_inactive === 'true';
    const includeInactive = wantsInactive ? await hasValidAdminSession(req) : false;

    if (!includeInactive) {
      const cachedCategories = cache.get('categories_public');
      if (cachedCategories) {
        return res.json(cachedCategories);
      }
    }

    const query = includeInactive
      ? 'SELECT id, name, slug, is_active, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height FROM categories ORDER BY name'
      : 'SELECT id, name, slug, is_active, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height FROM categories WHERE is_active = 1 ORDER BY name';
    const [categories] = await db.query(query);

    if (!includeInactive) {
      cache.set('categories_public', categories);
    }

    res.json(categories);
  } catch (error) {
    console.error('Erro ao buscar categorias:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar categorias.' });
  }
});

router.put('/categories/:id/status', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;

  if (typeof is_active !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }

  try {
    await ensureCategoryDisplaySupport();
    const [existing] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    await db.query('UPDATE categories SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    cache.del('categories_public');
    res.json({ success: true, message: is_active ? 'Categoria habilitada no site.' : 'Categoria mantida apenas para uso interno.' });
  } catch (error) {
    console.error('Erro ao atualizar status da categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status da categoria.' });
  }
});

router.get('/categories/check-usage/:slug', async (req, res) => {
  const { slug } = req.params;
  try {
    const [categories] = await db.query('SELECT id FROM categories WHERE slug = ?', [slug]);
    if (categories.length === 0) {
      return res.json({ inUse: false, count: 0 });
    }

    const categoryId = categories[0].id;
    const [rows] = await db.query(
      `
        SELECT
          (SELECT COUNT(*) FROM products WHERE category_id = ?) +
          (SELECT COUNT(*) FROM artisan_products WHERE category_id = ?) AS count
      `,
      [categoryId, categoryId]
    );
    const count = Number(rows?.[0]?.count || 0);
    res.json({ inUse: count > 0, count });
  } catch (error) {
    console.error('Erro ao verificar uso da categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao verificar categoria.' });
  }
});

router.post('/categories', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
  const { name, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }

  const normalizedDisplayShape = normalizeCategoryDisplayShape(display_shape);
  const normalizedDisplayWidth = normalizeCategoryDisplayDimension(display_width, normalizeCategoryDisplaySize(display_size));
  const normalizedDisplayHeight = normalizeCategoryDisplayDimension(display_height, normalizeCategoryDisplaySize(display_size));
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    await ensureCategoryDisplaySupport();
    const tempSlug = `temp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const [result] = await connection.query(
      'INSERT INTO categories (name, slug, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        name.trim(),
        tempSlug,
        image_path || null,
        normalizedDisplayShape,
        display_svg_path || null,
        normalizeCategoryImageFitMode(image_fit_mode),
        normalizeCategoryDisplaySize(display_size ?? Math.min(normalizedDisplayWidth, normalizedDisplayHeight)),
        normalizedDisplayWidth,
        normalizedDisplayHeight
      ]
    );

    const categoryId = result.insertId;
    await connection.query('UPDATE categories SET slug = ? WHERE id = ?', [String(categoryId), categoryId]);
    await connection.commit();
    cache.del('categories_public');
    res.json({ success: true, message: 'Categoria criada com sucesso.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao criar categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao criar categoria.' });
  } finally {
    connection.release();
  }
});

router.put('/categories/:id', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
  const { id } = req.params;
  const { name, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }

  try {
    await ensureCategoryDisplaySupport();
    const normalizedDisplayWidth = normalizeCategoryDisplayDimension(display_width, normalizeCategoryDisplaySize(display_size));
    const normalizedDisplayHeight = normalizeCategoryDisplayDimension(display_height, normalizeCategoryDisplaySize(display_size));
    const [existing] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    await db.query(
      'UPDATE categories SET name = ?, image_path = ?, display_shape = ?, display_svg_path = ?, image_fit_mode = ?, display_size = ?, display_width = ?, display_height = ? WHERE id = ?',
      [
        name.trim(),
        image_path || null,
        normalizeCategoryDisplayShape(display_shape),
        display_svg_path || null,
        normalizeCategoryImageFitMode(image_fit_mode),
        normalizeCategoryDisplaySize(display_size ?? Math.min(normalizedDisplayWidth, normalizedDisplayHeight)),
        normalizedDisplayWidth,
        normalizedDisplayHeight,
        id
      ]
    );

    cache.del('categories_public');
    res.json({ success: true, message: 'Categoria atualizada com sucesso.' });
  } catch (error) {
    console.error('Erro ao atualizar categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar categoria.' });
  }
});

router.delete('/categories/:id', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
  const { id } = req.params;
  try {
    const [categories] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    const [rows] = await db.query(
      `
        SELECT
          (SELECT COUNT(*) FROM products WHERE category_id = ?) +
          (SELECT COUNT(*) FROM artisan_products WHERE category_id = ?) AS count
      `,
      [id, id]
    );
    const count = Number(rows?.[0]?.count || 0);
    if (count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Não é possível excluir: existem produtos associados a esta categoria.',
        inUse: true,
        count
      });
    }

    await db.query('DELETE FROM categories WHERE id = ?', [id]);
    cache.del('categories_public');
    res.json({ success: true, message: 'Categoria excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir categoria.' });
  }
});

module.exports = router;
