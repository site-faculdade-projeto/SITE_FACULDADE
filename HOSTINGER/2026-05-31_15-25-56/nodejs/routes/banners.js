const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const normalizeHost = (value) => String(value || '').trim().toLowerCase();
const getRequestHostName = (req) => {
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  if (forwardedHost) {
    return forwardedHost.split(':')[0];
  }
  return String(req.hostname || '').trim();
};
const rewriteLocalMediaUrlForRequest = (value, req) => {
  const raw = String(value || '').trim();
  if (!raw) return value;
  if (!/^https?:\/\//i.test(raw)) return value;
  try {
    const parsed = new URL(raw);
    if (!LOCAL_HOSTS.has(normalizeHost(parsed.hostname))) return value;
    const requestHost = getRequestHostName(req);
    if (!requestHost || LOCAL_HOSTS.has(normalizeHost(requestHost))) return value;
    parsed.hostname = requestHost;
    return parsed.toString();
  } catch {
    return value;
  }
};

const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    if (!decoded.isAdmin && !decoded.adminId) {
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

const mapBannerRow = (row, req) => ({
  id: row.id,
  title: row.title,
  image: rewriteLocalMediaUrlForRequest(row.image, req),
  mobileImage: row.mobile_image ? rewriteLocalMediaUrlForRequest(row.mobile_image, req) : null,
  type: row.media_type || 'image',
  videoUrl: row.video_url ? rewriteLocalMediaUrlForRequest(row.video_url, req) : null,
  posterUrl: row.poster_url ? rewriteLocalMediaUrlForRequest(row.poster_url, req) : null,
  duration: row.duration ?? null,
  active: Boolean(row.active),
  gradient: row.gradient,
  bgGradient: row.bg_gradient,
  linkType: row.link_type || null,
  linkValue: row.link_value || null
});

const isMissingColumnError = (error) => {
  if (!error) return false;
  if (error.code === 'ER_BAD_FIELD_ERROR') return true;
  return typeof error.message === 'string' && error.message.includes('Unknown column');
};

let bannerColumnsEnsured = false;
const ensureBannersColumns = async () => {
  if (bannerColumnsEnsured) return;
  const requiredColumns = [
    { name: 'media_type', definition: "VARCHAR(20) DEFAULT 'image'" },
    { name: 'video_url', definition: 'VARCHAR(500)' },
    { name: 'poster_url', definition: 'VARCHAR(500)' },
    { name: 'duration', definition: 'INT' },
    { name: 'mobile_image', definition: 'VARCHAR(500)' }
  ];
  for (const column of requiredColumns) {
    const [rows] = await db.query(
      `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'banners' AND COLUMN_NAME = ?`,
      [column.name]
    );
    if (!rows?.[0]?.count) {
      await db.query(`ALTER TABLE banners ADD COLUMN ${column.name} ${column.definition}`);
    }
  }
  bannerColumnsEnsured = true;
};

router.get('/', async (req, res) => {
  try {
    await ensureBannersColumns();
    try {
      const [rows] = await db.query(
        'SELECT id, title, image, mobile_image, media_type, video_url, poster_url, duration, active, gradient, bg_gradient, link_type, link_value FROM banners ORDER BY created_at DESC'
      );
      res.json(rows.map((row) => mapBannerRow(row, req)));
    } catch (error) {
      if (!isMissingColumnError(error)) {
        throw error;
      }
      const [rows] = await db.query(
        'SELECT id, title, image, active, gradient, bg_gradient FROM banners ORDER BY created_at DESC'
      );
      res.json(rows.map((row) => mapBannerRow(row, req)));
    }
  } catch (error) {
    console.error('Erro ao buscar banners:', error);
    res.status(500).json({ message: 'Erro ao buscar banners.' });
  }
});

router.post('/', authenticateAdmin, async (req, res) => {
  const { id, title, image, mobileImage, type, videoUrl, posterUrl, duration, active, gradient, bgGradient, linkType, linkValue } = req.body;
  const bannerId = id || String(Date.now());
  try {
    await ensureBannersColumns();
    try {
      await db.query(
        'INSERT INTO banners (id, title, image, mobile_image, media_type, video_url, poster_url, duration, active, gradient, bg_gradient, link_type, link_value) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          bannerId,
          title,
          image,
          mobileImage || null,
          type || 'image',
          videoUrl || null,
          posterUrl || null,
          Number.isFinite(Number(duration)) ? Number(duration) : null,
          active ? 1 : 0,
          gradient || null,
          bgGradient || null,
          linkType || null,
          linkValue || null
        ]
      );
      const [rows] = await db.query(
        'SELECT id, title, image, mobile_image, media_type, video_url, poster_url, duration, active, gradient, bg_gradient, link_type, link_value FROM banners WHERE id = ?',
        [bannerId]
      );
      res.status(201).json(mapBannerRow(rows[0], req));
    } catch (error) {
      if (!isMissingColumnError(error)) {
        throw error;
      }
      await db.query(
        'INSERT INTO banners (id, title, image, active, gradient, bg_gradient) VALUES (?, ?, ?, ?, ?, ?)',
        [bannerId, title, image, active ? 1 : 0, gradient || null, bgGradient || null]
      );
      const [rows] = await db.query(
        'SELECT id, title, image, active, gradient, bg_gradient FROM banners WHERE id = ?',
        [bannerId]
      );
      res.status(201).json(mapBannerRow(rows[0], req));
    }
  } catch (error) {
    console.error('Erro ao criar banner:', error);
    res.status(500).json({ message: 'Erro ao criar banner.' });
  }
});

router.put('/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const { title, image, mobileImage, type, videoUrl, posterUrl, duration, active, gradient, bgGradient, linkType, linkValue } = req.body;
  try {
    await ensureBannersColumns();
    try {
      await db.query(
        'UPDATE banners SET title = ?, image = ?, mobile_image = ?, media_type = ?, video_url = ?, poster_url = ?, duration = ?, active = ?, gradient = ?, bg_gradient = ?, link_type = ?, link_value = ? WHERE id = ?',
        [
          title,
          image,
          mobileImage || null,
          type || 'image',
          videoUrl || null,
          posterUrl || null,
          Number.isFinite(Number(duration)) ? Number(duration) : null,
          active ? 1 : 0,
          gradient || null,
          bgGradient || null,
          linkType || null,
          linkValue || null,
          id
        ]
      );
      const [rows] = await db.query(
        'SELECT id, title, image, mobile_image, media_type, video_url, poster_url, duration, active, gradient, bg_gradient, link_type, link_value FROM banners WHERE id = ?',
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Banner não encontrado.' });
      }
      res.json(mapBannerRow(rows[0], req));
    } catch (error) {
      if (!isMissingColumnError(error)) {
        throw error;
      }
      await db.query(
        'UPDATE banners SET title = ?, image = ?, active = ?, gradient = ?, bg_gradient = ? WHERE id = ?',
        [title, image, active ? 1 : 0, gradient || null, bgGradient || null, id]
      );
      const [rows] = await db.query(
        'SELECT id, title, image, active, gradient, bg_gradient FROM banners WHERE id = ?',
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Banner não encontrado.' });
      }
      res.json(mapBannerRow(rows[0], req));
    }
  } catch (error) {
    console.error('Erro ao atualizar banner:', error);
    res.status(500).json({ message: 'Erro ao atualizar banner.' });
  }
});

router.delete('/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.query('DELETE FROM banners WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Banner não encontrado.' });
    }
    res.json({ message: 'Banner excluído com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir banner:', error);
    res.status(500).json({ message: 'Erro ao excluir banner.' });
  }
});

module.exports = router;
