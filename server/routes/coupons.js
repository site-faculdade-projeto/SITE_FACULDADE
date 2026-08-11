const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt, verifyUserJwtSync } = require('../jwt');
const { requireAdminScreenPermission } = require('../middleware/adminAccess');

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

// ==========================================
// ADMIN ROUTES
// ==========================================

// GET All Coupons (Admin)
router.get('/', authenticateAdmin, requireAdminScreenPermission('coupons'), async (req, res) => {
  try {
    const [coupons] = await db.query('SELECT * FROM coupons ORDER BY created_at DESC');
    
    // Format dates for easier consumption if needed, or leave as is
    res.json({ success: true, coupons });
  } catch (error) {
    console.error('Erro ao buscar cupons:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar cupons.' });
  }
});

// GET Coupon by ID (Admin)
router.get('/:id', authenticateAdmin, requireAdminScreenPermission('coupons'), async (req, res) => {
  try {
    const [coupons] = await db.query('SELECT * FROM coupons WHERE id = ?', [req.params.id]);
    if (coupons.length === 0) {
      return res.status(404).json({ success: false, message: 'Cupom não encontrado.' });
    }
    res.json({ success: true, coupon: coupons[0] });
  } catch (error) {
    console.error('Erro ao buscar cupom:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar cupom.' });
  }
});

