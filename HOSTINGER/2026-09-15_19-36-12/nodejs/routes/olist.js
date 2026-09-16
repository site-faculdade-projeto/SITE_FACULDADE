const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwtSync } = require('../jwt');
const { requireAdminFunctionPermission } = require('../middleware/adminAccess');
const {
  getOlistConfig,
  getWebhookUrls,
  ensureSchema,
  testOlistConnection,
  pushOrderToOlist,
  pullProductsFromOlist,
  syncProductFromOlist,
  syncOrderFromOlist,
  syncInvoiceFromOlist,
  isWebhookRequestAllowed,
  extractRemoteId
} = require('../services/olistIntegrationService');

const getBaseUrl = req => {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const protocol = forwardedProto || req.protocol || 'https';
  const host = forwardedHost || req.headers.host || '';
  return host ? `${protocol}://${host}` : '';
};

const authenticateAdmin = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de administrador não informado.' });
  }

  try {
    const decoded = verifyAdminJwtSync(token);
    if (!decoded?.adminId && !decoded?.isAdmin) {
      return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }

    const adminId = decoded.adminId || decoded.id;
    const sessionId = decoded.sessionId;
    if (!adminId || !sessionId) {
      return res.status(403).json({ success: false, message: 'Sessão administrativa inválida.' });
    }

    const [sessions] = await db.query(
      'SELECT id FROM admin_sessions WHERE admin_id = ? AND session_token = ? AND revoked_at IS NULL AND expires_at > NOW()',
      [adminId, sessionId]
    );
    if (sessions.length === 0) {
      return res.status(403).json({ success: false, message: 'Sessão administrativa expirada.' });
    }

    req.adminId = adminId;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, message: 'Token de administrador inválido.' });
  }
};

router.get('/config', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  const config = getOlistConfig();
  const baseUrl = getBaseUrl(req);
  const webhookUrls = baseUrl ? getWebhookUrls(baseUrl) : null;

  res.json({
    success: true,
    config: {
      enabled: config.enabled,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
      autoCreateProducts: config.autoCreateProducts,
      autoExportOrders: config.autoExportOrders,
      tokenConfigured: Boolean(config.token),
      webhookTokenConfigured: Boolean(config.webhookToken),
      webhookIpAllowlist: config.webhookIpAllowlist
    },
    webhookUrls
  });
});

