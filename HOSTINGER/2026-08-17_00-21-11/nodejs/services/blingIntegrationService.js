const axios = require('axios');
const crypto = require('crypto');
const db = require('../database');
const { ensureSchema: ensureBaseIntegrationSchema } = require('./olistIntegrationService');

const PROVIDER = 'BLING';
const DEFAULT_API_BASE_URL = 'https://api.bling.com.br/Api/v3';
const DEFAULT_AUTHORIZE_URL = 'https://www.bling.com.br/Api/v3/oauth/authorize';
const TOKEN_PATH = '/oauth/token';
const MIN_REQUEST_INTERVAL_MS = 350;
const DEFAULT_TIMEOUT_MS = 15000;

let schemaReady = false;
let lastRequestAt = 0;

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on', 'sim'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off', 'nao', 'não'].includes(normalized)) return false;
  return fallback;
};

const parseNumber = (value, fallback = 0) => {
  const normalized = String(value ?? '').replace(',', '.').trim();
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const hashValue = (value) => crypto.createHash('sha256').update(String(value || ''), 'utf8').digest('hex');

const safeCompare = (providedValue, expectedValue) => {
  const provided = Buffer.from(String(providedValue || ''), 'utf8');
  const expected = Buffer.from(String(expectedValue || ''), 'utf8');
  if (provided.length === 0 || expected.length === 0 || provided.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(provided, expected);
};

const parseJsonSafe = (value, fallback = null) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
};

const getEncryptionSecret = () =>
  String(
    process.env.ERP_CREDENTIALS_ENCRYPTION_KEY
    || process.env.ERP_INTEGRATION_ENCRYPTION_KEY
    || ''
  ).trim();

const getEncryptionKey = () => {
  const secret = getEncryptionSecret();
  if (!secret) {
    throw new Error('ERP_CREDENTIALS_ENCRYPTION_KEY não configurado para criptografar tokens do Bling.');
  }
  return crypto.createHash('sha256').update(secret, 'utf8').digest();
};

const encryptSensitiveText = (plainText) => {
  if (!plainText) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
};

const decryptSensitiveText = (encryptedValue) => {
  if (!encryptedValue) return null;
  const [ivBase64, authTagBase64, payloadBase64] = String(encryptedValue).split(':');
  if (!ivBase64 || !authTagBase64 || !payloadBase64) {
    throw new Error('Valor criptografado do Bling inválido.');
  }

  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivBase64, 'base64')
  );
  decipher.setAuthTag(Buffer.from(authTagBase64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payloadBase64, 'base64')),
    decipher.final()
  ]);
  return decrypted.toString('utf8');
};

const getBlingConfig = () => {
  const clientId = String(process.env.BLING_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.BLING_CLIENT_SECRET || '').trim();
  const redirectUri = String(process.env.BLING_REDIRECT_URI || '').trim();
  const webhookSecret = String(process.env.BLING_WEBHOOK_SECRET || clientSecret || '').trim();

  return {
    enabled: parseBoolean(process.env.BLING_ENABLED, Boolean(clientId && clientSecret && redirectUri)),
    clientId,
    clientSecret,
    redirectUri,
    authorizeUrl: String(process.env.BLING_AUTHORIZE_URL || DEFAULT_AUTHORIZE_URL).trim().replace(/\/+$/, ''),
    apiBaseUrl: String(process.env.BLING_API_BASE_URL || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, ''),
    timeoutMs: Math.max(5000, parseNumber(process.env.BLING_TIMEOUT_MS, DEFAULT_TIMEOUT_MS)),
    autoCreateProducts: parseBoolean(process.env.BLING_AUTO_CREATE_PRODUCTS, false),
    webhookSecret,
    clientIdConfigured: Boolean(clientId),
    clientSecretConfigured: Boolean(clientSecret),
    redirectUriConfigured: Boolean(redirectUri),
    webhookSecretConfigured: Boolean(webhookSecret),
    encryptionKeyConfigured: Boolean(getEncryptionSecret())
  };
};

const ensureColumn = async (connection, tableName, columnName, ddl) => {
  const [rows] = await connection.query(
    `SHOW COLUMNS FROM \`${tableName}\` LIKE ?`,
    [columnName]
  );
  if (rows.length > 0) return;
  await connection.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${ddl}`);
};

const logBlingSync = async (entry, targetConnection = null) => {
  try {
    const target = targetConnection || db;
    if (!targetConnection) {
      const connection = await db.getConnection();
      try {
        await ensureSchema(connection);
      } finally {
        connection.release();
      }
    }

    await target.query(
      `INSERT INTO integration_sync_logs
       (provider, direction, event_type, entity_type, entity_id, external_id, status, message, payload, response_payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        PROVIDER,
        entry.direction,
        entry.eventType,
        entry.entityType,
        entry.entityId || null,
        entry.externalId || null,
        entry.status || 'SUCCESS',
        entry.message || null,
        entry.payload ? JSON.stringify(entry.payload) : null,
        entry.response ? JSON.stringify(entry.response) : null
      ]
    );
  } catch (error) {
    console.error('Erro ao registrar log de integração Bling:', error);
  }
};

const ensureImportCategory = async (connection) => {
  const [existing] = await connection.query(
    'SELECT id FROM categories WHERE slug = ? LIMIT 1',
    ['bling-importado']
  );
  if (existing.length > 0) return existing[0].id;

  const [result] = await connection.query(
    'INSERT INTO categories (name, slug, is_active) VALUES (?, ?, 1)',
    ['Importado Bling', 'bling-importado']
  );
  return result.insertId;
};

const slugify = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

const buildUniqueProductSlug = async (connection, baseName) => {
  const baseSlug = slugify(baseName) || 'produto-bling';
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const [rows] = await connection.query('SELECT id FROM products WHERE slug = ? LIMIT 1', [candidate]);
    if (rows.length === 0) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

const extractBlingResponseData = (response) => response?.data?.data ?? response?.data ?? null;

const normalizeBlingList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.itens)) return payload.itens;
  return [];
};

const normalizeSkuKey = (value) => String(value || '').trim().toLowerCase();

const normalizeDigits = (value) => String(value || '').replace(/\D+/g, '');

const toDateOnly = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
};

const sumOrderItems = (items = []) =>
  items.reduce((total, item) => total + (parseNumber(item?.price_snapshot, 0) * Math.max(0, parseNumber(item?.quantity, 0))), 0);

const getRemoteBlingItemId = (item) => {
  const colorRemoteId = Number(item?.color_bling_product_id || 0);
  if (Number(item?.color_option_id || 0) > 0) {
    return colorRemoteId > 0 ? colorRemoteId : null;
  }

  const productRemoteId = Number(item?.bling_product_id || 0);
  return productRemoteId > 0 ? productRemoteId : null;
};

const aggregateItemQuantities = (items = []) => {
  const totals = new Map();
  for (const item of items) {
    const productId = Number(item?.product_id || item?.id || 0);
    const colorOptionId = Number(item?.color_option_id || item?.selected_color_id || 0);
    const quantity = Math.max(0, parseNumber(item?.quantity, 0));
    if (!productId || !quantity) continue;
    const key = colorOptionId > 0 ? `color:${colorOptionId}` : `product:${productId}`;
    const previous = totals.get(key);
    totals.set(key, {
      type: colorOptionId > 0 ? 'color' : 'product',
      productId,
      colorOptionId: colorOptionId > 0 ? colorOptionId : null,
      quantity: (previous?.quantity || 0) + quantity
    });
  }
  return totals;
};

const reserveLocalStock = async (connection, items = []) => {
  for (const stockRequest of aggregateItemQuantities(items).values()) {
    const [result] = stockRequest.type === 'color'
      ? await connection.query(
        'UPDATE product_color_options SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [stockRequest.quantity, stockRequest.colorOptionId, stockRequest.quantity]
      )
      : await connection.query(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [stockRequest.quantity, stockRequest.productId, stockRequest.quantity]
      );
    if (!result.affectedRows) {
      throw new Error(
        stockRequest.type === 'color'
          ? `Estoque insuficiente para reservar a cor ${stockRequest.colorOptionId}.`
          : `Estoque insuficiente para reservar o produto ${stockRequest.productId}.`
      );
    }
  }
};

const restoreLocalStock = async (connection, items = []) => {
  for (const stockRequest of aggregateItemQuantities(items).values()) {
    if (stockRequest.type === 'color') {
      await connection.query(
        'UPDATE product_color_options SET stock = stock + ? WHERE id = ?',
        [stockRequest.quantity, stockRequest.colorOptionId]
      );
      continue;
    }

    await connection.query(
      'UPDATE products SET stock = stock + ? WHERE id = ?',
      [stockRequest.quantity, stockRequest.productId]
    );
  }
};

const extractCreatedId = (payload) =>
  Number(payload?.id || payload?.data?.id || payload?.data?.item?.id || 0) || null;

