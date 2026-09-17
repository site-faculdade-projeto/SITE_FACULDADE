const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { ensureArtisanSchema } = require('../services/artisanSchema');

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
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
    `);
    res.json({ success: true, products: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos de artesãos' });
  }
});

router.put('/products/:id/status', authenticateAdmin, async (req, res) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status inválido' });
    }

    await db.query(
      'UPDATE artisan_products SET status = ?, rejection_reason = ?, moderated_by = ?, moderated_at = NOW() WHERE id = ?',
      [status, status === 'rejected' ? rejection_reason : null, req.adminId, req.params.id]
    );

    res.json({ success: true, message: 'Status atualizado com sucesso' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status' });
  }
});

module.exports = router;
