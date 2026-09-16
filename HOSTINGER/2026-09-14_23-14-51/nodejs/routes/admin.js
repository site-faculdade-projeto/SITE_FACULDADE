const express = require('express');
const router = express.Router();
const db = require('../database');
const bcrypt = require('bcrypt');
const { verifyAdminJwt } = require('../jwt');
const {
  requireAdminScreenPermission,
  requireAdminFunctionPermission
} = require('../middleware/adminAccess');
const {
  registerAdminMutationEvent,
  registerAdminPermissionChangeEvent
} = require('../services/adminSecurityService');
const {
  getAdminAccessMap,
  resolveAdminAccess,
  upsertAdminAccess,
  deleteAdminAccess
} = require('../services/adminPermissionsService');

const sanitizeText = value => {
  if (value === undefined || value === null) return value;
  return String(value).replace(/[&<>"'`]/g, character => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#x27;';
      case '`':
        return '&#x60;';
      default:
        return character;
    }
  });
};

const getIpAddress = req => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    
    // Check if it's an admin token (either isAdmin flag or from admin_users table)
    // Some legacy tokens might not have isAdmin, but have adminId
    if (!decoded.isAdmin && !decoded.adminId) {
        return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }
    
    try {
      // If we have an ID, verify if it exists in admin_users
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

      const [admins] = await db.query('SELECT id, role FROM admin_users WHERE id = ? AND is_active = 1', [adminId]);
      
      if (admins.length === 0) {
        return res.status(403).json({ success: false, message: 'Administrador não encontrado ou inativo.' });
      }
      
      req.adminId = adminId;
      req.adminRole = admins[0].role;
      next();
    } catch (dbError) {
      console.error('Database error in auth middleware:', dbError);
      return res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
    }
  });
};

const ensureContactMessagesTable = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(150) NOT NULL,
        phone VARCHAR(20),
        subject VARCHAR(120) NOT NULL,
        message TEXT NOT NULL,
        status ENUM('NEW', 'OPEN', 'CLOSED') DEFAULT 'NEW',
        ip_address VARCHAR(45),
        user_agent VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (error) {
    const message = error?.message || '';
    if (error?.code !== 'ER_TABLEACCESS_DENIED_ERROR' || !message.includes('REFERENCES')) {
      throw error;
    }
    await db.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(150) NOT NULL,
        phone VARCHAR(20),
        subject VARCHAR(120) NOT NULL,
        message TEXT NOT NULL,
        status ENUM('NEW', 'OPEN', 'CLOSED') DEFAULT 'NEW',
        ip_address VARCHAR(45),
        user_agent VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }
};

let auditReady = false;
const ensureAuditLogsTable = async () => {
  if (auditReady) return;
  try {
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
  } catch (error) {
    const message = error?.message || '';
    if (error?.code !== 'ER_TABLEACCESS_DENIED_ERROR' || !message.includes('REFERENCES')) {
      throw error;
    }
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
  }
};

let adminChatReady = false;
const ensureAdminChatTable = async () => {
  if (adminChatReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_chat_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_admin_id INT NOT NULL,
      recipient_admin_id INT NOT NULL,
      message_text TEXT NOT NULL,
      should_pop_on_recipient TINYINT(1) NOT NULL DEFAULT 1,
      read_at TIMESTAMP NULL DEFAULT NULL,
      sender_deleted_at TIMESTAMP NULL DEFAULT NULL,
      recipient_deleted_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_admin_chat_sender_recipient (sender_admin_id, recipient_admin_id, id),
      INDEX idx_admin_chat_recipient_unread (recipient_admin_id, read_at, id),
      INDEX idx_admin_chat_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  await db.query(`
    ALTER TABLE admin_chat_messages
    ADD COLUMN should_pop_on_recipient TINYINT(1) NOT NULL DEFAULT 1
  `).catch(() => {});
  await db.query(`
    ALTER TABLE admin_chat_messages
    ADD COLUMN sender_deleted_at TIMESTAMP NULL DEFAULT NULL
  `).catch(() => {});
  await db.query(`
    ALTER TABLE admin_chat_messages
    ADD COLUMN recipient_deleted_at TIMESTAMP NULL DEFAULT NULL
  `).catch(() => {});
  adminChatReady = true;
};

let adminChatTypingReady = false;
const ensureAdminChatTypingTable = async () => {
  if (adminChatTypingReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_chat_typing_status (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_admin_id INT NOT NULL,
      recipient_admin_id INT NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_admin_chat_typing_pair (sender_admin_id, recipient_admin_id),
      INDEX idx_admin_chat_typing_recipient (recipient_admin_id, expires_at),
      INDEX idx_admin_chat_typing_sender (sender_admin_id, expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  adminChatTypingReady = true;
};

const logAudit = async (action, details, adminId) => {
  try {
    await ensureAuditLogsTable();
    await db.query(
      'INSERT INTO audit_logs (admin_id, action, details) VALUES (?, ?, ?)',
      [adminId || null, action, JSON.stringify(details || {})]
    );
  } catch (error) {
    console.error('Erro ao registrar auditoria:', error);
  }
};

const isTableMissingError = (error) => {
  const code = String(error?.code || '');
  const message = String(error?.message || '').toLowerCase();
  return code === 'ER_NO_SUCH_TABLE' || message.includes('doesn\'t exist');
};

const parseNumeric = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

router.use(authenticateAdmin);
router.use((req, res, next) => {
  const method = String(req.method || '').toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return next();
  const path = req.path || '';
  if (path.startsWith('/audit-logs')) return next();
  const ipAddress = getIpAddress(req);
  const userAgent = (req.headers['user-agent'] || '').slice(0, 255);

  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    registerAdminMutationEvent({
      adminId: req.adminId,
      adminRole: req.adminRole,
      method,
      path,
      ipAddress,
      userAgent
    });
  });
  return next();
});

router.get('/audit-logs', requireAdminScreenPermission('audit_logs'), async (req, res) => {
  try {
    await ensureAuditLogsTable();
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const action = req.query.action ? String(req.query.action) : null;
    const whereClause = action ? 'WHERE action = ?' : '';
    const params = action ? [action, limit, offset] : [limit, offset];
    const [logs] = await db.query(
      `SELECT id, admin_id, action, details, created_at
       FROM audit_logs
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      params
    );
    res.json({ success: true, logs });
  } catch (error) {
    console.error('Erro ao buscar auditoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar auditoria.' });
  }
});

router.delete('/audit-logs', requireAdminScreenPermission('audit_logs'), async (req, res) => {
  try {
    await ensureAuditLogsTable();
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const sanitized = ids.map(id => Number(id)).filter(id => Number.isInteger(id));
    if (sanitized.length === 0) {
      return res.status(400).json({ success: false, message: 'Ids inválidos.' });
    }
    await db.query('DELETE FROM audit_logs WHERE id IN (?)', [sanitized]);
    res.json({ success: true, deletedIds: sanitized });
  } catch (error) {
    console.error('Erro ao excluir auditoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir auditoria.' });
  }
});

router.delete('/audit-logs/:id', requireAdminScreenPermission('audit_logs'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ success: false, message: 'Id inválido.' });
  }
  try {
    await ensureAuditLogsTable();
    await db.query('DELETE FROM audit_logs WHERE id = ?', [id]);
    res.json({ success: true, deletedId: id });
  } catch (error) {
    console.error('Erro ao excluir auditoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir auditoria.' });
  }
});

router.get('/observability/overview', requireAdminScreenPermission('observability'), async (req, res) => {
  try {
    const [securityCountRows] = await db.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN created_at >= NOW() - INTERVAL 24 HOUR THEN 1 ELSE 0 END) AS recent
       FROM security_logs`
    );
    const [systemCountRows] = await db.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN severity IN ('error', 'critical') AND created_at >= NOW() - INTERVAL 24 HOUR THEN 1 ELSE 0 END) AS criticalRecent
       FROM system_logs`
    );
    const [analyticsCountRows] = await db.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN created_at >= NOW() - INTERVAL 24 HOUR THEN 1 ELSE 0 END) AS recent
       FROM analytics_events`
    );
    const [performanceCountRows] = await db.query(
      `SELECT
         COUNT(*) AS total,
         AVG(duration_ms) AS avgDurationMs,
         SUM(CASE WHEN duration_ms >= 2000 THEN 1 ELSE 0 END) AS slowCount
       FROM performance_metrics
       WHERE created_at >= NOW() - INTERVAL 24 HOUR`
    );
    const [slowRoutesRows] = await db.query(
      `SELECT route, method, ROUND(AVG(duration_ms), 2) AS avgDurationMs, COUNT(*) AS hits
       FROM performance_metrics
       WHERE created_at >= NOW() - INTERVAL 24 HOUR
       GROUP BY route, method
       HAVING AVG(duration_ms) >= 500
       ORDER BY avgDurationMs DESC
       LIMIT 5`
    );
    const [topEventsRows] = await db.query(
      `SELECT event_name, COUNT(*) AS total
       FROM analytics_events
       WHERE created_at >= NOW() - INTERVAL 24 HOUR
       GROUP BY event_name
       ORDER BY total DESC
       LIMIT 8`
    );

    return res.json({
      success: true,
      summary: {
        securityLogsTotal: parseNumeric(securityCountRows[0]?.total),
        securityLogsRecent24h: parseNumeric(securityCountRows[0]?.recent),
        systemLogsTotal: parseNumeric(systemCountRows[0]?.total),
        systemCriticalRecent24h: parseNumeric(systemCountRows[0]?.criticalRecent),
        analyticsEventsTotal: parseNumeric(analyticsCountRows[0]?.total),
        analyticsEventsRecent24h: parseNumeric(analyticsCountRows[0]?.recent),
        performanceMetricsRecent24h: parseNumeric(performanceCountRows[0]?.total),
        performanceAvgDurationMs24h: parseNumeric(performanceCountRows[0]?.avgDurationMs),
        performanceSlowCount24h: parseNumeric(performanceCountRows[0]?.slowCount)
      },
      slowRoutes: slowRoutesRows || [],
      topAnalyticsEvents: topEventsRows || []
    });
  } catch (error) {
    if (isTableMissingError(error)) {
      return res.json({
        success: true,
        summary: {
          securityLogsTotal: 0,
          securityLogsRecent24h: 0,
          systemLogsTotal: 0,
          systemCriticalRecent24h: 0,
          analyticsEventsTotal: 0,
          analyticsEventsRecent24h: 0,
          performanceMetricsRecent24h: 0,
          performanceAvgDurationMs24h: 0,
          performanceSlowCount24h: 0
        },
        slowRoutes: [],
        topAnalyticsEvents: []
      });
    }
    console.error('Erro ao buscar overview de observabilidade:', error);
    return res.status(500).json({ success: false, message: 'Erro ao buscar observabilidade.' });
  }
});