const getErrorMessage = (error, fallback = 'Erro na API do Bling.') => {
  const responseData = error?.response?.data;
  const apiMessage =
    responseData?.error?.message
    || responseData?.message
    || (Array.isArray(responseData?.error?.fields) ? responseData.error.fields.map((item) => item?.msg || item?.mensagem).filter(Boolean).join('; ') : '')
    || '';
  return apiMessage || error?.message || fallback;
};

const normalizeTextForMatch = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const getShippingRecipientName = (order) =>
  String(order?.recipient || `${order?.first_name || ''} ${order?.last_name || ''}` || '').trim() || 'Cliente';

const getPersonType = (documentNumber) => {
  const digits = normalizeDigits(documentNumber);
  if (digits.length === 14) return 'J';
  if (digits.length === 11) return 'F';
  return 'F';
};

const buildContactPayload = (order) => {
  const documentNumber = normalizeDigits(order?.cpf);
  const personType = getPersonType(documentNumber);
  const fullName = String(`${order?.first_name || ''} ${order?.last_name || ''}`).trim() || getShippingRecipientName(order);
  const phone = String(order?.phone || '').trim();
  const digitsPhone = normalizeDigits(phone);

  return {
    nome: fullName,
    situacao: 'A',
    tipo: personType,
    numeroDocumento: documentNumber || undefined,
    telefone: digitsPhone || undefined,
    celular: digitsPhone || undefined,
    email: String(order?.email || '').trim() || undefined,
    fantasia: personType === 'J' ? fullName : undefined,
    indicadorIe: 9,
    endereco: {
      geral: {
        endereco: String(order?.street || '').trim() || undefined,
        numero: String(order?.number || '').trim() || undefined,
        complemento: String(order?.complement || '').trim() || undefined,
        bairro: String(order?.neighborhood || '').trim() || undefined,
        municipio: String(order?.city || '').trim() || undefined,
        uf: String(order?.state || '').trim() || undefined,
        cep: normalizeDigits(order?.zip_code) || undefined
      }
    }
  };
};

const loadOrderForSync = async (connection, orderId) => {
  const [orders] = await connection.query(
    `SELECT
       o.*,
       u.first_name,
       u.last_name,
       u.email,
       u.cpf,
       u.phone,
       u.bling_contact_id,
       a.street,
       a.number,
       a.complement,
       a.neighborhood,
       a.city,
       a.state,
       a.zip_code,
       a.country,
       a.recipient,
       p.payment_method,
       p.payment_status
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     LEFT JOIN addresses a ON a.id = o.address_id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.id = ?
     LIMIT 1`,
    [orderId]
  );

  if (orders.length === 0) return null;
  const order = orders[0];

  const [items] = await connection.query(
    `SELECT
       oi.id,
       oi.order_id,
       oi.product_id,
       oi.color_option_id,
       oi.quantity,
       oi.price_snapshot,
       oi.color_name,
       oi.color_hex,
       pco.sku AS color_sku,
       pco.bling_product_id AS color_bling_product_id,
       pr.name AS product_name,
       COALESCE(pco.sku, pr.sku) AS sku,
       pr.bling_product_id
     FROM order_items oi
     LEFT JOIN products pr ON pr.id = oi.product_id
     LEFT JOIN product_color_options pco ON pco.id = oi.color_option_id
     WHERE oi.order_id = ?`,
    [orderId]
  );

  order.items = items;
  return order;
};

const searchRemoteContacts = async (order) => {
  const documentNumber = normalizeDigits(order?.cpf);
  const queries = [];

  if (documentNumber) {
    queries.push({ numeroDocumento: documentNumber, limite: 10, pagina: 1 });
  }
  if (order?.email) {
    queries.push({ pesquisa: String(order.email).trim(), limite: 10, pagina: 1 });
  }
  const fullName = String(`${order?.first_name || ''} ${order?.last_name || ''}`).trim();
  if (fullName) {
    queries.push({ pesquisa: fullName, limite: 10, pagina: 1 });
  }

  const found = [];
  for (const params of queries) {
    const response = await performBlingRequest({
      method: 'get',
      url: '/contatos',
      params
    });
    found.push(...normalizeBlingList(response.data));
  }

  return found;
};

const selectBestRemoteContact = (contacts, order) => {
  const documentNumber = normalizeDigits(order?.cpf);
  const email = normalizeTextForMatch(order?.email);
  const candidates = contacts.filter(Boolean);
  if (candidates.length === 0) return null;

  const exactDocument = candidates.find((contact) => normalizeDigits(contact?.numeroDocumento) === documentNumber && documentNumber);
  if (exactDocument) return exactDocument;

  const exactEmail = candidates.find((contact) => normalizeTextForMatch(contact?.email) === email && email);
  if (exactEmail) return exactEmail;

  return candidates[0];
};

const ensureRemoteContact = async (connection, order) => {
  if (Number(order?.bling_contact_id || 0) > 0) {
    return Number(order.bling_contact_id);
  }

  const [knownUsers] = await connection.query(
    'SELECT bling_contact_id FROM users WHERE id = ? LIMIT 1',
    [order.user_id]
  );
  const existingContactId = Number(knownUsers[0]?.bling_contact_id || 0);
  if (existingContactId > 0) {
    return existingContactId;
  }

  const remoteMatches = selectBestRemoteContact(await searchRemoteContacts(order), order);
  if (remoteMatches?.id) {
    const remoteContactId = Number(remoteMatches.id);
    await connection.query(
      'UPDATE users SET bling_contact_id = ? WHERE id = ?',
      [remoteContactId, order.user_id]
    );
    return remoteContactId;
  }

  const payload = buildContactPayload(order);
  const response = await performBlingRequest({
    method: 'post',
    url: '/contatos',
    data: payload,
    headers: { 'Content-Type': 'application/json' }
  });

  const remoteContactId = extractCreatedId(response.data);
  if (!remoteContactId) {
    throw new Error('O Bling não retornou o identificador do contato criado.');
  }

  await connection.query(
    'UPDATE users SET bling_contact_id = ? WHERE id = ?',
    [remoteContactId, order.user_id]
  );

  return remoteContactId;
};

const getConfiguredPaymentFormId = (paymentMethod) => {
  const normalizedMethod = String(paymentMethod || '').trim().toLowerCase();
  const explicitPerMethod = {
    pix: process.env.BLING_PAYMENT_FORM_ID_PIX,
    boleto: process.env.BLING_PAYMENT_FORM_ID_BOLETO,
    credit_card: process.env.BLING_PAYMENT_FORM_ID_CREDIT_CARD
  };

  const directValue = explicitPerMethod[normalizedMethod] || process.env.BLING_PAYMENT_FORM_ID_DEFAULT || '';
  const parsed = Number(String(directValue).trim());
  return parsed > 0 ? parsed : null;
};

const resolvePaymentFormSearchTerms = (paymentMethod) => {
  const normalizedMethod = String(paymentMethod || '').trim().toLowerCase();
  if (normalizedMethod === 'pix') return ['pix'];
  if (normalizedMethod === 'boleto') return ['boleto'];
  if (normalizedMethod === 'credit_card') return ['cartao', 'credito', 'cartao de credito'];
  return ['pix', 'boleto', 'cartao'];
};

const resolvePaymentFormId = async (paymentMethod) => {
  const configuredId = getConfiguredPaymentFormId(paymentMethod);
  if (configuredId) return configuredId;

  const response = await performBlingRequest({
    method: 'get',
    url: '/forma-pagamentos',
    params: {
      pagina: 1,
      limite: 100
    }
  });

  const paymentForms = normalizeBlingList(response.data);
  const searchTerms = resolvePaymentFormSearchTerms(paymentMethod);
  const matched = paymentForms.find((item) => {
    const text = normalizeTextForMatch(
      item?.descricao
      || item?.nome
      || item?.descricaoAuxiliar
      || item?.apelido
      || ''
    );
    return searchTerms.some((term) => text.includes(normalizeTextForMatch(term)));
  });

  const paymentFormId = Number(matched?.id || 0);
  if (!paymentFormId) {
    throw new Error(`Não foi possível resolver a forma de pagamento do Bling para "${paymentMethod || 'desconhecido'}". Configure BLING_PAYMENT_FORM_ID_DEFAULT ou o ID específico do método.`);
  }

  return paymentFormId;
};

const getConfiguredSituationId = (localStatus) => {
  const envMap = {
    pending: process.env.BLING_ORDER_SITUATION_ID_PENDING,
    paid: process.env.BLING_ORDER_SITUATION_ID_PAID,
    canceled: process.env.BLING_ORDER_SITUATION_ID_CANCELED,
    shipped: process.env.BLING_ORDER_SITUATION_ID_SHIPPED,
    delivered: process.env.BLING_ORDER_SITUATION_ID_DELIVERED
  };
  const parsed = Number(String(envMap[String(localStatus || '').trim().toLowerCase()] || '').trim());
  return parsed > 0 ? parsed : null;
};

