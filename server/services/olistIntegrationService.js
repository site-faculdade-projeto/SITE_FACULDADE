const axios = require('axios');
const crypto = require('crypto');
const db = require('../database');

const DEFAULT_BASE_URL = 'https://api.tiny.com.br/public-api/v3';
const DEFAULT_TIMEOUT_MS = 15000;
const PROVIDER = 'OLIST_ERP';

let schemaReady = false;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on', 'sim'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off', 'nao', 'não'].includes(normalized)) return false;
  return fallback;
};

const parseNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeSkuKey = (value) => String(value || '').trim().toLowerCase();

const normalizeIp = value => String(value || '').trim().replace(/^::ffff:/, '');

const ipv4ToInt = (ip) => {
  const parts = String(ip || '').split('.').map(v => Number(v));
  if (parts.length !== 4 || parts.some(v => !Number.isInteger(v) || v < 0 || v > 255)) {
    return null;
  }
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
};

const ipMatchesEntry = (ipAddress, rawEntry) => {
  const ip = normalizeIp(ipAddress);
  const entry = normalizeIp(rawEntry);
  if (!ip || !entry) return false;
  if (entry === '*' || entry === ip) return true;
  if (!entry.includes('/')) return false;
  const [baseIp, prefixRaw] = entry.split('/');
  const prefix = Number(prefixRaw);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
  const ipInt = ipv4ToInt(ip);
  const baseInt = ipv4ToInt(baseIp);
  if (ipInt === null || baseInt === null) return false;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return ((ipInt & mask) >>> 0) === ((baseInt & mask) >>> 0);
};

const parseWhitelist = rawValue =>
  String(rawValue || '')
    .split(/[\n,;\r\t ]+/)
    .map(v => v.trim())
    .filter(Boolean);

const safeCompare = (providedValue, expectedValue) => {
  const provided = Buffer.from(String(providedValue || ''), 'utf8');
  const expected = Buffer.from(String(expectedValue || ''), 'utf8');
  if (provided.length === 0 || expected.length === 0 || provided.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(provided, expected);
};

const sanitizeDigits = value => String(value || '').replace(/\D+/g, '');

const slugify = value => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 120);

const toDateOnly = value => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
};

const toDateTimeSql = value => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace('T', ' ');
};

const getRemoteOlistItemId = (item) => {
  const colorRemoteId = Number(item?.color_olist_product_id || 0);
  if (Number(item?.color_option_id || 0) > 0) {
    return colorRemoteId > 0 ? colorRemoteId : null;
  }

  const productRemoteId = Number(item?.olist_product_id || 0);
  return productRemoteId > 0 ? productRemoteId : null;
};

const getOlistConfig = () => {
  const token = String(process.env.OLIST_ERP_API_TOKEN || '').trim();
  return {
    enabled: parseBoolean(process.env.OLIST_ERP_ENABLED, Boolean(token)) && Boolean(token),
    token,
    baseUrl: String(process.env.OLIST_ERP_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
    timeoutMs: Math.max(5000, parseNumber(process.env.OLIST_ERP_TIMEOUT_MS, DEFAULT_TIMEOUT_MS)),
    autoCreateProducts: parseBoolean(process.env.OLIST_ERP_AUTO_CREATE_PRODUCTS, false),
    autoExportOrders: parseBoolean(process.env.OLIST_ERP_AUTO_EXPORT_ORDERS, true),
    webhookToken: String(process.env.OLIST_ERP_WEBHOOK_TOKEN || '').trim(),
    webhookIpAllowlist: parseWhitelist(process.env.OLIST_ERP_WEBHOOK_IP_ALLOWLIST || ''),
  };
};

const isEnabled = () => getOlistConfig().enabled;

const createOlistClient = () => {
  const config = getOlistConfig();
  if (!config.token) {
    throw new Error('OLIST_ERP_API_TOKEN não configurado.');
  }
  return axios.create({
    baseURL: config.baseUrl,
    timeout: config.timeoutMs,
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    }
  });
};

const extractResponseData = response => response?.data ?? response;

const normalizeRateLimitHeaders = headers => ({
  limit: parseNumber(headers?.['x-ratelimit-limit'], null),
  remaining: parseNumber(headers?.['x-ratelimit-remaining'], null),
  resetSeconds: parseNumber(headers?.['x-ratelimit-reset'], null)
});

const performOlistRequest = async (client, requestConfig, attempt = 0) => {
  try {
    const response = await client.request(requestConfig);
    return {
      data: extractResponseData(response),
      headers: response.headers || {}
    };
  } catch (error) {
    const status = Number(error?.response?.status || 0);
    const headers = error?.response?.headers || {};
    if (status === 429 && attempt < 2) {
      const waitSeconds = Math.max(1, parseNumber(headers['x-ratelimit-reset'], 5));
      await sleep(waitSeconds * 1000);
      return performOlistRequest(client, requestConfig, attempt + 1);
    }
    throw error;
  }
};