router.get('/analytics/funnel-summary', requireAdminScreenPermission('observability'), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT
         SUM(CASE WHEN event_name = 'page_view' THEN 1 ELSE 0 END) AS pageViews,
         SUM(CASE WHEN event_name = 'product_view' THEN 1 ELSE 0 END) AS productViews,
         SUM(CASE WHEN event_name = 'add_to_cart' THEN 1 ELSE 0 END) AS addToCart,
         SUM(CASE WHEN event_name = 'begin_checkout' THEN 1 ELSE 0 END) AS beginCheckout,
         SUM(CASE WHEN event_name = 'checkout_completed' THEN 1 ELSE 0 END) AS checkoutCompleted
       FROM analytics_events
       WHERE created_at >= NOW() - INTERVAL 24 HOUR`
    );
    const stats = rows[0] || {};
    const pageViews = parseNumeric(stats.pageViews);
    const productViews = parseNumeric(stats.productViews);
    const addToCart = parseNumeric(stats.addToCart);
    const beginCheckout = parseNumeric(stats.beginCheckout);
    const checkoutCompleted = parseNumeric(stats.checkoutCompleted);

    const productViewRate = pageViews > 0 ? Number(((productViews / pageViews) * 100).toFixed(2)) : 0;
    const addToCartRate = productViews > 0 ? Number(((addToCart / productViews) * 100).toFixed(2)) : 0;
    const checkoutStartRate = addToCart > 0 ? Number(((beginCheckout / addToCart) * 100).toFixed(2)) : 0;
    const checkoutSuccessRate = beginCheckout > 0 ? Number(((checkoutCompleted / beginCheckout) * 100).toFixed(2)) : 0;

    return res.json({
      success: true,
      window: '24h',
      funnel: {
        pageViews,
        productViews,
        addToCart,
        beginCheckout,
        checkoutCompleted
      },
      rates: {
        productViewRate,
        addToCartRate,
        checkoutStartRate,
        checkoutSuccessRate
      }
    });
  } catch (error) {
    if (isTableMissingError(error)) {
      return res.json({
        success: true,
        window: '24h',
        funnel: {
          pageViews: 0,
          productViews: 0,
          addToCart: 0,
          beginCheckout: 0,
          checkoutCompleted: 0
        },
        rates: {
          productViewRate: 0,
          addToCartRate: 0,
          checkoutStartRate: 0,
          checkoutSuccessRate: 0
        }
      });
    }
    console.error('Erro ao buscar funil analytics:', error);
    return res.status(500).json({ success: false, message: 'Erro ao buscar funil analytics.' });
  }
});

// ==========================================
// PREFERENCES
// ==========================================

router.get('/preferences', async (req, res) => {
  try {
    const [users] = await db.query('SELECT preferences FROM admin_users WHERE id = ?', [req.adminId]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Administrador não encontrado.' });
    }
    const prefsStr = users[0].preferences;
    let preferences = {};
    if (typeof prefsStr === 'string') {
      try { preferences = JSON.parse(prefsStr); } catch (e) {}
    } else if (prefsStr) {
      preferences = prefsStr;
    }
    res.json({ success: true, preferences });
  } catch (error) {
    console.error('Erro ao buscar preferências:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar preferências.' });
  }
});

router.put('/preferences', async (req, res) => {
  try {
    const { preferences } = req.body;
    if (typeof preferences !== 'object') {
      return res.status(400).json({ success: false, message: 'Preferências inválidas.' });
    }
    
    // Merge existing preferences
    const [users] = await db.query('SELECT preferences FROM admin_users WHERE id = ?', [req.adminId]);
    
    let existing = {};
    if (users.length > 0 && users[0].preferences) {
      const prefsStr = users[0].preferences;
      if (typeof prefsStr === 'string') {
        try { existing = JSON.parse(prefsStr); } catch (e) {}
      } else {
        existing = prefsStr;
      }
    }
    
    const updatedPreferences = { ...existing, ...preferences };

    await db.query('UPDATE admin_users SET preferences = ? WHERE id = ?', [JSON.stringify(updatedPreferences), req.adminId]);
    res.json({ success: true, preferences: updatedPreferences });
  } catch (error) {
    console.error('Erro ao salvar preferências:', error);
    res.status(500).json({ success: false, message: 'Erro ao salvar preferências.' });
  }
});

// ==========================================
// CUSTOMER MANAGEMENT
// ==========================================

// GET All Users (Customers)
router.get('/users', requireAdminFunctionPermission('manage_customers'), async (req, res) => {
  try {
    // Select all users, exclude sensitive data like password_hash
    const [users] = await db.query(
      `SELECT id, first_name, last_name, email, cpf, gender, birth_date, phone, 
       is_verified, created_at
       FROM users 
       ORDER BY created_at DESC`
    );
    
    // Format data for frontend
    const formattedUsers = users.map(user => ({
      id: user.id,
      name: user.first_name,
      surname: user.last_name,
      email: user.email,
      cpf: user.cpf,
      gender: user.gender,
      birthDate: user.birth_date,
      phone: user.phone,
      isVerified: Boolean(user.is_verified),
      createdAt: user.created_at
    }));

    res.json({ success: true, users: formattedUsers });
  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar usuários.' });
  }
});

// GET User Details (including address)
router.get('/users/:id/details', requireAdminFunctionPermission('manage_customers'), async (req, res) => {
  const { id } = req.params;
  try {
    const [users] = await db.query(
      `SELECT id, first_name, last_name, email, cpf, gender, birth_date, phone, 
       is_verified, created_at
       FROM users 
       WHERE id = ?`,
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado.' });
    }

    const user = users[0];

    // Get Address (Priority: Default -> Latest)
    const [addresses] = await db.query(
      `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1`,
      [id]
    );

    const address = addresses.length > 0 ? addresses[0] : null;

    const formattedUser = {
      id: user.id,
      name: user.first_name,
      surname: user.last_name,
      email: user.email,
      cpf: user.cpf,
      gender: user.gender,
      birthDate: user.birth_date,
      phone: user.phone,
      isVerified: Boolean(user.is_verified),
      createdAt: user.created_at,
      address: address ? {
        zipCode: address.zip_code,
        street: address.street,
        number: address.number,
        neighborhood: address.neighborhood,
        city: address.city,
        state: address.state,
        complement: address.complement
      } : null
    };

    res.json({ success: true, user: formattedUser });
  } catch (error) {
    console.error('Erro ao buscar detalhes do usuário:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar detalhes.' });
  }
});

// UPDATE User
router.put('/users/:id', requireAdminFunctionPermission('manage_customers'), async (req, res) => {
  const { id } = req.params;
  const { name, surname, email, phone, gender, birthDate, cpf, address } = req.body;
  const safeName = name ? sanitizeText(name) : name;
  const safeSurname = surname ? sanitizeText(surname) : surname;
  const safePhone = phone ? sanitizeText(phone) : phone;

  try {
    // Check if user exists
    const [existing] = await db.query('SELECT id FROM users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado.' });
    }

    // Update user basic info
    await db.query(
      `UPDATE users SET 
       first_name = ?, last_name = ?, email = ?, phone = ?, gender = ?, birth_date = ?, cpf = ?
       WHERE id = ?`,
      [safeName, safeSurname, email, safePhone, gender, birthDate, cpf, id]
    );

    // Update Address if provided
    if (address) {
      const { zipCode, street, number, neighborhood, city, state, complement } = address;
      const safeStreet = sanitizeText(street);
      const safeNumber = sanitizeText(number);
      const safeNeighborhood = sanitizeText(neighborhood);
      const safeCity = sanitizeText(city);
      const safeState = sanitizeText(state);
      const safeComplement = complement ? sanitizeText(complement) : complement;
      
      // Check for existing address
      const [addresses] = await db.query(
        `SELECT id FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1`,
        [id]
      );

      if (addresses.length > 0) {
        // Update existing
        await db.query(
          `UPDATE addresses SET 
           zip_code = ?, street = ?, number = ?, neighborhood = ?, city = ?, state = ?, complement = ?
           WHERE id = ?`,
          [zipCode, safeStreet, safeNumber, safeNeighborhood, safeCity, safeState, safeComplement, addresses[0].id]
        );
      } else {
        // Create new
        await db.query(
          `INSERT INTO addresses (user_id, zip_code, street, number, neighborhood, city, state, complement, country, is_default)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Brasil', true)`,
          [id, zipCode, safeStreet, safeNumber, safeNeighborhood, safeCity, safeState, safeComplement]
        );
      }
    }

    res.json({ success: true, message: 'Usuário atualizado com sucesso.' });
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar usuário.' });
  }
});