let cachedBlingSalesModuleId = null;
const cachedBlingSituationIds = new Map();

const resolveSalesModuleId = async () => {
  if (cachedBlingSalesModuleId) return cachedBlingSalesModuleId;

  const response = await performBlingRequest({
    method: 'get',
    url: '/situacoes/modulos'
  });
  const modules = normalizeBlingList(response.data);
  const salesModule = modules.find((item) => {
    const name = normalizeTextForMatch(item?.nome || item?.descricao || '');
    return name.includes('pedido') && name.includes('venda');
  });

  const moduleId = Number(salesModule?.id || 0);
  if (!moduleId) {
    throw new Error('Não foi possível localizar o módulo de situações de pedidos de venda no Bling.');
  }
  cachedBlingSalesModuleId = moduleId;
  return moduleId;
};

const resolveSituationSearchTerms = (localStatus) => {
  const normalizedStatus = String(localStatus || '').trim().toLowerCase();
  switch (normalizedStatus) {
    case 'pending':
      return ['aberto', 'pendente', 'aguardando', 'em aberto'];
    case 'paid':
      return ['atendido', 'pago', 'aprovado', 'faturado', 'finalizado'];
    case 'canceled':
      return ['cancelado', 'cancelada'];
    case 'shipped':
      return ['enviado', 'despachado', 'em transporte', 'separado'];
    case 'delivered':
      return ['entregue', 'concluido', 'concluida', 'finalizado'];
    default:
      return [];
  }
};

const resolveSituationId = async (localStatus) => {
  const normalizedStatus = String(localStatus || '').trim().toLowerCase();
  if (!normalizedStatus) return null;
  if (cachedBlingSituationIds.has(normalizedStatus)) {
    return cachedBlingSituationIds.get(normalizedStatus);
  }

  const configuredId = getConfiguredSituationId(normalizedStatus);
  if (configuredId) {
    cachedBlingSituationIds.set(normalizedStatus, configuredId);
    return configuredId;
  }

  const moduleId = await resolveSalesModuleId();
  const response = await performBlingRequest({
    method: 'get',
    url: `/situacoes/modulos/${moduleId}`
  });
  const situations = normalizeBlingList(response.data);
  const terms = resolveSituationSearchTerms(normalizedStatus);
  const match = situations.find((item) => {
    const text = normalizeTextForMatch(item?.nome || '');
    return terms.some((term) => text.includes(normalizeTextForMatch(term)));
  });

  const situationId = Number(match?.id || 0) || null;
  cachedBlingSituationIds.set(normalizedStatus, situationId);
  return situationId;
};

const buildOrderPayload = (order, remoteContactId, paymentFormId) => {
  const createdDate = toDateOnly(order?.created_at);
  const shippingDate = toDateOnly(order?.shipped_at || order?.created_at);
  const subtotal = sumOrderItems(order?.items || []);
  const total = Math.max(0, parseNumber(order?.total_amount, subtotal));
  const discountValue = subtotal > total ? Number((subtotal - total).toFixed(2)) : 0;
  const otherExpenses = total > subtotal ? Number((total - subtotal).toFixed(2)) : 0;
  const documentNumber = normalizeDigits(order?.cpf);
  const personType = getPersonType(documentNumber);
  const recipientName = getShippingRecipientName(order);

  const payload = {
    numeroLoja: String(order.id),
    data: createdDate,
    dataSaida: shippingDate,
    dataPrevista: shippingDate,
    contato: {
      id: Number(remoteContactId),
      nome: recipientName,
      tipoPessoa: personType,
      numeroDocumento: documentNumber || undefined
    },
    observacoes: `Pedido ${order.id} integrado automaticamente pelo SITEBIBIMIX.`,
    observacoesInternas: `Origem local: pedido ${order.id}.`,
    itens: order.items.map((item) => ({
      id: 0,
      codigo: String(item?.sku || '').trim() || undefined,
      unidade: 'UN',
      quantidade: Math.max(1, parseNumber(item?.quantity, 1)),
      valor: Number(parseNumber(item?.price_snapshot, 0).toFixed(2)),
      valorLista: Number(parseNumber(item?.price_snapshot, 0).toFixed(2)),
      descricao: String(item?.product_name || `Produto ${item?.product_id || ''}`).trim(),
      descricaoDetalhada: String(item?.color_name || '').trim() || undefined,
      produto: {
        id: Number(getRemoteBlingItemId(item))
      }
    })),
    parcelas: [
      {
        id: 0,
        dataVencimento: createdDate,
        valor: total,
        observacoes: `Parcela única do pedido ${order.id}.`,
        formaPagamento: {
          id: Number(paymentFormId)
        }
      }
    ]
  };

  if (discountValue > 0) {
    payload.desconto = {
      valor: discountValue,
      unidade: 'REAL'
    };
  }

  if (otherExpenses > 0) {
    payload.outrasDespesas = otherExpenses;
  }

  if (order?.address_id) {
    payload.transporte = {
      fretePorConta: 0,
      quantidadeVolumes: Math.max(1, (order.items || []).length),
      etiqueta: {
        nome: recipientName,
        endereco: String(order?.street || '').trim() || undefined,
        numero: String(order?.number || '').trim() || undefined,
        complemento: String(order?.complement || '').trim() || undefined,
        municipio: String(order?.city || '').trim() || undefined,
        uf: String(order?.state || '').trim() || undefined,
        cep: normalizeDigits(order?.zip_code) || undefined,
        bairro: String(order?.neighborhood || '').trim() || undefined
      }
    };
  }

  return payload;
};

const updateRemoteOrderSituation = async (remoteOrderId, localStatus) => {
  const situationId = await resolveSituationId(localStatus);
  if (!situationId) {
    return { success: false, skipped: true, reason: 'situation_not_mapped', localStatus };
  }

  await performBlingRequest({
    method: 'patch',
    url: `/pedidos/vendas/${remoteOrderId}/situacoes/${situationId}`
  });

  return { success: true, situationId, localStatus };
};

const getWebhookUrls = (baseUrl) => {
  const cleanedBase = String(baseUrl || '').replace(/\/+$/, '');
  return {
    general: `${cleanedBase}/api/erp/webhooks/bling`
  };
};

