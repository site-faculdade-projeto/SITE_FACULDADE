const db = require('../database');
const { sendRestockAlertEmail } = require('../emailService');

let stockAlertsReadyPromise = null;

const buildCreateStockAlertsTableSql = ({ includeForeignKeys = true } = {}) => `
  CREATE TABLE IF NOT EXISTS stock_alert_subscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    product_color_option_id INT NULL,
    color_signature VARCHAR(160) NOT NULL DEFAULT '',
    product_name_snapshot VARCHAR(255) NOT NULL,
    color_name_snapshot VARCHAR(120) NULL,
    color_sku_snapshot VARCHAR(80) NULL,
    product_image_snapshot VARCHAR(255) NULL,
    product_price_snapshot DECIMAL(10, 2) NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    status ENUM('PENDING', 'NOTIFIED', 'CANCELED') NOT NULL DEFAULT 'PENDING',
    notification_attempts INT NOT NULL DEFAULT 0,
    source_ip VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    notified_at TIMESTAMP NULL,
    last_error TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_stock_alert_pending (email, product_id, color_signature, status),
    KEY idx_stock_alert_product_status (product_id, status),
    KEY idx_stock_alert_status_created (status, created_at)
    ${includeForeignKeys ? `,
    CONSTRAINT fk_stock_alert_product
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_alert_color_option
      FOREIGN KEY (product_color_option_id) REFERENCES product_color_options(id) ON DELETE SET NULL` : ''}
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

const escapeHtml = (value) => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

const normalizePhone = (value) => String(value || '').replace(/\D/g, '').slice(0, 15);

const normalizeSignatureToken = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toUpperCase()
  .replace(/[^A-Z0-9]+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');

const buildColorSignature = ({ sku, name } = {}) => {
  const skuToken = normalizeSignatureToken(sku);
  if (skuToken) return skuToken;
  return normalizeSignatureToken(name);
};

const formatPrice = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric;
};

const toPublicImageUrl = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const baseUrl = String(process.env.FRONTEND_URL || 'http://localhost:3000').trim().replace(/\/+$/g, '');
  if (!baseUrl) return raw;
  return raw.startsWith('/') ? `${baseUrl}${raw}` : `${baseUrl}/${raw}`;
};

const buildProductUrl = (productId) => {
  const baseUrl = String(process.env.FRONTEND_URL || 'http://localhost:3000').trim().replace(/\/+$/g, '');
  return `${baseUrl}/produto/${productId}`;
};

const ensureStockAlertsTable = async () => {
  if (stockAlertsReadyPromise) return stockAlertsReadyPromise;

  stockAlertsReadyPromise = (async () => {
    try {
      await db.query(buildCreateStockAlertsTableSql({ includeForeignKeys: true }));
    } catch (error) {
      const message = String(error?.message || '');
      if (error?.code !== 'ER_TABLEACCESS_DENIED_ERROR' || !message.includes('REFERENCES')) {
        throw error;
      }
      await db.query(buildCreateStockAlertsTableSql({ includeForeignKeys: false }));
    }
  })().catch((error) => {
    stockAlertsReadyPromise = null;
    throw error;
  });

  return stockAlertsReadyPromise;
};

const fetchProductAvailability = async (productId) => {
  const [[product]] = await db.query(
    `SELECT id, name, price, promotional_price, stock, is_active
     FROM products
     WHERE id = ?
     LIMIT 1`,
    [productId]
  );

  if (!product) {
    return null;
  }

  const [images] = await db.query(
    `SELECT image_path, is_main, id
     FROM product_images
     WHERE product_id = ?
     ORDER BY is_main DESC, id ASC`,
    [productId]
  );

  const [colors] = await db.query(
    `SELECT id, product_id, name, sku, stock, is_active, image_path, thumb_path, price, promotional_price
     FROM product_color_options
     WHERE product_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [productId]
  );

  return {
    product,
    colors,
    mainImage: images[0]?.image_path || ''
  };
};

