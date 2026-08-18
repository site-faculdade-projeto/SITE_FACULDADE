const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyUserJwt } = require('../jwt');

const sanitizeText = value => {
    if (value === undefined || value === null) return value;
    return String(value).replace(/[&<>"'`]/g, character => {
        switch (character) {
            case '&':
                return '&amp;';
            case '<':
                return '&lt;';
            case '>':
                return '&gt;';
            case '"':
                return '&quot;';
            case "'":
                return '&#x27;';
            case '`':
                return '&#x60;';
            default:
                return character;
        }
    });
};

// Auth Middleware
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

// Moderation Helper
const moderateContent = (text) => {
    if (!text) return { isClean: true };
    
    // 1. Block Links
    const urlPattern = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9-]+\.(com|net|org|io|me|br|site|online))/gi;
    if (urlPattern.test(text)) return { isClean: false, reason: 'Links não são permitidos.' };

    // 2. Block Phones
    const phonePattern = /(\(?\d{2}\)?\s?\d{4,5}-?\d{4})|(\d{10,11})/g;
    if (phonePattern.test(text)) return { isClean: false, reason: 'Números de telefone não são permitidos.' };

    // 3. Offensive Words (Simple list, can be expanded)
    const badWords = ['palavrao1', 'palavrao2', 'ofensa1']; // Example
    const lowerText = text.toLowerCase();
    for (const word of badWords) {
        if (lowerText.includes(word)) return { isClean: false, reason: 'O comentário contém palavras ofensivas.' };
    }

    return { isClean: true };
};

// Update Product Rating Helper
const updateProductRating = async (productId, connection) => {
    const [stats] = await connection.query(`
        SELECT 
            COUNT(*) as count,
            AVG(rating) as avg
        FROM product_reviews 
        WHERE product_id = ? AND status = 'APPROVED'
    `, [productId]);

    await connection.query(`
        UPDATE products 
        SET rating_avg = ?, rating_count = ? 
        WHERE id = ?
    `, [stats[0].avg || 0, stats[0].count || 0, productId]);
};

const maskAuthorName = (firstName) => {
    const first = (firstName || '').trim();
    return first || 'Cliente';
};

// GET /api/reviews/product/:id - Get approved reviews for a product
router.get('/product/:id', async (req, res) => {
    const productId = req.params.id;
    try {
        const [reviews] = await db.query(`
            SELECT r.id, r.product_id, r.rating, r.title, r.comment, r.created_at, u.first_name,
                   (SELECT JSON_ARRAYAGG(JSON_OBJECT('type', type, 'url', url)) 
                    FROM review_media WHERE review_id = r.id) as media
            FROM product_reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.product_id = ? AND r.status = 'APPROVED'
            ORDER BY r.created_at DESC
        `, [productId]);
        const safeReviews = reviews.map(({ first_name, user_id, order_id, ...review }) => ({
            ...review,
            author_name: maskAuthorName(first_name)
        }));
        res.json({ success: true, reviews: safeReviews });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ success: false, message: 'Erro ao buscar avaliações.' });
    }
});

// POST /api/reviews - Submit a review
router.post('/', authenticateToken, async (req, res) => {
    const { product_id, order_id, rating, title, comment, media } = req.body;
    const userId = req.user.id;
    const normalizedProductId = Number(product_id);
    const normalizedOrderId = Number(order_id);

    // 1. Basic Validation
    if (!normalizedProductId || !normalizedOrderId || !rating) {
        return res.status(400).json({ success: false, message: 'Campos obrigatórios ausentes.' });
    }

    if (comment && comment.length < 20) {
        return res.status(400).json({ success: false, message: 'O comentário deve ter pelo menos 20 caracteres.' });
    }

    // 2. Moderation
    const modTitle = moderateContent(title);
    if (!modTitle.isClean) return res.status(400).json({ success: false, message: `Título: ${modTitle.reason}` });

    const modComment = moderateContent(comment);
    if (!modComment.isClean) return res.status(400).json({ success: false, message: `Comentário: ${modComment.reason}` });

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // 3. Verify Purchase and Status
        const [orders] = await connection.query(`
            SELECT status FROM orders 
            WHERE id = ? AND user_id = ?
        `, [normalizedOrderId, userId]);

        if (orders.length === 0) {
            throw new Error('Pedido não encontrado ou não pertence ao usuário.');
        }

        const orderStatus = orders[0].status.toLowerCase();
        if (orderStatus !== 'delivered' && orderStatus !== 'completed' && orderStatus !== 'entregue') {
            throw new Error('Você só pode avaliar produtos de pedidos entregues.');
        }

        const [orderItems] = await connection.query(`
            SELECT id FROM order_items
            WHERE order_id = ? AND product_id = ?
            LIMIT 1
        `, [normalizedOrderId, normalizedProductId]);

        if (orderItems.length === 0) {
            throw new Error('Este produto não faz parte do pedido informado.');
        }

        // 4. Verify if already reviewed
        const [existing] = await connection.query(`
            SELECT id FROM product_reviews 
            WHERE product_id = ? AND user_id = ? AND order_id = ?
        `, [normalizedProductId, userId, normalizedOrderId]);

        if (existing.length > 0) {
            throw new Error('Você já avaliou este produto para este pedido.');
        }

    const safeTitle = sanitizeText(title);
    const safeComment = sanitizeText(comment);

    // 5. Insert Review
        const [result] = await connection.query(`
            INSERT INTO product_reviews (product_id, user_id, order_id, rating, title, comment, status, is_verified)
            VALUES (?, ?, ?, ?, ?, ?, 'PENDING', TRUE)
        `, [normalizedProductId, userId, normalizedOrderId, rating, safeTitle, safeComment]);

        const reviewId = result.insertId;

        // 6. Insert Media
        if (media && Array.isArray(media)) {
            for (const item of media) {
                await connection.query(`
                    INSERT INTO review_media (review_id, type, url)
                    VALUES (?, ?, ?)
                `, [reviewId, item.type, item.url]);
            }
        }

        // 7. Log Action
        await connection.query(`
            INSERT INTO review_logs (review_id, action, actor)
            VALUES (?, 'CREATE', 'USER')
        `, [reviewId]);

        await connection.commit();
        res.status(201).json({ success: true, message: 'Avaliação enviada com sucesso! Ela será publicada após moderação.' });

    } catch (error) {
        await connection.rollback();
        console.error('Error submitting review:', error);
        res.status(400).json({ success: false, message: error.message || 'Erro ao enviar avaliação.' });
    } finally {
        connection.release();
    }
});

module.exports = router;
