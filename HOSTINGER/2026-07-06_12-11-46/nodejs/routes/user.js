const express = require('express');
const router = express.Router();
const { verifyUserJwt, verifyUserJwtSync } = require('../jwt');
const rateLimit = require('express-rate-limit');
const db = require('../database');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { sendVerificationEmail, sendUpdateConfirmationEmail } = require('../emailService');
const { body, validationResult } = require('express-validator');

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

let auditReady = false;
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

const contactLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Muitas mensagens. Tente novamente em alguns minutos.' }
});

const ensureContactMessagesTable = async () => {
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
};

router.post('/contact', contactLimiter, [
  body('name').trim().isLength({ min: 2, max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ min: 8, max: 20 }).escape(),
  body('subject').trim().isLength({ min: 2, max: 120 }),
  body('message').trim().isLength({ min: 10, max: 2000 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Dados inválidos.', errors: errors.array() });
  }

  const { name, email, phone, subject, message } = req.body;
  const safeName = sanitizeText(name);
  const safeSubject = sanitizeText(subject);
  const safeMessage = sanitizeText(message);
  let userId = null;
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token) {
    try {
      const decoded = verifyUserJwtSync(token);
      if (decoded?.id) userId = decoded.id;
    } catch (error) {
      userId = null;
    }
  }

  const ipHeader = req.headers['x-forwarded-for'];
  const ipAddress = (ipHeader ? ipHeader.split(',')[0] : '').trim() || req.socket.remoteAddress || null;
  const userAgent = (req.headers['user-agent'] || '').slice(0, 255) || null;

  try {
    await ensureContactMessagesTable();
    await db.query(
      'INSERT INTO contact_messages (user_id, name, email, phone, subject, message, status, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, safeName, email, phone || null, safeSubject, safeMessage, 'NEW', ipAddress, userAgent]
    );
    res.json({ success: true, message: 'Mensagem enviada com sucesso.' });
  } catch (error) {
    console.error('Erro ao salvar mensagem de contato:', error);
    res.status(500).json({ success: false, message: 'Erro ao enviar mensagem.' });
  }
});

// GET User Profile (Protected)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado.' });
    }

    const user = users[0];

    // Get Address (Priority: Default -> Latest)
    const [addresses] = await db.query(
      `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1`,
      [req.user.id]
    );

    const address = addresses.length > 0 ? addresses[0] : null;

    // Mask CPF removed - User needs to see their own CPF for editing
    // const maskedCpf = user.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '***.$2.$3-**');

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.first_name,
        surname: user.last_name,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role || 'cliente',
        cpf: user.cpf,
        gender: user.gender,
        birthDate: user.birth_date,
        phone: user.phone,
        newsletter: Boolean(user.newsletter_optin),
        address: address ? {
          zipCode: address.zip_code,
          street: address.street,
          number: address.number,
          neighborhood: address.neighborhood,
          city: address.city,
          state: address.state,
          complement: address.complement
        } : null
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar dados.' });
  }
});

