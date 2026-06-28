const db = require('../database');
const {
  getOlistConfig,
  getWebhookUrls: getOlistWebhookUrls,
  ensureSchema: ensureOlistSchema,
  testOlistConnection,
  pullProductsFromOlist,
  reconcileColorMappingsFromOlist,
  syncProductFromOlist,
  pushOrderToOlist,
  syncOrderFromOlist,
  syncInvoiceFromOlist,
  scheduleOrderPush: scheduleOlistOrderPush
} = require('./olistIntegrationService');
const {
  getBlingConfig,
  getWebhookUrls: getBlingWebhookUrls,
  ensureSchema: ensureBlingSchema,
  getBlingConnectionStatus,
  startBlingOAuth,
  clearConnection: clearBlingConnection,
  testBlingConnection,
  pullProductsFromBling,
  reconcileColorMappingsFromBling,
  syncProductFromBling,
  pushOrderToBling,
  syncOrderFromBling,
  syncInvoiceFromBling
} = require('./blingIntegrationService');

const PROVIDERS = {
  olist: {
    id: 'olist',
    label: 'Olist ERP',
    implementationStatus: 'ready',
    authType: 'api_token',
    docsUrl: 'https://api-docs.erp.olist.com/documentacao/comecando/autenticacao',
    summary: 'Integracao pronta por token de API com pedidos, produtos, estoque, notas e webhooks.',
    capabilities: ['orders_push', 'orders_pull', 'products_pull', 'invoices_pull', 'webhooks', 'color_reconciliation'],
    requirements: [
      'Token de API do ERP',
      'Cadastro manual das URLs de webhook',
      'Permissoes do app/token alinhadas aos recursos usados'
    ],
    logProvider: 'OLIST_ERP'
  },
  bling: {
    id: 'bling',
    label: 'Bling',
    implementationStatus: 'ready',
    authType: 'oauth2',
    docsUrl: 'https://developer.bling.com.br/bling-api',
    summary: 'Adaptador OAuth 2.0 com armazenamento criptografado de tokens, refresh automatico, webhooks com HMAC e sincronizacao segura.',
    capabilities: ['orders_push', 'orders_pull', 'products_pull', 'invoices_pull', 'webhooks', 'oauth2', 'oauth_connect', 'color_reconciliation'],
    requirements: [
      'Aplicativo OAuth 2.0 cadastrado no Bling',
      'Client ID, Client Secret e Redirect URI configurados no backend',
      'ERP_CREDENTIALS_ENCRYPTION_KEY configurado para guardar tokens com criptografia',
      'Escopos minimos por recurso e webhooks cadastrados no app'
    ],
    logProvider: 'BLING'
  }
};

const normalizeProviderId = (value) => String(value || '').trim().toLowerCase();

const getActiveErpProviderId = () => {
  const explicitProvider = normalizeProviderId(process.env.ERP_INTEGRATION_PROVIDER || '');
  if (explicitProvider && explicitProvider !== 'none') {
    return explicitProvider;
  }

  if (getOlistConfig().token) return 'olist';
  if (getBlingConfig().enabled) return 'bling';
  return 'none';
};

const getActiveProviderDefinition = () => {
  const providerId = getActiveErpProviderId();
  return PROVIDERS[providerId] || null;
};

const getProviderCatalog = async () => {
  const olistConfig = getOlistConfig();
  const blingConfig = getBlingConfig();
  const blingConnection = await getBlingConnectionStatus().catch(() => ({ connected: false }));
  const activeProviderId = getActiveErpProviderId();

  return Object.values(PROVIDERS).map((provider) => {
    const isOlist = provider.id === 'olist';
    return {
      ...provider,
      active: activeProviderId === provider.id,
      enabled: isOlist ? Boolean(olistConfig.enabled) : Boolean(blingConfig.enabled),
      configured: isOlist
        ? Boolean(olistConfig.token)
        : Boolean(blingConfig.clientIdConfigured && blingConfig.clientSecretConfigured && blingConfig.redirectUriConfigured),
      implementationReady: provider.implementationStatus === 'ready',
      connectionEstablished: isOlist ? Boolean(olistConfig.token) : Boolean(blingConnection.connected),
      authCriteria: isOlist
        ? {
            tokenConfigured: Boolean(olistConfig.token),
            webhookSecretConfigured: Boolean(olistConfig.webhookToken),
            allowlistConfigured: Array.isArray(olistConfig.webhookIpAllowlist) && olistConfig.webhookIpAllowlist.length > 0
          }
        : {
            clientIdConfigured: blingConfig.clientIdConfigured,
            clientSecretConfigured: blingConfig.clientSecretConfigured,
            redirectUriConfigured: blingConfig.redirectUriConfigured,
            webhookSecretConfigured: blingConfig.webhookSecretConfigured,
            encryptionKeyConfigured: blingConfig.encryptionKeyConfigured,
            connected: Boolean(blingConnection.connected)
          }
    };
  });
};