// DELETE User
router.delete('/users/:id', requireAdminFunctionPermission('manage_customers'), async (req, res) => {
  const { id } = req.params;

  try {
    // Check if user exists
    const [existing] = await db.query('SELECT id FROM users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado.' });
    }

    // Delete user (and cascading data if FKs are set up, otherwise might fail)
    // Assuming simple deletion for now. In real app, might want soft delete.
    await db.query('DELETE FROM users WHERE id = ?', [id]);

    res.json({ success: true, message: 'Usuário excluído com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir usuário:', error);
    // Handle FK constraint errors (e.g., user has orders)
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ 
        success: false, 
        message: 'Não é possível excluir este usuário pois ele possui registros vinculados (ex: pedidos).' 
      });
    }
    res.status(500).json({ success: false, message: 'Erro ao excluir usuário.' });
  }
});

// ==========================================
// ADMIN USER MANAGEMENT
// ==========================================

// GET All Admin Users
const requireSuperAdmin = (req, res, next) => {
  if (req.adminRole !== 'superadmin') {
    return res.status(403).json({ success: false, message: 'Acesso restrito a superadministradores.' });
  }
  return next();
};

router.get('/admins', requireAdminFunctionPermission('manage_admin_users'), async (req, res) => {
  try {
    const [admins] = await db.query(
      `SELECT id, name, email, role, is_active, created_at 
       FROM admin_users 
       ORDER BY created_at DESC`
    );
    const accessMap = await getAdminAccessMap(db, admins.map((admin) => admin.id));
    const adminsWithAccess = admins.map((admin) => {
      const resolvedAccess = resolveAdminAccess({
        role: admin.role,
        storedAccess: accessMap.get(admin.id)
      });

      return {
        ...admin,
        permissions: resolvedAccess.permissions,
        permissionsConfigured: resolvedAccess.permissionsConfigured,
        permissionsSource: resolvedAccess.permissionsSource
      };
    });
    
    res.json({
      success: true,
      admins: adminsWithAccess,
      currentAdmin: {
        id: req.adminId,
        role: req.adminRole
      }
    });
  } catch (error) {
    console.error('Erro ao buscar administradores:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar administradores.' });
  }
});

// CREATE Admin User
router.post('/admins', requireSuperAdmin, async (req, res) => {
  const { name, email, password, role, permissions } = req.body;

  // Basic validation
  if (!name || !email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Todos os campos são obrigatórios.' });
  }

  try {
    // Check if email already exists
    const [existing] = await db.query('SELECT id FROM admin_users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email já cadastrado.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const [result] = await db.query(
      `INSERT INTO admin_users (name, email, password_hash, role) 
       VALUES (?, ?, ?, ?)`,
      [name, email, hash, role]
    );
    if (role === 'superadmin') {
      await deleteAdminAccess(db, result.insertId);
    } else {
      await upsertAdminAccess(db, result.insertId, permissions);
    }

    await logAudit('ADMIN_CREATED', {
      targetAdminId: result.insertId,
      email,
      role,
      permissions,
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    }, req.adminId);

    res.status(201).json({ success: true, message: 'Administrador criado com sucesso.' });
  } catch (error) {
    console.error('Erro ao criar administrador:', error);
    res.status(500).json({ success: false, message: 'Erro ao criar administrador.' });
  }
});

// UPDATE Admin User
router.put('/admins/:id', requireSuperAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, email, role, password, isActive, permissions } = req.body;

  try {
    const [existing] = await db.query('SELECT id, password_hash, role, is_active FROM admin_users WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Administrador não encontrado.' });
    }
    const beforeAdmin = existing[0];
    const [emailInUse] = await db.query('SELECT id FROM admin_users WHERE email = ? AND id <> ?', [email, id]);
    if (emailInUse.length > 0) {
      return res.status(409).json({ success: false, message: 'Email já cadastrado.' });
    }

    const passwordHash = password && password.trim() !== ''
      ? await bcrypt.hash(password, await bcrypt.genSalt(10))
      : null;

    await db.query(
      'UPDATE admin_users SET name = ?, email = ?, role = ?, is_active = ?, password_hash = COALESCE(?, password_hash) WHERE id = ?',
      [name, email, role, isActive, passwordHash, id]
    );
    if (role === 'superadmin') {
      await deleteAdminAccess(db, id);
    } else {
      await upsertAdminAccess(db, id, permissions);
    }

    await logAudit('ADMIN_UPDATED', {
      targetAdminId: id,
      email,
      role,
      isActive,
      permissions,
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    }, req.adminId);
    if (passwordHash) {
      await logAudit('ADMIN_PASSWORD_UPDATED', {
        targetAdminId: id,
        ipAddress: getIpAddress(req),
        userAgent: (req.headers['user-agent'] || '').slice(0, 255)
      }, req.adminId);
    }
    const roleChanged = String(beforeAdmin.role || '') !== String(role || '');
    const activeChanged = Number(beforeAdmin.is_active) !== Number(isActive);
    if (roleChanged || activeChanged) {
      await registerAdminPermissionChangeEvent({
        adminId: req.adminId,
        actorRole: req.adminRole,
        targetAdminId: id,
        oldRole: beforeAdmin.role,
        newRole: role,
        oldIsActive: Number(beforeAdmin.is_active),
        newIsActive: Number(isActive),
        ipAddress: getIpAddress(req)
      });
      await logAudit('ADMIN_PERMISSION_CHANGE', {
        targetAdminId: id,
        oldRole: beforeAdmin.role,
        newRole: role,
        oldIsActive: Number(beforeAdmin.is_active),
        newIsActive: Number(isActive),
        ipAddress: getIpAddress(req)
      }, req.adminId);
    }
    res.json({ success: true, message: 'Administrador atualizado com sucesso.' });
  } catch (error) {
    console.error('Erro ao atualizar administrador:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar administrador.' });
  }
});