const ensureSchema = async (connection) => {
  if (schemaReady) return;

  await ensureBaseIntegrationSchema(connection);
  await ensureColumn(connection, 'users', 'bling_contact_id', 'BIGINT NULL');
  await ensureColumn(connection, 'products', 'bling_product_id', 'BIGINT NULL');
  await ensureColumn(connection, 'products', 'bling_last_synced_at', 'DATETIME NULL');
  await ensureColumn(connection, 'orders', 'bling_order_id', 'BIGINT NULL');
  await ensureColumn(connection, 'orders', 'bling_invoice_id', 'BIGINT NULL');
  await ensureColumn(connection, 'orders', 'bling_last_synced_at', 'DATETIME NULL');
  await ensureColumn(connection, 'product_color_options', 'stock', 'INT DEFAULT 0');
  await ensureColumn(connection, 'product_color_options', 'sku', 'VARCHAR(50) NULL');
  await ensureColumn(connection, 'product_color_options', 'bling_product_id', 'BIGINT NULL');
  await ensureColumn(connection, 'product_color_options', 'olist_product_id', 'BIGINT NULL');
  await ensureColumn(connection, 'order_items', 'color_option_id', 'INT NULL');
  await ensureColumn(connection, 'order_items', 'color_name', 'VARCHAR(120) NULL');
  await ensureColumn(connection, 'order_items', 'color_hex', 'VARCHAR(20) NULL');
  await ensureColumn(connection, 'order_items', 'color_image', 'VARCHAR(255) NULL');

  await connection.query(`
    CREATE TABLE IF NOT EXISTS erp_provider_connections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider VARCHAR(40) NOT NULL,
      status ENUM('ACTIVE','REVOKED','ERROR') NOT NULL DEFAULT 'ACTIVE',
      access_token_encrypted TEXT NULL,
      refresh_token_encrypted TEXT NULL,
      token_type VARCHAR(40) NULL,
      scopes TEXT NULL,
      expires_at DATETIME NULL,
      company_id VARCHAR(120) NULL,
      company_name VARCHAR(255) NULL,
      installed_by_admin_id INT NULL,
      last_connected_at DATETIME NULL,
      last_refreshed_at DATETIME NULL,
      last_error TEXT NULL,
      metadata JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_provider_connection (provider)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS erp_oauth_states (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider VARCHAR(40) NOT NULL,
      state_hash CHAR(64) NOT NULL,
      admin_id INT NULL,
      return_origin VARCHAR(255) NULL,
      expires_at DATETIME NOT NULL,
      consumed_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_provider_state (provider, state_hash),
      KEY idx_provider_expiry (provider, expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS erp_webhook_events (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider VARCHAR(40) NOT NULL,
      event_id VARCHAR(120) NOT NULL,
      event_type VARCHAR(120) NULL,
      company_id VARCHAR(120) NULL,
      status ENUM('RECEIVED','PROCESSED','FAILED') NOT NULL DEFAULT 'RECEIVED',
      payload JSON NULL,
      first_received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_processed_at DATETIME NULL,
      error_message TEXT NULL,
      UNIQUE KEY uniq_provider_event (provider, event_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  schemaReady = true;
};

const getStoredConnection = async () => {
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const [rows] = await connection.query(
      `SELECT *
       FROM erp_provider_connections
       WHERE provider = ?
       LIMIT 1`,
      [PROVIDER]
    );
    return rows[0] || null;
  } finally {
    connection.release();
  }
};

const getBlingConnectionStatus = async () => {
  const row = await getStoredConnection();
  return {
    connected: Boolean(row && row.status === 'ACTIVE' && row.refresh_token_encrypted),
    status: row?.status || 'DISCONNECTED',
    expiresAt: row?.expires_at || null,
    companyId: row?.company_id || null,
    companyName: row?.company_name || null,
    lastConnectedAt: row?.last_connected_at || null,
    lastRefreshedAt: row?.last_refreshed_at || null,
    scopes: row?.scopes ? String(row.scopes).split(/\s+/).filter(Boolean) : [],
    metadata: parseJsonSafe(row?.metadata, null)
  };
};

const upsertConnectionTokens = async ({
  accessToken,
  refreshToken,
  tokenType,
  scopes,
  expiresInSeconds,
  companyId,
  companyName,
  adminId,
  metadata,
  status = 'ACTIVE',
  lastError = null
}) => {
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const expiresAt = expiresInSeconds > 0
      ? new Date(Date.now() + (Math.max(1, Number(expiresInSeconds)) * 1000))
      : null;

    await connection.query(
      `INSERT INTO erp_provider_connections
       (provider, status, access_token_encrypted, refresh_token_encrypted, token_type, scopes, expires_at, company_id, company_name, installed_by_admin_id, last_connected_at, last_refreshed_at, last_error, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         access_token_encrypted = VALUES(access_token_encrypted),
         refresh_token_encrypted = VALUES(refresh_token_encrypted),
         token_type = VALUES(token_type),
         scopes = VALUES(scopes),
         expires_at = VALUES(expires_at),
         company_id = VALUES(company_id),
         company_name = VALUES(company_name),
         installed_by_admin_id = COALESCE(VALUES(installed_by_admin_id), installed_by_admin_id),
         last_connected_at = CASE WHEN VALUES(status) = 'ACTIVE' THEN NOW() ELSE last_connected_at END,
         last_refreshed_at = NOW(),
         last_error = VALUES(last_error),
         metadata = VALUES(metadata)`,
      [
        PROVIDER,
        status,
        encryptSensitiveText(accessToken),
        encryptSensitiveText(refreshToken),
        tokenType || 'Bearer',
        Array.isArray(scopes) ? scopes.join(' ') : String(scopes || ''),
        expiresAt ? expiresAt.toISOString().slice(0, 19).replace('T', ' ') : null,
        companyId || null,
        companyName || null,
        adminId || null,
        lastError || null,
        metadata ? JSON.stringify(metadata) : null
      ]
    );
  } finally {
    connection.release();
  }
};

const clearConnection = async (reason = 'revoked') => {
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    await connection.query(
      `UPDATE erp_provider_connections
       SET status = 'REVOKED',
           access_token_encrypted = NULL,
           refresh_token_encrypted = NULL,
           expires_at = NULL,
           last_error = ?
       WHERE provider = ?`,
      [reason, PROVIDER]
    );
  } finally {
    connection.release();
  }
};

const getConnectionTokens = async () => {
  const row = await getStoredConnection();
  if (!row || row.status !== 'ACTIVE' || !row.refresh_token_encrypted) {
    throw new Error('Nenhuma conexão ativa do Bling encontrada.');
  }

  return {
    ...row,
    accessToken: row.access_token_encrypted ? decryptSensitiveText(row.access_token_encrypted) : null,
    refreshToken: row.refresh_token_encrypted ? decryptSensitiveText(row.refresh_token_encrypted) : null
  };
};

const getClientBasicAuthorization = () => {
  const config = getBlingConfig();
  if (!config.clientId || !config.clientSecret || !config.redirectUri) {
    throw new Error('BLING_CLIENT_ID, BLING_CLIENT_SECRET e BLING_REDIRECT_URI precisam estar configurados.');
  }
  return Buffer.from(`${config.clientId}:${config.clientSecret}`, 'utf8').toString('base64');
};

const exchangeToken = async (formData) => {
  const config = getBlingConfig();
  const tokenUrl = `${config.apiBaseUrl}${TOKEN_PATH}`;
  const response = await axios.post(
    tokenUrl,
    new URLSearchParams(formData).toString(),
    {
      timeout: config.timeoutMs,
      headers: {
        Authorization: `Basic ${getClientBasicAuthorization()}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: '1.0',
        'enable-jwt': '1'
      }
    }
  );
  return response.data || {};
};

const fetchCompanyBasics = async (accessToken) => {
  const config = getBlingConfig();
  const response = await axios.get(`${config.apiBaseUrl}/empresas/me/dados-basicos`, {
    timeout: config.timeoutMs,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json'
    }
  });
  return extractBlingResponseData(response);
};

const startBlingOAuth = async ({ adminId, returnOrigin }) => {
  const config = getBlingConfig();
  if (!config.enabled) {
    throw new Error('Integração com Bling desabilitada no ambiente.');
  }
  if (!config.encryptionKeyConfigured) {
    throw new Error('Configure ERP_CREDENTIALS_ENCRYPTION_KEY antes de conectar o Bling.');
  }

  const state = crypto.randomBytes(32).toString('hex');
  const stateHash = hashValue(state);
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    await connection.query(
      `INSERT INTO erp_oauth_states
       (provider, state_hash, admin_id, return_origin, expires_at)
       VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
      [PROVIDER, stateHash, adminId || null, returnOrigin || null]
    );
  } finally {
    connection.release();
  }

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state
  });

  return {
    authorizationUrl: `${config.authorizeUrl}?${params.toString()}`
  };
};

const renderCallbackPage = ({ success, message, returnOrigin }) => {
  const safeOrigin = String(returnOrigin || '').trim();
  const payload = JSON.stringify({
    source: 'bling-oauth',
    success: Boolean(success),
    message: String(message || '')
  });
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Integração Bling</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 24px; background: #0f172a; color: #e2e8f0; }
    .card { max-width: 520px; margin: 48px auto; background: #111827; border: 1px solid #1f2937; border-radius: 16px; padding: 24px; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    p { margin: 0; line-height: 1.5; color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${success ? 'Conexão concluída' : 'Falha na conexão'}</h1>
    <p>${String(message || '')}</p>
  </div>
  <script>
    (function() {
      var payload = ${payload};
      try {
        if (window.opener) {
          window.opener.postMessage(payload, ${JSON.stringify(safeOrigin || '*')});
        }
      } catch (error) {}
      setTimeout(function() { window.close(); }, 400);
    })();
  </script>
</body>
</html>`;
};

const consumeOAuthState = async (state) => {
  const stateHash = hashValue(state);
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const [rows] = await connection.query(
      `SELECT *
       FROM erp_oauth_states
       WHERE provider = ?
         AND state_hash = ?
         AND consumed_at IS NULL
         AND expires_at > NOW()
       LIMIT 1`,
      [PROVIDER, stateHash]
    );

    const row = rows[0] || null;
    if (!row) {
      throw new Error('State OAuth do Bling inválido ou expirado.');
    }

    await connection.query(
      `UPDATE erp_oauth_states
       SET consumed_at = NOW()
       WHERE id = ?`,
      [row.id]
    );

    return row;
  } finally {
    connection.release();
  }
};

