const express = require('express');
const router = express.Router();
const db = require('../database');
const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ success: false, message: 'Acesso negado.' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    req.user = user;
    next();
  });
};

// Helper to get wallet summary
const getWalletSummary = async (userId) => {
  const [wallet] = await db.query('SELECT * FROM user_wallets WHERE user_id = ?', [userId]);
  
  if (wallet.length === 0) {
    // Auto-create if not exists (defensive)
    await db.query('INSERT IGNORE INTO user_wallets (user_id) VALUES (?)', [userId]);
    return { balance_available: 0, balance_pending: 0 };
  }
  return wallet[0];
};

// GET /api/wallet - Get Wallet Summary
router.get('/', authenticateToken, async (req, res) => {
  const userId = req.user && req.user.id; 

  if (!userId) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  try {
    const wallet = await getWalletSummary(userId);
    
    // Calculate expiring soon (next 30 days)
    const [expiring] = await db.query(`
      SELECT SUM(amount) as amount, MIN(expires_at) as next_expiry
      FROM wallet_transactions 
      WHERE user_id = ? 
        AND type = 'CREDIT' 
        AND status = 'AVAILABLE' 
        AND expires_at > NOW() 
        AND expires_at <= DATE_ADD(NOW(), INTERVAL 30 DAY)
    `, [userId]);

    res.json({
      success: true,
      wallet: {
        ...wallet,
        expiring_amount: expiring[0].amount || 0,
        next_expiry_date: expiring[0].next_expiry
      }
    });
  } catch (error) {
    console.error('Error fetching wallet:', error);
    res.status(500).json({ success: false, message: 'Error fetching wallet data' });
  }
});

// GET /api/wallet/transactions - Get Transaction History
router.get('/transactions', authenticateToken, async (req, res) => {
  const userId = req.user && req.user.id;

  if (!userId) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  try {
    const [transactions] = await db.query(`
      SELECT * FROM wallet_transactions 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `, [userId]);

    res.json({
      success: true,
      transactions
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ success: false, message: 'Error fetching transactions' });
  }
});

module.exports = router;