// DELETE Admin User
router.delete('/admins/:id', requireSuperAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    // Prevent deleting the last superadmin to avoid lockout
    // First, check the role of the user being deleted
    const [target] = await db.query('SELECT role FROM admin_users WHERE id = ?', [id]);
    if (target.length === 0) {
      return res.status(404).json({ success: false, message: 'Administrador não encontrado.' });
    }

    if (target[0].role === 'superadmin') {
      // Check count of superadmins
      const [counts] = await db.query('SELECT COUNT(*) as count FROM admin_users WHERE role = "superadmin"');
      if (counts[0].count <= 1) {
        return res.status(400).json({ success: false, message: 'Não é possível excluir o último superadministrador.' });
      }
    }

    await db.query('DELETE FROM admin_users WHERE id = ?', [id]);
    await deleteAdminAccess(db, id);
    await logAudit('ADMIN_DELETED', {
      targetAdminId: id,
      role: target[0].role,
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    }, req.adminId);
    res.json({ success: true, message: 'Administrador excluído com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir administrador:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir administrador.' });
  }
});

// ==========================================
// ADMIN CHAT
// ==========================================

router.get('/chat/admins', async (req, res) => {
  try {
    const [admins] = await db.query(
      `SELECT
         au.id,
         au.name,
         au.email,
         au.role,
         sp.last_active_at,
         COALESCE(sp.is_online, 0) AS is_online
       FROM admin_users
       au
       LEFT JOIN (
         SELECT
           admin_id,
           MAX(last_active) AS last_active_at,
           MAX(
             CASE
               WHEN revoked_at IS NULL AND expires_at > NOW() AND last_active >= NOW() - INTERVAL 2 MINUTE THEN 1
               ELSE 0
             END
           ) AS is_online
         FROM admin_sessions
         GROUP BY admin_id
       ) sp ON sp.admin_id = au.id
       WHERE au.is_active = 1 AND au.id <> ?
       ORDER BY au.name ASC, au.email ASC`,
      [req.adminId]
    );
    return res.json({
      success: true,
      admins: admins.map((admin) => ({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        isOnline: Boolean(admin.is_online),
        lastActiveAt: admin.last_active_at
      }))
    });
  } catch (error) {
    console.error('Erro ao listar administradores do chat:', error);
    return res.status(500).json({ success: false, message: 'Erro ao listar administradores do chat.' });
  }
});

router.get('/chat/conversations', async (req, res) => {
  try {
    await ensureAdminChatTable();
    const [rows] = await db.query(
      `SELECT
         au.id,
         au.name,
         au.email,
         au.role,
         sp.last_active_at,
         COALESCE(sp.is_online, 0) AS is_online,
         lm.id AS last_message_id,
         lm.sender_admin_id AS last_sender_id,
         lm.recipient_admin_id AS last_recipient_id,
         lm.message_text AS last_message_text,
         lm.should_pop_on_recipient AS last_message_should_pop_on_recipient,
         lm.read_at AS last_message_read_at,
         lm.created_at AS last_message_created_at,
         COALESCE(uc.unread_count, 0) AS unread_count
       FROM admin_users au
       LEFT JOIN (
         SELECT
           latest.other_admin_id,
           m1.id,
           m1.sender_admin_id,
           m1.recipient_admin_id,
           m1.message_text,
           m1.should_pop_on_recipient,
           m1.read_at,
           m1.created_at
         FROM admin_chat_messages m1
         INNER JOIN (
           SELECT
             CASE
               WHEN sender_admin_id = ? THEN recipient_admin_id
               ELSE sender_admin_id
             END AS other_admin_id,
             MAX(id) AS max_id
           FROM admin_chat_messages
            WHERE
              (sender_admin_id = ? AND sender_deleted_at IS NULL)
              OR
              (recipient_admin_id = ? AND recipient_deleted_at IS NULL)
           GROUP BY other_admin_id
         ) latest ON latest.max_id = m1.id
       ) lm ON lm.other_admin_id = au.id
       LEFT JOIN (
         SELECT sender_admin_id AS other_admin_id, COUNT(*) AS unread_count
         FROM admin_chat_messages
          WHERE recipient_admin_id = ? AND read_at IS NULL AND recipient_deleted_at IS NULL
         GROUP BY sender_admin_id
       ) uc ON uc.other_admin_id = au.id
       LEFT JOIN (
         SELECT
           admin_id,
           MAX(last_active) AS last_active_at,
           MAX(
             CASE
               WHEN revoked_at IS NULL AND expires_at > NOW() AND last_active >= NOW() - INTERVAL 2 MINUTE THEN 1
               ELSE 0
             END
           ) AS is_online
         FROM admin_sessions
         GROUP BY admin_id
       ) sp ON sp.admin_id = au.id
       WHERE au.is_active = 1 AND au.id <> ?
       ORDER BY
         CASE WHEN lm.created_at IS NULL THEN 1 ELSE 0 END ASC,
         lm.created_at DESC,
         au.name ASC,
         au.email ASC`,
      [req.adminId, req.adminId, req.adminId, req.adminId, req.adminId]
    );

    return res.json({
      success: true,
      conversations: rows.map((row) => ({
        admin: {
          id: row.id,
          name: row.name,
          email: row.email,
          role: row.role,
          isOnline: Boolean(row.is_online),
          lastActiveAt: row.last_active_at
        },
        lastMessage: row.last_message_id ? {
          id: row.last_message_id,
          senderId: row.last_sender_id,
          recipientId: row.last_recipient_id,
          messageText: row.last_message_text,
          shouldPopOnRecipient: Boolean(row.last_message_should_pop_on_recipient),
          readAt: row.last_message_read_at,
          createdAt: row.last_message_created_at
        } : null,
        unreadCount: Number(row.unread_count || 0)
      }))
    });
  } catch (error) {
    console.error('Erro ao listar conversas do chat:', error);
    return res.status(500).json({ success: false, message: 'Erro ao listar conversas do chat.' });
  }
});

router.get('/chat/messages/:adminId', async (req, res) => {
  const otherAdminId = Number(req.params.adminId);
  const limit = Math.min(Math.max(Number(req.query.limit) || 80, 1), 200);
  if (!Number.isInteger(otherAdminId) || otherAdminId <= 0) {
    return res.status(400).json({ success: false, message: 'Administrador inválido.' });
  }
  if (otherAdminId === Number(req.adminId)) {
    return res.status(400).json({ success: false, message: 'Não é possível abrir uma conversa com o próprio administrador.' });
  }

  try {
    await ensureAdminChatTable();
    const [admins] = await db.query(
      `SELECT
         au.id,
         au.name,
         au.email,
         au.role,
         sp.last_active_at,
         COALESCE(sp.is_online, 0) AS is_online
       FROM admin_users au
       LEFT JOIN (
         SELECT
           admin_id,
           MAX(last_active) AS last_active_at,
           MAX(
             CASE
               WHEN revoked_at IS NULL AND expires_at > NOW() AND last_active >= NOW() - INTERVAL 2 MINUTE THEN 1
               ELSE 0
             END
           ) AS is_online
         FROM admin_sessions
         GROUP BY admin_id
       ) sp ON sp.admin_id = au.id
       WHERE au.id = ? AND au.is_active = 1
       LIMIT 1`,
      [otherAdminId]
    );
    if (admins.length === 0) {
      return res.status(404).json({ success: false, message: 'Administrador de destino não encontrado ou inativo.' });
    }

    await db.query(
      `UPDATE admin_chat_messages
       SET read_at = CURRENT_TIMESTAMP
       WHERE sender_admin_id = ? AND recipient_admin_id = ? AND read_at IS NULL AND recipient_deleted_at IS NULL`,
      [otherAdminId, req.adminId]
    );

    const [messages] = await db.query(
      `SELECT
         id,
         sender_admin_id AS senderId,
         recipient_admin_id AS recipientId,
         message_text AS messageText,
         should_pop_on_recipient AS shouldPopOnRecipient,
         read_at AS readAt,
         created_at AS createdAt
       FROM admin_chat_messages
       WHERE
          (sender_admin_id = ? AND recipient_admin_id = ? AND sender_deleted_at IS NULL)
         OR
          (sender_admin_id = ? AND recipient_admin_id = ? AND recipient_deleted_at IS NULL)
       ORDER BY id DESC
       LIMIT ?`,
      [req.adminId, otherAdminId, otherAdminId, req.adminId, limit]
    );

    return res.json({
      success: true,
      admin: {
        id: admins[0].id,
        name: admins[0].name,
        email: admins[0].email,
        role: admins[0].role,
        isOnline: Boolean(admins[0].is_online),
        lastActiveAt: admins[0].last_active_at
      },
      messages: (messages || []).reverse()
    });
  } catch (error) {
    console.error('Erro ao buscar mensagens do chat:', error);
    return res.status(500).json({ success: false, message: 'Erro ao buscar mensagens do chat.' });
  }
});

