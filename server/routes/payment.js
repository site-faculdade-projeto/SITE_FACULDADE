﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿const express = require('express');
const router = express.Router();
const { MercadoPagoConfig, Payment } = require('mercadopago');
const db = require('../database');
const { calculateCashback } = require('../services/cashbackService');
const { scheduleOrderPush } = require('../services/erpIntegrationService');
const { processPendingStockAlertsForItems } = require('../services/stockAlertService');
const { verifyUserJwt } = require('../jwt');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

const getIpAddress = req => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

const getCountryCode = req => {
  const headers = req.headers || {};
  const value = [
    headers['cf-ipcountry'],
    headers['x-vercel-ip-country'],
    headers['x-country'],
    headers['x-geo-country']
  ].find(entry => typeof entry === 'string' && entry.trim());
  return value ? String(value).trim().toUpperCase().slice(0, 2) : '';
};

const normalizeCpf = value => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits || '';
};

const isValidCpf = value => {
  const cpf = String(value || '').replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(cpf[i]) * (10 - i);
  let check = (sum * 10) % 11;
  if (check === 10) check = 0;
  if (check !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(cpf[i]) * (11 - i);
  check = (sum * 10) % 11;
  if (check === 10) check = 0;
  return check === Number(cpf[10]);
};

const isValidCnpj = value => {
  const cnpj = String(value || '').replace(/\D/g, '');
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const calculateCheckDigit = base => {
    const factors = base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const total = base.split('').reduce((acc, digit, index) => acc + Number(digit) * factors[index], 0);
    const remainder = total % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const base = cnpj.slice(0, 12);
  const firstDigit = calculateCheckDigit(base);
  const secondDigit = calculateCheckDigit(`${base}${firstDigit}`);
  return `${firstDigit}${secondDigit}` === cnpj.slice(12);
};

const isValidBrazilianDocument = value => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 11) return isValidCpf(digits);
  if (digits.length === 14) return isValidCnpj(digits);
  return false;
};

const maskCpf = value => {
  if (!value) return '';
  const tail = value.slice(-4);
  const mask = '*'.repeat(Math.max(0, value.length - 4));
  return `${mask}${tail}`;
};

const hashToken = value => {
  if (!value) return null;
  return crypto.createHash('sha256').update(String(value)).digest('hex');
};

let auditReady = false;
const ensureAuditLogsTable = async () => {
  if (auditReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT NULL,
      action VARCHAR(100) NOT NULL,
      details JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  auditReady = true;
};

const logAudit = async (action, details) => {
  try {
    await ensureAuditLogsTable();
    await db.query(
      'INSERT INTO audit_logs (admin_id, action, details) VALUES (?, ?, ?)',
      [null, action, JSON.stringify(details || {})]
    );
  } catch (error) {
    console.error('Erro ao registrar auditoria:', error);
  }
};

let antifraudReady = false;
let antifraudEnabled = true;
const ensureAntifraudTable = async () => {
  if (antifraudReady || !antifraudEnabled) return;
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS antifraud_checks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NULL,
        user_id INT NULL,
        ip_address VARCHAR(45) NULL,
        country_code VARCHAR(2) NULL,
        cpf VARCHAR(14) NULL,
        payment_token_hash CHAR(64) NULL,
        payment_method VARCHAR(50) NULL,
        amount DECIMAL(10, 2) NULL,
        status ENUM('APPROVED', 'BLOCKED') NOT NULL,
        reasons JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    antifraudReady = true;
  } catch (error) {
    antifraudEnabled = false;
    console.error('Antifraude desativado por indisponibilidade da tabela:', error.message);
  }
};

const authenticateCustomer = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Autenticação obrigatória para finalizar compra.' });
  }
  verifyUserJwt(token, async (err, decoded) => {
    if (err || !decoded?.id || decoded?.isAdmin) {
      return res.status(403).json({ success: false, message: 'Token inválido.' });
    }
    try {
      const sessionQuery = decoded.sessionId
        ? ['SELECT id FROM user_sessions WHERE user_id = ? AND session_token = ? LIMIT 1', [decoded.id, decoded.sessionId]]
        : ['SELECT id FROM user_sessions WHERE user_id = ? LIMIT 1', [decoded.id]];
      const [sessions] = await db.query(sessionQuery[0], sessionQuery[1]);
      if (sessions.length === 0) {
        return res.status(403).json({ success: false, message: 'Sessão expirada.' });
      }
      req.user = { id: decoded.id, sessionId: decoded.sessionId || null };
      return next();
    } catch (dbError) {
      return res.status(500).json({ success: false, message: 'Erro ao validar sessão.' });
    }
  });
};

