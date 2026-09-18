const express = require('express');
const router = express.Router();
const db = require('../database');
const { ensureArtisanSchema } = require('../services/artisanSchema');

router.use(async (req, res, next) => {
  try {
    await ensureArtisanSchema();
    next();
  } catch (error) {
    console.error('Erro ao preparar vitrine pública dos artesãos:', error);
    res.status(500).json({ success: false, message: 'Erro ao preparar a vitrine dos artesãos' });
  }
});

router.get('/products', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.*,
        c.name AS category_name,
        pr.bio,
        pr.profile_image,
        pr.instagram_url AS artisan_instagram,
        TRIM(
          CONCAT(
            COALESCE(u.first_name, ''),
            CASE
              WHEN COALESCE(u.last_name, '') <> '' THEN CONCAT(' ', u.last_name)
              ELSE ''
            END
          )
        ) AS artisan_name
      FROM artisan_products p
      LEFT JOIN artisan_profiles pr ON p.user_id = pr.user_id
      LEFT JOIN categories c ON p.category_id = c.id
      JOIN users u ON p.user_id = u.id
      WHERE p.status = 'approved'
      ORDER BY p.created_at DESC
    `);
    res.json({ success: true, products: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos' });
  }
});

module.exports = router;