// UPDATE User Profile (Protected)
router.put('/me', authenticateToken, [
  body('name').optional().trim().notEmpty(),
  body('surname').optional().trim(),
  body('email').optional().isEmail().normalizeEmail(),
  body('cpf').optional().isLength({ min: 11, max: 11 }).isNumeric(),
  body('gender').optional().isIn(['masculino', 'feminino', 'outro', 'nao_informar']),
  body('birthDate').optional().isISO8601(),
  body('phone').optional().trim(),
  body('newsletter').optional().isBoolean()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, surname, email, cpf, gender, birthDate, phone, newsletter } = req.body;
  const safeName = name ? sanitizeText(name) : name;
  const safeSurname = surname !== undefined ? sanitizeText(surname) : surname;
  const safePhone = phone ? sanitizeText(phone) : phone;

  try {
    if (email || cpf) {
      let existing = [];
      if (email && cpf) {
        [existing] = await db.query(
          'SELECT id FROM users WHERE (email = ? OR cpf = ?) AND id != ?',
          [email, cpf, req.user.id]
        );
      } else if (email) {
        [existing] = await db.query(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [email, req.user.id]
        );
      } else if (cpf) {
        [existing] = await db.query(
          'SELECT id FROM users WHERE cpf = ? AND id != ?',
          [cpf, req.user.id]
        );
      }

      if (existing.length > 0) {
        return res.status(409).json({ success: false, message: 'Email ou CPF já cadastrado por outro usuário.' });
      }
    }

    const hasUpdates = Boolean(
      name ||
      surname !== undefined ||
      email ||
      cpf ||
      gender ||
      birthDate ||
      phone ||
      newsletter !== undefined
    );

    if (hasUpdates) {
      const changedFields = Object.entries({
        name,
        surname,
        email,
        cpf,
        gender,
        birthDate,
        phone,
        newsletter
      })
        .filter(([, value]) => value !== undefined)
        .map(([field]) => field);
      const updateValues = [
        name ? safeName : null,
        surname !== undefined ? safeSurname : null,
        email || null,
        cpf || null,
        gender || null,
        birthDate || null,
        phone ? safePhone : null,
        newsletter !== undefined ? newsletter : null,
        req.user.id
      ];

      await db.query(
        `UPDATE users SET 
          first_name = COALESCE(?, first_name),
          last_name = COALESCE(?, last_name),
          email = COALESCE(?, email),
          cpf = COALESCE(?, cpf),
          gender = COALESCE(?, gender),
          birth_date = COALESCE(?, birth_date),
          phone = COALESCE(?, phone),
          newsletter_optin = COALESCE(?, newsletter_optin)
         WHERE id = ?`,
        updateValues
      );

      await logAudit('PROFILE_UPDATED', {
        userId: req.user.id,
        fields: changedFields,
        ipAddress: getIpAddress(req),
        userAgent: (req.headers['user-agent'] || '').slice(0, 255)
      });
    }

    res.json({ success: true, message: 'Dados atualizados com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar dados.' });
  }
});

// GET User Sessions
router.get('/sessions', authenticateToken, async (req, res) => {
  try {
    const [sessions] = await db.query(
      'SELECT * FROM user_sessions WHERE user_id = ? ORDER BY last_active DESC',
      [req.user.id]
    );

    const currentSessionId = req.user.sessionId; // Available if token was issued after update

    const sessionsWithStatus = sessions.map(session => ({
      ...session,
      isCurrent: session.session_token === currentSessionId
    }));

    res.json({ success: true, sessions: sessionsWithStatus });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar sessões.' });
  }
});

// DELETE User Session (Revoke)
router.delete('/sessions/:sessionId', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    // Check if session belongs to user
    const [existing] = await db.query(
      'SELECT id FROM user_sessions WHERE id = ? AND user_id = ?',
      [sessionId, req.user.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Sessão não encontrada.' });
    }

    await db.query(
      'DELETE FROM user_sessions WHERE id = ?',
      [sessionId]
    );

    res.json({ success: true, message: 'Sessão desconectada com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao desconectar sessão.' });
  }
});