// CREATE Coupon (Admin)
router.post('/', authenticateAdmin, requireAdminScreenPermission('coupons'), async (req, res) => {
  const { 
    code, type, value, min_order_value, max_discount, 
    start_at, end_at, usage_limit, usage_per_user, 
    stackable, status 
  } = req.body;

  try {
    // Basic validation
    if (!code || !type || !value || !start_at || !end_at) {
      return res.status(400).json({ success: false, message: 'Campos obrigatórios faltando.' });
    }

    // Check if code exists
    const [existing] = await db.query('SELECT id FROM coupons WHERE code = ?', [code]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Código de cupom já existe.' });
    }

    const [result] = await db.query(
      `INSERT INTO coupons (
        code, type, value, min_order_value, max_discount, 
        start_at, end_at, usage_limit, usage_per_user, 
        stackable, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code.toUpperCase(), type, value, min_order_value || 0, max_discount,
        start_at, end_at, usage_limit, usage_per_user || 1,
        stackable ? 1 : 0, status || 'active'
      ]
    );

    const [newCoupon] = await db.query('SELECT * FROM coupons WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, coupon: newCoupon[0] });
  } catch (error) {
    console.error('Erro ao criar cupom:', error);
    res.status(500).json({ success: false, message: 'Erro ao criar cupom.' });
  }
});

// UPDATE Coupon (Admin)
router.put('/:id', authenticateAdmin, requireAdminScreenPermission('coupons'), async (req, res) => {
  const { id } = req.params;
  const { 
    code, type, value, min_order_value, max_discount, 
    start_at, end_at, usage_limit, usage_per_user, 
    stackable, status 
  } = req.body;

  try {
    const [existing] = await db.query('SELECT id FROM coupons WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Cupom não encontrado.' });
    }

    // Check code uniqueness if changing code
    if (code) {
      const [codeCheck] = await db.query('SELECT id FROM coupons WHERE code = ? AND id != ?', [code, id]);
      if (codeCheck.length > 0) {
        return res.status(409).json({ success: false, message: 'Código de cupom já em uso.' });
      }
    }

    await db.query(
      `UPDATE coupons SET 
        code = ?, type = ?, value = ?, min_order_value = ?, max_discount = ?, 
        start_at = ?, end_at = ?, usage_limit = ?, usage_per_user = ?, 
        stackable = ?, status = ?
       WHERE id = ?`,
      [
        code.toUpperCase(), type, value, min_order_value, max_discount,
        start_at, end_at, usage_limit, usage_per_user,
        stackable ? 1 : 0, status, id
      ]
    );

    const [updated] = await db.query('SELECT * FROM coupons WHERE id = ?', [id]);
    res.json({ success: true, coupon: updated[0] });
  } catch (error) {
    console.error('Erro ao atualizar cupom:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar cupom.' });
  }
});

// DELETE Coupon (Admin)
router.delete('/:id', authenticateAdmin, requireAdminScreenPermission('coupons'), async (req, res) => {
  try {
    await db.query('DELETE FROM coupons WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Cupom excluído com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir cupom:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir cupom.' });
  }
});

// ==========================================
// PUBLIC / CHECKOUT ROUTES
// ==========================================

// VALIDATE Coupon
router.post('/validate', async (req, res) => {
  const { code, cartTotal } = req.body;
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  let authenticatedUserId = null;

  if (!code) {
    return res.status(400).json({ success: false, message: 'Código do cupom obrigatório.' });
  }

  try {
    if (token) {
      try {
        const decoded = verifyUserJwtSync(token);
        authenticatedUserId = decoded?.id || null;
      } catch (authError) {
        return res.status(401).json({ success: false, valid: false, message: 'Token inválido.' });
      }
    }

    // 1. Find coupon
    const [coupons] = await db.query('SELECT * FROM coupons WHERE code = ?', [code.toUpperCase()]);
    
    if (coupons.length === 0) {
      return res.status(404).json({ success: false, valid: false, message: 'Cupom inválido.' });
    }

    const coupon = coupons[0];
    const now = new Date();

    // 2. Check Status and Dates
    if (coupon.status !== 'active') {
      return res.status(400).json({ success: false, valid: false, message: 'Cupom inativo.' });
    }
    if (now < new Date(coupon.start_at) || now > new Date(coupon.end_at)) {
      return res.status(400).json({ success: false, valid: false, message: 'Cupom expirado ou ainda não vigente.' });
    }

    // 3. Check Minimum Order Value
    if (cartTotal < parseFloat(coupon.min_order_value)) {
      return res.status(400).json({ 
        success: false, 
        valid: false, 
        message: `Valor mínimo para este cupom é R$ ${parseFloat(coupon.min_order_value).toFixed(2).replace('.', ',')}` 
      });
    }

    // 4. Check Global Usage Limit
    if (coupon.usage_limit !== null) {
      const [usages] = await db.query('SELECT COUNT(*) as count FROM coupon_usages WHERE coupon_id = ?', [coupon.id]);
      if (usages[0].count >= coupon.usage_limit) {
        return res.status(400).json({ success: false, valid: false, message: 'Limite de uso do cupom atingido.' });
      }
    }

    // 5. Check User Usage Limit
    if (authenticatedUserId && coupon.usage_per_user !== null) {
      const [userUsages] = await db.query(
        'SELECT COUNT(*) as count FROM coupon_usages WHERE coupon_id = ? AND user_id = ?', 
        [coupon.id, authenticatedUserId]
      );
      if (userUsages[0].count >= coupon.usage_per_user) {
        return res.status(400).json({ success: false, valid: false, message: 'Você já atingiu o limite de uso deste cupom.' });
      }
    }

    // 6. Calculate Discount
    let discount = 0;
    if (coupon.type === 'PERCENTUAL') {
      discount = (cartTotal * parseFloat(coupon.value)) / 100;
    } else if (coupon.type === 'VALOR_FIXO') {
      discount = parseFloat(coupon.value);
    } else if (coupon.type === 'FRETE_GRATIS') {
      // Logic handled by frontend or shipping calculator, but we return valid here
      discount = 0; // Or specific flag
    }

    // Apply Max Discount Cap
    if (coupon.max_discount !== null && discount > parseFloat(coupon.max_discount)) {
      discount = parseFloat(coupon.max_discount);
    }

    // Ensure discount doesn't exceed total
    if (discount > cartTotal) {
      discount = cartTotal;
    }

    res.json({
      success: true,
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        discount: discount
      }
    });

  } catch (error) {
    console.error('Erro ao validar cupom:', error);
    res.status(500).json({ success: false, message: 'Erro ao validar cupom.' });
  }
});

module.exports = router;
