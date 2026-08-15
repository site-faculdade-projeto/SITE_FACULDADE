const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwtSync } = require('../jwt');
const { requireAdminFunctionPermission } = require('../middleware/adminAccess');
const {
  getErpConfigOverview,
  getErpOverview,
  getErpLogs,
  startProviderOAuth,
  disconnectProviderConnection,
  testActiveErpConnection,
  pullProductsFromActiveErp,
  syncProductFromActiveErp,
  pushOrderToActiveErp,
  syncOrderFromActiveErp,
  syncInvoiceFromActiveErp,
  reconcileColorMappingsFromActiveErp
} = require('../services/erpIntegrationService');
const {
  handleOAuthCallback: handleBlingOAuthCallback,
  renderCallbackPage: renderBlingCallbackPage,
  validateWebhookRequest: validateBlingWebhookRequest,
  registerWebhookEvent: registerBlingWebhookEvent,
  enqueueWebhookProcessing: enqueueBlingWebhookProcessing
} = require('../services/blingIntegrationService');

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
  try {
    const result = await getErpConfigOverview(getBaseUrl(req));
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar configuração ERP:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar configuração ERP.' });
  }
});

router.post('/oauth/:provider/start', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await startProviderOAuth(req.params.provider, {
      adminId: req.adminId,
      returnOrigin: String(req.body?.returnOrigin || req.headers.origin || '').trim()
    });
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Erro ao iniciar OAuth do ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao iniciar OAuth do ERP.' });
  }
});

router.delete('/providers/:provider/connection', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await disconnectProviderConnection(req.params.provider);
    res.json(result);
  } catch (error) {
    console.error('Erro ao desconectar provedor ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao desconectar provedor ERP.' });
  }
});

router.get('/oauth/bling/callback', async (req, res) => {
  const result = await handleBlingOAuthCallback(req.query || {});
  res
    .status(result.success ? 200 : 400)
    .type('html')
    .send(renderBlingCallbackPage(result));
});

router.get('/overview', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await getErpOverview(getBaseUrl(req));
    res.json(result);
  } catch (error) {
    console.error('Erro ao montar overview ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao montar overview ERP.' });
  }
});

router.get('/logs', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await getErpLogs(req.query.limit);
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar logs ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao buscar logs ERP.' });
  }
});

router.post('/test-connection', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await testActiveErpConnection();
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao testar conexão ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao testar conexão ERP.' });
  }
});

router.post('/sync/products/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await pullProductsFromActiveErp({
      limit: req.body?.limit,
      offset: req.body?.offset,
      updatedSince: req.body?.updatedSince,
      autoCreateProducts: req.body?.autoCreateProducts
    });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao puxar produtos do ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao puxar produtos do ERP.' });
  }
});

router.post('/sync/products/:remoteId/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await syncProductFromActiveErp(req.params.remoteId, {
      autoCreateProducts: req.body?.autoCreateProducts,
      direction: 'PULL'
    });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao sincronizar produto do ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar produto do ERP.' });
  }
});

router.post('/sync/orders/:orderId/push', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await pushOrderToActiveErp(req.params.orderId, { reason: 'manual' });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao enviar pedido para o ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao enviar pedido para o ERP.' });
  }
});

router.post('/sync/orders/remote/:remoteId/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await syncOrderFromActiveErp(req.params.remoteId, { direction: 'PULL' });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao sincronizar pedido remoto do ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar pedido remoto do ERP.' });
  }
});

router.post('/sync/invoices/:remoteId/pull', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await syncInvoiceFromActiveErp(req.params.remoteId, { direction: 'PULL' });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao sincronizar nota fiscal do ERP:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar nota fiscal do ERP.' });
  }
});

router.post('/reconcile/colors', authenticateAdmin, requireAdminFunctionPermission('manage_settings_olist'), async (req, res) => {
  try {
    const result = await reconcileColorMappingsFromActiveErp({
      limit: req.body?.limit,
      maxPages: req.body?.maxPages,
      apply: req.body?.apply
    });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Erro ao conciliar vínculos remotos das cores:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao conciliar vínculos remotos das cores.' });
  }
});

router.post('/webhooks/bling', async (req, res) => {
  const access = validateBlingWebhookRequest(req);
  if (!access.allowed) {
    return res.status(403).json({ success: false, message: 'Webhook do Bling não autorizado.' });
  }

  const payload = req.body || {};
  try {
    const registration = await registerBlingWebhookEvent(payload);
    if (!registration.accepted && !registration.duplicate) {
      return res.status(200).json({ success: true, ignored: true });
    }

    if (!registration.duplicate) {
      await enqueueBlingWebhookProcessing(payload);
    }

    return res.status(200).json({ success: true, duplicate: Boolean(registration.duplicate) });
  } catch (error) {
    console.error('Erro ao receber webhook do Bling:', error);
    return res.status(500).json({ success: false });
  }
});

module.exports = router;
