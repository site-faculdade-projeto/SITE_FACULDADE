const express = require('express');
const router = express.Router();
const { verifyUserJwt } = require('../jwt');
const db = require('../database');

// Auth Middleware (Duplicated for now, consider moving to shared file)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ success: false, message: 'Acesso negado.' });

  verifyUserJwt(token, (err, user) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    req.user = user;
    next();
  });
};

// GET Wishlist Items
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    // Retorna apenas os IDs dos produtos para verificação rápida no frontend
    const [rows] = await db.query('SELECT product_id FROM wishlists WHERE user_id = ?', [userId]);
    const productIds = rows.map(row => row.product_id);
    res.json({ success: true, items: productIds });
  } catch (error) {
    console.error('Erro ao buscar wishlist:', error);
    res.status(500).json({ success: false, message: 'Erro ao carregar favoritos.' });
  }
});

// GET Wishlist Products (Full details for a "My Wishlist" page)
router.get('/details', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const query = `
      SELECT 
        p.*,
        (SELECT image_path FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image
      FROM products p
      INNER JOIN wishlists w ON p.id = w.product_id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
    `;
    if (!userId) {
       console.error('UserId is missing in wishlist details request');
       return res.status(400).json({ success: false, message: 'Usuário não identificado.' });
    }

    const [products] = await db.query(query, [userId]);
    
    // Format numeric fields if needed (similar to products route)
    const formattedProducts = products.map(p => ({
        ...p,
        price: parseFloat(p.price || 0),
        promotionalPrice: p.promotional_price ? parseFloat(p.promotional_price) : null,
        discount: (p.promotional_price && p.price > 0) ? Math.round(((p.price - p.promotional_price) / p.price) * 100) : 0,
        rating: (p.rating !== undefined && p.rating !== null) ? parseFloat(p.rating) : 0,
        image: p.main_image || 'https://via.placeholder.com/300'
    }));

    res.json({ success: true, products: formattedProducts });
  } catch (error) {
    console.error('Erro ao buscar detalhes da wishlist:', error);
    console.error('Database error message:', error.sqlMessage);
    res.status(500).json({ success: false, message: 'Erro ao carregar favoritos.', error: error.message });
  }
});

// TOGGLE Wishlist Item
router.post('/toggle', authenticateToken, async (req, res) => {
  const { productId } = req.body;
  const userId = req.user.id;

  if (!productId) {
    return res.status(400).json({ success: false, message: 'ID do produto é obrigatório.' });
  }

  try {
    // Check if exists
    const [existing] = await db.query(
      'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?', 
      [userId, productId]
    );

    if (existing.length > 0) {
      // Remove
      await db.query('DELETE FROM wishlists WHERE id = ?', [existing[0].id]);
      res.json({ success: true, added: false, message: 'Removido dos favoritos.' });
    } else {
      // Add
      await db.query(
        'INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)', 
        [userId, productId]
      );
      res.json({ success: true, added: true, message: 'Adicionado aos favoritos!' });
    }
  } catch (error) {
    console.error('Erro ao alternar wishlist:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar favoritos.' });
  }
});

module.exports = router;
