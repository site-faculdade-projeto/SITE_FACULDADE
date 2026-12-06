const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const db = require('../database');
const cache = require('../cache');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminFunctionPermission } = require('../middleware/adminAccess');

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
const bannersUploadsRoot = path.resolve(uploadsRoot, 'banners');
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

const normalizeBannerMediaType = (value, fallback = 'image') => {
  const normalized = String(value || '').trim().toLowerCase();
  if (['image', 'gif', 'video'].includes(normalized)) return normalized;
  return fallback;
};
const inferStillBannerMediaType = (url, fallback = 'image') => (
  /\.gif(?:[?#].*)?$/i.test(String(url || '').trim()) ? 'gif' : fallback
);
const normalizeBannerPayload = (payload = {}) => {
  const normalizedType = normalizeBannerMediaType(payload.type, 'image');
  const normalizedMobileType = normalizeBannerMediaType(
    payload.mobileType,
    payload.mobileVideoUrl ? 'video' : inferStillBannerMediaType(payload.mobileImage, 'image')
  );

  return {
    ...payload,
    type: normalizedType,
    image: normalizedType === 'video' ? null : (String(payload.image || '').trim() || null),
    videoUrl: normalizedType === 'video' ? (String(payload.videoUrl || '').trim() || null) : null,
    posterUrl: normalizedType === 'video' ? (String(payload.posterUrl || '').trim() || null) : null,
    mobileType: normalizedMobileType,
    mobileImage: normalizedMobileType === 'video' ? null : (String(payload.mobileImage || '').trim() || null),
    mobileVideoUrl: normalizedMobileType === 'video' ? (String(payload.mobileVideoUrl || '').trim() || null) : null,
    mobilePosterUrl: normalizedMobileType === 'video' ? (String(payload.mobilePosterUrl || '').trim() || null) : null
  };
};
const mapBannerStorageRow = (row) => ({
  id: row.id,
  image: row.image || null,
  mobileImage: row.mobile_image || null,
  type: row.media_type || 'image',
  mobileType: row.mobile_media_type || (row.mobile_video_url ? 'video' : inferStillBannerMediaType(row.mobile_image, 'image')),
  videoUrl: row.video_url || null,
  posterUrl: row.poster_url || null,
  mobileVideoUrl: row.mobile_video_url || null,
  mobilePosterUrl: row.mobile_poster_url || null
});
const collectBannerMediaCandidates = (bannerLike = {}) => (
  Array.from(new Set([
    bannerLike.image,
    bannerLike.mobileImage,
    bannerLike.videoUrl,
    bannerLike.posterUrl,
    bannerLike.mobileVideoUrl,
    bannerLike.mobilePosterUrl
  ].map((value) => String(value || '').trim()).filter(Boolean)))
);
const collectPersistedBannerMedia = (bannerLike = {}) => {
  const normalized = normalizeBannerPayload(bannerLike);
  const activeUrls = [];
  if (normalized.type === 'video') {
    if (normalized.videoUrl) activeUrls.push(normalized.videoUrl);
    if (normalized.posterUrl) activeUrls.push(normalized.posterUrl);
  } else if (normalized.image) {
    activeUrls.push(normalized.image);
  }

  if (normalized.mobileType === 'video') {
    if (normalized.mobileVideoUrl) activeUrls.push(normalized.mobileVideoUrl);
    if (normalized.mobilePosterUrl) activeUrls.push(normalized.mobilePosterUrl);
  } else if (normalized.mobileImage) {
    activeUrls.push(normalized.mobileImage);
  }

  return Array.from(new Set(activeUrls));
};
const toSafeBannerMediaPath = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const normalized = raw.startsWith('/uploads/banners/')
    ? raw
    : (raw.includes('/uploads/banners/') ? raw.substring(raw.indexOf('/uploads/banners/')) : '');
  if (!normalized.startsWith('/uploads/banners/')) return '';
  const relative = normalized.replace(/^\/uploads\//, '');
  const resolved = path.resolve(uploadsRoot, relative);
  if (!resolved.startsWith(bannersUploadsRoot)) return '';
  return resolved;
};
const safeDeleteBannerMediaFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
};
const deleteUnreferencedBannerMedia = async (connection, mediaUrls) => {
  for (const mediaUrl of Array.from(new Set(mediaUrls))) {
    const safePath = toSafeBannerMediaPath(mediaUrl);
    if (!safePath) continue;

    const [rows] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM banners
       WHERE image = ?
          OR mobile_image = ?
          OR video_url = ?
          OR poster_url = ?
          OR mobile_video_url = ?
          OR mobile_poster_url = ?`,
      [mediaUrl, mediaUrl, mediaUrl, mediaUrl, mediaUrl, mediaUrl]
    );
    if (Number(rows?.[0]?.total || 0) === 0) {
      await safeDeleteBannerMediaFile(safePath);
    }
  }
};
const mapBannerRow = (row, req) => ({
  id: row.id,
  title: row.title,
  image: rewriteLocalMediaUrlForRequest(row.image, req),
  mobileImage: row.mobile_image ? rewriteLocalMediaUrlForRequest(row.mobile_image, req) : null,
  type: row.media_type || 'image',
  videoUrl: row.video_url ? rewriteLocalMediaUrlForRequest(row.video_url, req) : null,
  mobileType: row.mobile_media_type || (row.mobile_video_url ? 'video' : inferStillBannerMediaType(row.mobile_image, 'image')),
  posterUrl: row.poster_url ? rewriteLocalMediaUrlForRequest(row.poster_url, req) : null,
  duration: row.duration ?? null,
  mobileVideoUrl: row.mobile_video_url ? rewriteLocalMediaUrlForRequest(row.mobile_video_url, req) : null,
  mobilePosterUrl: row.mobile_poster_url ? rewriteLocalMediaUrlForRequest(row.mobile_poster_url, req) : null,
  active: Boolean(row.active),
  gradient: row.gradient,
  bgGradient: row.bg_gradient,
  linkType: row.link_type || null,
  linkValue: row.link_value || null,
  order: row.display_order || null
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
    { name: 'mobile_media_type', definition: "VARCHAR(20) DEFAULT 'image'" },
    { name: 'video_url', definition: 'VARCHAR(500)' },
    { name: 'poster_url', definition: 'VARCHAR(500)' },
    { name: 'mobile_video_url', definition: 'VARCHAR(500)' },
    { name: 'mobile_poster_url', definition: 'VARCHAR(500)' },
    { name: 'duration', definition: 'INT' },
    { name: 'mobile_image', definition: 'VARCHAR(500)' },
    { name: 'display_order', definition: 'INT DEFAULT 999' }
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

const clampBannerOrder = (value, maxOrder) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return Math.max(1, maxOrder);
  return Math.max(1, Math.min(Math.max(1, maxOrder), Math.round(parsed)));
};

const fetchOrderedBannerRows = async (connection) => {
  const [rows] = await connection.query(
    `SELECT id, COALESCE(display_order, 999) AS display_order, created_at
     FROM banners
     ORDER BY COALESCE(display_order, 999) ASC, created_at ASC, id ASC
     FOR UPDATE`
  );
  return rows;
};

const persistBannerOrderSequence = async (connection, orderedBannerIds) => {
  for (let index = 0; index < orderedBannerIds.length; index += 1) {
    await connection.query(
      'UPDATE banners SET display_order = ? WHERE id = ?',
      [index + 1, orderedBannerIds[index]]
    );
  }
};

const moveBannerToRequestedOrder = async (connection, bannerId, requestedOrder) => {
  const rows = await fetchOrderedBannerRows(connection);
  const otherBannerIds = rows
    .map((row) => String(row.id))
    .filter((id) => id !== String(bannerId));
  const targetOrder = clampBannerOrder(requestedOrder, otherBannerIds.length + 1);
  otherBannerIds.splice(targetOrder - 1, 0, String(bannerId));
  await persistBannerOrderSequence(connection, otherBannerIds);
};

const normalizeBannerOrders = async (connection) => {
  const rows = await fetchOrderedBannerRows(connection);
  await persistBannerOrderSequence(connection, rows.map((row) => String(row.id)));
};

router.get('/', async (req, res) => {
  try {
    const cachedBanners = cache.get('banners_public');
    if (cachedBanners) {
      return res.json(cachedBanners);
    }

    await ensureBannersColumns();
    try {
      const [rows] = await db.query(
        'SELECT id, title, image, mobile_image, media_type, mobile_media_type, video_url, poster_url, mobile_video_url, mobile_poster_url, duration, active, gradient, bg_gradient, link_type, link_value, display_order FROM banners ORDER BY COALESCE(display_order, 999) ASC, created_at DESC'
      );
      const result = rows.map((row) => mapBannerRow(row, req));
      cache.set('banners_public', result);
      res.json(result);
    } catch (error) {
      if (!isMissingColumnError(error)) {
        throw error;
      }
      const [rows] = await db.query(
        'SELECT id, title, image, active, gradient, bg_gradient FROM banners ORDER BY created_at DESC'
      );
      const result = rows.map((row) => mapBannerRow(row, req));
      cache.set('banners_public', result);
      res.json(result);
    }
  } catch (error) {
    console.error('Erro ao buscar banners:', error);
    res.status(500).json({ message: 'Erro ao buscar banners.' });
  }
});

router.post('/', authenticateAdmin, requireAdminFunctionPermission('manage_settings_banners'), async (req, res) => {
  const { id, title, duration, active, gradient, bgGradient, linkType, linkValue, order } = req.body;
  const bannerId = id || String(Date.now());
  const connection = await db.getConnection();
  try {
    const normalizedPayload = normalizeBannerPayload(req.body);
    const persistedMediaUrls = collectPersistedBannerMedia(normalizedPayload);
    const cleanupCandidates = collectBannerMediaCandidates(req.body).filter((url) => !persistedMediaUrls.includes(url));
    await ensureBannersColumns();
    await connection.beginTransaction();
    await connection.query(
        'INSERT INTO banners (id, title, image, mobile_image, media_type, mobile_media_type, video_url, poster_url, mobile_video_url, mobile_poster_url, duration, active, gradient, bg_gradient, link_type, link_value, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          bannerId,
          title,
          normalizedPayload.image,
          normalizedPayload.mobileImage,
          normalizedPayload.type,
          normalizedPayload.mobileType,
          normalizedPayload.videoUrl,
          normalizedPayload.posterUrl,
          normalizedPayload.mobileVideoUrl,
          normalizedPayload.mobilePosterUrl,
          Number.isFinite(Number(duration)) ? Number(duration) : null,
          active ? 1 : 0,
          gradient || null,
          bgGradient || null,
          linkType || null,
          linkValue || null,
          Number.isFinite(Number(order)) ? Number(order) : 999
        ]
      );
    await moveBannerToRequestedOrder(connection, bannerId, order);
    const [rows] = await connection.query(
      'SELECT id, title, image, mobile_image, media_type, mobile_media_type, video_url, poster_url, mobile_video_url, mobile_poster_url, duration, active, gradient, bg_gradient, link_type, link_value, display_order FROM banners WHERE id = ?',
      [bannerId]
    );
    await connection.commit();
    await deleteUnreferencedBannerMedia(connection, cleanupCandidates);
    cache.del('banners_public');
    res.status(201).json(mapBannerRow(rows[0], req));
  } catch (error) {
    try {
      await connection.rollback();
    } catch {}
    console.error('Erro ao criar banner:', error);
    res.status(500).json({ message: 'Erro ao criar banner.' });
  } finally {
    connection.release();
  }
});

router.put('/:id', authenticateAdmin, requireAdminFunctionPermission('manage_settings_banners'), async (req, res) => {
  const { id } = req.params;
  const { title, duration, active, gradient, bgGradient, linkType, linkValue, order } = req.body;
  const connection = await db.getConnection();
  try {
    const normalizedPayload = normalizeBannerPayload(req.body);
    await ensureBannersColumns();
    await connection.beginTransaction();
    const [previousRows] = await connection.query(
      'SELECT id, image, mobile_image, media_type, mobile_media_type, video_url, poster_url, mobile_video_url, mobile_poster_url FROM banners WHERE id = ? FOR UPDATE',
      [id]
    );
    if (previousRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Banner não encontrado.' });
    }
    const previousMediaUrls = collectBannerMediaCandidates(mapBannerStorageRow(previousRows[0]));
    const nextPersistedMediaUrls = collectPersistedBannerMedia(normalizedPayload);
    const payloadMediaUrls = collectBannerMediaCandidates(req.body);
    const cleanupCandidates = Array.from(new Set([...previousMediaUrls, ...payloadMediaUrls]))
      .filter((url) => !nextPersistedMediaUrls.includes(url));
    await connection.query(
        'UPDATE banners SET title = ?, image = ?, mobile_image = ?, media_type = ?, mobile_media_type = ?, video_url = ?, poster_url = ?, mobile_video_url = ?, mobile_poster_url = ?, duration = ?, active = ?, gradient = ?, bg_gradient = ?, link_type = ?, link_value = ?, display_order = ? WHERE id = ?',
        [
          title,
          normalizedPayload.image,
          normalizedPayload.mobileImage,
          normalizedPayload.type,
          normalizedPayload.mobileType,
          normalizedPayload.videoUrl,
          normalizedPayload.posterUrl,
          normalizedPayload.mobileVideoUrl,
          normalizedPayload.mobilePosterUrl,
          Number.isFinite(Number(duration)) ? Number(duration) : null,
          active ? 1 : 0,
          gradient || null,
          bgGradient || null,
          linkType || null,
          linkValue || null,
          Number.isFinite(Number(order)) ? Number(order) : 999,
          id
        ]
      );
    await moveBannerToRequestedOrder(connection, id, order);
    const [rows] = await connection.query(
      'SELECT id, title, image, mobile_image, media_type, mobile_media_type, video_url, poster_url, mobile_video_url, mobile_poster_url, duration, active, gradient, bg_gradient, link_type, link_value, display_order FROM banners WHERE id = ?',
      [id]
    );
    await connection.commit();
    await deleteUnreferencedBannerMedia(connection, cleanupCandidates);
    cache.del('banners_public');
    res.json(mapBannerRow(rows[0], req));
  } catch (error) {
    try {
      await connection.rollback();
    } catch {}
    console.error('Erro ao atualizar banner:', error);
    res.status(500).json({ message: 'Erro ao atualizar banner.' });
  } finally {
    connection.release();
  }
});

router.delete('/:id', authenticateAdmin, requireAdminFunctionPermission('manage_settings_banners'), async (req, res) => {
  const { id } = req.params;
  const connection = await db.getConnection();
  try {
    await ensureBannersColumns();
    await connection.beginTransaction();
    const [rows] = await connection.query(
      'SELECT id, image, mobile_image, media_type, mobile_media_type, video_url, poster_url, mobile_video_url, mobile_poster_url FROM banners WHERE id = ? FOR UPDATE',
      [id]
    );
    const cleanupCandidates = rows.length > 0 ? collectBannerMediaCandidates(mapBannerStorageRow(rows[0])) : [];
    const [result] = await connection.query('DELETE FROM banners WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Banner não encontrado.' });
    }
    await normalizeBannerOrders(connection);
    await connection.commit();
    await deleteUnreferencedBannerMedia(connection, cleanupCandidates);
    cache.del('banners_public');
    res.json({ message: 'Banner excluído com sucesso.' });
  } catch (error) {
    try {
      await connection.rollback();
    } catch {}
    console.error('Erro ao excluir banner:', error);
    res.status(500).json({ message: 'Erro ao excluir banner.' });
  } finally {
    connection.release();
  }
});

module.exports = router;