const handleOAuthCallback = async (query) => {
  const code = String(query?.code || '').trim();
  const state = String(query?.state || '').trim();
  const oauthError = String(query?.error || '').trim();
  const oauthErrorDescription = String(query?.error_description || '').trim();

  if (!state) {
    return {
      success: false,
      returnOrigin: '',
      message: 'Retorno OAuth do Bling sem state.'
    };
  }

  let oauthState;
  try {
    oauthState = await consumeOAuthState(state);
  } catch (error) {
    return {
      success: false,
      returnOrigin: '',
      message: error.message
    };
  }

  if (oauthError) {
    const message = oauthErrorDescription || oauthError;
    await logBlingSync({
      direction: 'PULL',
      eventType: 'oauth_callback',
      entityType: 'connection',
      status: 'FAILED',
      message
    });
    return {
      success: false,
      returnOrigin: oauthState.return_origin || '',
      message: `Autorização negada pelo Bling: ${message}`
    };
  }

  if (!code) {
    return {
      success: false,
      returnOrigin: oauthState.return_origin || '',
      message: 'Retorno OAuth do Bling sem authorization code.'
    };
  }

  try {
    const tokenResponse = await exchangeToken({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getBlingConfig().redirectUri
    });

    const accessToken = String(tokenResponse.access_token || '').trim();
    const refreshToken = String(tokenResponse.refresh_token || '').trim();
    if (!accessToken || !refreshToken) {
      throw new Error('Bling não retornou access_token e refresh_token válidos.');
    }

    const companyData = await fetchCompanyBasics(accessToken);
    await upsertConnectionTokens({
      accessToken,
      refreshToken,
      tokenType: tokenResponse.token_type || 'Bearer',
      scopes: String(tokenResponse.scope || '').trim(),
      expiresInSeconds: Number(tokenResponse.expires_in || 0),
      companyId: companyData?.id ? String(companyData.id) : null,
      companyName: companyData?.nome || companyData?.razaoSocial || null,
      adminId: oauthState.admin_id || null,
      metadata: companyData || null,
      status: 'ACTIVE'
    });

    await logBlingSync({
      direction: 'PULL',
      eventType: 'oauth_callback',
      entityType: 'connection',
      status: 'SUCCESS',
      message: 'Conexão OAuth do Bling concluída.',
      response: { companyId: companyData?.id || null, companyName: companyData?.nome || null }
    });

    return {
      success: true,
      returnOrigin: oauthState.return_origin || '',
      message: `Bling conectado com sucesso${companyData?.nome ? ` para ${companyData.nome}` : ''}.`
    };
  } catch (error) {
    await logBlingSync({
      direction: 'PULL',
      eventType: 'oauth_callback',
      entityType: 'connection',
      status: 'FAILED',
      message: error.message
    });
    return {
      success: false,
      returnOrigin: oauthState.return_origin || '',
      message: error.message || 'Falha ao concluir OAuth do Bling.'
    };
  }
};

const throttleBlingRequest = async () => {
  const now = Date.now();
  const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (now - lastRequestAt));
  if (waitMs > 0) {
    await sleep(waitMs);
  }
  lastRequestAt = Date.now();
};

const refreshAccessToken = async () => {
  const stored = await getConnectionTokens();
  if (!stored.refreshToken) {
    throw new Error('Refresh token do Bling não encontrado.');
  }

  const tokenResponse = await exchangeToken({
    grant_type: 'refresh_token',
    refresh_token: stored.refreshToken
  });

  const accessToken = String(tokenResponse.access_token || '').trim();
  const refreshToken = String(tokenResponse.refresh_token || '').trim();
  if (!accessToken || !refreshToken) {
    throw new Error('Falha ao renovar tokens do Bling.');
  }

  await upsertConnectionTokens({
    accessToken,
    refreshToken,
    tokenType: tokenResponse.token_type || stored.token_type || 'Bearer',
    scopes: String(tokenResponse.scope || stored.scopes || '').trim(),
    expiresInSeconds: Number(tokenResponse.expires_in || 0),
    companyId: stored.company_id || null,
    companyName: stored.company_name || null,
    adminId: stored.installed_by_admin_id || null,
    metadata: parseJsonSafe(stored.metadata, null),
    status: 'ACTIVE'
  });

  return accessToken;
};

const getValidAccessToken = async () => {
  const stored = await getConnectionTokens();
  const expiresAt = stored.expires_at ? new Date(stored.expires_at) : null;
  const expiringSoon = !expiresAt || Number.isNaN(expiresAt.getTime()) || (expiresAt.getTime() - Date.now()) < 60_000;
  if (!stored.accessToken || expiringSoon) {
    return refreshAccessToken();
  }
  return stored.accessToken;
};