router.get('/chat/typing/:adminId', async (req, res) => {
  const otherAdminId = Number(req.params.adminId);
  if (!Number.isInteger(otherAdminId) || otherAdminId <= 0) {
    return res.status(400).json({ success: false, message: 'Administrador inválido.' });
  }
  if (otherAdminId === Number(req.adminId)) {
    return res.status(400).json({ success: false, message: 'Não é possível consultar digitação do próprio administrador.' });
  }

  try {
    await ensureAdminChatTypingTable();
    await db.query(
      'DELETE FROM admin_chat_typing_status WHERE expires_at <= NOW()',
      []
    );

    const [rows] = await db.query(
      `SELECT id
       FROM admin_chat_typing_status
       WHERE sender_admin_id = ? AND recipient_admin_id = ? AND expires_at > NOW()
       LIMIT 1`,
      [otherAdminId, req.adminId]
    );

    return res.json({
      success: true,
      isTyping: rows.length > 0
    });
  } catch (error) {
    console.error('Erro ao consultar status de digitação do chat admin:', error);
    return res.status(500).json({ success: false, message: 'Erro ao consultar o status de digitação.' });
  }
});

router.post('/chat/typing', async (req, res) => {
  const recipientAdminId = Number(req.body?.recipientAdminId);
  const isTyping = Boolean(req.body?.isTyping);

  if (!Number.isInteger(recipientAdminId) || recipientAdminId <= 0) {
    return res.status(400).json({ success: false, message: 'Administrador de destino inválido.' });
  }
  if (recipientAdminId === Number(req.adminId)) {
    return res.status(400).json({ success: false, message: 'Não é possível atualizar digitação para o próprio administrador.' });
  }

  try {
    await ensureAdminChatTypingTable();

    if (isTyping) {
      await db.query(
        `INSERT INTO admin_chat_typing_status (sender_admin_id, recipient_admin_id, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 6 SECOND))
         ON DUPLICATE KEY UPDATE
           expires_at = VALUES(expires_at),
           updated_at = CURRENT_TIMESTAMP`,
        [req.adminId, recipientAdminId]
      );
    } else {
      await db.query(
        `DELETE FROM admin_chat_typing_status
         WHERE sender_admin_id = ? AND recipient_admin_id = ?`,
        [req.adminId, recipientAdminId]
      );
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('Erro ao atualizar status de digitação do chat admin:', error);
    return res.status(500).json({ success: false, message: 'Erro ao atualizar o status de digitação.' });
  }
});

router.delete('/chat/messages/:adminId', async (req, res) => {
  const otherAdminId = Number(req.params.adminId);
  const requestedScope = String(req.query?.scope || req.body?.scope || 'self').trim().toLowerCase();
  const deleteScope = requestedScope === 'both' ? 'both' : 'self';
  if (!Number.isInteger(otherAdminId) || otherAdminId <= 0) {
    return res.status(400).json({ success: false, message: 'Administrador inválido.' });
  }
  if (otherAdminId === Number(req.adminId)) {
    return res.status(400).json({ success: false, message: 'Não é possível excluir a conversa com o próprio administrador.' });
  }
  if (deleteScope === 'both' && req.adminRole !== 'superadmin') {
    return res.status(403).json({ success: false, message: 'Somente o super admin pode excluir a conversa para os dois participantes.' });
  }

  try {
    await ensureAdminChatTable();
    await ensureAdminChatTypingTable();
    const [admins] = await db.query(
      `SELECT id, name, email, role
       FROM admin_users
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [otherAdminId]
    );
    if (admins.length === 0) {
      return res.status(404).json({ success: false, message: 'Administrador de destino não encontrado ou inativo.' });
    }

    if (deleteScope === 'both') {
      await db.query(
        `DELETE FROM admin_chat_typing_status
         WHERE
           (sender_admin_id = ? AND recipient_admin_id = ?)
           OR
           (sender_admin_id = ? AND recipient_admin_id = ?)`,
        [req.adminId, otherAdminId, otherAdminId, req.adminId]
      );
      await db.query(
        `DELETE FROM admin_chat_messages
         WHERE
           (sender_admin_id = ? AND recipient_admin_id = ?)
           OR
           (sender_admin_id = ? AND recipient_admin_id = ?)`,
        [req.adminId, otherAdminId, otherAdminId, req.adminId]
      );
    } else {
      await db.query(
        `DELETE FROM admin_chat_typing_status
         WHERE sender_admin_id = ? AND recipient_admin_id = ?`,
        [req.adminId, otherAdminId]
      );
      await db.query(
        `UPDATE admin_chat_messages
         SET sender_deleted_at = CURRENT_TIMESTAMP
         WHERE sender_admin_id = ? AND recipient_admin_id = ? AND sender_deleted_at IS NULL`,
        [req.adminId, otherAdminId]
      );
      await db.query(
        `UPDATE admin_chat_messages
         SET recipient_deleted_at = CURRENT_TIMESTAMP
         WHERE sender_admin_id = ? AND recipient_admin_id = ? AND recipient_deleted_at IS NULL`,
        [otherAdminId, req.adminId]
      );
    }

    return res.json({
      success: true,
      message: deleteScope === 'both'
        ? 'Conversa excluída para os dois participantes.'
        : 'Conversa excluída somente para você.'
    });
  } catch (error) {
    console.error('Erro ao excluir conversa do chat admin:', error);
    return res.status(500).json({ success: false, message: 'Erro ao excluir a conversa do chat.' });
  }
});

router.post('/chat/messages', async (req, res) => {
  const recipientAdminId = Number(req.body?.recipientAdminId);
  const normalizedMessageText = String(req.body?.messageText || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, 4000);
  const shouldPopOnRecipient = req.body?.shouldPopOnRecipient === false ? 0 : 1;

  if (!Number.isInteger(recipientAdminId) || recipientAdminId <= 0) {
    return res.status(400).json({ success: false, message: 'Administrador de destino inválido.' });
  }
  if (recipientAdminId === Number(req.adminId)) {
    return res.status(400).json({ success: false, message: 'Não é possível enviar mensagem para o próprio administrador.' });
  }
  if (!normalizedMessageText) {
    return res.status(400).json({ success: false, message: 'Digite uma mensagem antes de enviar.' });
  }

  try {
    await ensureAdminChatTable();
    await ensureAdminChatTypingTable();
    const [admins] = await db.query(
      `SELECT id, name, email, role
       FROM admin_users
       WHERE id = ? AND is_active = 1
       LIMIT 1`,
      [recipientAdminId]
    );
    if (admins.length === 0) {
      return res.status(404).json({ success: false, message: 'Administrador de destino não encontrado ou inativo.' });
    }

    const [result] = await db.query(
      `INSERT INTO admin_chat_messages (sender_admin_id, recipient_admin_id, message_text, should_pop_on_recipient)
       VALUES (?, ?, ?, ?)`,
      [req.adminId, recipientAdminId, normalizedMessageText, shouldPopOnRecipient]
    );

    await db.query(
      `DELETE FROM admin_chat_typing_status
       WHERE sender_admin_id = ? AND recipient_admin_id = ?`,
      [req.adminId, recipientAdminId]
    );

    const [messages] = await db.query(
      `SELECT
         id,
         sender_admin_id AS senderId,
         recipient_admin_id AS recipientId,
         message_text AS messageText,
         should_pop_on_recipient AS shouldPopOnRecipient,
         read_at AS readAt,
         created_at AS createdAt
       FROM admin_chat_messages
       WHERE id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      admin: admins[0],
      message: messages[0] || null
    });
  } catch (error) {
    console.error('Erro ao enviar mensagem no chat admin:', error);
    return res.status(500).json({ success: false, message: 'Erro ao enviar mensagem no chat admin.' });
  }
});

