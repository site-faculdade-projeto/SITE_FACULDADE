const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyUserJwt } = require('../jwt');
const { scheduleOrderPush } = require('../services/erpIntegrationService');
const { processPendingStockAlertsForItems } = require('../services/stockAlertService');

const getIpAddress = req => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

let auditReady = false;
let orderStockSchemaReady = false;
let paymentStatusSchemaReady = false;
let orderItemsColorSchemaReady = false;
const ensureAuditLogsTable = async () => {
  if (auditReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      admin_id INT NULL,
      action VARCHAR(100) NOT NULL,
      details JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  auditReady = true;
};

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
  orderStockSchemaReady = true;
};

const ensurePaymentStatusSchema = async (connection) => {
  if (paymentStatusSchemaReady) return;
  await connection.query(
    "ALTER TABLE payments MODIFY COLUMN payment_status ENUM('pending','approved','failed','refunded','cancelled','rejected','in_process') DEFAULT 'pending'"
  );
  paymentStatusSchemaReady = true;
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

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ success: false, message: 'Acesso negado.' });

  verifyUserJwt(token, (err, user) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    req.user = user;
    next();
  });
};

// GET My Orders
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [orders] = await db.query(
            `SELECT o.*, 
                    p.transaction_id, p.payment_method, p.payment_status as latest_payment_status,
                    a.street, a.number, a.complement, a.neighborhood, a.city, a.state, a.zip_code
             FROM orders o 
             LEFT JOIN payments p ON p.order_id = o.id 
             LEFT JOIN addresses a ON a.id = o.address_id
             WHERE o.user_id = ? AND o.deleted_at IS NULL
             ORDER BY o.created_at DESC`,
            [req.user.id]
        );

        // Fetch items for each order
        if (orders.length > 0) {
            const orderIds = orders.map(o => o.id);
            const [items] = await db.query(
                `SELECT oi.*, p.name, 
                 (SELECT image_path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_main DESC LIMIT 1) AS image
                 FROM order_items oi 
                 LEFT JOIN products p ON p.id = oi.product_id 
                 WHERE oi.order_id IN (?)`,
                [orderIds]
            );

            // Fetch wallet transactions for these orders
            const [transactions] = await db.query(
                `SELECT * FROM wallet_transactions WHERE order_id IN (?)`,
                [orderIds]
            );

            // Group items by order
            orders.forEach(order => {
                order.items = items.filter(i => i.order_id === order.id);
                // Format images
                order.items.forEach(item => {
                    if (item.image) {
                        item.images = [item.image];
                    } else {
                        item.images = [];
                    }
                });

                // Attach cashback info
                const orderTransactions = transactions.filter(t => t.order_id === order.id);
                const earned = orderTransactions.find(t => t.type === 'CREDIT');
                const used = orderTransactions.find(t => t.type === 'DEBIT');

                order.cashback_earned = earned ? Number(earned.amount) : 0;
                order.cashback_used = used ? Math.abs(Number(used.amount)) : 0;
            });
        }

        res.json({ success: true, orders });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ success: false, message: 'Erro ao buscar pedidos.' });
    }
});

