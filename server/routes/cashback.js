const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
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

// Listar todas as regras
router.get('/', async (req, res) => {
  try {
    const [rules] = await db.query(
      'SELECT id, name, type, value, min_order_value, start_at, end_at, status FROM cashback_rules ORDER BY created_at DESC'
    );
    res.json(rules);
  } catch (error) {
    console.error('Error fetching cashback rules:', error);
    res.status(500).json({ message: 'Error fetching rules' });
  }
});

// Criar nova regra
router.post('/', authenticateAdmin, requireAdminScreenPermission('cashback_rules'), async (req, res) => {
  const { name, type, value, min_order_value, start_at, end_at, status } = req.body;
  
  try {
    const [result] = await db.query(
      'INSERT INTO cashback_rules (name, type, value, min_order_value, start_at, end_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, type, value, min_order_value || 0, start_at, end_at, status || 'active']
    );
    
    const newRuleId = result.insertId;
    const [newRule] = await db.query(
      'SELECT id, name, type, value, min_order_value, start_at, end_at, status FROM cashback_rules WHERE id = ?',
      [newRuleId]
    );
    
    res.status(201).json(newRule[0]);
  } catch (error) {
    console.error('Error creating cashback rule:', error);
    res.status(500).json({ message: 'Error creating rule' });
  }
});

// Atualizar regra
router.put('/:id', authenticateAdmin, requireAdminScreenPermission('cashback_rules'), async (req, res) => {
  const { id } = req.params;
  const { name, type, value, min_order_value, start_at, end_at, status } = req.body;
  
  try {
    await db.query(
      'UPDATE cashback_rules SET name = ?, type = ?, value = ?, min_order_value = ?, start_at = ?, end_at = ?, status = ? WHERE id = ?',
      [name, type, value, min_order_value, start_at, end_at, status, id]
    );
    
    const [updatedRule] = await db.query(
      'SELECT id, name, type, value, min_order_value, start_at, end_at, status FROM cashback_rules WHERE id = ?',
      [id]
    );
    
    if (updatedRule.length === 0) {
      return res.status(404).json({ message: 'Rule not found' });
    }
    
    res.json(updatedRule[0]);
  } catch (error) {
    console.error('Error updating cashback rule:', error);
    res.status(500).json({ message: 'Error updating rule' });
  }
});

// Excluir regra
router.delete('/:id', authenticateAdmin, requireAdminScreenPermission('cashback_rules'), async (req, res) => {
  const { id } = req.params;
  
  try {
    const [result] = await db.query('DELETE FROM cashback_rules WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Rule not found' });
    }
    
    res.json({ message: 'Rule deleted successfully' });
  } catch (error) {
    console.error('Error deleting cashback rule:', error);
    res.status(500).json({ message: 'Error deleting rule' });
  }
});

module.exports = router;