const { sendCampaignEmail } = require('../emailService');

// ==========================================
// NEWSLETTER MANAGEMENT
// ==========================================

// GET Newsletter Subscribers
router.get('/newsletter/subscribers', requireAdminScreenPermission('newsletter'), async (req, res) => {
  try {
    const [subscribers] = await db.query(
      `SELECT id, first_name, last_name, email, created_at 
       FROM users 
       WHERE newsletter_optin = 1 
       ORDER BY created_at DESC`
    );
    
    res.json({ success: true, subscribers });
  } catch (error) {
    console.error('Erro ao buscar assinantes:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar assinantes.' });
  }
});

// SEND Newsletter Campaign
router.post('/newsletter/send', requireAdminScreenPermission('newsletter'), async (req, res) => {
  const { subject, content } = req.body;

  if (!subject || !content) {
    return res.status(400).json({ success: false, message: 'Assunto e conteúdo são obrigatórios.' });
  }

  try {
    // 1. Get all subscribers
    const [subscribers] = await db.query(
      `SELECT email FROM users WHERE newsletter_optin = 1`
    );

    if (subscribers.length === 0) {
      return res.status(400).json({ success: false, message: 'Nenhum assinante encontrado para enviar.' });
    }

    // 2. Send emails (simple iteration for now)
    // In production, this should use a queue (e.g., Bull, RabbitMQ) to avoid timeout
    let sentCount = 0;
    let errorCount = 0;

    // Use Promise.allSettled to send in parallel but catch errors individually
    const emailPromises = subscribers.map(sub => 
      sendCampaignEmail(sub.email, subject, content)
        .then(() => ({ status: 'fulfilled' }))
        .catch((err) => ({ status: 'rejected', reason: err }))
    );

    const results = await Promise.allSettled(emailPromises);
    
    results.forEach(result => {
      if (result.status === 'fulfilled' || (result.value && result.value.status === 'fulfilled')) {
        sentCount++;
      } else {
        console.error('Falha no envio:', result.reason);
        errorCount++;
      }
    });

    res.json({ 
      success: true, 
      message: `Campanha processada. Enviados: ${sentCount}, Falhas: ${errorCount}`,
      details: { sent: sentCount, failed: errorCount }
    });

  } catch (error) {
    console.error('Erro ao enviar campanha:', error);
    res.status(500).json({ success: false, message: 'Erro crítico ao enviar campanha.' });
  }
});

// ==========================================
// REVIEW MANAGEMENT (MODERATION)
// ==========================================

// GET All Reviews for Moderation
router.get('/reviews', requireAdminScreenPermission('reviews'), async (req, res) => {
  try {
    const [reviews] = await db.query(
      `SELECT r.*, p.name as product_name, pi.image_path as product_image, u.first_name, u.last_name, u.email
       FROM product_reviews r
       JOIN products p ON r.product_id = p.id
       JOIN users u ON r.user_id = u.id
       LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_main = 1
       ORDER BY 
         CASE WHEN r.status = 'PENDING' THEN 0 ELSE 1 END,
         r.created_at DESC`
    );

    // Fetch media for each review
    for (let review of reviews) {
      const [media] = await db.query(
        `SELECT * FROM review_media WHERE review_id = ?`,
        [review.id]
      );
      review.media = media;
    }

    res.json({ success: true, reviews });
  } catch (error) {
    console.error('Erro ao buscar avaliações para moderação:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar avaliações.' });
  }
});

// PATCH Approve/Reject Review
router.patch('/reviews/:id', requireAdminScreenPermission('reviews'), async (req, res) => {
  const { id } = req.params;
  const { status, moderation_note } = req.body;
  const safeModerationNote = sanitizeText(moderation_note);

  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Get current review data
    const [reviews] = await connection.query(
      `SELECT product_id FROM product_reviews WHERE id = ?`,
      [id]
    );

    if (reviews.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Avaliação não encontrada.' });
    }

    const productId = reviews[0].product_id;

    // 2. Update review status
    await connection.query(
      `UPDATE product_reviews 
       SET status = ?, moderation_note = ?, updated_at = NOW() 
       WHERE id = ?`,
      [status, safeModerationNote || null, id]
    );

    // 3. Log action
    await connection.query(
      `INSERT INTO review_logs (review_id, action, note) VALUES (?, ?, ?)`,
      [id, status, safeModerationNote || `Moderated to ${status}`]
    );

    // 4. Recalculate product rating if approved or if previously approved and now rejected
    const [stats] = await connection.query(
      `SELECT COUNT(*) as count, AVG(rating) as avg 
       FROM product_reviews 
       WHERE product_id = ? AND status = 'APPROVED'`,
      [productId]
    );

    await connection.query(
      `UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?`,
      [stats[0].avg || 0, stats[0].count || 0, productId]
    );

    await connection.commit();
    res.json({ success: true, message: `Avaliação ${status === 'APPROVED' ? 'aprovada' : 'rejeitada'} com sucesso.` });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao moderar avaliação:', error);
    res.status(500).json({ success: false, message: 'Erro ao processar moderação.' });
  } finally {
    connection.release();
  }
});

// DELETE Review
router.delete('/reviews/:id', requireAdminScreenPermission('reviews'), async (req, res) => {
  const { id } = req.params;
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [reviews] = await connection.query(
      `SELECT product_id FROM product_reviews WHERE id = ?`,
      [id]
    );

    if (reviews.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Avaliação não encontrada.' });
    }

    const productId = reviews[0].product_id;

    // Delete related media first
    await connection.query(`DELETE FROM review_media WHERE review_id = ?`, [id]);
    // Delete logs
    await connection.query(`DELETE FROM review_logs WHERE review_id = ?`, [id]);
    // Delete review
    await connection.query(`DELETE FROM product_reviews WHERE id = ?`, [id]);

    // Recalculate product rating
    const [stats] = await connection.query(
      `SELECT COUNT(*) as count, AVG(rating) as avg 
       FROM product_reviews 
       WHERE product_id = ? AND status = 'APPROVED'`,
      [productId]
    );

    await connection.query(
      `UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?`,
      [stats[0].avg || 0, stats[0].count || 0, productId]
    );

    await connection.commit();
    res.json({ success: true, message: 'Avaliação excluída permanentemente.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao excluir avaliação:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir avaliação.' });
  } finally {
    connection.release();
  }
});

// ==========================================
// ORDERS MANAGEMENT
// ==========================================

// GET All Orders
router.get('/orders', requireAdminScreenPermission('orders'), async (req, res) => {
  const { include_deleted } = req.query;
  try {
    const includeDeleted = include_deleted === 'true';
    const query = `SELECT o.*, u.first_name, u.last_name, u.email,
              p.transaction_id, p.payment_method, p.payment_status as latest_payment_status,
              a.street, a.number, a.complement, a.neighborhood, a.city, a.state, a.zip_code
       FROM orders o 
       LEFT JOIN users u ON u.id = o.user_id
       LEFT JOIN payments p ON p.order_id = o.id 
       LEFT JOIN addresses a ON a.id = o.address_id
       WHERE (? = 1 OR o.deleted_at IS NULL)
       ORDER BY o.created_at DESC`;

    const [orders] = await db.query(query, [includeDeleted ? 1 : 0]);

    // Fetch items for each order
    if (orders.length > 0) {
      const orderIds = orders.map(o => o.id);
      const [items] = await db.query(
        `SELECT oi.*, p.name, 
         (SELECT image_path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_main DESC LIMIT 1) as image
         FROM order_items oi 
         LEFT JOIN products p ON p.id = oi.product_id 
         WHERE oi.order_id IN (?)`,
        [orderIds]
      );

      orders.forEach(order => {
        order.items = items.filter(i => i.order_id === order.id);
        order.items.forEach(item => {
          item.images = item.image ? [item.image] : [];
        });
      });
    }

    res.json({ success: true, orders });
  } catch (error) {
    console.error('Erro ao buscar pedidos:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar pedidos.' });
  }
});