router.get('/overview', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  const baseUrl = getBaseUrl(req);
  const webhookUrls = baseUrl ? getWebhookUrls(baseUrl) : null;

  try {
    const connection = await db.getConnection();
    try {
      await ensureSchema(connection);

      const [
        [productsMappedRows],
        [contactsMappedRows],
        [ordersExportedRows],
        [invoicesLinkedRows],
        [trackingLinkedRows],
        [logStatsRows]
      ] = await Promise.all([
        connection.query('SELECT COUNT(*) AS total FROM products WHERE olist_product_id IS NOT NULL'),
        connection.query('SELECT COUNT(*) AS total FROM users WHERE olist_contact_id IS NOT NULL'),
        connection.query('SELECT COUNT(*) AS total FROM orders WHERE olist_order_id IS NOT NULL'),
        connection.query('SELECT COUNT(*) AS total FROM orders WHERE olist_invoice_id IS NOT NULL'),
        connection.query('SELECT COUNT(*) AS total FROM orders WHERE tracking_code IS NOT NULL AND tracking_code <> ""'),
        connection.query(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed,
             SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) AS success,
             SUM(CASE WHEN status = 'SKIPPED' THEN 1 ELSE 0 END) AS skipped
           FROM integration_sync_logs
           WHERE provider = 'OLIST_ERP'
             AND created_at >= (NOW() - INTERVAL 7 DAY)`
        )
      ]);

      res.json({
        success: true,
        overview: {
          productsMapped: Number(productsMappedRows[0]?.total || 0),
          contactsMapped: Number(contactsMappedRows[0]?.total || 0),
          ordersExported: Number(ordersExportedRows[0]?.total || 0),
          invoicesLinked: Number(invoicesLinkedRows[0]?.total || 0),
          trackingLinked: Number(trackingLinkedRows[0]?.total || 0),
          logsLast7Days: {
            total: Number(logStatsRows[0]?.total || 0),
            success: Number(logStatsRows[0]?.success || 0),
            failed: Number(logStatsRows[0]?.failed || 0),
            skipped: Number(logStatsRows[0]?.skipped || 0)
          }
        },
        webhookUrls
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Erro ao montar overview da integração Olist:', error);
    res.status(500).json({ success: false, message: 'Erro ao montar overview da integração Olist.' });
  }
});

router.get('/logs', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const connection = await db.getConnection();
    try {
      await ensureSchema(connection);
    } finally {
      connection.release();
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const [rows] = await db.query(
      `SELECT *
       FROM integration_sync_logs
       WHERE provider = 'OLIST_ERP'
       ORDER BY created_at DESC
       LIMIT ?`,
      [limit]
    );
    res.json({ success: true, logs: rows });
  } catch (error) {
    console.error('Erro ao buscar logs da integração Olist:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar logs da integração.' });
  }
});

router.post('/test-connection', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await testOlistConnection();
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao testar conexão com a Olist:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao testar conexão com a Olist.' });
  }
});

router.post('/sync/products/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await pullProductsFromOlist({
      limit: req.body?.limit,
      offset: req.body?.offset,
      updatedSince: req.body?.updatedSince,
      autoCreateProducts: req.body?.autoCreateProducts
    });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao puxar produtos da Olist:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao puxar produtos da Olist.' });
  }
});

router.post('/sync/products/:remoteId/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await syncProductFromOlist(req.params.remoteId, {
      autoCreateProducts: req.body?.autoCreateProducts,
      direction: 'PULL'
    });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao sincronizar produto da Olist:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar produto da Olist.' });
  }
});

router.post('/sync/orders/:orderId/push', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await pushOrderToOlist(req.params.orderId, { reason: 'manual' });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao enviar pedido para a Olist:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao enviar pedido para a Olist.' });
  }
});

router.post('/sync/orders/remote/:remoteId/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await syncOrderFromOlist(req.params.remoteId, { direction: 'PULL' });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao sincronizar pedido remoto da Olist:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar pedido remoto da Olist.' });
  }
});

router.post('/sync/invoices/:remoteId/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await syncInvoiceFromOlist(req.params.remoteId, { direction: 'PULL' });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao sincronizar nota fiscal da Olist:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar nota fiscal da Olist.' });
  }
});

router.post('/webhooks/sales', async (req, res) => {
  const access = isWebhookRequestAllowed(req);
  if (!access.allowed) {
    return res.status(403).json({ success: false, message: 'Webhook não autorizado.' });
  }

  const remoteOrderId = extractRemoteId(req.body || {}, ['idPedido', 'pedidoId']);
  if (!remoteOrderId) {
    return res.status(200).json({ success: true, ignored: true });
  }

  try {
    const result = await syncOrderFromOlist(remoteOrderId, { direction: 'WEBHOOK' });
    res.status(200).json({ success: true, result });
  } catch (error) {
    console.error('Erro no webhook de vendas da Olist:', error);
    res.status(500).json({ success: false });
  }
});

router.post('/webhooks/shipping', async (req, res) => {
  const access = isWebhookRequestAllowed(req);
  if (!access.allowed) {
    return res.status(403).json({ success: false, message: 'Webhook não autorizado.' });
  }

  const remoteOrderId = extractRemoteId(req.body || {}, ['idPedido', 'pedidoId']);
  if (!remoteOrderId) {
    return res.status(200).json({ success: true, ignored: true });
  }

  try {
    const result = await syncOrderFromOlist(remoteOrderId, { direction: 'WEBHOOK' });
    res.status(200).json({ success: true, result });
  } catch (error) {
    console.error('Erro no webhook de envio da Olist:', error);
    res.status(500).json({ success: false });
  }
});

router.post('/webhooks/stock', async (req, res) => {
  const access = isWebhookRequestAllowed(req);
  if (!access.allowed) {
    return res.status(403).json({ success: false, message: 'Webhook não autorizado.' });
  }

  const remoteProductId = extractRemoteId(req.body || {}, ['idProduto', 'produtoId']);
  if (!remoteProductId) {
    return res.status(200).json({ success: true, ignored: true });
  }

  try {
    const result = await syncProductFromOlist(remoteProductId, { direction: 'WEBHOOK' });
    res.status(200).json({ success: true, result });
  } catch (error) {
    console.error('Erro no webhook de estoque da Olist:', error);
    res.status(500).json({ success: false });
  }
});

router.post('/webhooks/invoices', async (req, res) => {
  const access = isWebhookRequestAllowed(req);
  if (!access.allowed) {
    return res.status(403).json({ success: false, message: 'Webhook não autorizado.' });
  }

  const remoteInvoiceId = extractRemoteId(req.body || {}, ['idNota', 'notaId']);
  if (!remoteInvoiceId) {
    return res.status(200).json({ success: true, ignored: true });
  }

  try {
    const result = await syncInvoiceFromOlist(remoteInvoiceId, { direction: 'WEBHOOK' });
    res.status(200).json({ success: true, result });
  } catch (error) {
    console.error('Erro no webhook de notas da Olist:', error);
    res.status(500).json({ success: false });
  }
});

module.exports = router;