// POST Cancel Order
router.post('/:id/cancel', authenticateToken, async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await ensureOrderStockSchema(connection);
        await ensurePaymentStatusSchema(connection);
        await ensureOrderItemsColorSchema(connection);

        const orderId = req.params.id;
        const userId = req.user.id;
        const { reason_code, reason_text } = req.body;

        if (!reason_code) {
             await connection.rollback();
             return res.status(400).json({ success: false, message: 'Motivo do cancelamento é obrigatório.' });
        }

        // Check if order exists and belongs to user
        const [orders] = await connection.query(
            'SELECT * FROM orders WHERE id = ? AND user_id = ?',
            [orderId, userId]
        );

        if (orders.length === 0) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: 'Pedido não encontrado.' });
        }

        const order = orders[0];

        // Validate Status for Cancellation
        // Allowed: pending, paid, processing, created
        const allowedStatuses = ['pending', 'paid', 'processing', 'created'];
        if (!allowedStatuses.includes(order.status)) {
            await connection.rollback();
            return res.status(400).json({ 
                success: false, 
                message: 'Este pedido não pode ser cancelado pois já foi enviado, entregue ou está em processo de devolução.' 
            });
        }

        // 1. Create Cancellation Request
        await connection.query(
            `INSERT INTO order_cancellations 
            (order_id, requested_by, reason_code, reason_text, status, approved_at) 
            VALUES (?, 'CUSTOMER', ?, ?, 'APPROVED', NOW())`,
            [orderId, reason_code, reason_text || '']
        );

        // 2. Update Order Status
        await connection.query(
            'UPDATE orders SET status = ? WHERE id = ?',
            ['canceled', orderId]
        );

        // 3. Update Payment Status
        await connection.query(
            'UPDATE payments SET payment_status = ? WHERE order_id = ?',
            ['cancelled', orderId]
        );

        // 4. Create Refund Record (if paid)
        if (['paid', 'processing'].includes(order.status)) {
            // Check payment method from payments table or order (if stored there)
            const [payments] = await connection.query('SELECT * FROM payments WHERE order_id = ?', [orderId]);
            // Table uses 'payment_method' based on debug output
            const paymentMethod = payments.length > 0 ? payments[0].payment_method : 'unknown';
            
            await connection.query(
                `INSERT INTO refunds (order_id, amount, method, status) 
                 VALUES (?, ?, ?, 'REQUESTED')`,
                [orderId, order.total_amount, paymentMethod]
            );
        }

        // 5. Stock Reversal
        let restoredItems = [];
        if (Number(order.stock_reserved) === 1) {
            const [items] = await connection.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
            restoredItems = items;
            for (const item of items) {
                if (item.color_option_id) {
                    await connection.query(
                        'UPDATE product_color_options SET stock = stock + ? WHERE id = ?',
                        [item.quantity, item.color_option_id]
                    );
                } else {
                    await connection.query(
                        'UPDATE products SET stock = stock + ? WHERE id = ?',
                        [item.quantity, item.product_id]
                    );
                }
            }
            await connection.query(
                'UPDATE orders SET stock_reserved = 0 WHERE id = ?',
                [orderId]
            );
        }

        // 6. Coupon Reversal
        if (order.coupon_id) {
            // Delete usage record
            await connection.query(
                'DELETE FROM coupon_usages WHERE order_id = ?',
                [orderId]
            );
            // Optionally decrement usage count in coupons table if tracked there (simplified here)
        }

        // 7. Cashback Reversal
        // If we had a ledger, we would debit it here.
        // For now, we assume pending cashback is just not awarded because status is canceled.

        // 8. Log Action
        await connection.query(
            `INSERT INTO order_logs (order_id, action, actor, payload) 
             VALUES (?, 'CANCEL_APPROVED', 'SYSTEM', ?)`,
            [orderId, JSON.stringify({ reason_code, reason_text, triggered_by: 'USER' })]
        );

        await connection.commit();
        if (restoredItems.length > 0) {
            processPendingStockAlertsForItems(restoredItems).catch((stockAlertError) => {
                console.error('Erro ao processar avisos de reposição após cancelamento do pedido:', stockAlertError);
            });
        }
        scheduleOrderPush(orderId, 'customer_cancel');
        await logAudit('ORDER_CANCELED', {
            orderId,
            userId,
            reasonCode: reason_code,
            ipAddress: getIpAddress(req),
            userAgent: (req.headers['user-agent'] || '').slice(0, 255)
        });
        res.json({ success: true, message: 'Pedido cancelado com sucesso.' });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Error canceling order:', error);
        res.status(500).json({ success: false, message: 'Erro ao cancelar pedido.' });
    } finally {
        if (connection) connection.release();
    }
});

module.exports = router;