// GET Orders Count
router.get('/orders/count', requireAdminScreenPermission('orders'), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COUNT(*) as count FROM orders WHERE deleted_at IS NULL');
    res.json({ success: true, count: rows[0].count });
  } catch (error) {
    console.error('Erro ao buscar contagem de pedidos:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar contagem.' });
  }
});

// GET Single Order Details (with Address Fallback)
router.get('/orders/:id', requireAdminScreenPermission('orders'), async (req, res) => {
  const { id } = req.params;
  try {
    // 1. Get Order basic info
    const [orders] = await db.query(
       `SELECT o.*, u.first_name, u.last_name, u.email, u.phone,
              p.transaction_id, p.payment_method, p.payment_status as latest_payment_status
       FROM orders o 
       LEFT JOIN users u ON u.id = o.user_id
       LEFT JOIN payments p ON p.order_id = o.id 
       WHERE o.id = ?`,
       [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Pedido não encontrado.' });
    }

    const order = orders[0];

    // 2. Resolve Address
    let address = null;
    
    // First try the linked address
    if (order.address_id) {
       const [addr] = await db.query('SELECT * FROM addresses WHERE id = ?', [order.address_id]);
       if (addr.length > 0) address = addr[0];
    }

    // Fallback if no address linked or found
    if (!address && order.user_id) {
       // Try user's default address or most recent one
       const [userAddrs] = await db.query(
         'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1',
         [order.user_id]
       );
       if (userAddrs.length > 0) address = userAddrs[0];
    }

    // 3. Get Items
    const [items] = await db.query(
      `SELECT oi.*, p.name, 
       (SELECT image_path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_main DESC LIMIT 1) as image
       FROM order_items oi 
       LEFT JOIN products p ON p.id = oi.product_id 
       WHERE oi.order_id = ?`,
      [id]
    );
    
    // Attach image array format
    items.forEach(item => {
         item.images = item.image ? [item.image] : [];
    });

    // Construct response with flattened address fields for compatibility
    const fullOrder = {
      ...order,
      items,
      street: address?.street,
      number: address?.number,
      complement: address?.complement,
      neighborhood: address?.neighborhood,
      city: address?.city,
      state: address?.state,
      zip_code: address?.zip_code,
      address_source: address ? (order.address_id ? 'linked' : 'fallback') : 'none'
    };

    res.json({ success: true, order: fullOrder });

  } catch (error) {
     console.error('Erro ao buscar detalhes do pedido:', error);
     res.status(500).json({ success: false, message: 'Erro ao buscar detalhes do pedido.' });
  }
});

// POST Archive/Soft-Delete Order
router.post('/orders/:id/archive', requireAdminScreenPermission('orders'), async (req, res) => {
  const { id } = req.params;
  const { reason_code, reason_text, type } = req.body; // type: 'ARCHIVE' or 'DELETE'

  if (!reason_code) {
    return res.status(400).json({ success: false, message: 'Motivo é obrigatório.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Check if order exists
    const [orders] = await connection.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pedido não encontrado.' });
    }

    if (type === 'DELETE') {
      // Soft delete logic
      await connection.query(
        `UPDATE orders SET 
         deleted_at = NOW(), 
         deleted_by = 'ADMIN', 
         delete_reason_code = ?
         WHERE id = ?`,
        [reason_code, id]
      );
    } else {
      // Archive logic
      await connection.query(
        `UPDATE orders SET 
         is_archived = TRUE, 
         archived_at = NOW()
         WHERE id = ?`,
        [id]
      );
    }

    // Log the deletion/archiving
    await connection.query(
      `INSERT INTO order_deletions (order_id, requested_by, reason_code, reason_text) 
       VALUES (?, 'ADMIN', ?, ?)`,
      [id, reason_code, reason_text || '']
    );

    // Log in order_logs as well if table exists
    await connection.query(
      `INSERT INTO order_logs (order_id, action, actor, payload) 
       VALUES (?, ?, 'ADMIN', ?)`,
      [id, type === 'DELETE' ? 'ORDER_DELETED' : 'ORDER_ARCHIVED', JSON.stringify({ reason_code, reason_text })]
    );

    await connection.commit();
    res.json({ success: true, message: `Pedido ${type === 'DELETE' ? 'excluído' : 'arquivado'} com sucesso.` });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Erro ao processar ação no pedido:', error);
    res.status(500).json({ success: false, message: 'Erro ao processar ação.' });
  } finally {
    if (connection) connection.release();
  }
});



// ==========================================
// REVIEWS MANAGEMENT
// ==========================================



// POST Moderate Review
router.post('/reviews/:id/moderate', requireAdminScreenPermission('reviews'), async (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body; // status: 'APPROVED' or 'REJECTED'
  const safeNotes = sanitizeText(notes);

  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Update status
    const [result] = await connection.query(
      'UPDATE product_reviews SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      throw new Error('Avaliação não encontrada.');
    }

    // 2. Get product_id for rating update
    const [review] = await connection.query('SELECT product_id FROM product_reviews WHERE id = ?', [id]);
    const productId = review[0].product_id;

    // 3. Log action
    await connection.query(
      'INSERT INTO review_logs (review_id, action, actor, notes) VALUES (?, ?, ?, ?)',
      [id, status === 'APPROVED' ? 'APPROVE' : 'REJECT', 'ADMIN', safeNotes || '']
    );

    // 4. Update Product Rating if approved
    // (We update even if rejected/deleted to keep it consistent)
    const [stats] = await connection.query(`
        SELECT 
            COUNT(*) as count,
            AVG(rating) as avg
        FROM product_reviews 
        WHERE product_id = ? AND status = 'APPROVED'
    `, [productId]);

    await connection.query(`
        UPDATE products 
        SET rating_avg = ?, rating_count = ? 
        WHERE id = ?
    `, [stats[0].avg || 0, stats[0].count || 0, productId]);

    await connection.commit();
    res.json({ success: true, message: `Avaliação ${status === 'APPROVED' ? 'aprovada' : 'rejeitada'} com sucesso.` });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Erro ao moderar avaliação:', error);
    res.status(500).json({ success: false, message: error.message || 'Erro ao processar moderação.' });
  } finally {
    if (connection) connection.release();
  }
});

router.get('/qa/questions/count', requireAdminScreenPermission('qa'), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COUNT(*) as count FROM product_questions WHERE status = "PENDING"');
    res.json({ success: true, count: parseInt(rows[0].count, 10) });
  } catch (error) {
    console.error('Erro ao buscar contagem de perguntas:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar contagem.' });
  }
});

router.get('/qa/questions', requireAdminScreenPermission('qa'), async (req, res) => {
  const { status } = req.query;
  try {
    const statusFilter = ['PENDING', 'PUBLISHED', 'REJECTED'].includes(status) ? status : null;
    const query = `
      SELECT 
        q.*,
        p.name AS product_name,
        u.first_name,
        u.last_name,
        a.id AS answer_id,
        a.answer,
        a.created_at AS answer_created_at,
        au.name AS admin_name
      FROM product_questions q
      JOIN products p ON q.product_id = p.id
      LEFT JOIN users u ON q.user_id = u.id
      LEFT JOIN product_answers a ON a.question_id = q.id
      LEFT JOIN admin_users au ON a.answered_by = au.id
      WHERE (? IS NULL OR q.status = ?)
      ORDER BY CASE WHEN q.status = 'PENDING' THEN 0 ELSE 1 END, q.created_at DESC
    `;
    const [rows] = await db.query(query, [statusFilter, statusFilter]);
    res.json({ success: true, questions: rows });
  } catch (error) {
    console.error('Erro ao buscar perguntas:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar perguntas.' });
  }
});