const resolveSubscriptionAvailability = (subscription, availability) => {
  if (!availability?.product) return null;

  const productIsActive = Boolean(Number(availability.product.is_active ?? 1));
  if (!productIsActive) return null;

  const activeColors = availability.colors.filter((color) => Boolean(Number(color.is_active ?? 1)));
  if (activeColors.length === 0 || !subscription.color_signature) {
    const productStock = Number(availability.product.stock || 0);
    if (productStock <= 0) return null;

    return {
      type: 'product',
      availableStock: productStock,
      product: availability.product,
      imagePath: availability.mainImage || subscription.product_image_snapshot || ''
    };
  }

  const matchedColor = activeColors.find((color) => Number(subscription.product_color_option_id) > 0 && Number(color.id) === Number(subscription.product_color_option_id))
    || activeColors.find((color) => {
      const colorSku = String(color.sku || '').trim().toLowerCase();
      const subscriptionSku = String(subscription.color_sku_snapshot || '').trim().toLowerCase();
      return colorSku && subscriptionSku && colorSku === subscriptionSku;
    })
    || activeColors.find((color) => buildColorSignature(color) === subscription.color_signature);

  if (!matchedColor) return null;

  const colorStock = Number(matchedColor.stock || 0);
  if (colorStock <= 0) return null;

  return {
    type: 'color',
    availableStock: colorStock,
    product: availability.product,
    color: matchedColor,
    imagePath: matchedColor.image_path || matchedColor.thumb_path || availability.mainImage || subscription.product_image_snapshot || ''
  };
};

const buildSubscriptionPayload = (subscription, availabilityContext) => {
  const product = availabilityContext.product;
  const color = availabilityContext.color || null;
  const price = color
    ? formatPrice(color.promotional_price || color.price || product.promotional_price || product.price)
    : formatPrice(product.promotional_price || product.price || subscription.product_price_snapshot);

  return {
    productName: product.name || subscription.product_name_snapshot,
    colorName: color?.name || subscription.color_name_snapshot || '',
    imageUrl: toPublicImageUrl(availabilityContext.imagePath || subscription.product_image_snapshot),
    productUrl: buildProductUrl(product.id),
    price
  };
};

const sendNotificationForSubscription = async (subscriptionId, options = {}) => {
  await ensureStockAlertsTable();

  const [[subscription]] = await db.query(
    'SELECT * FROM stock_alert_subscriptions WHERE id = ? LIMIT 1',
    [subscriptionId]
  );

  if (!subscription) {
    throw new Error('Inscrição não encontrada.');
  }

  if (!options.force && subscription.status === 'CANCELED') {
    throw new Error('Esta inscrição foi cancelada.');
  }

  const availability = await fetchProductAvailability(subscription.product_id);
  const context = resolveSubscriptionAvailability(subscription, availability);

  if (!context) {
    throw new Error('O produto ainda não voltou a ter estoque para esta inscrição.');
  }

  const payload = buildSubscriptionPayload(subscription, context);

  try {
    await sendRestockAlertEmail(subscription.email, payload);
    await db.query(
      `UPDATE stock_alert_subscriptions
       SET status = 'NOTIFIED',
           notification_attempts = notification_attempts + 1,
           notified_at = NOW(),
           last_error = NULL
       WHERE id = ?`,
      [subscription.id]
    );

    return {
      success: true,
      subscriptionId: subscription.id,
      email: subscription.email,
      payload
    };
  } catch (error) {
    await db.query(
      `UPDATE stock_alert_subscriptions
       SET notification_attempts = notification_attempts + 1,
           last_error = ?
       WHERE id = ?`,
      [String(error.message || 'Falha ao enviar notificação.'), subscription.id]
    );
    throw error;
  }
};

const processPendingStockAlertsForProduct = async (productId) => {
  await ensureStockAlertsTable();

  const [subscriptions] = await db.query(
    `SELECT id
     FROM stock_alert_subscriptions
     WHERE product_id = ? AND status = 'PENDING'
     ORDER BY created_at ASC`,
    [productId]
  );

  const results = {
    total: subscriptions.length,
    sent: 0,
    failed: 0
  };

  for (const subscription of subscriptions) {
    try {
      await sendNotificationForSubscription(subscription.id);
      results.sent += 1;
    } catch (error) {
      results.failed += 1;
      console.error('Erro ao processar aviso de reposição:', error);
    }
  }

  return results;
};

const processPendingStockAlertsForItems = async (items = []) => {
  const productIds = [...new Set(
    (Array.isArray(items) ? items : [])
      .map((item) => Number(item.product_id || item.id))
      .filter((value) => Number.isInteger(value) && value > 0)
  )];

  const results = [];
  for (const productId of productIds) {
    results.push(await processPendingStockAlertsForProduct(productId));
  }
  return results;
};

