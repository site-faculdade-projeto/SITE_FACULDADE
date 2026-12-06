const express = require('express');
const router = express.Router();
const db = require('../database');
const { ensureArtisanSchema } = require('../services/artisanSchema');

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
    'artisan_name'
  ];

  return textFields.reduce((acc, field) => {
    if (field in acc && typeof acc[field] === 'string') {
      acc[field] = decodeHtmlEntities(acc[field]);
    }
    return acc;
  }, { ...record });
};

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
        c.slug AS category_slug,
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
    res.json({ success: true, products: rows.map(decodeArtisanTextFields) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos' });
  }
});

module.exports = router;