const performBlingRequest = async (requestConfig, options = {}) => {
  const config = getBlingConfig();
  const shouldRetryAuth = options.retryAuth !== false;
  await throttleBlingRequest();
  const accessToken = await getValidAccessToken();

  try {
    const response = await axios({
      baseURL: config.apiBaseUrl,
      timeout: config.timeoutMs,
      ...requestConfig,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...(requestConfig.headers || {})
      }
    });
    return response;
  } catch (error) {
    const status = Number(error?.response?.status || 0);
    if (status === 401 && shouldRetryAuth) {
      const refreshedAccessToken = await refreshAccessToken();
      const retryResponse = await axios({
        baseURL: config.apiBaseUrl,
        timeout: config.timeoutMs,
        ...requestConfig,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${refreshedAccessToken}`,
          ...(requestConfig.headers || {})
        }
      });
      return retryResponse;
    }

    if (status === 429 && options.retryRateLimit !== false) {
      await sleep(1000);
      return performBlingRequest(requestConfig, { ...options, retryRateLimit: false, retryAuth: shouldRetryAuth });
    }

    throw error;
  }
};

const resolveBlingProductPrice = (remoteProduct) => {
  const price = parseNumber(
    remoteProduct?.preco
      ?? remoteProduct?.precoVenda
      ?? remoteProduct?.precoBase
      ?? remoteProduct?.precos?.preco
      ?? 0,
    0
  );
  return {
    price: Math.max(0, price),
    promotionalPrice: null
  };
};

const resolveBlingProductStock = (remoteProduct, options = {}) => {
  if (options.stockOverride !== undefined && options.stockOverride !== null) {
    return Math.max(0, Math.trunc(parseNumber(options.stockOverride, 0)));
  }

  const candidates = [
    remoteProduct?.estoque?.quantidade,
    remoteProduct?.estoque?.saldoFisico,
    remoteProduct?.estoque?.saldoVirtual,
    remoteProduct?.estoque?.saldoFisicoTotal,
    remoteProduct?.estoque?.saldoVirtualTotal,
    remoteProduct?.saldoFisicoTotal,
    remoteProduct?.saldoVirtualTotal,
    remoteProduct?.estoqueAtual
  ];

  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null && candidate !== '') {
      return Math.max(0, Math.trunc(parseNumber(candidate, 0)));
    }
  }
  return null;
};

const upsertProductFromBling = async (connection, remoteProduct, options = {}) => {
  await ensureSchema(connection);

  const remoteId = Number(remoteProduct?.id || 0);
  const sku = String(remoteProduct?.codigo || remoteProduct?.sku || '').trim();
  const name = String(remoteProduct?.nome || remoteProduct?.descricaoCurta || '').trim();
  if (!remoteId || !name) {
    return { status: 'SKIPPED', reason: 'missing_fields', remoteId, sku };
  }

  const [matched] = await connection.query(
    `SELECT id
     FROM products
     WHERE bling_product_id = ? OR (? <> '' AND sku = ?)
     LIMIT 1`,
    [remoteId, sku, sku]
  );

  const { price, promotionalPrice } = resolveBlingProductPrice(remoteProduct);
  const stock = resolveBlingProductStock(remoteProduct, options);
  const description = String(remoteProduct?.descricaoComplementar || remoteProduct?.descricaoCurta || name).trim();
  const isActive = String(remoteProduct?.situacao || 'A').toUpperCase() !== 'I';

  const [matchedColorOptions] = await connection.query(
    `SELECT id, product_id
     FROM product_color_options
     WHERE bling_product_id = ? OR (? <> '' AND sku = ?)
     LIMIT 1`,
    [remoteId, sku, sku]
  );

  if (matchedColorOptions.length > 0) {
    const colorOption = matchedColorOptions[0];
    await connection.query(
      `UPDATE product_color_options
       SET price = ?,
           promotional_price = ?,
           stock = COALESCE(?, stock),
           sku = ?,
           is_active = ?,
           bling_product_id = ?
       WHERE id = ?`,
      [price, promotionalPrice, stock, sku, isActive ? 1 : 0, remoteId, colorOption.id]
    );
    return { status: 'SUCCESS', action: 'updated_color', localColorId: colorOption.id, localId: colorOption.product_id, remoteId, sku };
  }

  if (matched.length > 0) {
    const localId = matched[0].id;
    await connection.query(
      `UPDATE products
       SET name = ?,
           description = ?,
           price = ?,
           promotional_price = ?,
           stock = COALESCE(?, stock),
           sku = ?,
           is_active = ?,
           bling_product_id = ?,
           bling_last_synced_at = NOW()
       WHERE id = ?`,
      [name, description || null, price, promotionalPrice, stock, sku || null, isActive ? 1 : 0, remoteId, localId]
    );
    return { status: 'SUCCESS', action: 'updated', localId, remoteId, sku };
  }

  if (!options.autoCreateProducts) {
    return { status: 'SKIPPED', reason: 'not_matched', remoteId, sku };
  }

  const categoryId = await ensureImportCategory(connection);
  const slug = await buildUniqueProductSlug(connection, name);
  const [insertResult] = await connection.query(
    `INSERT INTO products
     (category_id, name, slug, description, price, promotional_price, stock, sku, is_active, bling_product_id, bling_last_synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [categoryId, name, slug, description || null, price, promotionalPrice, stock ?? 0, sku || null, isActive ? 1 : 0, remoteId]
  );
  return { status: 'SUCCESS', action: 'created', localId: insertResult.insertId, remoteId, sku };
};

const getRemoteProduct = async (productId) => {
  const response = await performBlingRequest({
    method: 'get',
    url: `/produtos/${productId}`
  });
  return extractBlingResponseData(response);
};

const syncProductFromBling = async (remoteProductId, options = {}) => {
  const config = getBlingConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const remoteProduct = await getRemoteProduct(remoteProductId);
    const result = await upsertProductFromBling(connection, remoteProduct, {
      autoCreateProducts: options.autoCreateProducts ?? config.autoCreateProducts,
      stockOverride: options.stockOverride
    });

    await logBlingSync({
      direction: options.direction || 'PULL',
      eventType: 'product_sync',
      entityType: 'product',
      entityId: result.localId ? String(result.localId) : null,
      externalId: remoteProductId ? String(remoteProductId) : null,
      status: result.status || 'SUCCESS',
      message: result.reason || result.action || 'product_synced',
      response: result
    }, connection);

    return { success: true, result };
  } catch (error) {
    await logBlingSync({
      direction: options.direction || 'PULL',
      eventType: 'product_sync',
      entityType: 'product',
      externalId: remoteProductId ? String(remoteProductId) : null,
      status: 'FAILED',
      message: error.message
    }, connection);
    throw error;
  } finally {
    connection.release();
  }
};

const pullProductsFromBling = async (options = {}) => {
  const config = getBlingConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const limit = Math.min(Math.max(Number(options.limit) || 25, 1), 100);
  const page = Math.max(Number(options.page) || 1, 1);
  const listResponse = await performBlingRequest({
    method: 'get',
    url: '/produtos',
    params: { pagina: page }
  });

  const summaryItems = normalizeBlingList(listResponse.data);
  const ids = summaryItems
    .map((item) => Number(item?.id || item?.produto?.id || 0))
    .filter((id) => id > 0)
    .slice(0, limit);

  const results = [];
  for (const id of ids) {
    try {
      const syncResult = await syncProductFromBling(id, {
        direction: 'PULL',
        autoCreateProducts: options.autoCreateProducts ?? config.autoCreateProducts
      });
      results.push({ remoteId: id, success: true, result: syncResult.result });
    } catch (error) {
      results.push({ remoteId: id, success: false, message: error.message });
    }
  }

  return {
    success: true,
    count: results.length,
    results
  };
};

const collectBlingRemoteProductsBySku = async (skuKeys, options = {}) => {
  const maxPages = Math.min(Math.max(Number(options.maxPages) || 20, 1), 100);
  const matches = new Map();
  let scannedPages = 0;
  let scannedProducts = 0;

  const registerCandidate = (remoteProduct) => {
    const remoteId = Number(remoteProduct?.id || remoteProduct?.produto?.id || 0);
    const sku = String(remoteProduct?.codigo || remoteProduct?.sku || '').trim();
    const skuKey = normalizeSkuKey(sku);
    if (!remoteId || !skuKey || !skuKeys.has(skuKey)) return;

    const current = matches.get(skuKey) || [];
    if (!current.some((item) => Number(item.remoteId) === remoteId)) {
      current.push({
        remoteId,
        sku,
        name: String(remoteProduct?.nome || remoteProduct?.descricaoCurta || '').trim() || null
      });
      matches.set(skuKey, current);
    }
  };

  for (let page = 1; page <= maxPages; page += 1) {
    const listResponse = await performBlingRequest({
      method: 'get',
      url: '/produtos',
      params: { pagina: page }
    });

    const summaryItems = normalizeBlingList(listResponse.data);
    scannedPages += 1;
    if (summaryItems.length === 0) break;

    for (const item of summaryItems) {
      scannedProducts += 1;
      const summarySku = String(item?.codigo || item?.sku || '').trim();
      if (summarySku) {
        registerCandidate(item);
        continue;
      }

      const remoteId = Number(item?.id || item?.produto?.id || 0);
      if (!remoteId) continue;

      const remoteProduct = await getRemoteProduct(remoteId).catch(() => null);
      if (remoteProduct) {
        registerCandidate(remoteProduct);
      }
    }

    if (summaryItems.length < 100) break;
  }

  return { matches, scannedPages, scannedProducts };
};

const reconcileColorMappingsFromBling = async (options = {}) => {
  const config = getBlingConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const apply = Boolean(options.apply);
  const limit = Math.min(Math.max(Number(options.limit) || 100, 1), 500);
  const maxPages = Math.min(Math.max(Number(options.maxPages) || 20, 1), 100);
  const connection = await db.getConnection();

  try {
    await ensureSchema(connection);

    const [localRows] = await connection.query(
      `SELECT
         pco.id,
         pco.product_id,
         pco.name,
         pco.sku,
         pco.bling_product_id,
         p.name AS product_name
       FROM product_color_options pco
       INNER JOIN products p ON p.id = pco.product_id
       WHERE pco.sku IS NOT NULL
         AND TRIM(pco.sku) <> ''
         AND (pco.bling_product_id IS NULL OR pco.bling_product_id = 0)
       ORDER BY pco.product_id DESC, pco.sort_order ASC, pco.id DESC
       LIMIT ?`,
      [limit]
    );

    if (localRows.length === 0) {
      return {
        success: true,
        apply,
        summary: {
          analyzed: 0,
          matched: 0,
          applied: 0,
          ambiguous: 0,
          notFound: 0,
          scannedPages: 0,
          scannedProducts: 0
        },
        matches: [],
        ambiguous: [],
        notFound: []
      };
    }

    const skuKeys = new Set(localRows.map((row) => normalizeSkuKey(row.sku)).filter(Boolean));
    const remoteIndex = await collectBlingRemoteProductsBySku(skuKeys, { maxPages });

    const matched = [];
    const ambiguous = [];
    const notFound = [];

    for (const row of localRows) {
      const skuKey = normalizeSkuKey(row.sku);
      const candidates = remoteIndex.matches.get(skuKey) || [];
      const baseEntry = {
        colorOptionId: Number(row.id),
        productId: Number(row.product_id),
        productName: row.product_name,
        colorName: row.name,
        sku: row.sku
      };

      if (candidates.length === 1) {
        const candidate = candidates[0];
        const entry = { ...baseEntry, remoteId: candidate.remoteId, remoteName: candidate.name, provider: 'bling' };

        if (apply) {
          await connection.query(
            'UPDATE product_color_options SET bling_product_id = ? WHERE id = ?',
            [candidate.remoteId, row.id]
          );
          await logBlingSync({
            direction: 'MANUAL',
            eventType: 'color_mapping_reconcile',
            entityType: 'product_color_option',
            entityId: String(row.id),
            externalId: String(candidate.remoteId),
            status: 'SUCCESS',
            message: `Vínculo da cor conciliado por SKU (${row.sku}).`,
            response: entry
          }, connection);
        }

        matched.push(entry);
        continue;
      }

      if (candidates.length > 1) {
        ambiguous.push({
          ...baseEntry,
          provider: 'bling',
          candidates: candidates.map((candidate) => ({
            remoteId: candidate.remoteId,
            remoteName: candidate.name,
            sku: candidate.sku
          }))
        });
        continue;
      }

      notFound.push({ ...baseEntry, provider: 'bling' });
    }

    const summary = {
      analyzed: localRows.length,
      matched: matched.length,
      applied: apply ? matched.length : 0,
      ambiguous: ambiguous.length,
      notFound: notFound.length,
      scannedPages: remoteIndex.scannedPages,
      scannedProducts: remoteIndex.scannedProducts
    };

    await logBlingSync({
      direction: 'MANUAL',
      eventType: 'color_mapping_reconcile',
      entityType: 'product_color_option',
      status: 'SUCCESS',
      message: apply
        ? `Conciliação de cores do Bling aplicada. ${matched.length} vínculo(s) atualizados.`
        : `Prévia de conciliação de cores do Bling gerada. ${matched.length} vínculo(s) encontrado(s).`,
      response: { summary, sampleMatches: matched.slice(0, 10), sampleAmbiguous: ambiguous.slice(0, 10), sampleNotFound: notFound.slice(0, 10) }
    }, connection);

    return {
      success: true,
      apply,
      summary,
      matches: matched.slice(0, 25),
      ambiguous: ambiguous.slice(0, 25),
      notFound: notFound.slice(0, 25)
    };
  } catch (error) {
    await logBlingSync({
      direction: 'MANUAL',
      eventType: 'color_mapping_reconcile',
      entityType: 'product_color_option',
      status: 'FAILED',
      message: error.message
    }, connection);
    throw error;
  } finally {
    connection.release();
  }
};

const applyStockFromWebhook = async (payload) => {
  const remoteProductId = Number(payload?.produto?.id || 0);
  const stock = resolveBlingProductStock(payload, { stockOverride: payload?.saldoFisicoTotal ?? payload?.saldoVirtualTotal });
  if (!remoteProductId || stock === null) {
    return { success: false, skipped: true, reason: 'missing_stock_payload' };
  }

  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const [colorRows] = await connection.query(
      'SELECT id, product_id FROM product_color_options WHERE bling_product_id = ? LIMIT 1',
      [remoteProductId]
    );
    if (colorRows.length > 0) {
      await connection.query(
        'UPDATE product_color_options SET stock = ? WHERE id = ?',
        [stock, colorRows[0].id]
      );

      await logBlingSync({
        direction: 'WEBHOOK',
        eventType: 'stock_update',
        entityType: 'product_color_option',
        entityId: String(colorRows[0].id),
        externalId: String(remoteProductId),
        status: 'SUCCESS',
        message: `Estoque da cor atualizado para ${stock} via webhook.`,
        payload
      }, connection);

      return { success: true, localColorId: colorRows[0].id, localProductId: colorRows[0].product_id, remoteProductId, stock };
    }

    const [rows] = await connection.query(
      'SELECT id FROM products WHERE bling_product_id = ? LIMIT 1',
      [remoteProductId]
    );
    if (rows.length === 0) {
      return { success: false, skipped: true, reason: 'product_not_linked', remoteProductId };
    }

    await connection.query(
      `UPDATE products
       SET stock = ?, bling_last_synced_at = NOW()
       WHERE id = ?`,
      [stock, rows[0].id]
    );

    await logBlingSync({
      direction: 'WEBHOOK',
      eventType: 'stock_update',
      entityType: 'product',
      entityId: String(rows[0].id),
      externalId: String(remoteProductId),
      status: 'SUCCESS',
      message: `Estoque atualizado para ${stock} via webhook.`,
      payload
    }, connection);

    return { success: true, localProductId: rows[0].id, remoteProductId, stock };
  } finally {
    connection.release();
  }
};

const markWebhookEventProcessed = async (eventId, status, errorMessage = null) => {
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    await connection.query(
      `UPDATE erp_webhook_events
       SET status = ?, last_processed_at = NOW(), error_message = ?
       WHERE provider = ? AND event_id = ?`,
      [status, errorMessage, PROVIDER, String(eventId)]
    );
  } finally {
    connection.release();
  }
};