const hasColumn = async (connection, tableName, columnName) => {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return Number(rows[0]?.count || 0) > 0;
};

const ensureColumn = async (connection, tableName, columnName, ddl) => {
  const exists = await hasColumn(connection, tableName, columnName);
  if (!exists) {
    await connection.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${ddl}`);
  }
};

const ensureSchema = async (connection) => {
  if (schemaReady) return;

  await ensureColumn(connection, 'users', 'olist_contact_id', 'BIGINT NULL');
  await ensureColumn(connection, 'products', 'olist_product_id', 'BIGINT NULL');
  await ensureColumn(connection, 'products', 'olist_last_synced_at', 'DATETIME NULL');
  await ensureColumn(connection, 'orders', 'olist_order_id', 'BIGINT NULL');
  await ensureColumn(connection, 'orders', 'olist_invoice_id', 'BIGINT NULL');
  await ensureColumn(connection, 'orders', 'olist_last_synced_at', 'DATETIME NULL');
  await ensureColumn(connection, 'product_color_options', 'stock', 'INT DEFAULT 0');
  await ensureColumn(connection, 'product_color_options', 'sku', 'VARCHAR(50) NULL');
  await ensureColumn(connection, 'product_color_options', 'bling_product_id', 'BIGINT NULL');
  await ensureColumn(connection, 'product_color_options', 'olist_product_id', 'BIGINT NULL');
  await ensureColumn(connection, 'order_items', 'color_option_id', 'INT NULL');
  await ensureColumn(connection, 'order_items', 'color_name', 'VARCHAR(120) NULL');
  await ensureColumn(connection, 'order_items', 'color_hex', 'VARCHAR(20) NULL');
  await ensureColumn(connection, 'order_items', 'color_image', 'VARCHAR(255) NULL');
  await ensureColumn(connection, 'orders', 'tracking_code', 'VARCHAR(120) NULL');
  await ensureColumn(connection, 'orders', 'tracking_url', 'VARCHAR(500) NULL');
  await ensureColumn(connection, 'orders', 'tracking_carrier', 'VARCHAR(120) NULL');
  await ensureColumn(connection, 'orders', 'invoice_number', 'VARCHAR(120) NULL');
  await ensureColumn(connection, 'orders', 'invoice_series', 'VARCHAR(40) NULL');
  await ensureColumn(connection, 'orders', 'invoice_key', 'VARCHAR(80) NULL');
  await ensureColumn(connection, 'orders', 'invoice_pdf_url', 'VARCHAR(500) NULL');
  await ensureColumn(connection, 'orders', 'shipped_at', 'DATETIME NULL');
  await ensureColumn(connection, 'orders', 'delivered_at', 'DATETIME NULL');

  await connection.query(`
    CREATE TABLE IF NOT EXISTS integration_sync_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider VARCHAR(40) NOT NULL,
      direction ENUM('PUSH','PULL','WEBHOOK') NOT NULL,
      event_type VARCHAR(80) NOT NULL,
      entity_type VARCHAR(60) NOT NULL,
      entity_id VARCHAR(120) NULL,
      external_id VARCHAR(120) NULL,
      status ENUM('SUCCESS','FAILED','SKIPPED') NOT NULL DEFAULT 'SUCCESS',
      message TEXT NULL,
      payload JSON NULL,
      response_payload JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_provider_event (provider, event_type),
      INDEX idx_entity (entity_type, entity_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  schemaReady = true;
};

const logSync = async (entry, connection = null) => {
  const target = connection || db;
  try {
    if (connection) {
      await ensureSchema(connection);
    } else {
      const conn = await db.getConnection();
      try {
        await ensureSchema(conn);
      } finally {
        conn.release();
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
    console.error('Erro ao registrar log de integração Olist:', error);
  }
};

const ensureImportCategory = async (connection) => {
  const [existing] = await connection.query(
    'SELECT id FROM categories WHERE slug = ? LIMIT 1',
    ['olist-importado']
  );
  if (existing.length > 0) return existing[0].id;

  const [result] = await connection.query(
    'INSERT INTO categories (name, slug, is_active) VALUES (?, ?, 1)',
    ['Importado Olist', 'olist-importado']
  );
  return result.insertId;
};

const buildUniqueProductSlug = async (connection, baseName) => {
  const baseSlug = slugify(baseName) || 'produto-olist';
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const [rows] = await connection.query('SELECT id FROM products WHERE slug = ? LIMIT 1', [candidate]);
    if (rows.length === 0) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

const resolveRemoteProductPrice = remoteProduct => {
  const prices = remoteProduct?.precos || {};
  const basePrice = parseNumber(prices.preco, 0);
  const promoPrice = parseNumber(prices.precoPromocional, 0);
  return {
    price: Math.max(0, basePrice),
    promotionalPrice: promoPrice > 0 ? promoPrice : null
  };
};

const resolveRemoteProductStock = remoteProduct => {
  const stock = remoteProduct?.estoque || {};
  return Math.max(0, Math.trunc(parseNumber(stock.quantidade, 0)));
};

const upsertProductFromRemote = async (connection, remoteProduct, options = {}) => {
  await ensureSchema(connection);

  const remoteId = Number(remoteProduct?.id || 0);
  const sku = String(remoteProduct?.sku || '').trim();
  const name = String(remoteProduct?.descricao || '').trim();
  if (!remoteId || !name) {
    return { status: 'SKIPPED', reason: 'missing_fields', remoteId, sku };
  }

  const [matched] = await connection.query(
    `SELECT id, sku, olist_product_id
     FROM products
     WHERE olist_product_id = ? OR (? <> '' AND sku = ?)
     LIMIT 1`,
    [remoteId, sku, sku]
  );

  const { price, promotionalPrice } = resolveRemoteProductPrice(remoteProduct);
  const stock = resolveRemoteProductStock(remoteProduct);
  const description = String(remoteProduct?.descricaoComplementar || remoteProduct?.descricao || '').trim();
  const isActive = String(remoteProduct?.situacao || 'A').toUpperCase() !== 'E';

  const [matchedColorOptions] = await connection.query(
    `SELECT id, product_id
     FROM product_color_options
     WHERE olist_product_id = ? OR (? <> '' AND sku = ?)
     LIMIT 1`,
    [remoteId, sku, sku]
  );

  if (matchedColorOptions.length > 0) {
    const colorOption = matchedColorOptions[0];
    await connection.query(
      `UPDATE product_color_options
       SET price = ?,
           promotional_price = ?,
           stock = ?,
           sku = ?,
           is_active = ?,
           olist_product_id = ?
       WHERE id = ?`,
      [price, promotionalPrice, stock, sku, isActive ? 1 : 0, remoteId, colorOption.id]
    );
    return { status: 'SUCCESS', action: 'updated_color', localColorId: colorOption.id, localId: colorOption.product_id, remoteId, sku };
  }

  if (matched.length > 0) {
    const localId = matched[0].id;
    await connection.query(
      `UPDATE products
       SET name = ?, description = ?, price = ?, promotional_price = ?, stock = ?, sku = ?, is_active = ?, olist_product_id = ?, olist_last_synced_at = NOW()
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
     (category_id, name, slug, description, price, promotional_price, stock, sku, is_active, olist_product_id, olist_last_synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [categoryId, name, slug, description || null, price, promotionalPrice, stock, sku || null, isActive ? 1 : 0, remoteId]
  );
  return { status: 'SUCCESS', action: 'created', localId: insertResult.insertId, remoteId, sku };
};

const getRemoteProduct = async (client, productId) => {
  const response = await performOlistRequest(client, {
    method: 'get',
    url: `/produtos/${productId}`
  });
  return response.data;
};

const getRemoteOrder = async (client, orderId) => {
  const response = await performOlistRequest(client, {
    method: 'get',
    url: `/pedidos/${orderId}`
  });
  return response.data;
};

const getRemoteInvoice = async (client, invoiceId) => {
  const response = await performOlistRequest(client, {
    method: 'get',
    url: `/notas/${invoiceId}`
  });
  return response.data;
};

const aggregateItems = items => {
  const totals = new Map();
  for (const item of items) {
    const productId = Number(item.id || item.product_id);
    const colorOptionId = Number(item.color_option_id || item.selected_color_id);
    const quantity = Math.max(0, Math.trunc(parseNumber(item.quantity, 0)));
    if (!productId || quantity <= 0) continue;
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

const reserveStock = async (connection, items) => {
  const totals = aggregateItems(items);
  for (const stockRequest of totals.values()) {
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

const restoreStock = async (connection, items) => {
  const totals = aggregateItems(items);
  for (const stockRequest of totals.values()) {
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

const mapLocalStatusToOlistSituation = (status) => {
  const normalized = String(status || '').trim().toLowerCase();
  switch (normalized) {
    case 'paid':
      return 3;
    case 'processing':
      return 4;
    case 'shipped':
      return 5;
    case 'delivered':
      return 6;
    case 'canceled':
      return 2;
    default:
      return 0;
  }
};

const mapOlistSituationToLocalStatus = (situation) => {
  const normalized = Number(situation);
  switch (normalized) {
    case 3:
    case 1:
      return 'paid';
    case 4:
    case 7:
      return 'processing';
    case 5:
      return 'shipped';
    case 6:
      return 'delivered';
    case 2:
    case 9:
      return 'canceled';
    default:
      return 'pending';
  }
};

const buildContactPayload = (order) => {
  const fullName = `${order.first_name || ''} ${order.last_name || ''}`.trim() || String(order.recipient || '').trim() || `Cliente ${order.user_id}`;
  const cpf = sanitizeDigits(order.cpf || order.recipient_document || '');
  const phone = sanitizeDigits(order.phone || '');
  const address = {
    endereco: order.street || '',
    numero: order.number || '',
    complemento: order.complement || '',
    bairro: order.neighborhood || '',
    municipio: order.city || '',
    cep: sanitizeDigits(order.zip_code || ''),
    uf: order.state || '',
    pais: order.country || 'Brasil'
  };

  return {
    nome: fullName,
    cpfCnpj: cpf || undefined,
    telefone: phone || undefined,
    celular: phone || undefined,
    email: order.email || undefined,
    emailNfe: order.email || undefined,
    endereco: address,
    enderecoCobranca: address,
    tipos: [3]
  };
};

const buildOrderPayload = (order) => {
  const items = order.items.map(item => ({
    produto: { id: Number(getRemoteOlistItemId(item)) },
    quantidade: Number(item.quantity),
    valorUnitario: parseNumber(item.price_snapshot, 0),
    infoAdicional: item.color_name ? `Cor: ${item.color_name}` : undefined
  }));

  const customerCpf = sanitizeDigits(order.cpf || '');
  const phone = sanitizeDigits(order.phone || '');

  return {
    data: toDateOnly(order.created_at),
    observacoes: `Pedido importado automaticamente da loja. Pedido local #${order.id}`,
    observacoesInternas: `Origem: Artesão Conectado / Pedido ${order.id}`,
    situacao: mapLocalStatusToOlistSituation(order.status),
    valorDesconto: parseNumber(order.discount_amount, 0),
    valorFrete: parseNumber(order.shipping_cost, 0),
    idContato: Number(order.olist_contact_id),
    enderecoEntrega: {
      endereco: order.street || '',
      enderecoNro: order.number || '',
      complemento: order.complement || '',
      bairro: order.neighborhood || '',
      municipio: order.city || '',
      cep: sanitizeDigits(order.zip_code || ''),
      uf: order.state || '',
      fone: phone || undefined,
      nomeDestinatario: order.recipient || `${order.first_name || ''} ${order.last_name || ''}`.trim() || undefined,
      cpfCnpj: customerCpf || undefined
    },
    ecommerce: {
      numeroPedidoEcommerce: String(order.id)
    },
    pagamento: {
      parcelas: [
        {
          dias: 0,
          data: toDateOnly(order.created_at),
          valor: parseNumber(order.total_amount, 0)
        }
      ]
    },
    itens: items
  };
};

const extractCreatedId = payload => {
  if (!payload || typeof payload !== 'object') return null;
  return Number(payload.id || payload?.pedido?.id || payload?.data?.id || 0) || null;
};

const ensureRemoteContact = async (connection, client, order) => {
  if (Number(order.olist_contact_id || 0) > 0) {
    return Number(order.olist_contact_id);
  }

  const [knownUsers] = await connection.query(
    'SELECT olist_contact_id FROM users WHERE id = ? LIMIT 1',
    [order.user_id]
  );
  const existingContactId = Number(knownUsers[0]?.olist_contact_id || 0);
  if (existingContactId > 0) {
    return existingContactId;
  }

  const payload = buildContactPayload(order);
  const response = await performOlistRequest(client, {
    method: 'post',
    url: '/contatos',
    data: payload
  });

  const remoteContactId = extractCreatedId(response.data);
  if (!remoteContactId) {
    throw new Error('A Olist não retornou o identificador do contato criado.');
  }

  await connection.query(
    'UPDATE users SET olist_contact_id = ? WHERE id = ?',
    [remoteContactId, order.user_id]
  );
  return remoteContactId;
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
       u.olist_contact_id,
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
       pco.olist_product_id AS color_olist_product_id,
       pco.sku AS color_sku,
       pr.name AS product_name,
       COALESCE(pco.sku, pr.sku) AS sku,
       pr.olist_product_id
     FROM order_items oi
     LEFT JOIN products pr ON pr.id = oi.product_id
     LEFT JOIN product_color_options pco ON pco.id = oi.color_option_id
     WHERE oi.order_id = ?`,
    [orderId]
  );

  order.items = items;
  return order;
};

const syncOrderStatusFromRemote = async (connection, localOrder, remoteOrder) => {
  const nextStatus = mapOlistSituationToLocalStatus(remoteOrder?.situacao);
  const updateFields = {
    status: nextStatus,
    olist_order_id: Number(remoteOrder?.id || localOrder.olist_order_id || 0) || null,
    olist_invoice_id: Number(remoteOrder?.idNotaFiscal || localOrder.olist_invoice_id || 0) || null,
    tracking_code: remoteOrder?.transportador?.codigoRastreamento || localOrder.tracking_code || null,
    tracking_url: remoteOrder?.transportador?.urlRastreamento || localOrder.tracking_url || null,
    tracking_carrier: remoteOrder?.transportador?.nome || localOrder.tracking_carrier || null,
    olist_last_synced_at: toDateTimeSql(new Date()) || null,
    shipped_at: nextStatus === 'shipped' ? toDateTimeSql(new Date()) : localOrder.shipped_at,
    delivered_at: nextStatus === 'delivered' ? toDateTimeSql(new Date()) : localOrder.delivered_at
  };

  if (nextStatus === 'canceled' && String(localOrder.status || '').toLowerCase() !== 'canceled' && Number(localOrder.stock_reserved || 0) === 1) {
    const itemsForStock = localOrder.items.map(item => ({
      id: item.product_id,
      quantity: item.quantity,
      color_option_id: item.color_option_id || null
    }));
    await restoreStock(connection, itemsForStock);
    updateFields.stock_reserved = 0;
    await connection.query(
      'UPDATE payments SET payment_status = ? WHERE order_id = ?',
      ['cancelled', localOrder.id]
    );
  }

  await connection.query(
    `UPDATE orders
     SET status = ?, olist_order_id = ?, olist_invoice_id = ?, tracking_code = ?, tracking_url = ?, tracking_carrier = ?,
         shipped_at = ?, delivered_at = ?, olist_last_synced_at = NOW()
         ${Object.prototype.hasOwnProperty.call(updateFields, 'stock_reserved') ? ', stock_reserved = ?' : ''}
     WHERE id = ?`,
    Object.prototype.hasOwnProperty.call(updateFields, 'stock_reserved')
      ? [
          updateFields.status,
          updateFields.olist_order_id,
          updateFields.olist_invoice_id,
          updateFields.tracking_code,
          updateFields.tracking_url,
          updateFields.tracking_carrier,
          updateFields.shipped_at,
          updateFields.delivered_at,
          updateFields.stock_reserved,
          localOrder.id
        ]
      : [
          updateFields.status,
          updateFields.olist_order_id,
          updateFields.olist_invoice_id,
          updateFields.tracking_code,
          updateFields.tracking_url,
          updateFields.tracking_carrier,
          updateFields.shipped_at,
          updateFields.delivered_at,
          localOrder.id
        ]
  );

  if (nextStatus === 'paid') {
    await connection.query(
      `UPDATE payments
       SET payment_status = CASE WHEN payment_status IN ('pending','in_process') THEN 'approved' ELSE payment_status END,
           paid_at = COALESCE(paid_at, NOW())
       WHERE order_id = ?`,
      [localOrder.id]
    );
  }

  return {
    localOrderId: localOrder.id,
    localStatus: nextStatus,
    remoteOrderId: Number(remoteOrder?.id || 0) || null,
    remoteSituation: remoteOrder?.situacao ?? null
  };
};

const pushOrderToOlist = async (orderId, options = {}) => {
  const config = getOlistConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const client = createOlistClient();
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const order = await loadOrderForSync(connection, orderId);
    if (!order) {
      await logSync({
        direction: 'PUSH',
        eventType: 'ORDER_UPSERT',
        entityType: 'order',
        entityId: String(orderId),
        status: 'SKIPPED',
        message: 'Pedido não encontrado.'
      }, connection);
      return { success: false, skipped: true, reason: 'order_not_found' };
    }

    const unmappedItems = order.items.filter(item => !getRemoteOlistItemId(item));
    if (unmappedItems.length > 0) {
      const skus = unmappedItems.map(item => item.sku || item.color_sku || `produto:${item.product_id}`).join(', ');
      const message = `Produtos sem vínculo com a Olist: ${skus}`;
      await logSync({
        direction: 'PUSH',
        eventType: 'ORDER_UPSERT',
        entityType: 'order',
        entityId: String(order.id),
        status: 'FAILED',
        message
      }, connection);
      return { success: false, skipped: true, reason: 'missing_product_mapping', message };
    }

    const remoteContactId = await ensureRemoteContact(connection, client, order);
    order.olist_contact_id = remoteContactId;

    if (Number(order.olist_order_id || 0) > 0) {
      const situation = mapLocalStatusToOlistSituation(order.status);
      await performOlistRequest(client, {
        method: 'put',
        url: `/pedidos/${order.olist_order_id}/situacao`,
        data: { situacao: situation }
      });
      await connection.query(
        'UPDATE orders SET olist_last_synced_at = NOW() WHERE id = ?',
        [order.id]
      );
      await logSync({
        direction: 'PUSH',
        eventType: 'ORDER_STATUS',
        entityType: 'order',
        entityId: String(order.id),
        externalId: String(order.olist_order_id),
        status: 'SUCCESS',
        message: `Situação do pedido enviada para a Olist: ${situation}.`
      }, connection);
      return { success: true, action: 'status_updated', orderId: order.id, remoteOrderId: order.olist_order_id };
    }

    const payload = buildOrderPayload(order);
    const response = await performOlistRequest(client, {
      method: 'post',
      url: '/pedidos',
      data: payload
    });
    const remoteOrderId = extractCreatedId(response.data);
    if (!remoteOrderId) {
      throw new Error('A Olist não retornou o identificador do pedido criado.');
    }

    await connection.query(
      'UPDATE orders SET olist_order_id = ?, olist_last_synced_at = NOW() WHERE id = ?',
      [remoteOrderId, order.id]
    );

    await logSync({
      direction: 'PUSH',
      eventType: 'ORDER_UPSERT',
      entityType: 'order',
      entityId: String(order.id),
      externalId: String(remoteOrderId),
      status: 'SUCCESS',
      message: 'Pedido exportado para a Olist com sucesso.',
      payload
    }, connection);

    return { success: true, action: 'created', orderId: order.id, remoteOrderId };
  } catch (error) {
    await logSync({
      direction: 'PUSH',
      eventType: 'ORDER_UPSERT',
      entityType: 'order',
      entityId: String(orderId),
      status: 'FAILED',
      message: error.message
    }, connection);
    throw error;
  } finally {
    connection.release();
  }
};

const scheduleOrderPush = (orderId, reason = 'auto') => {
  if (!getOlistConfig().enabled || !getOlistConfig().autoExportOrders) return;
  setImmediate(async () => {
    try {
      await pushOrderToOlist(orderId, { reason });
    } catch (error) {
      console.error(`Erro ao sincronizar pedido ${orderId} com a Olist:`, error.message);
    }
  });
};

const syncProductFromOlist = async (remoteProductId, options = {}) => {
  const config = getOlistConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const client = createOlistClient();
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const remoteProduct = await getRemoteProduct(client, remoteProductId);
    const result = await upsertProductFromRemote(connection, remoteProduct, {
      autoCreateProducts: options.autoCreateProducts ?? config.autoCreateProducts
    });
    await logSync({
      direction: options.direction || 'PULL',
      eventType: 'PRODUCT_SYNC',
      entityType: 'product',
      entityId: result.localId ? String(result.localId) : null,
      externalId: String(remoteProductId),
      status: result.status,
      message: result.reason || result.action || 'product_synced'
    }, connection);
    return { success: result.status === 'SUCCESS', ...result, remoteProductId };
  } catch (error) {
    await logSync({
      direction: options.direction || 'PULL',
      eventType: 'PRODUCT_SYNC',
      entityType: 'product',
      externalId: String(remoteProductId),
      status: 'FAILED',
      message: error.message
    }, connection);
    throw error;
  } finally {
    connection.release();
  }
};

const pullProductsFromOlist = async (options = {}) => {
  const config = getOlistConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const client = createOlistClient();
  const limit = Math.max(1, Math.min(parseNumber(options.limit, 50), 100));
  const offset = Math.max(0, parseNumber(options.offset, 0));
  const params = { limit, offset };
  if (options.updatedSince) {
    params.dataAlteracao = options.updatedSince;
  }

  const response = await performOlistRequest(client, {
    method: 'get',
    url: '/produtos',
    params
  });

  const items = Array.isArray(response.data?.itens) ? response.data.itens : [];
  const results = [];
  for (const item of items) {
    const remoteId = Number(item.id || 0);
    if (!remoteId) continue;
    const result = await syncProductFromOlist(remoteId, {
      autoCreateProducts: options.autoCreateProducts ?? config.autoCreateProducts,
      direction: 'PULL'
    });
    results.push(result);
  }

  return {
    success: true,
    total: items.length,
    synced: results.filter(item => item.success).length,
    skipped: results.filter(item => item.skipped).length,
    results,
    pagination: response.data?.paginacao || null
  };
};

const collectOlistRemoteProductsBySku = async (client, skuKeys, options = {}) => {
  const pageSize = Math.min(Math.max(Number(options.pageSize) || 100, 1), 100);
  const maxPages = Math.min(Math.max(Number(options.maxPages) || 20, 1), 100);
  const matches = new Map();
  let scannedPages = 0;
  let scannedProducts = 0;

  for (let page = 0; page < maxPages; page += 1) {
    const offset = page * pageSize;
    const response = await performOlistRequest(client, {
      method: 'get',
      url: '/produtos',
      params: { limit: pageSize, offset }
    });

    const items = Array.isArray(response.data?.itens) ? response.data.itens : [];
    scannedPages += 1;
    if (items.length === 0) break;

    for (const item of items) {
      scannedProducts += 1;
      const remoteId = Number(item?.id || 0);
      const sku = String(item?.sku || '').trim();
      const skuKey = normalizeSkuKey(sku);
      if (!remoteId || !skuKey || !skuKeys.has(skuKey)) continue;

      const current = matches.get(skuKey) || [];
      if (!current.some((candidate) => Number(candidate.remoteId) === remoteId)) {
        current.push({
          remoteId,
          sku,
          name: String(item?.nome || '').trim() || null
        });
        matches.set(skuKey, current);
      }
    }

    if (items.length < pageSize) break;
  }

  return { matches, scannedPages, scannedProducts };
};

const reconcileColorMappingsFromOlist = async (options = {}) => {
  const config = getOlistConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const apply = Boolean(options.apply);
  const limit = Math.min(Math.max(Number(options.limit) || 100, 1), 500);
  const maxPages = Math.min(Math.max(Number(options.maxPages) || 20, 1), 100);
  const client = createOlistClient();
  const connection = await db.getConnection();

  try {
    await ensureSchema(connection);

    const [localRows] = await connection.query(
      `SELECT
         pco.id,
         pco.product_id,
         pco.name,
         pco.sku,
         pco.olist_product_id,
         p.name AS product_name
       FROM product_color_options pco
       INNER JOIN products p ON p.id = pco.product_id
       WHERE pco.sku IS NOT NULL
         AND TRIM(pco.sku) <> ''
         AND (pco.olist_product_id IS NULL OR pco.olist_product_id = 0)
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
    const remoteIndex = await collectOlistRemoteProductsBySku(client, skuKeys, { maxPages });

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
        const entry = { ...baseEntry, remoteId: candidate.remoteId, remoteName: candidate.name, provider: 'olist' };

        if (apply) {
          await connection.query(
            'UPDATE product_color_options SET olist_product_id = ? WHERE id = ?',
            [candidate.remoteId, row.id]
          );
          await logSync({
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
          provider: 'olist',
          candidates: candidates.map((candidate) => ({
            remoteId: candidate.remoteId,
            remoteName: candidate.name,
            sku: candidate.sku
          }))
        });
        continue;
      }

      notFound.push({ ...baseEntry, provider: 'olist' });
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

    await logSync({
      direction: 'MANUAL',
      eventType: 'color_mapping_reconcile',
      entityType: 'product_color_option',
      status: 'SUCCESS',
      message: apply
        ? `Conciliação de cores da Olist aplicada. ${matched.length} vínculo(s) atualizados.`
        : `Prévia de conciliação de cores da Olist gerada. ${matched.length} vínculo(s) encontrado(s).`,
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
    await logSync({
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

const testOlistConnection = async () => {
  const config = getOlistConfig();
  if (!config.token) {
    throw new Error('OLIST_ERP_API_TOKEN não configurado.');
  }

  const client = createOlistClient();
  const response = await performOlistRequest(client, {
    method: 'get',
    url: '/produtos',
    params: {
      limit: 1,
      offset: 0
    }
  });

  const items = Array.isArray(response.data?.itens) ? response.data.itens : [];
  return {
    success: true,
    connected: true,
    baseUrl: config.baseUrl,
    sampledProducts: items.length,
    rateLimit: normalizeRateLimitHeaders(response.headers || {}),
    checkedAt: new Date().toISOString()
  };
};

const syncOrderFromOlist = async (remoteOrderId, options = {}) => {
  const config = getOlistConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const client = createOlistClient();
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const remoteOrder = await getRemoteOrder(client, remoteOrderId);
    const localOrderNumber = String(remoteOrder?.ecommerce?.numeroPedidoEcommerce || '').trim();

    const [rows] = await connection.query(
      `SELECT o.*
       FROM orders o
       WHERE o.olist_order_id = ? OR (? <> '' AND o.id = ?)
       LIMIT 1`,
      [remoteOrderId, localOrderNumber, parseNumber(localOrderNumber, 0)]
    );

    if (rows.length === 0) {
      await logSync({
        direction: options.direction || 'WEBHOOK',
        eventType: 'ORDER_PULL',
        entityType: 'order',
        externalId: String(remoteOrderId),
        status: 'SKIPPED',
        message: 'Pedido não localizado na loja pelo vínculo Olist nem pelo número do pedido de ecommerce.'
      }, connection);
      return { success: false, skipped: true, reason: 'local_order_not_found' };
    }

    const localOrder = rows[0];
    const [items] = await connection.query(
      'SELECT product_id AS id, quantity, color_option_id FROM order_items WHERE order_id = ?',
      [localOrder.id]
    );
    localOrder.items = items;

    const result = await syncOrderStatusFromRemote(connection, localOrder, remoteOrder);
    await logSync({
      direction: options.direction || 'WEBHOOK',
      eventType: 'ORDER_PULL',
      entityType: 'order',
      entityId: String(localOrder.id),
      externalId: String(remoteOrderId),
      status: 'SUCCESS',
      message: `Pedido sincronizado com situação ${result.localStatus}.`
    }, connection);
    return { success: true, ...result };
  } catch (error) {
    await logSync({
      direction: options.direction || 'WEBHOOK',
      eventType: 'ORDER_PULL',
      entityType: 'order',
      externalId: String(remoteOrderId),
      status: 'FAILED',
      message: error.message
    }, connection);
    throw error;
  } finally {
    connection.release();
  }
};

const syncInvoiceFromOlist = async (remoteInvoiceId, options = {}) => {
  const config = getOlistConfig();
  if (!config.enabled) {
    return { success: false, skipped: true, reason: 'integration_disabled' };
  }

  const client = createOlistClient();
  const connection = await db.getConnection();
  try {
    await ensureSchema(connection);
    const remoteInvoice = await getRemoteInvoice(client, remoteInvoiceId);
    const [orders] = await connection.query(
      'SELECT id FROM orders WHERE olist_invoice_id = ? LIMIT 1',
      [remoteInvoiceId]
    );

    if (orders.length === 0) {
      await logSync({
        direction: options.direction || 'WEBHOOK',
        eventType: 'INVOICE_PULL',
        entityType: 'invoice',
        externalId: String(remoteInvoiceId),
        status: 'SKIPPED',
        message: 'Nota fiscal recebida, mas ainda sem vínculo com pedido local.'
      }, connection);
      return { success: false, skipped: true, reason: 'local_order_not_found' };
    }

    const orderId = orders[0].id;
    await connection.query(
      `UPDATE orders
       SET invoice_number = ?, invoice_series = ?, invoice_key = ?, tracking_code = COALESCE(?, tracking_code),
           tracking_url = COALESCE(?, tracking_url), tracking_carrier = COALESCE(?, tracking_carrier),
           invoice_pdf_url = COALESCE(?, invoice_pdf_url), olist_last_synced_at = NOW()
       WHERE id = ?`,
      [
        remoteInvoice?.numero || null,
        remoteInvoice?.serie || null,
        remoteInvoice?.chaveAcesso || null,
        remoteInvoice?.codigoRastreamento || null,
        remoteInvoice?.urlRastreamento || null,
        remoteInvoice?.transportador?.nome || null,
        remoteInvoice?.link || null,
        orderId
      ]
    );

    await logSync({
      direction: options.direction || 'WEBHOOK',
      eventType: 'INVOICE_PULL',
      entityType: 'order',
      entityId: String(orderId),
      externalId: String(remoteInvoiceId),
      status: 'SUCCESS',
      message: 'Dados da nota fiscal atualizados no pedido local.'
    }, connection);
    return { success: true, orderId, remoteInvoiceId };
  } catch (error) {
    await logSync({
      direction: options.direction || 'WEBHOOK',
      eventType: 'INVOICE_PULL',
      entityType: 'invoice',
      externalId: String(remoteInvoiceId),
      status: 'FAILED',
      message: error.message
    }, connection);
    throw error;
  } finally {
    connection.release();
  }
};

const getWebhookUrls = (baseUrl) => {
  const cleanedBase = String(baseUrl || '').replace(/\/+$/, '');
  const token = getOlistConfig().webhookToken;
  const suffix = token ? `?token=${encodeURIComponent(token)}` : '';
  return {
    sales: `${cleanedBase}/api/olist/webhooks/sales${suffix}`,
    shipping: `${cleanedBase}/api/olist/webhooks/shipping${suffix}`,
    stock: `${cleanedBase}/api/olist/webhooks/stock${suffix}`,
    invoices: `${cleanedBase}/api/olist/webhooks/invoices${suffix}`
  };
};

const isWebhookRequestAllowed = (req) => {
  const config = getOlistConfig();
  if (config.webhookToken) {
    const token = String(req.query?.token || req.headers['x-olist-webhook-token'] || '').trim();
    if (!safeCompare(token, config.webhookToken)) {
      return { allowed: false, reason: 'invalid_token' };
    }
  }

  if (config.webhookIpAllowlist.length > 0) {
    const rawIp = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || req.connection?.remoteAddress || '';
    const ip = normalizeIp(rawIp);
    const allowed = config.webhookIpAllowlist.some(entry => ipMatchesEntry(ip, entry));
    if (!allowed) {
      return { allowed: false, reason: 'ip_not_allowed', ip };
    }
  }

  return { allowed: true };
};

const extractRemoteId = (payload, explicitKeys = []) => {
  const candidates = [
    ...explicitKeys.map(key => payload?.[key]),
    payload?.data?.id,
    payload?.id,
    payload?.pedido?.id,
    payload?.produto?.id,
    payload?.nota?.id,
    payload?.entity?.id
  ];

  for (const candidate of candidates) {
    const numeric = Number(candidate || 0);
    if (numeric > 0) return numeric;
  }
  return null;
};

module.exports = {
  getOlistConfig,
  getWebhookUrls,
  isEnabled,
  ensureSchema,
  logSync,
  pushOrderToOlist,
  scheduleOrderPush,
  pullProductsFromOlist,
  reconcileColorMappingsFromOlist,
  testOlistConnection,
  syncProductFromOlist,
  syncOrderFromOlist,
  syncInvoiceFromOlist,
  isWebhookRequestAllowed,
  extractRemoteId
};