const computeCouponDiscount = async (connection, couponId, subtotalAmount, userId) => {
  if (!couponId) return 0;
  const [coupons] = await connection.query('SELECT * FROM coupons WHERE id = ?', [couponId]);
  if (coupons.length === 0) return 0;
  const coupon = coupons[0];
  const now = new Date();
  if (
    coupon.status !== 'active' ||
    now < new Date(coupon.start_at) ||
    now > new Date(coupon.end_at) ||
    Number(subtotalAmount) < Number(coupon.min_order_value || 0)
  ) {
    return 0;
  }
  if (coupon.usage_limit !== null) {
    const [usages] = await connection.query('SELECT COUNT(*) as count FROM coupon_usages WHERE coupon_id = ?', [coupon.id]);
    if (Number(usages[0]?.count || 0) >= Number(coupon.usage_limit)) return 0;
  }
  if (coupon.usage_per_user !== null && userId) {
    const [userUsages] = await connection.query(
      'SELECT COUNT(*) as count FROM coupon_usages WHERE coupon_id = ? AND user_id = ?',
      [coupon.id, userId]
    );
    if (Number(userUsages[0]?.count || 0) >= Number(coupon.usage_per_user)) return 0;
  }
  let discount = 0;
  if (coupon.type === 'PERCENTUAL') discount = (Number(subtotalAmount) * Number(coupon.value || 0)) / 100;
  else if (coupon.type === 'VALOR_FIXO') discount = Number(coupon.value || 0);
  if (coupon.max_discount !== null && discount > Number(coupon.max_discount)) {
    discount = Number(coupon.max_discount);
  }
  return Math.max(0, Math.min(discount, Number(subtotalAmount)));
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

let orderStockSchemaReady = false;
let paymentStatusSchemaReady = false;
let orderItemsColorSchemaReady = false;
let colorInventorySchemaReady = false;
const ensureOrderStockSchema = async (connection) => {
    if (orderStockSchemaReady) return;
    try {
        await connection.query(
            'ALTER TABLE orders ADD COLUMN stock_reserved TINYINT(1) NOT NULL DEFAULT 0 AFTER status'
        );
    } catch (error) {
        if (!/duplicate column/i.test(String(error.message || ''))) {
            throw error;
        }
    }
    
    // Ensure other order columns needed for payment
    const requiredOrderColumns = [
        ['subtotal_amount', 'DECIMAL(10,2) NULL'],
        ['shipping_method', 'VARCHAR(100) NULL'],
        ['shipping_cost', 'DECIMAL(10,2) NULL'],
        ['discount_amount', 'DECIMAL(10,2) NULL'],
        ['cashback_used', 'DECIMAL(10,2) NULL'],
        ['coupon_id', 'INT NULL']
    ];

    for (const [columnName, definition] of requiredOrderColumns) {
        if (!(await hasColumn(connection, 'orders', columnName))) {
            await connection.query(`ALTER TABLE orders ADD COLUMN ${columnName} ${definition}`);
        }
    }

    orderStockSchemaReady = true;
};

const ensurePaymentStatusSchema = async (connection) => {
    if (paymentStatusSchemaReady) return;
    await connection.query(
        "ALTER TABLE payments MODIFY COLUMN payment_status ENUM('pending','approved','failed','refunded','cancelled','rejected','in_process') DEFAULT 'pending'"
    );
    paymentStatusSchemaReady = true;
};

const ensureOrderItemsColorSchema = async (connection) => {
    if (orderItemsColorSchemaReady) return;

    const requiredColumns = [
        ['color_option_id', 'INT NULL'],
        ['color_name', 'VARCHAR(120) NULL'],
        ['color_hex', 'VARCHAR(20) NULL'],
        ['color_image', 'VARCHAR(255) NULL']
    ];

    for (const [columnName, definition] of requiredColumns) {
        if (!(await hasColumn(connection, 'order_items', columnName))) {
            await connection.query(`ALTER TABLE order_items ADD COLUMN ${columnName} ${definition}`);
        }
    }

    orderItemsColorSchemaReady = true;
};

const ensureColorInventorySchema = async (connection) => {
    if (colorInventorySchemaReady) return;

    const requiredColumns = [
        ['stock', 'INT DEFAULT 0'],
        ['sku', 'VARCHAR(50) NULL']
    ];

    for (const [columnName, definition] of requiredColumns) {
        if (!(await hasColumn(connection, 'product_color_options', columnName))) {
            await connection.query(`ALTER TABLE product_color_options ADD COLUMN ${columnName} ${definition}`);
        }
    }

    colorInventorySchemaReady = true;
};

const aggregateRequestedQuantities = (items) => {
    const totals = new Map();
    for (const item of items) {
        const productId = Number(item.id || item.product_id);
        const colorOptionId = Number(item.selected_color_id || item.color_option_id);
        const quantity = Number(item.quantity);
        if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity <= 0) {
            continue;
        }

        const key = Number.isInteger(colorOptionId) && colorOptionId > 0
            ? `color:${colorOptionId}`
            : `product:${productId}`;
        const previous = totals.get(key);

        totals.set(key, {
            type: Number.isInteger(colorOptionId) && colorOptionId > 0 ? 'color' : 'product',
            productId,
            colorOptionId: Number.isInteger(colorOptionId) && colorOptionId > 0 ? colorOptionId : null,
            quantity: (previous?.quantity || 0) + quantity
        });
    }
    return totals;
};

const reserveOrderStock = async (connection, items) => {
    const totals = aggregateRequestedQuantities(items);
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
                    ? `Estoque insuficiente para a cor ${stockRequest.colorOptionId}.`
                    : `Estoque insuficiente para o produto ${stockRequest.productId}.`
            );
        }
    }
};