// GET User Addresses
router.get('/addresses', authenticateToken, async (req, res) => {
  try {
    const [addresses] = await db.query(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY created_at DESC', 
      [req.user.id]
    );
    res.json({ success: true, addresses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar endereços.' });
  }
});

// POST Add Address
router.post('/addresses', authenticateToken, [
  body('zipCode').trim().notEmpty(),
  body('street').trim().notEmpty(),
  body('number').trim().notEmpty(),
  body('neighborhood').trim().notEmpty(),
  body('city').trim().notEmpty(),
  body('state').trim().isLength({ min: 2, max: 2 }),
  body('country').default('Brasil'),
  body('complement').optional().trim(),
  body('recipient').optional().trim() // Note: recipient isn't in schema yet, we might need to add it or store it in another way
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { zipCode, street, number, complement, neighborhood, city, state, country, recipient } = req.body;
  const safeStreet = sanitizeText(street);
  const safeNumber = sanitizeText(number);
  const safeComplement = complement ? sanitizeText(complement) : complement;
  const safeNeighborhood = sanitizeText(neighborhood);
  const safeCity = sanitizeText(city);
  const safeState = sanitizeText(state);
  const safeCountry = country ? sanitizeText(country) : country;
  const safeRecipient = recipient ? sanitizeText(recipient) : recipient;

  try {
    const [result] = await db.query(
      `INSERT INTO addresses (user_id, zip_code, street, number, complement, neighborhood, city, state, country, recipient) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, zipCode, safeStreet, safeNumber, safeComplement, safeNeighborhood, safeCity, safeState, safeCountry || 'Brasil', safeRecipient]
    );

    res.json({ 
      success: true, 
      message: 'Endereço adicionado com sucesso.',
      addressId: result.insertId 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao adicionar endereço.' });
  }
});

// PUT Update Address
router.put('/addresses/:id', authenticateToken, [
  body('zipCode').trim().notEmpty(),
  body('street').trim().notEmpty(),
  body('number').trim().notEmpty(),
  body('neighborhood').trim().notEmpty(),
  body('city').trim().notEmpty(),
  body('state').trim().isLength({ min: 2, max: 2 }),
  body('country').default('Brasil'),
  body('complement').optional().trim(),
  body('recipient').optional().trim()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { zipCode, street, number, complement, neighborhood, city, state, country, recipient } = req.body;
  const safeStreet = sanitizeText(street);
  const safeNumber = sanitizeText(number);
  const safeComplement = complement ? sanitizeText(complement) : complement;
  const safeNeighborhood = sanitizeText(neighborhood);
  const safeCity = sanitizeText(city);
  const safeState = sanitizeText(state);
  const safeCountry = country ? sanitizeText(country) : country;
  const safeRecipient = recipient ? sanitizeText(recipient) : recipient;

  try {
    // Check if address belongs to user
    const [existing] = await db.query(
      'SELECT id FROM addresses WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Endereço não encontrado.' });
    }

    await db.query(
      `UPDATE addresses SET zip_code = ?, street = ?, number = ?, complement = ?, neighborhood = ?, city = ?, state = ?, country = ?, recipient = ?
       WHERE id = ? AND user_id = ?`,
      [zipCode, safeStreet, safeNumber, safeComplement, safeNeighborhood, safeCity, safeState, safeCountry || 'Brasil', safeRecipient, req.params.id, req.user.id]
    );

    res.json({ success: true, message: 'Endereço atualizado com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar endereço.' });
  }
});

// DELETE Address
router.delete('/addresses/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM addresses WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Endereço não encontrado.' });
    }

    res.json({ success: true, message: 'Endereço removido com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao remover endereço.' });
  }
});

// SEND VERIFICATION CODE (Protected)
router.post('/send-verification-code', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [users] = await db.query('SELECT first_name, email FROM users WHERE id = ?', [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado.' });
    }

    const user = users[0];
    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await db.query(
      'UPDATE users SET verification_code = ?, verification_code_expires_at = ? WHERE id = ?',
      [code, expiresAt, userId]
    );

    // Send Email
    try {
        await sendVerificationEmail(user.email, user.first_name, code);
        res.json({ success: true, message: 'Código de verificação enviado.' });
    } catch (emailError) {
        console.error("Email send error:", emailError);
        res.status(500).json({ success: false, message: 'Erro ao enviar e-mail. Verifique as configurações do site.' });
    }

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao processar solicitação.' });
  }
});

// SET PASSWORD (Protected) - No Verification Code
router.post('/set-password', authenticateToken, [
  body('newPassword').isLength({ min: 8 }).withMessage('Senha deve ter no mínimo 8 caracteres')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { newPassword } = req.body;
  const userId = req.user.id;

  try {
    // Hash Password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update Password
    await db.query(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [hashedPassword, userId]
    );

    await logAudit('PASSWORD_CHANGED', {
      userId,
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    });
    res.json({ success: true, message: 'Senha atualizada com sucesso.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar senha.' });
  }
});

// REQUEST CHANGE VERIFICATION (Email/Phone)
router.post('/request-change-verification', authenticateToken, [
    body('type').isIn(['email', 'phone']).withMessage('Tipo inválido'),
    body('value').notEmpty().withMessage('Valor necessário')
  ], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  
    const { type, value } = req.body;
    const userId = req.user.id;
  
    try {
      // 1. Check if value is already taken by another user
      const [existing] = await db.query(
        type === 'email'
          ? 'SELECT id FROM users WHERE email = ? AND id != ?'
          : 'SELECT id FROM users WHERE phone = ? AND id != ?',
        [value, userId]
      );
      
      if (existing.length > 0) {
        return res.status(400).json({ success: false, message: `Este ${type === 'email' ? 'e-mail' : 'telefone'} já está em uso.` });
      }
  
      // 2. Generate Code
      const code = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min
  
      // 3. Save to pending columns
      await db.query(
        'UPDATE users SET verification_code = ?, verification_code_expires_at = ?, pending_change_type = ?, pending_change_value = ? WHERE id = ?',
        [code, expiresAt, type, value, userId]
      );
  
      // 4. Send Email (if type is email)
      if (type === 'email') {
         // Use the NEW email value to send the code
         const [userRows] = await db.query('SELECT first_name FROM users WHERE id = ?', [userId]);
         const userName = userRows[0]?.first_name || 'Cliente';
         
         await sendUpdateConfirmationEmail(value, userName, code, 'email');
      } 
      // TODO: Implement SMS for phone if needed later
  
      res.json({ success: true, message: 'Código de verificação enviado.' });
  
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Erro ao processar solicitação: ' + error.message });
    }
  });
  
  // CONFIRM CHANGE (Email/Phone)
  router.post('/confirm-change', authenticateToken, [
    body('code').isLength({ min: 6, max: 6 }),
    body('type').isIn(['email', 'phone']),
    body('value').notEmpty()
  ], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  
    const { code, type, value } = req.body;
    const userId = req.user.id;
  
    try {
      const [users] = await db.query(
        'SELECT verification_code, verification_code_expires_at, pending_change_type, pending_change_value FROM users WHERE id = ?', 
        [userId]
      );
  
      if (users.length === 0) return res.status(404).json({ success: false, message: 'Usuário não encontrado.' });
      const user = users[0];
  
      // Validate Code & Context
      if (user.verification_code !== code) {
        return res.status(400).json({ success: false, message: 'Código incorreto.' });
      }
      if (new Date() > new Date(user.verification_code_expires_at)) {
        return res.status(400).json({ success: false, message: 'Código expirado.' });
      }
      if (user.pending_change_type !== type || user.pending_change_value !== value) {
        return res.status(400).json({ success: false, message: 'Dados de verificação não conferem. Solicite um novo código.' });
      }
  
      // Apply Change
      await db.query(
        type === 'email'
          ? 'UPDATE users SET email = ?, verification_code = NULL, verification_code_expires_at = NULL, pending_change_type = NULL, pending_change_value = NULL WHERE id = ?'
          : 'UPDATE users SET phone = ?, verification_code = NULL, verification_code_expires_at = NULL, pending_change_type = NULL, pending_change_value = NULL WHERE id = ?',
        [value, userId]
      );
  
      res.json({ success: true, message: 'Dados atualizados com sucesso.' });
  
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: 'Erro ao confirmar alteração.' });
    }
  });

module.exports = router;