const subscribeToStockAlert = async ({ productId, colorOptionId, colorName, colorSku, email, phone }, meta = {}) => {
  await ensureStockAlertsTable();

  const normalizedProductId = Number(productId);
  if (!Number.isInteger(normalizedProductId) || normalizedProductId <= 0) {
    throw new Error('Produto inválido para inscrição.');
  }

  const normalizedEmail = normalizeEmail(email);
  const normalizedPhone = normalizePhone(phone);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Informe um e-mail válido.');
  }

  if (normalizedPhone.length < 10) {
    throw new Error('Informe um telefone válido com DDD.');
  }

  const availability = await fetchProductAvailability(normalizedProductId);
  if (!availability?.product) {
    throw new Error('Produto não encontrado.');
  }

  const activeColors = availability.colors.filter((color) => Boolean(Number(color.is_active ?? 1)));
  const usesColorInventory = activeColors.length > 0;

  let matchedColor = null;
  let colorSignature = '';
  let colorNameSnapshot = null;
  let colorSkuSnapshot = null;
  let colorOptionSnapshotId = null;
  let imageSnapshot = availability.mainImage || '';
  let priceSnapshot = formatPrice(availability.product.promotional_price || availability.product.price);

  if (usesColorInventory) {
    matchedColor = activeColors.find((color) => Number(color.id) === Number(colorOptionId))
      || activeColors.find((color) => {
        const candidateSku = String(colorSku || '').trim().toLowerCase();
        return candidateSku && candidateSku === String(color.sku || '').trim().toLowerCase();
      })
      || activeColors.find((color) => buildColorSignature({ sku: colorSku, name: colorName }) === buildColorSignature(color));

    if (!matchedColor) {
      throw new Error('Selecione uma opção de cor indisponível para receber o aviso.');
    }

    if (Number(matchedColor.stock || 0) > 0) {
      throw new Error('Esta opção já está disponível para compra.');
    }

    colorSignature = buildColorSignature(matchedColor);
    colorNameSnapshot = matchedColor.name || null;
    colorSkuSnapshot = matchedColor.sku || null;
    colorOptionSnapshotId = matchedColor.id;
    imageSnapshot = matchedColor.image_path || matchedColor.thumb_path || availability.mainImage || '';
    priceSnapshot = formatPrice(matchedColor.promotional_price || matchedColor.price || availability.product.promotional_price || availability.product.price);
  } else {
    if (Number(availability.product.stock || 0) > 0) {
      throw new Error('Este produto já está disponível para compra.');
    }
  }

  await db.query(
    `INSERT INTO stock_alert_subscriptions (
       product_id,
       product_color_option_id,
       color_signature,
       product_name_snapshot,
       color_name_snapshot,
       color_sku_snapshot,
       product_image_snapshot,
       product_price_snapshot,
       email,
       phone,
       status,
       source_ip,
       user_agent
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)
     ON DUPLICATE KEY UPDATE
       product_color_option_id = VALUES(product_color_option_id),
       product_name_snapshot = VALUES(product_name_snapshot),
       color_name_snapshot = VALUES(color_name_snapshot),
       color_sku_snapshot = VALUES(color_sku_snapshot),
       product_image_snapshot = VALUES(product_image_snapshot),
       product_price_snapshot = VALUES(product_price_snapshot),
       phone = VALUES(phone),
       source_ip = VALUES(source_ip),
       user_agent = VALUES(user_agent),
       last_error = NULL,
       updated_at = CURRENT_TIMESTAMP`,
    [
      normalizedProductId,
      colorOptionSnapshotId,
      colorSignature,
      availability.product.name,
      colorNameSnapshot,
      colorSkuSnapshot,
      imageSnapshot || null,
      priceSnapshot,
      normalizedEmail,
      normalizedPhone,
      meta.ipAddress || null,
      String(meta.userAgent || '').slice(0, 255) || null
    ]
  );

  const [[subscription]] = await db.query(
    `SELECT id, status, created_at, updated_at
     FROM stock_alert_subscriptions
     WHERE email = ? AND product_id = ? AND color_signature = ? AND status = 'PENDING'
     ORDER BY id DESC
     LIMIT 1`,
    [normalizedEmail, normalizedProductId, colorSignature]
  );

  return {
    id: subscription?.id || null,
    email: normalizedEmail,
    phone: normalizedPhone,
    productId: normalizedProductId,
    colorSignature,
    usesColorInventory,
    message: 'Inscrição registrada com sucesso.'
  };
};