const ensureActiveProviderIsReady = async () => {
  const activeProvider = getActiveProviderDefinition();
  if (!activeProvider) {
    throw new Error('Nenhum ERP ativo configurado no ambiente.');
  }
  if (activeProvider.implementationStatus !== 'ready') {
    throw new Error(`O provedor ${activeProvider.label} ainda não está pronto para uso.`);
  }
  return activeProvider;
};

const getErpConfigOverview = async (baseUrl = '') => {
  const activeProvider = getActiveProviderDefinition();
  const providerCatalog = await getProviderCatalog();

  if (!activeProvider) {
    return {
      success: true,
      activeProviderId: 'none',
      activeProvider: null,
      providers: providerCatalog,
      config: null,
      webhookUrls: null
    };
  }

  if (activeProvider.id === 'olist') {
    const config = getOlistConfig();
    return {
      success: true,
      activeProviderId: activeProvider.id,
      activeProvider,
      providers: providerCatalog,
      config: {
        providerId: activeProvider.id,
        providerLabel: activeProvider.label,
        enabled: config.enabled,
        baseUrl: config.baseUrl,
        timeoutMs: config.timeoutMs,
        autoCreateProducts: config.autoCreateProducts,
        autoExportOrders: config.autoExportOrders,
        tokenConfigured: Boolean(config.token),
        webhookTokenConfigured: Boolean(config.webhookToken),
        webhookIpAllowlist: config.webhookIpAllowlist,
        connectionEstablished: Boolean(config.token)
      },
      webhookUrls: baseUrl ? getOlistWebhookUrls(baseUrl) : null
    };
  }

  const blingConfig = getBlingConfig();
  const blingConnection = await getBlingConnectionStatus().catch(() => ({ connected: false }));
  return {
    success: true,
    activeProviderId: activeProvider.id,
    activeProvider,
    providers: providerCatalog,
    config: {
      providerId: activeProvider.id,
      providerLabel: activeProvider.label,
      enabled: blingConfig.enabled,
      baseUrl: blingConfig.apiBaseUrl,
      authorizeUrl: blingConfig.authorizeUrl,
      timeoutMs: blingConfig.timeoutMs,
      autoCreateProducts: blingConfig.autoCreateProducts,
      authType: 'oauth2',
      clientIdConfigured: blingConfig.clientIdConfigured,
      clientSecretConfigured: blingConfig.clientSecretConfigured,
      redirectUriConfigured: blingConfig.redirectUriConfigured,
      webhookSecretConfigured: blingConfig.webhookSecretConfigured,
      encryptionKeyConfigured: blingConfig.encryptionKeyConfigured,
      connectionEstablished: Boolean(blingConnection.connected),
      companyId: blingConnection.companyId || null,
      companyName: blingConnection.companyName || null,
      expiresAt: blingConnection.expiresAt || null,
      lastConnectedAt: blingConnection.lastConnectedAt || null
    },
    webhookUrls: baseUrl ? getBlingWebhookUrls(baseUrl) : null
  };
};

const getErpOverview = async (baseUrl = '') => {
  const activeProvider = getActiveProviderDefinition();
  if (!activeProvider) {
    return {
      success: true,
      activeProviderId: 'none',
      activeProvider: null,
      overview: null,
      webhookUrls: null
    };
  }

  const connection = await db.getConnection();
  try {
    if (activeProvider.id === 'olist') {
      await ensureOlistSchema(connection);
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

      return {
        success: true,
        activeProviderId: activeProvider.id,
        activeProvider,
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
        webhookUrls: baseUrl ? getOlistWebhookUrls(baseUrl) : null
      };
    }

    await ensureBlingSchema(connection);
    const [
      [productsMappedRows],
      [contactsMappedRows],
      [ordersLinkedRows],
      [invoicesLinkedRows],
      [connectionRows],
      [logStatsRows]
    ] = await Promise.all([
      connection.query('SELECT COUNT(*) AS total FROM products WHERE bling_product_id IS NOT NULL'),
      connection.query('SELECT COUNT(*) AS total FROM users WHERE bling_contact_id IS NOT NULL'),
      connection.query('SELECT COUNT(*) AS total FROM orders WHERE bling_order_id IS NOT NULL'),
      connection.query('SELECT COUNT(*) AS total FROM orders WHERE bling_invoice_id IS NOT NULL'),
      connection.query(`SELECT status, company_name, expires_at FROM erp_provider_connections WHERE provider = 'BLING' LIMIT 1`),
      connection.query(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed,
           SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) AS success,
           SUM(CASE WHEN status = 'SKIPPED' THEN 1 ELSE 0 END) AS skipped
         FROM integration_sync_logs
         WHERE provider = 'BLING'
           AND created_at >= (NOW() - INTERVAL 7 DAY)`
      )
    ]);

    return {
      success: true,
      activeProviderId: activeProvider.id,
      activeProvider,
      overview: {
        productsMapped: Number(productsMappedRows[0]?.total || 0),
        contactsMapped: Number(contactsMappedRows[0]?.total || 0),
        ordersExported: Number(ordersLinkedRows[0]?.total || 0),
        invoicesLinked: Number(invoicesLinkedRows[0]?.total || 0),
        trackingLinked: 0,
        connection: {
          status: connectionRows[0]?.status || 'DISCONNECTED',
          companyName: connectionRows[0]?.company_name || null,
          expiresAt: connectionRows[0]?.expires_at || null
        },
        logsLast7Days: {
          total: Number(logStatsRows[0]?.total || 0),
          success: Number(logStatsRows[0]?.success || 0),
          failed: Number(logStatsRows[0]?.failed || 0),
          skipped: Number(logStatsRows[0]?.skipped || 0)
        }
      },
      webhookUrls: baseUrl ? getBlingWebhookUrls(baseUrl) : null
    };
  } finally {
    connection.release();
  }
};

const getErpLogs = async (limit = 50) => {
  const activeProvider = getActiveProviderDefinition();
  if (!activeProvider) {
    return { success: true, logs: [], activeProviderId: 'none', activeProvider: null };
  }

  const normalizedLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const [rows] = await db.query(
    `SELECT *
     FROM integration_sync_logs
     WHERE provider = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [activeProvider.logProvider, normalizedLimit]
  );

  return {
    success: true,
    activeProviderId: activeProvider.id,
    activeProvider,
    logs: rows
  };
};

const startProviderOAuth = async (providerId, options = {}) => {
  if (normalizeProviderId(providerId) !== 'bling') {
    throw new Error('OAuth disponível apenas para o Bling no momento.');
  }
  return startBlingOAuth(options);
};

const disconnectProviderConnection = async (providerId) => {
  if (normalizeProviderId(providerId) !== 'bling') {
    throw new Error('Desconexão disponível apenas para o Bling no momento.');
  }
  await clearBlingConnection('manual_disconnect');
  return { success: true };
};

const testActiveErpConnection = async () => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (activeProvider.id === 'olist') return testOlistConnection();
  if (activeProvider.id === 'bling') return testBlingConnection();
  throw new Error(`Teste de conexão não implementado para ${activeProvider.label}.`);
};

const pullProductsFromActiveErp = async (options = {}) => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (activeProvider.id === 'olist') return pullProductsFromOlist(options);
  if (activeProvider.id === 'bling') return pullProductsFromBling(options);
  throw new Error(`Sincronização de produtos não implementada para ${activeProvider.label}.`);
};

