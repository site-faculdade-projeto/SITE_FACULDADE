const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { ensureArtisanSchema } = require('../services/artisanSchema');
const path = require('path');
const fs = require('fs').promises;

const decodeHtmlEntities = (value) => String(value || '')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&amp;/gi, '&');

const decodeArtisanTextFields = (record) => {
  if (!record || typeof record !== 'object') return record;

  const textFields = [
    'name',
    'description',
    'bio',
    'moderator_message',
    'admin_reply',
    'rejection_reason',
    'category_name',
    'artisan_name',
    'profile_moderator_message',
    'profile_admin_reply'
  ];

  return textFields.reduce((acc, field) => {
    if (field in acc && typeof acc[field] === 'string') {
      acc[field] = decodeHtmlEntities(acc[field]);
    }
    return acc;
  }, { ...record });
};

const uploadsRoot = path.resolve(__dirname, '..', 'uploads');

const safeDeleteFile = async (targetPath) => {
  if (!targetPath) return;
  await fs.unlink(targetPath).catch(() => {});
};

const toSafeArtisanUploadPath = (urlPath) => {
  if (!urlPath || typeof urlPath !== 'string') return '';
  const normalized = urlPath.startsWith('/uploads/artisans/')
    ? urlPath
    : (urlPath.includes('/uploads/artisans/') ? urlPath.substring(urlPath.indexOf('/uploads/artisans/')) : '');

  if (!normalized.startsWith('/uploads/artisans/')) return '';

  const relative = normalized.replace(/^\/uploads\//, '');
  const resolved = path.resolve(uploadsRoot, relative);
  const artisanBase = path.resolve(uploadsRoot, 'artisans');
  return resolved.startsWith(artisanBase) ? resolved : '';
};

const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Token não fornecido.' });
  verifyAdminJwt(token, (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    req.adminId = decoded.adminId || decoded.id;
    next();
  });
};

router.use(async (req, res, next) => {
  try {
    await ensureArtisanSchema();
    next();
  } catch (error) {
    console.error('Erro ao preparar moderação de artesãos:', error);
    res.status(500).json({ success: false, message: 'Erro ao preparar a moderação de artesãos' });
  }
});

router.get('/products', authenticateAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.*,
        c.name AS category_name,
        pr.bio,
        pr.profile_image,
        pr.instagram_url AS artisan_instagram_url,
        pr.facebook_url AS artisan_facebook_url,
        pr.website_url AS artisan_website_url,
        pr.moderator_message AS profile_moderator_message,
        pr.admin_reply AS profile_admin_reply,
        TRIM(
          CONCAT(
            COALESCE(u.first_name, ''),
            CASE
              WHEN COALESCE(u.last_name, '') <> '' THEN CONCAT(' ', u.last_name)
              ELSE ''
            END
          )
        ) AS artisan_name,
        u.email AS artisan_email
      FROM artisan_products p
      LEFT JOIN artisan_profiles pr ON p.user_id = pr.user_id
      LEFT JOIN categories c ON p.category_id = c.id
      JOIN users u ON p.user_id = u.id
      ORDER BY p.updated_at DESC, p.created_at DESC
    `);
    res.json({ success: true, products: rows.map(decodeArtisanTextFields) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos de artesãos' });
  }
});

router.get('/messages/count', authenticateAdmin, async (req, res) => {
  try {
    const [profileRows] = await db.query(`
      SELECT COUNT(*) AS count 
      FROM artisan_profiles 
      WHERE moderator_message IS NOT NULL AND moderator_message != ''
    `);
    const [productRows] = await db.query(`
      SELECT COUNT(*) AS count 
      FROM artisan_products 
      WHERE moderator_message IS NOT NULL AND moderator_message != '' AND status = 'pending'
    `);
    const totalCount = Number(profileRows[0].count) + Number(productRows[0].count);
    res.json({ success: true, count: totalCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar contagem de mensagens' });
  }
});

router.put('/products/:id/status', authenticateAdmin, async (req, res) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status inválido' });
    }

    await db.query(
      'UPDATE artisan_products SET status = ?, rejection_reason = ?, moderated_by = ?, moderated_at = NOW() WHERE id = ?',
      [status, rejection_reason || null, req.adminId, req.params.id]
    );

    res.json({ success: true, message: 'Status atualizado com sucesso' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status' });
  }
});

router.put('/reply', authenticateAdmin, async (req, res) => {
  try {
    const { type, targetId, reply } = req.body; // type: 'product' ou 'profile'
    
    if (type === 'product') {
      await db.query('UPDATE artisan_products SET admin_reply = ? WHERE id = ?', [reply || null, targetId]);
    } else if (type === 'profile') {
      await db.query('UPDATE artisan_profiles SET admin_reply = ? WHERE user_id = ?', [reply || null, targetId]);
    } else {
      return res.status(400).json({ success: false, message: 'Tipo inválido' });
    }

    res.json({ success: true, message: 'Resposta enviada com sucesso' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao enviar resposta' });
  }
});

router.delete('/products/:id', authenticateAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT image FROM artisan_products WHERE id = ?', [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Solicitação não encontrada.' });
    }

    const productImagePath = toSafeArtisanUploadPath(rows[0]?.image);
    const [result] = await db.query('DELETE FROM artisan_products WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Solicitação não encontrada.' });
    }

    await safeDeleteFile(productImagePath);
    res.json({ success: true, message: 'Solicitação excluída com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao excluir solicitação.' });
  }
});

module.exports = router;