const restoreOrderStock = async (connection, items) => {
    const totals = aggregateRequestedQuantities(items);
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

const getMercadoPagoAccessToken = async (connection) => {
    const [rows] = await connection.query('SELECT mp_access_token FROM site_settings LIMIT 1');
    return rows.length > 0 ? rows[0].mp_access_token : null;
};

const resolveMercadoPagoAccessToken = (accessToken) => {
    const resolvedToken = String(accessToken || process.env.MP_ACCESS_TOKEN || '').trim();
    if (resolvedToken) return resolvedToken;
    if (process.env.NODE_ENV === 'production') {
        throw new Error('MP_ACCESS_TOKEN não configurado para produção.');
    }
    return `dev-mp-placeholder-${process.pid}`;
};

const createMercadoPagoPaymentClient = (accessToken) => {
    const client = new MercadoPagoConfig({
        accessToken: resolveMercadoPagoAccessToken(accessToken),
        options: { timeout: 5000 }
    });
    return new Payment(client);
};

const normalizeMercadoPagoResponse = (response) => (response && typeof response === 'object' && response.body ? response.body : response);

const fetchMercadoPagoPayment = async (paymentClient, paymentId) => {
    try {
        return normalizeMercadoPagoResponse(await paymentClient.get({ id: String(paymentId) }));
    } catch (firstError) {
        return normalizeMercadoPagoResponse(await paymentClient.get(String(paymentId)));
    }
};

const getForwardedValue = (value) => String(value || '').split(',')[0].trim();

const resolvePaymentNotificationUrl = (req) => {
    const explicitUrl = process.env.MP_WEBHOOK_URL || process.env.PAYMENT_WEBHOOK_URL;
    if (explicitUrl) return explicitUrl;

    const protocol = getForwardedValue(req.headers['x-forwarded-proto']) || req.protocol || 'https';
    const host = getForwardedValue(req.headers['x-forwarded-host']) || req.headers.host;
    if (!host) return null;
    return `${protocol}://${host}/api/payment/webhook`;
};

const getWebhookPaymentId = (req) => {
    const body = req.body || {};
    const query = req.query || {};

    const bodyPaymentId = body?.data?.id || body?.id;
    if (bodyPaymentId) return String(bodyPaymentId);

    if (query['data.id']) return String(query['data.id']);
    if (query.id) return String(query.id);

    const resource = body?.resource || query.resource;
    if (resource) {
        const match = String(resource).match(/\/payments\/(\d+)/i);
        if (match) return match[1];
    }

    return null;
};

const mapPaymentStatusToOrderStatus = (paymentStatus) => {
    const normalized = String(paymentStatus || '').trim().toLowerCase();
    if (normalized === 'approved') return 'paid';
    if (['rejected', 'cancelled', 'refunded', 'charged_back'].includes(normalized)) return 'canceled';
    return 'pending';
};

const syncOrderPaymentStatus = async (connection, remotePayment, context = {}) => {
    await ensureOrderStockSchema(connection);
    await ensurePaymentStatusSchema(connection);
    await ensureOrderItemsColorSchema(connection);
    await ensureColorInventorySchema(connection);

    const remotePaymentId = String(remotePayment?.id || '').trim();
    if (!remotePaymentId) {
        return { success: false, ignored: true, reason: 'missing_payment_id' };
    }

    const [rows] = await connection.query(
        `SELECT 
            p.id AS payment_row_id,
            p.order_id,
            p.payment_status AS local_payment_status,
            p.transaction_id,
            o.status AS order_status,
            o.stock_reserved
         FROM payments p
         INNER JOIN orders o ON o.id = p.order_id
         WHERE p.transaction_id = ?
         LIMIT 1`,
        [remotePaymentId]
    );

    if (rows.length === 0) {
        return { success: false, ignored: true, reason: 'payment_not_found', paymentId: remotePaymentId };
    }

    const current = rows[0];
    const remoteStatus = String(remotePayment.status || 'pending').trim().toLowerCase();
    const targetOrderStatus = mapPaymentStatusToOrderStatus(remoteStatus);
    const [items] = await connection.query(
        'SELECT product_id AS id, quantity, color_option_id AS selected_color_id FROM order_items WHERE order_id = ?',
        [current.order_id]
    );

    let nextOrderStatus = current.order_status;
    let nextStockReserved = Number(current.stock_reserved) === 1;
    let stockAction = 'none';

    await connection.query(
        `UPDATE payments
         SET payment_status = ?, paid_at = CASE WHEN ? = 'approved' AND paid_at IS NULL THEN NOW() ELSE paid_at END
         WHERE id = ?`,
        [remoteStatus, remoteStatus, current.payment_row_id]
    );

    if (targetOrderStatus === 'paid') {
        if (current.order_status !== 'canceled') {
            nextOrderStatus = 'paid';
            if (!nextStockReserved) {
                await reserveOrderStock(connection, items);
                nextStockReserved = true;
                stockAction = 'reserved';
            }
        }
    } else if (targetOrderStatus === 'canceled') {
        if (['pending', 'paid', 'canceled'].includes(String(current.order_status || '').toLowerCase())) {
            nextOrderStatus = 'canceled';
            if (nextStockReserved) {
                await restoreOrderStock(connection, items);
                nextStockReserved = false;
                stockAction = 'restored';
            }
        }
    } else if (!['paid', 'shipped', 'delivered', 'canceled'].includes(String(current.order_status || '').toLowerCase())) {
        nextOrderStatus = 'pending';
    }

    await connection.query(
        'UPDATE orders SET status = ?, stock_reserved = ? WHERE id = ?',
        [nextOrderStatus, nextStockReserved ? 1 : 0, current.order_id]
    );

    return {
        success: true,
        ignored: false,
        orderId: current.order_id,
        paymentId: remotePaymentId,
        previousOrderStatus: current.order_status,
        nextOrderStatus,
        previousPaymentStatus: current.local_payment_status,
        nextPaymentStatus: remoteStatus,
        stockAction
    };
};

router.post('/webhook', async (req, res) => {
    const paymentId = getWebhookPaymentId(req);
    const eventType = String(req.body?.type || req.query?.type || '').trim().toLowerCase();
    const topic = String(req.body?.topic || req.query?.topic || '').trim().toLowerCase();

    if (!paymentId || (eventType && eventType !== 'payment') || (topic && topic !== 'payment')) {
        return res.status(200).json({ success: true, ignored: true });
    }

    let connection;
    try {
        connection = await db.getConnection();
        const accessToken = await getMercadoPagoAccessToken(connection);
        const paymentClient = createMercadoPagoPaymentClient(accessToken);
        const remotePayment = await fetchMercadoPagoPayment(paymentClient, paymentId);

        await connection.beginTransaction();
        const syncResult = await syncOrderPaymentStatus(connection, remotePayment, { source: 'webhook' });
        await connection.commit();

        if (syncResult?.orderId) {
            if (syncResult.stockAction === 'restored') {
                const [restoredItems] = await db.query(
                    'SELECT product_id AS id, quantity, color_option_id AS selected_color_id FROM order_items WHERE order_id = ?',
                    [syncResult.orderId]
                );
                processPendingStockAlertsForItems(restoredItems).catch((stockAlertError) => {
                    console.error('Erro ao processar avisos de reposição após webhook de pagamento:', stockAlertError);
                });
            }
            scheduleOrderPush(syncResult.orderId, 'payment_webhook');
        }

        await logAudit('MP_WEBHOOK_SYNC', {
            paymentId,
            eventType: eventType || topic || 'payment',
            action: req.body?.action || null,
            orderId: syncResult.orderId || null,
            syncResult
        });

        return res.status(200).json({ success: true, syncResult });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Erro ao processar webhook do Mercado Pago:', error);
        await logAudit('MP_WEBHOOK_SYNC_ERROR', {
            paymentId,
            message: error.message
        });
        return res.status(500).json({ success: false });
    } finally {
        if (connection) connection.release();
    }
});

router.post('/process', authenticateCustomer, async (req, res) => {
    let connection;
    try {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        await ensureOrderStockSchema(connection);
        await ensurePaymentStatusSchema(connection);
        await ensureOrderItemsColorSchema(connection);
        await ensureColorInventorySchema(connection);

        // Obter token do banco de dados ou fallback para .env
        const accessToken = await getMercadoPagoAccessToken(connection);
        const payment = createMercadoPagoPaymentClient(accessToken);

        const { token, description, installments, payment_method_id, issuer_id, payer, items, shipping, coupon_id, cashback_used } = req.body;
        const normalizedUserId = Number(req.user.id);
        if (!Number.isInteger(normalizedUserId) || normalizedUserId <= 0) {
            await connection.rollback();
            return res.status(401).json({ success: false, message: 'Usuário inválido para finalizar compra.' });
        }
        const ipAddress = getIpAddress(req);
        const countryCode = getCountryCode(req);
        const cpf = normalizeCpf(payer?.identification?.number);
        const paymentTokenHash = hashToken(token);
        if (!Array.isArray(items) || items.length === 0) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Carrinho inválido.' });
        }

        const productIds = [...new Set(items.map(item => Number(item.id)).filter(id => Number.isInteger(id) && id > 0))];
        if (productIds.length === 0) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Itens inválidos.' });
        }
        
        // Aplica o bloqueio pessimista (FOR UPDATE) na tabela de produtos
        const [products] = await connection.query(
            'SELECT id, price, promotional_price, stock, is_active, name FROM products WHERE id IN (?) FOR UPDATE',
            [productIds]
        );
        const productMap = new Map(products.map(product => [Number(product.id), product]));
        const requestedColorIds = [...new Set(
            items
                .map(item => Number(item.selected_color_id))
                .filter(id => Number.isInteger(id) && id > 0)
        )];
        
        // Aplica o bloqueio pessimista (FOR UPDATE) nas variações de cor
        const [productColors] = requestedColorIds.length > 0
            ? await connection.query(
                `SELECT id, product_id, name, color_hex, price, promotional_price, stock, is_active, image_path, linked_image_path, thumb_path
                 FROM product_color_options
                 WHERE id IN (?) FOR UPDATE`,
                [requestedColorIds]
            )
            : [[]];
        const colorMap = new Map(productColors.map(color => [Number(color.id), color]));
        const normalizedItems = [];
        let serverSubtotal = 0;

        for (const rawItem of items) {
            const productId = Number(rawItem.id);
            const quantity = Number(rawItem.quantity);
            const selectedColorId = Number(rawItem.selected_color_id);
            if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity <= 0) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'Item com quantidade inválida.' });
            }
            const product = productMap.get(productId);
            if (!product || !product.is_active) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'Produto indisponível no carrinho.' });
            }

            const selectedColor = Number.isInteger(selectedColorId) && selectedColorId > 0
                ? colorMap.get(selectedColorId)
                : null;

            if (selectedColor && (Number(selectedColor.product_id) !== productId || !selectedColor.is_active)) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'A cor selecionada nao esta disponivel para este produto.' });
            }

            const resolvedUnitPrice = selectedColor
                ? (selectedColor.promotional_price ?? selectedColor.price ?? product.promotional_price ?? product.price)
                : (product.promotional_price ?? product.price);
            const unitPrice = Number(resolvedUnitPrice);
            if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'Preço inválido no catálogo.' });
            }
            const lineTotal = unitPrice * quantity;
            serverSubtotal += lineTotal;
            normalizedItems.push({
                id: productId,
                title: product.name,
                quantity,
                unit_price: unitPrice,
                selected_color_id: selectedColor ? selectedColorId : null,
                selected_color_name: selectedColor ? (rawItem.selected_color_name || selectedColor.name || null) : null,
                selected_color_hex: selectedColor?.color_hex || null,
                selected_color_image: selectedColor?.image_path || selectedColor?.linked_image_path || selectedColor?.thumb_path || null
            });
        }

        const requestedQuantities = aggregateRequestedQuantities(normalizedItems);
        for (const stockRequest of requestedQuantities.values()) {
            if (stockRequest.type === 'color') {
                const color = colorMap.get(stockRequest.colorOptionId);
                if (!color || Number(color.stock) < stockRequest.quantity) {
                    await connection.rollback();
                    return res.status(400).json({
                        success: false,
                        message: `Estoque insuficiente para a cor ${color?.name || stockRequest.colorOptionId}.`
                    });
                }
                continue;
            }

            const product = productMap.get(stockRequest.productId);
            if (!product || Number(product.stock) < stockRequest.quantity) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Estoque insuficiente para ${product?.name || `o produto ${stockRequest.productId}`}.`
                });
            }
        }

        let validatedShippingCost = 0;
        let validatedShippingMethod = shipping?.method || 'Padrão';
        
        if (!shipping) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Selecione uma opção de frete válida antes de finalizar o pagamento.' });
        }

        if (shipping.token && shipping.option_id) {
            try {
                const jwt = require('jsonwebtoken');
                if (!process.env.JWT_SECRET) {
                    throw new Error('JWT_SECRET não configurado no servidor.');
                }
                const decoded = jwt.verify(shipping.token, process.env.JWT_SECRET);
                if (decoded && decoded.options) {
                    const selectedOption = decoded.options.find(o => String(o.id) === String(shipping.option_id));
                    if (selectedOption) {
                        validatedShippingCost = Math.max(0, Number(selectedOption.price));
                        validatedShippingMethod = selectedOption.name;
                    } else {
                        throw new Error('Opção de frete não encontrada no token.');
                    }
                } else {
                    throw new Error('Token de frete com formato inválido.');
                }
            } catch (err) {
                console.error('Erro na validação do frete:', err);
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'Frete inválido ou expirado. Por favor, recalcule o frete no checkout.' });
            }
        } else {
            const fallbackShippingCost = Math.max(0, Number(shipping?.cost || 0));
            if (fallbackShippingCost !== 0) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'Selecione uma opção de frete válida antes de finalizar o pagamento.' });
            }
            validatedShippingCost = 0;
            validatedShippingMethod = shipping?.method || 'Padrão';
        }

        const shippingCost = validatedShippingCost;
        if (shipping) {
            shipping.cost = shippingCost;
            shipping.method = validatedShippingMethod;
        }
        const couponDiscount = await computeCouponDiscount(connection, coupon_id, serverSubtotal, normalizedUserId);
        const cashbackRequested = Math.max(0, Number(cashback_used || 0));
        const maxCashbackUsable = Math.max(0, serverSubtotal + shippingCost - couponDiscount);
        const cashbackToUse = Math.min(cashbackRequested, maxCashbackUsable);
        const finalAmount = Number((serverSubtotal + shippingCost - couponDiscount - cashbackToUse).toFixed(2));
        const amountNumber = finalAmount;
        const blockedCountries = String(process.env.ANTIFRAUD_BLOCKED_COUNTRIES || '')
            .split(',')
            .map(value => value.trim().toUpperCase())
            .filter(Boolean);
        const maxOrdersPerHour = Number(process.env.ANTIFRAUD_MAX_ORDERS_PER_HOUR || 3);
        const maxCardsPerIpHour = Number(process.env.ANTIFRAUD_MAX_CARDS_PER_IP_HOUR || 3);
        const patternAmountThreshold = Number(process.env.ANTIFRAUD_PATTERN_AMOUNT_THRESHOLD || 500);
        const patternMultiplier = Number(process.env.ANTIFRAUD_PATTERN_MULTIPLIER || 3);

        console.log('Processing payment:', {
            amount: finalAmount,
            method: payment_method_id,
            email: payer?.email,
            docType: payer?.identification?.type,
            docNumber: payer?.identification?.number,
            userId: normalizedUserId,
            shipping: shipping,
            cashback_used: cashbackToUse
        });

        await ensureAntifraudTable();
        const antifraudReasons = [];
        const antifraudSignals = {};
        let antifraudCheckId = null;

        if (antifraudEnabled) {
            if (!ipAddress) {
                antifraudReasons.push('IP_INVALID');
            }

            if (countryCode && blockedCountries.includes(countryCode)) {
                antifraudReasons.push('COUNTRY_BLOCKED');
            }

            if (maxOrdersPerHour > 0) {
                let hourlyCount = 0;
                if (normalizedUserId) {
                    const [rows] = await connection.query(
                        'SELECT COUNT(*) as count FROM antifraud_checks WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR) AND user_id = ?',
                        [normalizedUserId]
                    );
                    hourlyCount = Number(rows[0]?.count || 0);
                } else if (ipAddress) {
                    const [rows] = await connection.query(
                        'SELECT COUNT(*) as count FROM antifraud_checks WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR) AND ip_address = ?',
                        [ipAddress]
                    );
                    hourlyCount = Number(rows[0]?.count || 0);
                }
                antifraudSignals.hourlyCount = hourlyCount;
                if (hourlyCount >= maxOrdersPerHour) {
                    antifraudReasons.push('HOURLY_LIMIT');
                }
            }

            if (paymentTokenHash && ipAddress && maxCardsPerIpHour > 0) {
                const [rows] = await connection.query(
                    'SELECT COUNT(DISTINCT payment_token_hash) as count FROM antifraud_checks WHERE ip_address = ? AND payment_token_hash IS NOT NULL AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)',
                    [ipAddress]
                );
                const distinctTokens = Number(rows[0]?.count || 0);
                antifraudSignals.distinctTokensLastHour = distinctTokens;
                if (distinctTokens + 1 > maxCardsPerIpHour) {
                    antifraudReasons.push('MULTIPLE_CARDS_SAME_IP');
                }
            }

            if (cpf) {
                const [cpfRows] = await connection.query('SELECT id FROM users WHERE cpf = ? LIMIT 1', [cpf]);
                const cpfUserId = cpfRows.length > 0 ? Number(cpfRows[0].id) : null;
                if (cpfUserId && normalizedUserId && cpfUserId !== normalizedUserId) {
                    antifraudReasons.push('CPF_MISMATCH_USER');
                } else if (cpfUserId && !normalizedUserId) {
                    antifraudReasons.push('CPF_ALREADY_USED');
                }

                const [dupRows] = await connection.query(
                    'SELECT COUNT(*) as count FROM antifraud_checks WHERE cpf = ? AND user_id IS NOT NULL AND user_id != ? AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)',
                    [cpf, normalizedUserId || 0]
                );
                const dupCount = Number(dupRows[0]?.count || 0);
                antifraudSignals.cpfUsageDifferentUser = dupCount;
                if (dupCount > 0) {
                    antifraudReasons.push('CPF_DUPLICATE_RECENT');
                }
            }

            if (amountNumber > 0 && patternMultiplier > 0) {
                let recentAmounts = [];
                if (normalizedUserId) {
                    const [rows] = await connection.query(
                        'SELECT amount FROM antifraud_checks WHERE status = ? AND amount IS NOT NULL AND user_id = ? ORDER BY created_at DESC LIMIT 5',
                        ['APPROVED', normalizedUserId]
                    );
                    recentAmounts = rows.map(row => Number(row.amount || 0)).filter(value => value > 0);
                } else if (ipAddress) {
                    const [rows] = await connection.query(
                        'SELECT amount FROM antifraud_checks WHERE status = ? AND amount IS NOT NULL AND ip_address = ? ORDER BY created_at DESC LIMIT 5',
                        ['APPROVED', ipAddress]
                    );
                    recentAmounts = rows.map(row => Number(row.amount || 0)).filter(value => value > 0);
                }
                if (recentAmounts.length > 0) {
                    const avgAmount = recentAmounts.reduce((sum, value) => sum + value, 0) / recentAmounts.length;
                    antifraudSignals.patternAvgAmount = Number(avgAmount.toFixed(2));
                    if (amountNumber >= patternAmountThreshold && amountNumber > avgAmount * patternMultiplier) {
                        antifraudReasons.push('PURCHASE_PATTERN_DEVIATION');
                    }
                }
            }

            const antifraudAudit = {
                userId: normalizedUserId || null,
                ipAddress: ipAddress || null,
                countryCode: countryCode || null,
                cpf: maskCpf(cpf),
                amount: amountNumber,
                paymentMethod: payment_method_id || null,
                reasons: antifraudReasons,
                signals: antifraudSignals
            };

            await logAudit('ANTIFRAUD_CHECK', antifraudAudit);

            const [antifraudResult] = await connection.query(
                'INSERT INTO antifraud_checks (order_id, user_id, ip_address, country_code, cpf, payment_token_hash, payment_method, amount, status, reasons) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    null,
                    normalizedUserId || null,
                    ipAddress || null,
                    countryCode || null,
                    cpf || null,
                    paymentTokenHash || null,
                    payment_method_id || null,
                    amountNumber || null,
                    antifraudReasons.length > 0 ? 'BLOCKED' : 'APPROVED',
                    JSON.stringify(antifraudReasons)
                ]
            );
            antifraudCheckId = antifraudResult.insertId;

            if (antifraudReasons.length > 0) {
                await logAudit('ANTIFRAUD_BLOCKED', { ...antifraudAudit, antifraudCheckId });
                await connection.rollback();
                return res.status(403).json({ success: false, message: 'Compra bloqueada por política antifraude.' });
            }
        }

        // 0. Handle Cashback Usage (Debit)
        if (normalizedUserId && cashbackToUse > 0) {
            // Verify balance
            const [wallet] = await connection.query('SELECT balance_available FROM user_wallets WHERE user_id = ? FOR UPDATE', [normalizedUserId]);
            const balance = wallet.length > 0 ? Number(wallet[0].balance_available) : 0;
            
            if (balance < cashbackToUse) {
                throw new Error('Saldo de cashback insuficiente.');
            }
            
            // Deduct balance
            await connection.query('UPDATE user_wallets SET balance_available = balance_available - ? WHERE user_id = ?', [cashbackToUse, normalizedUserId]);
        }

        // 1. Criar pedido no banco de dados (se houver usuário)
        let orderId = null;
        if (normalizedUserId) {
            // Get user's default address for the order
            const [addresses] = await connection.query(
                'SELECT id FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1',
                [normalizedUserId]
            );
            const addressId = addresses.length > 0 ? addresses[0].id : null;

            const [orderResult] = await connection.query(
                `INSERT INTO orders (
                    user_id, address_id, total_amount, subtotal_amount, 
                    shipping_method, shipping_cost, discount_amount, 
                    status, created_at, cashback_used, coupon_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)`,
                [
                    normalizedUserId, addressId, finalAmount, serverSubtotal,
                    shipping?.method || 'Padrão', shippingCost, couponDiscount,
                    'pending', cashbackToUse, coupon_id || null
                ]
            );
            orderId = orderResult.insertId;
            if (antifraudCheckId) {
                await connection.query('UPDATE antifraud_checks SET order_id = ? WHERE id = ?', [orderId, antifraudCheckId]);
            }

            // Inserir itens do pedido
            if (normalizedItems.length > 0) {
                const itemValues = normalizedItems.map(item => [
                    orderId, 
                    item.id, 
                    item.quantity, 
                    item.unit_price,
                    item.selected_color_id || null,
                    item.selected_color_name || null,
                    item.selected_color_hex || null,
                    item.selected_color_image || null
                ]);
                
                await connection.query(
                    'INSERT INTO order_items (order_id, product_id, quantity, price_snapshot, color_option_id, color_name, color_hex, color_image) VALUES ?',
                    [itemValues]
                );

                await reserveOrderStock(connection, normalizedItems);
                await connection.query(
                    'UPDATE orders SET stock_reserved = 1 WHERE id = ?',
                    [orderId]
                );

                // --- SEND ORDER NOTIFICATION EMAIL ---
                try {
                    const [settingsRows] = await connection.query(
                        'SELECT orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email FROM site_settings LIMIT 1'
                    );

                    if (settingsRows.length > 0) {
                        const settings = settingsRows[0];
                        if (settings.orders_notification_email && settings.orders_smtp_host) {
                            const transporter = nodemailer.createTransport({
                                host: settings.orders_smtp_host,
                                port: settings.orders_smtp_port,
                                secure: settings.orders_smtp_port == 465, // true for 465, false for other ports
                                auth: {
                                    user: settings.orders_smtp_user,
                                    pass: settings.orders_smtp_pass
                                },
                                tls: { rejectUnauthorized: false }
                            });

                            const itemsHtml = normalizedItems.map(item => {
                                const colorText = item.selected_color_name ? ` (Cor: ${item.selected_color_name})` : '';
                                return `<li>${item.title || 'Produto'}${colorText} (x${item.quantity}) - R$ ${Number(item.unit_price).toFixed(2)}</li>`;
                            }).join('');

                            await transporter.sendMail({
                                from: settings.orders_email_from || settings.orders_smtp_user,
                                to: settings.orders_notification_email,
                                subject: `Novo Pedido #${orderId} - Artesão Conectado`,
                                html: `
                                    <div style="font-family: Arial, sans-serif; color: #333;">
                                        <h2 style="color: #6b21a8;">Novo Pedido Recebido!</h2>
                                        <p>Um novo pedido foi gerado na plataforma.</p>
                                        <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;">
                                            <p><strong>Pedido ID:</strong> #${orderId}</p>
                                            <p><strong>Cliente:</strong> ${payer?.email}</p>
                                            <p><strong>Valor Total:</strong> R$ ${Number(finalAmount).toFixed(2)}</p>
                                        </div>
                                        <h3>Itens do Pedido:</h3>
                                        <ul>${itemsHtml}</ul>
                                        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                                        <p style="font-size: 12px; color: #666;">Este é um e-mail automático gerado pelo sistema.</p>
                                    </div>
                                `
                            });
                            console.log(`Notification email sent for order #${orderId}`);
                        }
                    }
                } catch (emailErr) {
                    console.error('Failed to send order notification email:', emailErr);
                    // Non-blocking error
                }
                // -------------------------------------
            }
        }

        const sanitizedPayer = {
            email: payer?.email || '',
            first_name: payer?.first_name || (normalizedUserId ? 'Cliente' : ''),
            last_name: payer?.last_name || ''
        };
        if (payer?.identification?.number) {
            sanitizedPayer.identification = {
                type: payer.identification.type || 'CPF',
                number: String(payer.identification.number).replace(/\D/g, '')
            };
        }
        if (payer?.address) {
            sanitizedPayer.address = payer.address;
        }
        if (payer?.phone) {
            sanitizedPayer.phone = payer.phone;
        }
        if (payer?.entity_type) {
            sanitizedPayer.entity_type = payer.entity_type;
        }

        const paymentBody = {
            transaction_amount: Number(finalAmount),
            description: description || 'Compra na Artesão Conectado',
            payment_method_id: payment_method_id,
            payer: sanitizedPayer
        };
        const notificationUrl = resolvePaymentNotificationUrl(req);
        if (notificationUrl) {
            paymentBody.notification_url = notificationUrl;
        }
        if (orderId) {
            paymentBody.external_reference = String(orderId);
        }

        if (payment_method_id === 'pix') {
            const documentNumber = sanitizedPayer?.identification?.number || '';
            if (!documentNumber || !isValidBrazilianDocument(documentNumber)) {
                await connection.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Informe um CPF ou CNPJ válido para pagar com Pix.'
                });
            }
            paymentBody.payer.identification = {
                type: documentNumber.length === 14 ? 'CNPJ' : 'CPF',
                number: documentNumber
            };
        }

        const installmentsNumber = Number(installments);
        if (payment_method_id !== 'pix') {
            if (token) {
                paymentBody.token = token;
            }
            if (Number.isFinite(installmentsNumber) && installmentsNumber > 0) {
                paymentBody.installments = installmentsNumber;
            }
            if (issuer_id) {
                paymentBody.issuer_id = issuer_id;
            }
        }

        // Define expiração para PIX (30 minutos)
        if (payment_method_id === 'pix') {
            const expirationDate = new Date();
            expirationDate.setMinutes(expirationDate.getMinutes() + 30);
            paymentBody.date_of_expiration = expirationDate.toISOString();
        }

        if (Array.isArray(items) && items.length > 0) {
            paymentBody.additional_info = {
                items: normalizedItems.map(item => ({
                    id: String(item.id || ''),
                    title: String(item.title || 'Produto'),
                    quantity: Number(item.quantity) || 1,
                    unit_price: Number(item.unit_price) || 0
                }))
            };
        }

        const paymentData = {
            body: paymentBody
        };

        const result = await payment.create(paymentData);

        // 2. Registrar pagamento e atualizar pedido
        let restoredItems = [];
        if (orderId && result.id) {
            await connection.query(
                'INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, created_at) VALUES (?, ?, ?, ?, NOW())',
                [orderId, payment_method_id, result.status, result.id]
            );

            let newStatus = 'pending';
            if (result.status === 'approved') newStatus = 'paid';
            else if (result.status === 'rejected' || result.status === 'cancelled') newStatus = 'canceled';
            else if (result.status === 'in_process') newStatus = 'pending';

            if (newStatus === 'canceled') {
                await restoreOrderStock(connection, normalizedItems);
                restoredItems = normalizedItems;
                await connection.query(
                    'UPDATE orders SET stock_reserved = 0 WHERE id = ?',
                    [orderId]
                );
            }

            await connection.query(
                'UPDATE orders SET status = ? WHERE id = ?',
                [newStatus, orderId]
            );

            // 3. Record Cashback Usage Transaction
            if (normalizedUserId && cashbackToUse > 0) {
                 await connection.query(
                    `INSERT INTO wallet_transactions (user_id, order_id, type, origin, amount, status, created_at) 
                     VALUES (?, ?, 'DEBIT', 'CASHBACK', ?, 'USED', NOW())`,
                    [normalizedUserId, orderId, -Math.abs(cashbackToUse)]
                );
            }
            
            // 4. Calculate and Record Cashback Earning (Pending)
            const { amount: earnedAmount } = await calculateCashback(serverSubtotal, normalizedItems);
            
            if (earnedAmount > 0 && normalizedUserId) {
                 await connection.query(
                    `INSERT INTO wallet_transactions (user_id, order_id, type, origin, amount, status, expires_at, created_at) 
                     VALUES (?, ?, 'CREDIT', 'CASHBACK', ?, 'PENDING', DATE_ADD(NOW(), INTERVAL 30 DAY), NOW())`,
                    [normalizedUserId, orderId, earnedAmount]
                );
                
                await connection.query('UPDATE user_wallets SET balance_pending = balance_pending + ? WHERE user_id = ?', [earnedAmount, normalizedUserId]);
            }
        }

        await connection.commit();

        if (restoredItems.length > 0) {
            processPendingStockAlertsForItems(restoredItems).catch((stockAlertError) => {
                console.error('Erro ao processar avisos de reposição após cancelamento no checkout:', stockAlertError);
            });
        }

        if (orderId) {
            scheduleOrderPush(orderId, 'checkout');
        }

        if (orderId) {
            await logAudit('ORDER_CREATED', {
                orderId,
                userId: normalizedUserId,
                amount: finalAmount,
                paymentMethod: payment_method_id,
                ipAddress: getIpAddress(req),
                userAgent: (req.headers['user-agent'] || '').slice(0, 255)
            });
            if (result?.status) {
                await logAudit('ORDER_PAYMENT_STATUS', {
                    orderId,
                    userId: normalizedUserId,
                    status: result.status,
                    transactionId: result.id,
                    ipAddress: getIpAddress(req),
                    userAgent: (req.headers['user-agent'] || '').slice(0, 255)
                });
            }
        }
        res.status(200).json({ ...result, orderId });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error processing payment:', error);
        const mercadopagoError = Array.isArray(error?.cause) ? error.cause[0] : error?.cause;
        const detailedMessage = mercadopagoError?.description || mercadopagoError?.message || error.message;
        res.status(500).json({
            success: false,
            message: detailedMessage || 'Erro ao processar pagamento',
            error: error.message,
            status_detail: mercadopagoError?.code || null
        });
    } finally {
        if (connection) connection.release();
    }
});

router.__private__ = {
    resolveMercadoPagoAccessToken
};

module.exports = router;