const mapRemoteOrderToLocalStatus = (remoteOrder) => {
  const text = normalizeTextForMatch(
    remoteOrder?.situacao?.nome
    || remoteOrder?.situacao?.descricao
    || remoteOrder?.situacao?.status
    || remoteOrder?.situacao
    || ''
  );

  if (!text) return null;
  if (text.includes('cancel')) return 'canceled';
  if (text.includes('entreg')) return 'delivered';
  if (text.includes('enviad') || text.includes('despach') || text.includes('transporte') || text.includes('separad')) return 'shipped';
  if (text.includes('atendid') || text.includes('pago') || text.includes('aprov') || text.includes('fatur') || text.includes('finaliz')) return 'paid';
  if (text.includes('aberto') || text.includes('pendente') || text.includes('aguard')) return 'pending';
  return null;
};

const syncOrderFromBling = async (remoteOrderId, options = {}) => {
  const response = await performBlingRequest({
    method: 'get',
    url: `/pedidos/vendas/${remoteOrderId}`
  });
  const remoteOrder = extractBlingResponseData(response);
  const localOrderReference = Number(remoteOrder?.numeroLoja || 0) || null;
  const nextLocalStatus = mapRemoteOrderToLocalStatus(remoteOrder);

  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const [rows] = await connection.query(
      `SELECT *
       FROM orders
       WHERE bling_order_id = ?
          OR (? IS NOT NULL AND id = ?)
       LIMIT 1`,
      [remoteOrderId, localOrderReference, localOrderReference]
    );

    if (rows.length === 0) {
      await logBlingSync({
        direction: options.direction || 'PULL',
        eventType: 'order_sync',
        entityType: 'order',
        externalId: String(remoteOrderId),
        status: 'SKIPPED',
        message: 'Pedido do Bling não vinculado a pedido local.',
        response: remoteOrder
      }, connection);
      return { success: false, skipped: true, reason: 'not_linked', remoteOrderId };
    }

    const localOrder = rows[0];
    const [items] = await connection.query(
      'SELECT product_id, quantity, color_option_id FROM order_items WHERE order_id = ?',
      [localOrder.id]
    );

    let stockReserved = Number(localOrder.stock_reserved || 0) === 1;
    let orderStatus = localOrder.status;

    if (nextLocalStatus === 'paid' && !stockReserved) {
      await reserveLocalStock(connection, items);
      stockReserved = true;
      orderStatus = 'paid';
    } else if (nextLocalStatus === 'canceled') {
      if (stockReserved) {
        await restoreLocalStock(connection, items);
        stockReserved = false;
      }
      orderStatus = 'canceled';
    } else if (nextLocalStatus) {
      orderStatus = nextLocalStatus;
    }

    await connection.query(
      `UPDATE orders
       SET bling_last_synced_at = NOW(),
           bling_order_id = ?,
           status = ?,
           stock_reserved = ?
       WHERE id = ?`,
      [remoteOrderId, orderStatus, stockReserved ? 1 : 0, localOrder.id]
    );

    if (nextLocalStatus === 'paid') {
      await connection.query(
        `UPDATE payments
         SET payment_status = CASE WHEN payment_status IN ('pending','in_process') THEN 'approved' ELSE payment_status END,
             paid_at = COALESCE(paid_at, NOW())
         WHERE order_id = ?`,
        [localOrder.id]
      );
    } else if (nextLocalStatus === 'canceled') {
      await connection.query(
        `UPDATE payments
         SET payment_status = CASE WHEN payment_status NOT IN ('refunded') THEN 'cancelled' ELSE payment_status END
         WHERE order_id = ?`,
        [localOrder.id]
      );
    }

    await logBlingSync({
      direction: options.direction || 'PULL',
      eventType: 'order_sync',
      entityType: 'order',
      entityId: String(localOrder.id),
      externalId: String(remoteOrderId),
      status: 'SUCCESS',
      message: 'Pedido do Bling sincronizado.',
      response: remoteOrder
    }, connection);

    return { success: true, localOrderId: localOrder.id, remoteOrderId, localStatus: orderStatus };
  } finally {
    connection.release();
  }
};

const syncInvoiceFromBling = async (remoteInvoiceId, options = {}) => {
  const response = await performBlingRequest({
    method: 'get',
    url: `/nfe/${remoteInvoiceId}`
  });
  const remoteInvoice = extractBlingResponseData(response);

  const candidateOrderIds = [
    Number(remoteInvoice?.pedidoVenda?.id || 0),
    Number(remoteInvoice?.venda?.id || 0)
  ].filter((value) => value > 0);

  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    let localOrderId = null;

    if (candidateOrderIds.length > 0) {
      const [rows] = await connection.query(
        `SELECT id
         FROM orders
         WHERE bling_order_id IN (?)
         LIMIT 1`,
        [candidateOrderIds]
      );
      localOrderId = rows[0]?.id || null;
    }

    if (!localOrderId) {
      const [rows] = await connection.query(
        'SELECT id FROM orders WHERE bling_invoice_id = ? LIMIT 1',
        [remoteInvoiceId]
      );
      localOrderId = rows[0]?.id || null;
    }

    if (!localOrderId) {
      await logBlingSync({
        direction: options.direction || 'PULL',
        eventType: 'invoice_sync',
        entityType: 'invoice',
        externalId: String(remoteInvoiceId),
        status: 'SKIPPED',
        message: 'Nota fiscal do Bling não vinculada a pedido local.',
        response: remoteInvoice
      }, connection);
      return { success: false, skipped: true, reason: 'not_linked', remoteInvoiceId };
    }

    await connection.query(
      `UPDATE orders
       SET bling_invoice_id = ?,
           invoice_number = COALESCE(?, invoice_number),
           invoice_series = COALESCE(?, invoice_series),
           invoice_key = COALESCE(?, invoice_key),
           bling_last_synced_at = NOW()
       WHERE id = ?`,
      [
        remoteInvoiceId,
        remoteInvoice?.numero || null,
        remoteInvoice?.serie || null,
        remoteInvoice?.chaveAcesso || null,
        localOrderId
      ]
    );

    await logBlingSync({
      direction: options.direction || 'PULL',
      eventType: 'invoice_sync',
      entityType: 'invoice',
      entityId: String(localOrderId),
      externalId: String(remoteInvoiceId),
      status: 'SUCCESS',
      message: 'Nota fiscal do Bling sincronizada.',
      response: remoteInvoice
    }, connection);

    return { success: true, localOrderId, remoteInvoiceId };
  } finally {
    connection.release();
  }
};