const listStockAlertSubscriptions = async ({ status = 'ALL', search = '' } = {}) => {
  await ensureStockAlertsTable();

  const params = [];
  const conditions = [];

  if (status && status !== 'ALL') {
    conditions.push('sas.status = ?');
    params.push(status);
  }

  const trimmedSearch = String(search || '').trim().toLowerCase();
  if (trimmedSearch) {
    conditions.push(`(
      LOWER(sas.email) LIKE ?
      OR LOWER(sas.phone) LIKE ?
      OR LOWER(sas.product_name_snapshot) LIKE ?
      OR LOWER(COALESCE(sas.color_name_snapshot, '')) LIKE ?
    )`);
    const likeTerm = `%${trimmedSearch}%`;
    params.push(likeTerm, likeTerm, likeTerm, likeTerm);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await db.query(
    `SELECT sas.*
     FROM stock_alert_subscriptions sas
     ${whereClause}
     ORDER BY sas.created_at DESC
     LIMIT 500`,
    params
  );

  const productIds = [...new Set(rows.map((row) => Number(row.product_id)).filter((value) => Number.isInteger(value) && value > 0))];
  const productsById = new Map();
  const colorsByProductId = new Map();
  const imageByProductId = new Map();

  if (productIds.length > 0) {
    const [products] = await db.query(
      `SELECT id, name, stock, is_active, price, promotional_price
       FROM products
       WHERE id IN (?)`,
      [productIds]
    );
    products.forEach((product) => {
      productsById.set(Number(product.id), product);
    });

    const [images] = await db.query(
      `SELECT product_id, image_path, is_main, id
       FROM product_images
       WHERE product_id IN (?)
       ORDER BY is_main DESC, id ASC`,
      [productIds]
    );
    images.forEach((image) => {
      const productId = Number(image.product_id);
      if (!imageByProductId.has(productId)) {
        imageByProductId.set(productId, image.image_path || '');
      }
    });

    const [colors] = await db.query(
      `SELECT id, product_id, name, sku, stock, is_active, image_path, thumb_path
       FROM product_color_options
       WHERE product_id IN (?)
       ORDER BY sort_order ASC, id ASC`,
      [productIds]
    );
    colors.forEach((color) => {
      const productId = Number(color.product_id);
      if (!colorsByProductId.has(productId)) {
        colorsByProductId.set(productId, []);
      }
      colorsByProductId.get(productId).push(color);
    });
  }

  return rows.map((row) => {
    const productId = Number(row.product_id);
    const product = productsById.get(productId);
    const availability = product ? {
      product,
      colors: colorsByProductId.get(productId) || [],
      mainImage: imageByProductId.get(productId) || row.product_image_snapshot || ''
    } : null;
    const currentAvailability = availability ? resolveSubscriptionAvailability(row, availability) : null;

    return {
      ...row,
      current_product_name: product?.name || row.product_name_snapshot,
      current_image_path: currentAvailability?.imagePath || imageByProductId.get(productId) || row.product_image_snapshot || '',
      current_is_available: Boolean(currentAvailability),
      current_available_stock: Number(currentAvailability?.availableStock || 0),
      current_color_name: currentAvailability?.color?.name || row.color_name_snapshot || '',
      current_product_active: product ? Boolean(Number(product.is_active ?? 1)) : false
    };
  });
};

const getStockAlertStats = async () => {
  await ensureStockAlertsTable();

  const [rows] = await db.query(
    `SELECT status, COUNT(*) AS total
     FROM stock_alert_subscriptions
     GROUP BY status`
  );

  const stats = {
    total: 0,
    pending: 0,
    notified: 0,
    canceled: 0
  };

  rows.forEach((row) => {
    const total = Number(row.total || 0);
    stats.total += total;
    if (row.status === 'PENDING') stats.pending = total;
    if (row.status === 'NOTIFIED') stats.notified = total;
    if (row.status === 'CANCELED') stats.canceled = total;
  });

  return stats;
};

const updateStockAlertStatus = async (subscriptionId, status) => {
  await ensureStockAlertsTable();
  const allowedStatus = ['PENDING', 'NOTIFIED', 'CANCELED'];
  if (!allowedStatus.includes(status)) {
    throw new Error('Status inválido para inscrição.');
  }

  const [result] = await db.query(
    'UPDATE stock_alert_subscriptions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, subscriptionId]
  );

  if (!result.affectedRows) {
    throw new Error('Inscrição não encontrada.');
  }
};

module.exports = {
  ensureStockAlertsTable,
  subscribeToStockAlert,
  listStockAlertSubscriptions,
  getStockAlertStats,
  updateStockAlertStatus,
  sendNotificationForSubscription,
  processPendingStockAlertsForProduct,
  processPendingStockAlertsForItems,
  buildColorSignature,
  toPublicImageUrl,
  buildProductUrl,
  escapeHtml
};