router.post('/qa/questions/:id/answer', requireAdminScreenPermission('qa'), async (req, res) => {
  const { id } = req.params;
  const { answer } = req.body;
  const admin_id = req.adminId;
  
  if (!answer || answer.trim().length < 5) {
    return res.status(400).json({ success: false, message: 'Resposta muito curta ou inválida.' });
  }
  const safeAnswer = sanitizeText(answer).trim();
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [questions] = await connection.query(
      'SELECT * FROM product_questions WHERE id = ?',
      [id]
    );
    if (questions.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pergunta não encontrada.' });
    }
    const [existingAnswers] = await connection.query(
      'SELECT id FROM product_answers WHERE question_id = ?',
      [id]
    );
    let answerId;
    let actionType = 'CREATE';
    if (existingAnswers.length > 0) {
      answerId = existingAnswers[0].id;
      actionType = 'UPDATE';
      await connection.query(
        'UPDATE product_answers SET answer = ?, answered_by = ?, updated_at = NOW() WHERE id = ?',
        [safeAnswer, admin_id, answerId]
      );
    } else {
      const [result] = await connection.query(
        'INSERT INTO product_answers (question_id, answered_by, answer) VALUES (?, ?, ?)',
        [id, admin_id, safeAnswer]
      );
      answerId = result.insertId;
    }
    await connection.query(
      'UPDATE product_questions SET status = \'PUBLISHED\', updated_at = NOW() WHERE id = ?',
      [id]
    );
    await connection.query(
      `INSERT INTO qa_logs (entity, entity_id, actor_type, actor_id, action)
       VALUES ('ANSWER', ?, 'ADMIN', ?, ?)`,
      [answerId, admin_id, actionType]
    );
    await connection.commit();
              res.json({ success: true, message: 'Resposta salva com sucesso.' });
            } catch (error) {
              await connection.rollback();
              console.error('Erro ao salvar resposta:', error);
              console.error('Stack:', error.stack);
              console.error('Params:', { id, answer, admin_id });
              res.status(500).json({ success: false, message: 'Erro ao salvar resposta: ' + error.message });
            } finally {
              connection.release();
            }
});

router.post('/qa/questions/:id/moderate', requireAdminScreenPermission('qa'), async (req, res) => {
  const { id } = req.params;
  const { status, notes } = req.body;
  const admin_id = req.adminId;
  
  if (!['PENDING', 'PUBLISHED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [questions] = await connection.query(
      'SELECT * FROM product_questions WHERE id = ?',
      [id]
    );
    if (questions.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pergunta não encontrada.' });
    }
    await connection.query(
      'UPDATE product_questions SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );
    let action = 'UPDATE';
    if (status === 'PUBLISHED') action = 'PUBLISH';
    else if (status === 'REJECTED') action = 'REJECT';

    await connection.query(
      `INSERT INTO qa_logs (entity, entity_id, actor_type, actor_id, action)
       VALUES ('QUESTION', ?, 'ADMIN', ?, ?)`,
      [id, admin_id, action]
    );
    await connection.commit();
    res.json({ success: true, message: 'Status atualizado com sucesso.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao atualizar status da pergunta:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status.' });
  } finally {
    connection.release();
  }
});

// DELETE Question (Hard delete)
router.delete('/qa/questions/:id', requireAdminScreenPermission('qa'), async (req, res) => {
  const { id } = req.params;
  const admin_id = req.adminId;
  
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Verify existence
    const [questions] = await connection.query(
      'SELECT * FROM product_questions WHERE id = ?',
      [id]
    );
    if (questions.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Pergunta não encontrada.' });
    }

    // 2. Delete answers first (foreign key constraint)
    // Also delete feedbacks linked to answers
    const [answers] = await connection.query('SELECT id FROM product_answers WHERE question_id = ?', [id]);
    if (answers.length > 0) {
      const answerIds = answers.map(a => a.id);
      // Delete feedbacks
      await connection.query('DELETE FROM answer_feedbacks WHERE answer_id IN (?)', [answerIds]);
      // Delete answers
      await connection.query('DELETE FROM product_answers WHERE question_id = ?', [id]);
    }

    // 3. Delete logs related to this question and its answers
    await connection.query('DELETE FROM qa_logs WHERE (entity = "QUESTION" AND entity_id = ?) OR (entity = "ANSWER" AND entity_id IN (SELECT id FROM product_answers WHERE question_id = ?))', [id, id]);

    // 4. Delete the question itself
    await connection.query('DELETE FROM product_questions WHERE id = ?', [id]);

    // 5. Log the deletion action (generic log or skip if logs are deleted above? 
    // Since we are doing a hard delete, we might want to keep a system log, but qa_logs refers to entity_id which is gone.
    // So we just skip logging to qa_logs for the deleted item itself to avoid orphan records, or we log to a general audit table if it existed.)
    
    await connection.commit();
    res.json({ success: true, message: 'Pergunta excluída permanentemente.' });

  } catch (error) {
    await connection.rollback();
    console.error('Erro ao excluir pergunta:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir pergunta.' });
  } finally {
    connection.release();
  }
});

router.get('/contact/messages/count', requireAdminScreenPermission('contact_messages'), async (req, res) => {
  try {
    await ensureContactMessagesTable();
    const [rows] = await db.query('SELECT COUNT(*) as count FROM contact_messages WHERE status = "NEW"');
    // Ensure we return a number, not a string
    res.json({ success: true, count: parseInt(rows[0].count, 10) });
  } catch (error) {
    console.error('Erro ao buscar contagem de mensagens:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar contagem.' });
  }
});

router.get('/contact/messages', requireAdminScreenPermission('contact_messages'), async (req, res) => {
  const { status } = req.query;
  try {
    await ensureContactMessagesTable();
    const statusFilter = ['NEW', 'OPEN', 'CLOSED'].includes(status) ? status : null;
    const query = `SELECT * FROM contact_messages
      WHERE (? IS NULL OR status = ?)
      ORDER BY 
        CASE 
          WHEN status = 'NEW' THEN 0 
          WHEN status = 'OPEN' THEN 1 
          ELSE 2 
        END, created_at DESC`;
    const [rows] = await db.query(query, [statusFilter, statusFilter]);
    res.json({ success: true, messages: rows });
  } catch (error) {
    console.error('Erro ao buscar mensagens:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar mensagens.' });
  }
});

router.put('/contact/messages/:id/status', requireAdminScreenPermission('contact_messages'), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['NEW', 'OPEN', 'CLOSED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }

  try {
    await ensureContactMessagesTable();
    const [result] = await db.query(
      'UPDATE contact_messages SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Mensagem não encontrada.' });
    }
    res.json({ success: true, message: 'Status atualizado com sucesso.' });
  } catch (error) {
    console.error('Erro ao atualizar status da mensagem:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status.' });
  }
});

router.delete('/contact/messages/:id', requireAdminScreenPermission('contact_messages'), async (req, res) => {
  const { id } = req.params;
  try {
    await ensureContactMessagesTable();
    const [result] = await db.query('DELETE FROM contact_messages WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Mensagem não encontrada.' });
    }
    res.json({ success: true, message: 'Mensagem excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir mensagem:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir mensagem.' });
  }
});

// Search Trends Management
router.get('/search-trends', requireAdminFunctionPermission('manage_settings_search_trends'), async (req, res) => {
  try {
    const [trends] = await db.query('SELECT * FROM search_trends ORDER BY count DESC, created_at DESC');
    res.json({ success: true, trends });
  } catch (error) {
    console.error('Error fetching search trends:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar tendências.' });
  }
});

router.post('/search-trends', requireAdminFunctionPermission('manage_settings_search_trends'), async (req, res) => {
  const { term, count, active } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO search_trends (term, count, active) VALUES (?, ?, ?)',
      [term, count || 0, active !== undefined ? active : true]
    );
    res.json({ success: true, id: result.insertId, message: 'Tendência adicionada com sucesso.' });
  } catch (error) {
    console.error('Error adding search trend:', error);
    res.status(500).json({ success: false, message: 'Erro ao adicionar tendência.' });
  }
});

router.put('/search-trends/:id', requireAdminFunctionPermission('manage_settings_search_trends'), async (req, res) => {
  const { id } = req.params;
  const { term, count, active } = req.body;
  try {
    await db.query(
      'UPDATE search_trends SET term = ?, count = ?, active = ? WHERE id = ?',
      [term, count, active, id]
    );
    res.json({ success: true, message: 'Tendência atualizada com sucesso.' });
  } catch (error) {
    console.error('Error updating search trend:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar tendência.' });
  }
});

router.delete('/search-trends/:id', requireAdminFunctionPermission('manage_settings_search_trends'), async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM search_trends WHERE id = ?', [id]);
    res.json({ success: true, message: 'Tendência removida com sucesso.' });
  } catch (error) {
    console.error('Error deleting search trend:', error);
    res.status(500).json({ success: false, message: 'Erro ao remover tendência.' });
  }
});

module.exports = router;