const syncProductFromActiveErp = async (remoteProductId, options = {}) => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (activeProvider.id === 'olist') return syncProductFromOlist(remoteProductId, options);
  if (activeProvider.id === 'bling') return syncProductFromBling(remoteProductId, options);
  throw new Error(`Sincronização de produto não implementada para ${activeProvider.label}.`);
};

const pushOrderToActiveErp = async (orderId, options = {}) => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (activeProvider.id === 'olist') return pushOrderToOlist(orderId, options);
  if (activeProvider.id === 'bling') return pushOrderToBling(orderId, options);
  throw new Error(`Envio de pedido não implementado para ${activeProvider.label}.`);
};

const syncOrderFromActiveErp = async (remoteOrderId, options = {}) => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (activeProvider.id === 'olist') return syncOrderFromOlist(remoteOrderId, options);
  if (activeProvider.id === 'bling') return syncOrderFromBling(remoteOrderId, options);
  throw new Error(`Sincronização de pedido não implementada para ${activeProvider.label}.`);
};

const syncInvoiceFromActiveErp = async (remoteInvoiceId, options = {}) => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (activeProvider.id === 'olist') return syncInvoiceFromOlist(remoteInvoiceId, options);
  if (activeProvider.id === 'bling') return syncInvoiceFromBling(remoteInvoiceId, options);
  throw new Error(`Sincronização de nota fiscal não implementada para ${activeProvider.label}.`);
};

const reconcileColorMappingsFromActiveErp = async (options = {}) => {
  const activeProvider = await ensureActiveProviderIsReady();
  if (!activeProvider.capabilities.includes('color_reconciliation')) {
    throw new Error(`Conciliação de cores não implementada para ${activeProvider.label}.`);
  }
  if (activeProvider.id === 'olist') return reconcileColorMappingsFromOlist(options);
  if (activeProvider.id === 'bling') return reconcileColorMappingsFromBling(options);
  throw new Error(`Conciliação de cores não implementada para ${activeProvider.label}.`);
};

const scheduleOrderPush = (orderId, reason = 'auto') => {
  const activeProvider = getActiveProviderDefinition();
  if (!activeProvider || activeProvider.implementationStatus !== 'ready') return;
  if (!activeProvider.capabilities.includes('orders_push')) return;

  if (activeProvider.id === 'olist') {
    scheduleOlistOrderPush(orderId, reason);
    return;
  }

  if (activeProvider.id === 'bling') {
    setImmediate(async () => {
      try {
        await pushOrderToBling(orderId, { reason });
      } catch (error) {
        console.error(`Erro ao sincronizar pedido ${orderId} com o Bling:`, error.message);
      }
    });
  }
};

module.exports = {
  getBlingConfig,
  getProviderCatalog,
  getActiveErpProviderId,
  getActiveProviderDefinition,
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
  reconcileColorMappingsFromActiveErp,
  scheduleOrderPush
};