const pushOrderToBling = async (orderId, options = {}) => {
  const config = getBlingConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const order = await loadOrderForSync(connection, orderId);
    if (!order) {
      await logBlingSync({
        direction: 'PUSH',
        eventType: 'order_upsert',
        entityType: 'order',
        entityId: String(orderId),
        status: 'SKIPPED',
        message: 'Pedido não encontrado.'
      }, connection);
      return { success: false, skipped: true, reason: 'order_not_found' };
    }

    const unmappedItems = order.items.filter((item) => !getRemoteBlingItemId(item));
    if (unmappedItems.length > 0) {
      const skus = unmappedItems.map((item) => item.sku || item.color_sku || `produto:${item.product_id}`).join(', ');
      const message = `Produtos sem vínculo com o Bling: ${skus}`;
      await logBlingSync({
        direction: 'PUSH',
        eventType: 'order_upsert',
        entityType: 'order',
        entityId: String(order.id),
        status: 'FAILED',
        message
      }, connection);
      return { success: false, skipped: true, reason: 'missing_product_mapping', message };
    }

    const remoteContactId = await ensureRemoteContact(connection, order);
    order.bling_contact_id = remoteContactId;

    if (Number(order.bling_order_id || 0) > 0) {
      const statusUpdate = await updateRemoteOrderSituation(order.bling_order_id, order.status);
      await connection.query(
        'UPDATE orders SET bling_last_synced_at = NOW() WHERE id = ?',
        [order.id]
      );
      await logBlingSync({
        direction: 'PUSH',
        eventType: 'order_status',
        entityType: 'order',
        entityId: String(order.id),
        externalId: String(order.bling_order_id),
        status: statusUpdate.success ? 'SUCCESS' : 'SKIPPED',
        message: statusUpdate.success
          ? `Situação do pedido enviada para o Bling.`
          : `Situação não enviada ao Bling: ${statusUpdate.reason || 'sem mapeamento'}.`,
        response: statusUpdate
      }, connection);
      return {
        success: true,
        action: statusUpdate.success ? 'status_updated' : 'status_skipped',
        orderId: order.id,
        remoteOrderId: order.bling_order_id,
        statusUpdate
      };
    }

    const paymentFormId = await resolvePaymentFormId(order.payment_method);
    const payload = buildOrderPayload(order, remoteContactId, paymentFormId);
    const response = await performBlingRequest({
      method: 'post',
      url: '/pedidos/vendas',
      data: payload,
      headers: { 'Content-Type': 'application/json' }
    });

    const remoteOrderId = extractCreatedId(response.data);
    if (!remoteOrderId) {
      throw new Error('O Bling não retornou o identificador do pedido criado.');
    }

    await connection.query(
      'UPDATE orders SET bling_order_id = ?, bling_last_synced_at = NOW() WHERE id = ?',
      [remoteOrderId, order.id]
    );

    const postCreateStatusUpdate = await updateRemoteOrderSituation(remoteOrderId, order.status).catch((error) => ({
      success: false,
      skipped: true,
      reason: getErrorMessage(error, 'Erro ao atualizar situação após criar o pedido.')
    }));

    await logBlingSync({
      direction: 'PUSH',
      eventType: 'order_upsert',
      entityType: 'order',
      entityId: String(order.id),
      externalId: String(remoteOrderId),
      status: 'SUCCESS',
      message: 'Pedido exportado para o Bling com sucesso.',
      payload,
      response: {
        remoteOrderId,
        alerts: response?.data?.data?.alertas || [],
        statusUpdate: postCreateStatusUpdate
      }
    }, connection);

    return {
      success: true,
      action: 'created',
      orderId: order.id,
      remoteOrderId,
      statusUpdate: postCreateStatusUpdate
    };
  } catch (error) {
    await logBlingSync({
      direction: 'PUSH',
      eventType: 'order_upsert',
      entityType: 'order',
      entityId: String(orderId),
      status: 'FAILED',
      message: getErrorMessage(error)
    }, connection);
    throw new Error(getErrorMessage(error));
  } finally {
    connection.release();
  }
};

const validateWebhookRequest = (req) => {
  const config = getBlingConfig();
  const signature = String(req.headers['x-bling-signature-256'] || '').trim();
  const rawBody = String(req.rawBody || '').trim();

  if (!signature || !rawBody) {
    return { allowed: false, reason: 'missing_signature_or_raw_body' };
  }

  const expected = `sha256=${crypto.createHmac('sha256', config.webhookSecret).update(rawBody, 'utf8').digest('hex')}`;
  if (!safeCompare(signature, expected)) {
    return { allowed: false, reason: 'invalid_signature' };
  }

  return { allowed: true };
};

const registerWebhookEvent = async (payload) => {
  const eventId = String(payload?.eventId || '').trim();
  if (!eventId) {
    return { accepted: false, reason: 'missing_event_id' };
  }

  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const [result] = await connection.query(
      `INSERT IGNORE INTO erp_webhook_events
       (provider, event_id, event_type, company_id, payload)
       VALUES (?, ?, ?, ?, ?)`,
      [
        PROVIDER,
        eventId,
        String(payload?.event || '').trim() || null,
        String(payload?.companyId || '').trim() || null,
        JSON.stringify(payload)
      ]
    );

    return {
      accepted: result.affectedRows > 0,
      duplicate: result.affectedRows === 0,
      eventId
    };
  } finally {
    connection.release();
  }
};

const processWebhookPayload = async (payload) => {
  const eventId = String(payload?.eventId || '').trim();
  const eventName = String(payload?.event || '').trim().toLowerCase();
  const [resource] = eventName.split('.');
  const data = payload?.data || {};

  try {
    if (resource === 'product') {
      await syncProductFromBling(data?.id, { direction: 'WEBHOOK', autoCreateProducts: getBlingConfig().autoCreateProducts });
    } else if (resource === 'stock' || resource === 'virtual_stock') {
      await applyStockFromWebhook(data);
      if (data?.produto?.id) {
        await syncProductFromBling(data.produto.id, {
          direction: 'WEBHOOK',
          autoCreateProducts: getBlingConfig().autoCreateProducts,
          stockOverride: data?.saldoFisicoTotal ?? data?.saldoVirtualTotal
        });
      }
    } else if (resource === 'order') {
      if (data?.id) {
        await syncOrderFromBling(data.id, { direction: 'WEBHOOK' });
      }
    } else if (resource === 'invoice' || resource === 'consumer_invoice') {
      if (data?.id) {
        await syncInvoiceFromBling(data.id, { direction: 'WEBHOOK' });
      }
    }

    await markWebhookEventProcessed(eventId, 'PROCESSED');
  } catch (error) {
    await markWebhookEventProcessed(eventId, 'FAILED', error.message);
    await logBlingSync({
      direction: 'WEBHOOK',
      eventType: payload?.event || 'webhook',
      entityType: resource || 'event',
      externalId: eventId || null,
      status: 'FAILED',
      message: error.message,
      payload
    });
    throw error;
  }
};

const enqueueWebhookProcessing = async (payload) => {
  setImmediate(() => {
    processWebhookPayload(payload).catch((error) => {
      console.error('Erro ao processar webhook do Bling:', error);
    });
  });
};

const testBlingConnection = async () => {
  const connectionStatus = await getBlingConnectionStatus();
  if (!connectionStatus.connected) {
    throw new Error('Bling ainda não conectado. Conclua o OAuth antes de testar.');
  }

  const accessToken = await getValidAccessToken();
  const companyData = await fetchCompanyBasics(accessToken);
  return {
    success: true,
    connected: true,
    provider: 'bling',
    companyId: companyData?.id || null,
    companyName: companyData?.nome || companyData?.razaoSocial || null,
    checkedAt: new Date().toISOString()
  };
};

module.exports = {
  getBlingConfig,
  getWebhookUrls,
  ensureSchema,
  getBlingConnectionStatus,
  startBlingOAuth,
  handleOAuthCallback,
  renderCallbackPage,
  clearConnection,
  testBlingConnection,
  pullProductsFromBling,
  reconcileColorMappingsFromBling,
  syncProductFromBling,
  syncOrderFromBling,
  syncInvoiceFromBling,
  pushOrderToBling,
  validateWebhookRequest,
  registerWebhookEvent,
  enqueueWebhookProcessing
};
