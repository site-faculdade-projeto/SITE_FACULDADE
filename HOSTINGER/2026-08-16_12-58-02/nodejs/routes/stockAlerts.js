const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminScreenPermission } = require('../middleware/adminAccess');
const {
  ensureStockAlertsTable,
  subscribeToStockAlert,
  listStockAlertSubscriptions,
  getStockAlertStats,
  updateStockAlertStatus,
  sendNotificationForSubscription
} = require('../services/stockAlertService');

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

      req.adminId = adminId;
      next();
    } catch (dbError) {
      console.error('Erro ao validar sessão administrativa:', dbError);
      return res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
    }
  });
};

const getIpAddress = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

router.post('/subscribe', async (req, res) => {
  try {
    await ensureStockAlertsTable();
    const result = await subscribeToStockAlert(req.body, {
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    });

    res.json({
      success: true,
      message: 'Cadastro realizado. Você será avisado quando o produto voltar ao estoque.',
      subscription: result
    });
  } catch (error) {
    const message = String(error?.message || 'Não foi possível registrar o aviso de reposição.');
    const isValidationError = [
      'Informe um e-mail válido.',
      'Informe um telefone válido com DDD.',
      'Produto inválido para inscrição.',
      'Produto não encontrado.',
      'Selecione uma opção de cor indisponível para receber o aviso.',
      'Esta opção já está disponível para compra.',
      'Este produto já está disponível para compra.'
    ].includes(message);

    res.status(isValidationError ? 400 : 500).json({
      success: false,
      message
    });
  }
});

router.get('/admin/subscriptions', authenticateAdmin, requireAdminScreenPermission('stock_alerts'), async (req, res) => {
  try {
    await ensureStockAlertsTable();
    const subscriptions = await listStockAlertSubscriptions({
      status: String(req.query.status || 'ALL').trim().toUpperCase(),
      search: String(req.query.search || '')
    });
    res.json({ success: true, subscriptions });
  } catch (error) {
    console.error('Erro ao listar avisos de reposição:', error);
    res.status(500).json({ success: false, message: 'Erro ao listar avisos de reposição.' });
  }
});

router.get('/admin/stats', authenticateAdmin, requireAdminScreenPermission('stock_alerts'), async (req, res) => {
  try {
    await ensureStockAlertsTable();
    const stats = await getStockAlertStats();
    res.json({ success: true, stats });
  } catch (error) {
    console.error('Erro ao carregar estatísticas dos avisos:', error);
    res.status(500).json({ success: false, message: 'Erro ao carregar estatísticas.' });
  }
});

router.put('/admin/:id/status', authenticateAdmin, requireAdminScreenPermission('stock_alerts'), async (req, res) => {
  try {
    await ensureStockAlertsTable();
    const status = String(req.body.status || '').trim().toUpperCase();
    await updateStockAlertStatus(Number(req.params.id), status);
    res.json({ success: true, message: 'Status atualizado com sucesso.' });
  } catch (error) {
    const message = String(error?.message || 'Erro ao atualizar status do aviso.');
    res.status(message.includes('inválido') || message.includes('encontrada') ? 400 : 500).json({
      success: false,
      message
    });
  }
});

router.post('/admin/:id/send', authenticateAdmin, requireAdminScreenPermission('stock_alerts'), async (req, res) => {
  try {
    await ensureStockAlertsTable();
    const result = await sendNotificationForSubscription(Number(req.params.id));
    res.json({
      success: true,
      message: 'Notificação enviada com sucesso.',
      result
    });
  } catch (error) {
    const message = String(error?.message || 'Erro ao enviar a notificação.');
    res.status(message.includes('ainda não voltou') || message.includes('cancelada') || message.includes('não encontrada') ? 400 : 500).json({
      success: false,
      message
    });
  }
});

module.exports = router;
