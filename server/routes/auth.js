﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { signUserJwt, signAdminJwt, verifyUserJwt, verifyAdminJwt } = require('../jwt');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const db = require('../database');
const { registerAdminLoginEvent } = require('../services/adminSecurityService');
const { getAdminAccessMap, resolveAdminAccess } = require('../services/adminPermissionsService');
const { ensureAdminContext, requireAdminFunctionPermission } = require('../middleware/adminAccess');
const isProductionEnvironment = process.env.NODE_ENV === 'production';
const fallbackAdminTwoFactorHashSecret = crypto.randomBytes(32).toString('hex');

const coerceSmtpPort = (value, fallback = 587) => {
  const normalized = Number(value);
  return Number.isInteger(normalized) && normalized > 0 ? normalized : fallback;
};

const coerceSmtpSecure = (value, fallback = false) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return fallback;
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
};

const resolveSmtpSecure = (port, value) => {
  if (port === 465) return true;
  if (port === 587) return false;
  return coerceSmtpSecure(value, false);
};

// Configure Nodemailer Helper
async function getTransporter() {
  let settings = null;
  try {
    const [rows] = await db.query('SELECT smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from FROM site_settings LIMIT 1');
    if (rows.length > 0) {
      settings = rows[0];
    }
  } catch (error) {
    console.error('Erro ao buscar configurações SMTP:', error);
  }

  if (settings && settings.smtp_host) {
    const smtpPort = coerceSmtpPort(settings.smtp_port, 587);
    const smtpSecure = resolveSmtpSecure(smtpPort, settings.smtp_secure);
    return {
      transporter: nodemailer.createTransport({
        host: settings.smtp_host,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: settings.smtp_user,
          pass: settings.smtp_pass
        },
        tls: {
          rejectUnauthorized: false
        }
      }),
      from: settings.email_from || '"Artesão Conectado" <noreply@ArtesaoConectado.com.br>'
    };
  }

  const envHost = String(process.env.SMTP_HOST || '').trim();
  const envPort = coerceSmtpPort(process.env.SMTP_PORT, 587);
  const envSecure = resolveSmtpSecure(envPort, process.env.SMTP_SECURE);
  const envUser = String(process.env.SMTP_USER || '').trim();
  const envPass = String(process.env.SMTP_PASS || '').trim();

  if (envHost && envUser && envPass) {
    return {
      transporter: nodemailer.createTransport({
        host: envHost,
        port: envPort,
        secure: envSecure,
        auth: {
          user: envUser,
          pass: envPass
        }
      }),
      from: '"Artesão Conectado" <noreply@ArtesaoConectado.com.br>'
    };
  }

  if (isProductionEnvironment) {
    throw new Error('SMTP não configurado para produção.');
  }

  return {
    transporter: nodemailer.createTransport({ jsonTransport: true }),
    from: '"Artesão Conectado" <noreply@ArtesaoConectado.com.br>'
  };
}

const getIpAddress = req => {
  const forwarded = req.headers['x-forwarded-for'];
  return (forwarded ? forwarded.split(',')[0] : '').trim() || req.ip || req.connection.remoteAddress || '';
};

let auditReady = false;
let auditUnavailable = false;
const ensureAuditLogsTable = async () => {
  if (auditReady || auditUnavailable) return auditReady;
  try {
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
    return true;
  } catch (error) {
    auditUnavailable = true;
    console.warn('Auditoria desabilitada neste ambiente por falta de permissao para garantir a tabela audit_logs:', error.message);
    return false;
  }
};

const logAudit = async (action, details, adminId = null) => {
  try {
    const ready = await ensureAuditLogsTable();
    if (!ready) return;
    await db.query(
      'INSERT INTO audit_logs (admin_id, action, details) VALUES (?, ?, ?)',
      [adminId, action, JSON.stringify(details || {})]
    );
  } catch (error) {
    console.error('Erro ao registrar auditoria:', error);
  }
};

// Rate Limiter for Login/Register
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  handler: async (req, res) => {
    const ipAddress = getIpAddress(req);
    await logAudit('AUTH_RATE_LIMIT', {
      ipAddress,
      path: req.originalUrl,
      method: req.method,
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    });
    res.status(429).json({ success: false, message: 'Muitas tentativas. Tente novamente em 15 minutos.' });
  }
});
const csrfCookieName = 'ArtesaoConectadoCsrf';
const csrfCookieMaxAge = 2 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  maxAge: csrfCookieMaxAge
};
const captchaChallenges = new Map();
const loginAttempts = new Map();
const loginAttemptWindowMs = 15 * 60 * 1000;
const captchaAfterAttempts = 3;
const captchaTtlMs = 10 * 60 * 1000;
const maxDelayMs = 5000;
const admin2faCodeTtlMs = 10 * 60 * 1000;
const admin2faMaxAttempts = 5;
const admin2faRecipient = process.env.ADMIN_RECOVERY_EMAIL || '';
let admin2faTablesReady = false;
const getAdminTwoFactorHashSecret = () => {
  const configuredSecret = String(process.env.ADMIN_2FA_HASH_SECRET || process.env.JWT_SECRET || '').trim();
  if (configuredSecret) return configuredSecret;
  if (isProductionEnvironment) {
    throw new Error('ADMIN_2FA_HASH_SECRET ou JWT_SECRET deve ser configurado em produção.');
  }
  return fallbackAdminTwoFactorHashSecret;
};

const getAttemptEntry = ip => {
  const existing = loginAttempts.get(ip);
  if (!existing) return { count: 0, lastAttempt: 0 };
  if (Date.now() - existing.lastAttempt > loginAttemptWindowMs) {
    return { count: 0, lastAttempt: 0 };
  }
  return existing;
};

const recordFailure = ip => {
  const entry = getAttemptEntry(ip);
  entry.count += 1;
  entry.lastAttempt = Date.now();
  loginAttempts.set(ip, entry);
  return entry;
};

const clearAttempts = ip => {
  loginAttempts.delete(ip);
};

const issueCaptcha = ip => {
  const a = Math.floor(Math.random() * 8) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  const captchaId = crypto.randomBytes(16).toString('hex');
  captchaChallenges.set(captchaId, { answer: String(a + b), expiresAt: Date.now() + captchaTtlMs, ip });
  return { captchaId, captchaQuestion: `${a} + ${b} = ?` };
};

const validateCaptcha = (ip, captchaId, captchaAnswer) => {
  if (!captchaId || captchaAnswer === undefined || captchaAnswer === null) return false;
  const record = captchaChallenges.get(captchaId);
  if (!record) return false;
  if (record.expiresAt < Date.now()) {
    captchaChallenges.delete(captchaId);
    return false;
  }
  if (record.ip && record.ip !== ip) return false;
  const ok = String(record.answer) === String(captchaAnswer).trim();
  if (ok) captchaChallenges.delete(captchaId);
  return ok;
};

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const normalizeIp = rawIp => {
  const ip = String(rawIp || '').trim();
  if (!ip) return '';
  return ip.replace(/^::ffff:/, '');
};

const hashAdminTwoFactorCode = code =>
  crypto.createHash('sha256').update(`${String(code)}:${getAdminTwoFactorHashSecret()}`).digest('hex');

const ensureAdminTwoFactorTables = async () => {
  if (admin2faTablesReady) return;
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_trusted_ips (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        ip_address VARCHAR(64) NOT NULL,
        label VARCHAR(120) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_used_at TIMESTAMP NULL,
        UNIQUE KEY uq_admin_trusted_ip (admin_id, ip_address)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_login_2fa_codes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        request_id VARCHAR(64) NOT NULL,
        code_hash VARCHAR(128) NOT NULL,
        target_email VARCHAR(150) NOT NULL,
        ip_address VARCHAR(64) NOT NULL,
        user_agent VARCHAR(255) NULL,
        expires_at DATETIME NOT NULL,
        attempts INT NOT NULL DEFAULT 0,
        consumed_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_admin_2fa_request (request_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (error) {
    console.error('Erro ao preparar tabelas de 2FA admin:', error);
    throw error;
  }
  admin2faTablesReady = true;
};

const isTrustedAdminIp = async (adminId, ipAddress) => {
  const normalizedIp = normalizeIp(ipAddress);
  if (!normalizedIp) return false;
  await ensureAdminTwoFactorTables();
  const [rows] = await db.query(
    'SELECT id FROM admin_trusted_ips WHERE admin_id = ? AND ip_address = ? AND is_active = 1 LIMIT 1',
    [adminId, normalizedIp]
  );
  if (rows.length > 0) {
    await db.query(
      'UPDATE admin_trusted_ips SET last_used_at = CURRENT_TIMESTAMP WHERE admin_id = ? AND ip_address = ?',
      [adminId, normalizedIp]
    );
    return true;
  }
  return false;
};

const trustAdminIp = async (adminId, ipAddress, label = 'trusted-machine') => {
  const normalizedIp = normalizeIp(ipAddress);
  if (!normalizedIp) return;
  await ensureAdminTwoFactorTables();
  await db.query(
    `INSERT INTO admin_trusted_ips (admin_id, ip_address, label, is_active, last_used_at)
     VALUES (?, ?, ?, 1, CURRENT_TIMESTAMP)
     ON DUPLICATE KEY UPDATE is_active = 1, label = VALUES(label), last_used_at = CURRENT_TIMESTAMP`,
    [adminId, normalizedIp, label]
  );
};

const issueAdminSessionToken = async (req, admin) => {
  const rawUserAgent = req.headers['user-agent'] || '';
  const parser = new UAParser(rawUserAgent);
  const uaResult = parser.getResult();
  const deviceType = uaResult.device.type || 'Desktop';
  const browser = `${uaResult.browser.name || 'Unknown'} ${uaResult.browser.version || ''}`;
  const os = `${uaResult.os.name || 'Unknown'} ${uaResult.os.version || ''}`;
  const ipAddress = normalizeIp(getIpAddress(req));
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_DURATION_MS);

  await db.query(
    `INSERT INTO admin_sessions (admin_id, session_token, device_type, browser, os, ip_address, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [admin.id, sessionId, deviceType, browser, os, ipAddress, expiresAt]
  );

  const token = signAdminJwt(
    { id: admin.id, role: admin.role, isAdmin: true, sessionId },
    { expiresIn: '2h' }
  );

  return { token, ipAddress, userAgent: rawUserAgent.slice(0, 255) };
};

const authenticateAdminAccess = ensureAdminContext;

const sendAdminTwoFactorCode = async ({ admin, requestId, ipAddress, userAgent }) => {
  const numericCode = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = hashAdminTwoFactorCode(numericCode);
  const expiresAt = new Date(Date.now() + admin2faCodeTtlMs);
  await ensureAdminTwoFactorTables();
  await db.query(
    `INSERT INTO admin_login_2fa_codes (admin_id, request_id, code_hash, target_email, ip_address, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [admin.id, requestId, codeHash, admin2faRecipient, normalizeIp(ipAddress), userAgent, expiresAt]
  );

  const { transporter, from } = await getTransporter();
  await transporter.sendMail({
    from,
    to: admin2faRecipient,
    subject: 'Codigo de verificacao 2FA - Painel Admin Artesão Conectado',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Verificacao de acesso ao painel admin</h2>
        <p>Foi detectada tentativa de login admin a partir de um IP nao confiavel.</p>
        <p><strong>Administrador:</strong> ${admin.email}</p>
        <p><strong>IP:</strong> ${normalizeIp(ipAddress)}</p>
        <p><strong>User-Agent:</strong> ${(userAgent || '').replace(/</g, '&lt;')}</p>
        <p>Use o codigo abaixo para concluir o login:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${numericCode}</p>
        <p>Validade: 10 minutos.</p>
      </div>
    `
  });
};

router.get('/csrf', (req, res) => {
  let csrfToken = req.cookies ? req.cookies[csrfCookieName] : null;
  if (!csrfToken) {
    csrfToken = crypto.randomBytes(32).toString('hex');
    res.cookie(csrfCookieName, csrfToken, {
      ...cookieOptions,
      path: '/'
    });
  }
  res.json({ csrfToken });
});

// Validation Middleware
const registerValidation = [
  body('name').trim().notEmpty().withMessage('Nome é obrigatório').escape(),
  body('email').isEmail().normalizeEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 8 }).withMessage('Senha deve ter no mínimo 8 caracteres'),
  body('cpf').isLength({ min: 11, max: 11 }).isNumeric().withMessage('CPF deve ter 11 números').escape(),
  body('gender').isIn(['masculino', 'feminino', 'outro', 'nao_informar']),
  body('birthDate').isISO8601(),
  body('phone').optional().trim().escape(),
  body('newsletter').isBoolean()
];

// REGISTER
router.post('/register', registerValidation, async (req, res) => {
  const errors = validationResult(req);
  const traceId = crypto.randomUUID();
  // #region debug-point A:register-entry
  (()=>{const fs=require('fs'),p='.dbg/register-not-saving.env';let u='http://127.0.0.1:7777/event',s='register-not-saving';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'post-fix',hypothesisId:'A',traceId,location:'auth.js:/register',msg:'[DEBUG] register route entered',data:{email:req.body?.email,cpf:req.body?.cpf,birthDate:req.body?.birthDate,gender:req.body?.gender},ts:Date.now()})}).catch(()=>{})})();
  // #endregion
  if (!errors.isEmpty()) {
    // #region debug-point B:register-validation
    (()=>{const fs=require('fs'),p='.dbg/register-not-saving.env';let u='http://127.0.0.1:7777/event',s='register-not-saving';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'post-fix',hypothesisId:'B',traceId,location:'auth.js:/register',msg:'[DEBUG] register validation failed',data:{errors:errors.array()},ts:Date.now()})}).catch(()=>{})})();
    // #endregion
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, email, password, cpf, gender, birthDate, phone, newsletter } = req.body;

  try {
    // Check if user exists (Email or CPF)
    const [existingUsers] = await db.query(
      'SELECT id, email FROM users WHERE email = ? OR cpf = ?', 
      [email, cpf]
    );
    // #region debug-point C:register-existing-check
    (()=>{const fs=require('fs'),p='.dbg/register-not-saving.env';let u='http://127.0.0.1:7777/event',s='register-not-saving';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'post-fix',hypothesisId:'C',traceId,location:'auth.js:/register',msg:'[DEBUG] register existing user check completed',data:{email,cpf,existingCount:existingUsers.length},ts:Date.now()})}).catch(()=>{})})();
    // #endregion

    if (existingUsers.length > 0) {
      const duplicateMessage = 'Já existe uma conta cadastrada com este e-mail ou CPF.';
      // #region debug-point C:register-duplicate
      (()=>{const fs=require('fs'),p='.dbg/register-not-saving.env';let u='http://127.0.0.1:7777/event',s='register-not-saving';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'post-fix',hypothesisId:'C',traceId,location:'auth.js:/register',msg:'[DEBUG] duplicate register detected',data:{email,cpf,message:duplicateMessage},ts:Date.now()})}).catch(()=>{})})();
      // #endregion
      return res.status(409).json({
        success: false,
        message: duplicateMessage
      });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Split Name
    const nameParts = name.trim().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || '';

    // Generate Verification Token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Insert User
    const [result] = await db.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, cpf, gender, birth_date, phone, newsletter_optin, is_verified, verification_token, verification_token_expires) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, false, ?, ?)`,
      [firstName, lastName, email, passwordHash, cpf, gender, birthDate, phone, newsletter, verificationToken, tokenExpires]
    );
    // #region debug-point D:register-inserted
    (()=>{const fs=require('fs'),p='.dbg/register-not-saving.env';let u='http://127.0.0.1:7777/event',s='register-not-saving';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'post-fix',hypothesisId:'D',traceId,location:'auth.js:/register',msg:'[DEBUG] user inserted during register',data:{insertId:result?.insertId,email,cpf},ts:Date.now()})}).catch(()=>{})})();
    // #endregion

    // Send Verification Email
    const verificationLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verificar-email?token=${verificationToken}`;
    
    // Log the link for development since we might not have real SMTP
    console.log('🔗 Link de verificação gerado.');

    try {
      const { transporter, from } = await getTransporter();
      await transporter.sendMail({
        from: from,
        to: email,
        subject: 'Confirme seu email - Artesão Conectado',
        html: `
          <h1>Bem-vindo à Artesão Conectado!</h1>
          <p>Olá ${firstName},</p>
          <p>Para ativar sua conta, por favor clique no link abaixo:</p>
          <a href="${verificationLink}" style="background-color: #7c3aed; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Confirmar Email</a>
          <p>Ou copie e cole este link no seu navegador:</p>
          <p>${verificationLink}</p>
          <p>Este link expira em 24 horas.</p>
        `
      });
    } catch (emailError) {
      console.error('Erro ao enviar email:', emailError);
      // We don't block registration if email fails, but we should inform user or have a resend mechanism
    }

    // Return success
    res.status(201).json({
      success: true,
      message: 'Cadastro realizado com sucesso!',
      userId: result.insertId
    });

  } catch (error) {
    // #region debug-point E:register-catch
    (()=>{const fs=require('fs'),p='.dbg/register-not-saving.env';let u='http://127.0.0.1:7777/event',s='register-not-saving';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'post-fix',hypothesisId:'E',traceId,location:'auth.js:/register',msg:'[DEBUG] register route failed',data:{message:error?.message,code:error?.code,errno:error?.errno,sqlState:error?.sqlState,sqlMessage:error?.sqlMessage,sql:error?.sql,stack:String(error?.stack||'').slice(0,1200)},ts:Date.now()})}).catch(()=>{})})();
    // #endregion
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro no servidor.' });
  }
});

// VERIFY EMAIL
router.get('/verify-email', async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({ success: false, message: 'Token inválido.' });
  }

  try {
    // Find user with token and check expiration
    const [users] = await db.query(
      'SELECT id FROM users WHERE verification_token = ? AND verification_token_expires > NOW()',
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({ success: false, message: 'Token inválido ou expirado.' });
    }

    const userId = users[0].id;

    // Update user to verified
    await db.query(
      'UPDATE users SET is_verified = true, verification_token = NULL, verification_token_expires = NULL WHERE id = ?',
      [userId]
    );

    res.json({ success: true, message: 'Email verificado com sucesso! Você já pode fazer login.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao verificar email.' });
  }
});

const UAParser = require('ua-parser-js');

// LOGIN
router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  const { email, password, captchaId, captchaAnswer } = req.body;
  const ipAddress = getIpAddress(req);
  const userAgent = (req.headers['user-agent'] || '').slice(0, 255);
  const traceId = crypto.randomUUID();
  const attempt = getAttemptEntry(ipAddress);
  const needsCaptcha = attempt.count >= captchaAfterAttempts;
  // #region debug-point A:login-entry
  (()=>{const fs=require('fs'),p='.dbg/login-500-error.env';let u='http://127.0.0.1:7777/event',s='login-500-error';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'pre',hypothesisId:'A',location:'auth.js:/login',msg:'[DEBUG] /api/auth/login entry',data:{traceId,email,ipAddress,needsCaptcha,attemptCount:attempt.count},ts:Date.now()})}).catch(()=>{})})();
  // #endregion
  if (needsCaptcha && !validateCaptcha(ipAddress, captchaId, captchaAnswer)) {
    const challenge = issueCaptcha(ipAddress);
    await logAudit('LOGIN_FAILED_THRESHOLD', {
      email,
      ipAddress,
      userAgent,
      attempts: attempt.count
    });
    return res.status(429).json({
      success: false,
      message: 'CAPTCHA necessário.',
      requiresCaptcha: true,
      captchaId: challenge.captchaId,
      captchaQuestion: challenge.captchaQuestion
    });
  }

  try {
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    // #region debug-point B:users-query
    (()=>{const fs=require('fs'),p='.dbg/login-500-error.env';let u='http://127.0.0.1:7777/event',s='login-500-error';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'pre',hypothesisId:'B',location:'auth.js:/login',msg:'[DEBUG] users query ok',data:{traceId,usersCount:users.length},ts:Date.now()})}).catch(()=>{})})();
    // #endregion
    
    if (users.length === 0) {
      const attemptResult = recordFailure(ipAddress);
      await delay(Math.min(attemptResult.count * 500, maxDelayMs));
      if (attemptResult.count === captchaAfterAttempts) {
        await logAudit('LOGIN_FAILED_THRESHOLD', {
          email,
          ipAddress,
          userAgent,
          attempts: attemptResult.count
        });
      }
      await logAudit('LOGIN_FAILED', {
        email,
        ipAddress,
        userAgent
      });
      if (attemptResult.count >= captchaAfterAttempts) {
        const challenge = issueCaptcha(ipAddress);
        return res.status(401).json({
          success: false,
          message: 'Credenciais inválidas.',
          requiresCaptcha: true,
          captchaId: challenge.captchaId,
          captchaQuestion: challenge.captchaQuestion
        });
      }
      return res.status(401).json({ success: false, message: 'Credenciais inválidas.' });
    }

    const user = users[0];

    // Verify Password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      const attemptResult = recordFailure(ipAddress);
      await delay(Math.min(attemptResult.count * 500, maxDelayMs));
      if (attemptResult.count === captchaAfterAttempts) {
        await logAudit('LOGIN_FAILED_THRESHOLD', {
          email,
          ipAddress,
          userAgent,
          attempts: attemptResult.count
        });
      }
      await logAudit('LOGIN_FAILED', {
        email,
        ipAddress,
        userAgent
      });
      if (attemptResult.count >= captchaAfterAttempts) {
        const challenge = issueCaptcha(ipAddress);
        return res.status(401).json({
          success: false,
          message: 'Credenciais inválidas.',
          requiresCaptcha: true,
          captchaId: challenge.captchaId,
          captchaQuestion: challenge.captchaQuestion
        });
      }
      return res.status(401).json({ success: false, message: 'Credenciais inválidas.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Conta desativada.' });
    }
    
    // Check if verified (DISABLED as per requirement: allow login without verification)
    // if (!user.is_verified) {
    //    return res.status(403).json({ success: false, message: 'Por favor, verifique seu email antes de fazer login.' });
    // }

    // Capture Session Info
    const rawUserAgent = req.headers['user-agent'] || '';
    const parser = new UAParser(rawUserAgent);
    const result = parser.getResult();
    const deviceType = result.device.type || 'Desktop'; // ua-parser-js returns undefined for desktop usually
    const browser = `${result.browser.name || 'Unknown'} ${result.browser.version || ''}`;
    const os = `${result.os.name || 'Unknown'} ${result.os.version || ''}`;
    
    // Generate Session ID (UUID)
    const sessionId = crypto.randomUUID();

    // Store Session
    // #region debug-point C:insert-session
    (()=>{const fs=require('fs'),p='.dbg/login-500-error.env';let u='http://127.0.0.1:7777/event',s='login-500-error';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'pre',hypothesisId:'C',location:'auth.js:/login',msg:'[DEBUG] inserting user_sessions',data:{traceId,userId:user.id,sessionIdPresent:Boolean(sessionId)},ts:Date.now()})}).catch(()=>{})})();
    // #endregion
    await db.query(
      `INSERT INTO user_sessions (user_id, session_token, device_type, browser, os, ip_address) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, sessionId, deviceType, browser, os, ipAddress]
    );

    // Get Address (Priority: Default -> Latest)
    const [addresses] = await db.query(
      `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1`,
      [user.id]
    );
    const address = addresses.length > 0 ? addresses[0] : null;

    // Generate Token with Session ID
    // #region debug-point D:sign-jwt
    (()=>{const fs=require('fs'),p='.dbg/login-500-error.env';let u='http://127.0.0.1:7777/event',s='login-500-error';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'pre',hypothesisId:'D',location:'auth.js:/login',msg:'[DEBUG] signing jwt',data:{traceId,userId:user.id,role:user.role||'cliente'},ts:Date.now()})}).catch(()=>{})})();
    // #endregion
    const token = signUserJwt({ id: user.id, sessionId, role: user.role || 'cliente' }, { expiresIn: '7d' });
    clearAttempts(ipAddress);
    await logAudit('LOGIN_SUCCESS', {
      userId: user.id,
      email: user.email,
      ipAddress,
      userAgent
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.first_name,
        surname: user.last_name,
        email: user.email,
        role: user.role || 'cliente',
        cpf: user.cpf,
        phone: user.phone,
        gender: user.gender,
        birthDate: user.birth_date,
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
    // #region debug-point E:login-catch
    (()=>{const fs=require('fs'),p='.dbg/login-500-error.env';let u='http://127.0.0.1:7777/event',s='login-500-error';try{const e=fs.readFileSync(p,'utf8');u=e.match(/DEBUG_SERVER_URL=(.+)/)?.[1]||u;s=e.match(/DEBUG_SESSION_ID=(.+)/)?.[1]||s}catch{}fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:s,runId:'pre',hypothesisId:'E',location:'auth.js:/login',msg:'[DEBUG] login failed (exception)',data:{traceId,errorMessage:error?.message,errorCode:error?.code,errno:error?.errno,sqlState:error?.sqlState,sqlMessage:error?.sqlMessage,sql:error?.sql,stack:String(error?.stack||'').slice(0,1200)},ts:Date.now()})}).catch(()=>{})})();
    // #endregion
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro no servidor.' });
  }
});

const ADMIN_SESSION_DURATION_MS = 2 * 60 * 60 * 1000;

// ADMIN LOGIN
router.post('/admin/login', authLimiter, [
  body('username').trim().notEmpty(),
  body('password').notEmpty()
], async (req, res) => {
  const { username, password, captchaId, captchaAnswer } = req.body;
  const ipAddress = getIpAddress(req);
  const userAgent = (req.headers['user-agent'] || '').slice(0, 255);
  const attempt = getAttemptEntry(ipAddress);
  const needsCaptcha = attempt.count >= captchaAfterAttempts;
  if (needsCaptcha && !validateCaptcha(ipAddress, captchaId, captchaAnswer)) {
    const challenge = issueCaptcha(ipAddress);
    await logAudit('ADMIN_LOGIN_FAILED_THRESHOLD', {
      username,
      ipAddress,
      userAgent,
      attempts: attempt.count
    });
    return res.status(429).json({
      success: false,
      message: 'CAPTCHA necessário.',
      requiresCaptcha: true,
      captchaId: challenge.captchaId,
      captchaQuestion: challenge.captchaQuestion
    });
  }

  try {
    const normalizedUsername = String(username || '').trim();
    const [admins] = await db.query('SELECT * FROM admin_users WHERE email = ?', [normalizedUsername]);

    if (admins.length === 0) {
      const attemptResult = recordFailure(ipAddress);
      await delay(Math.min(attemptResult.count * 500, maxDelayMs));
      if (attemptResult.count === captchaAfterAttempts) {
        await logAudit('ADMIN_LOGIN_FAILED_THRESHOLD', {
          username,
          ipAddress,
          userAgent,
          attempts: attemptResult.count
        });
      }
      await logAudit('ADMIN_LOGIN_FAILED', {
        username,
        ipAddress,
        userAgent
      });
      if (attemptResult.count >= captchaAfterAttempts) {
        const challenge = issueCaptcha(ipAddress);
        return res.status(401).json({
          success: false,
          message: 'Credenciais de administrador inválidas.',
          requiresCaptcha: true,
          captchaId: challenge.captchaId,
          captchaQuestion: challenge.captchaQuestion
        });
      }
      return res.status(401).json({ success: false, message: 'Credenciais de administrador inválidas.' });
    }

    const admin = admins[0];

    // Verify Password
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      const attemptResult = recordFailure(ipAddress);
      await delay(Math.min(attemptResult.count * 500, maxDelayMs));
      if (attemptResult.count === captchaAfterAttempts) {
        await logAudit('ADMIN_LOGIN_FAILED_THRESHOLD', {
          username,
          ipAddress,
          userAgent,
          attempts: attemptResult.count
        });
      }
      await logAudit('ADMIN_LOGIN_FAILED', {
        username,
        ipAddress,
        userAgent
      });
      if (attemptResult.count >= captchaAfterAttempts) {
        const challenge = issueCaptcha(ipAddress);
        return res.status(401).json({
          success: false,
          message: 'Credenciais de administrador inválidas.',
          requiresCaptcha: true,
          captchaId: challenge.captchaId,
          captchaQuestion: challenge.captchaQuestion
        });
      }
      return res.status(401).json({ success: false, message: 'Credenciais de administrador inválidas.' });
    }

    if (!admin.is_active) {
        return res.status(403).json({ success: false, message: 'Conta de administrador desativada.' });
    }

    const normalizedRequestIp = normalizeIp(getIpAddress(req));
    const trustedIp = await isTrustedAdminIp(admin.id, normalizedRequestIp);
    if (!trustedIp) {
      if (!isProductionEnvironment || process.env.BYPASS_ADMIN_2FA === 'true') {
        await trustAdminIp(admin.id, normalizedRequestIp, 'dev-auto-trusted');
        await logAudit('ADMIN_LOGIN_2FA_BYPASSED_DEV', {
          adminId: admin.id,
          email: admin.email,
          ipAddress: normalizedRequestIp,
          userAgent
        }, admin.id);
      } else {
      const twoFactorRequestId = crypto.randomUUID().replace(/-/g, '');
      try {
        await sendAdminTwoFactorCode({
          admin,
          requestId: twoFactorRequestId,
          ipAddress: normalizedRequestIp,
          userAgent
        });
      } catch (mailError) {
        console.error('Erro ao enviar 2FA admin:', mailError);
        await logAudit('ADMIN_LOGIN_2FA_DELIVERY_FAILED', {
          adminId: admin.id,
          email: admin.email,
          ipAddress: normalizedRequestIp,
          userAgent,
          error: mailError.message
        }, admin.id);
        return res.status(503).json({
          success: false,
          message: 'Nao foi possivel enviar o codigo de verificacao agora. Tente novamente em instantes.'
        });
      }
      await logAudit('ADMIN_LOGIN_2FA_REQUIRED', {
        adminId: admin.id,
        email: admin.email,
        ipAddress: normalizedRequestIp,
        userAgent
      }, admin.id);
      return res.status(202).json({
        success: false,
        requiresTwoFactor: true,
        twoFactorRequestId,
        message: `Codigo enviado para ${admin2faRecipient}.`
      });
      }
    }

    const { token, ipAddress: sessionIp, userAgent: sessionUserAgent } = await issueAdminSessionToken(req, admin);
    clearAttempts(ipAddress);
    await logAudit('ADMIN_LOGIN_SUCCESS', {
      adminId: admin.id,
      email: admin.email,
      ipAddress: sessionIp,
      userAgent: sessionUserAgent
    });
    const loginAnomaly = await registerAdminLoginEvent({
      adminId: admin.id,
      email: admin.email,
      ipAddress: sessionIp,
      userAgent: sessionUserAgent,
      source: 'admin-login'
    });
    if (loginAnomaly.triggered) {
      await logAudit('ADMIN_LOGIN_UNUSUAL_HOUR', loginAnomaly.details, admin.id);
    }

    res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });

  } catch (error) {
    console.error("Admin Login Error:", error);
    res.status(500).json({ success: false, message: 'Erro no servidor.' });
  }
});

router.post('/admin/login/verify-2fa', authLimiter, [
  body('twoFactorRequestId').trim().isLength({ min: 16, max: 64 }),
  body('twoFactorCode').trim().isLength({ min: 6, max: 6 }).isNumeric()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Codigo de verificacao invalido.' });
  }

  try {
    await ensureAdminTwoFactorTables();
    const { twoFactorRequestId, twoFactorCode } = req.body;
    const normalizedRequestIp = normalizeIp(getIpAddress(req));

    const [rows] = await db.query(
      `SELECT * FROM admin_login_2fa_codes
       WHERE request_id = ? AND consumed_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [twoFactorRequestId]
    );
    if (rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Solicitacao de verificacao invalida.' });
    }

    const challenge = rows[0];
    if (new Date(challenge.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'Codigo expirado. Faca login novamente.' });
    }
    if (Number(challenge.attempts) >= admin2faMaxAttempts) {
      return res.status(429).json({ success: false, message: 'Limite de tentativas excedido.' });
    }

    const expectedHash = hashAdminTwoFactorCode(twoFactorCode);
    if (expectedHash !== challenge.code_hash) {
      await db.query(
        'UPDATE admin_login_2fa_codes SET attempts = attempts + 1 WHERE id = ?',
        [challenge.id]
      );
      await logAudit('ADMIN_LOGIN_2FA_FAILED', {
        adminId: challenge.admin_id,
        ipAddress: normalizedRequestIp,
        requestId: twoFactorRequestId
      }, challenge.admin_id);
      return res.status(401).json({ success: false, message: 'Codigo de verificacao incorreto.' });
    }

    const [admins] = await db.query(
      'SELECT id, name, email, role, is_active FROM admin_users WHERE id = ?',
      [challenge.admin_id]
    );
    if (admins.length === 0 || !admins[0].is_active) {
      return res.status(403).json({ success: false, message: 'Administrador inativo.' });
    }
    const admin = admins[0];

    await db.query(
      'UPDATE admin_login_2fa_codes SET consumed_at = NOW() WHERE id = ?',
      [challenge.id]
    );
    await trustAdminIp(admin.id, normalizedRequestIp, 'trusted-via-2fa');
    const { token, ipAddress: sessionIp, userAgent: sessionUserAgent } = await issueAdminSessionToken(req, admin);
    clearAttempts(normalizedRequestIp);
    await logAudit('ADMIN_LOGIN_SUCCESS_2FA', {
      adminId: admin.id,
      email: admin.email,
      ipAddress: sessionIp,
      userAgent: sessionUserAgent
    }, admin.id);
    const loginAnomaly = await registerAdminLoginEvent({
      adminId: admin.id,
      email: admin.email,
      ipAddress: sessionIp,
      userAgent: sessionUserAgent,
      source: 'admin-login-2fa'
    });
    if (loginAnomaly.triggered) {
      await logAudit('ADMIN_LOGIN_UNUSUAL_HOUR', loginAnomaly.details, admin.id);
    }

    return res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('Admin 2FA verify error:', error);
    return res.status(500).json({ success: false, message: 'Erro no servidor.' });
  }
});

router.get('/admin/trusted-ips', authenticateAdminAccess, requireAdminFunctionPermission('manage_settings_security'), async (req, res) => {
  try {
    await ensureAdminTwoFactorTables();
    const [rows] = await db.query(
      `SELECT id, ip_address, label, created_at, last_used_at, is_active
       FROM admin_trusted_ips
       WHERE admin_id = ? AND is_active = 1
       ORDER BY last_used_at DESC, created_at DESC`,
      [req.admin.id]
    );
    const currentIp = normalizeIp(getIpAddress(req));
    res.json({
      success: true,
      trustedIps: rows.map((row) => ({
        id: row.id,
        ipAddress: row.ip_address,
        label: row.label || 'trusted-machine',
        createdAt: row.created_at,
        lastUsedAt: row.last_used_at,
        isCurrent: normalizeIp(row.ip_address) === currentIp
      }))
    });
  } catch (error) {
    console.error('Erro ao listar IPs confiáveis:', error);
    res.status(500).json({ success: false, message: 'Erro ao listar IPs confiáveis.' });
  }
});

router.delete('/admin/trusted-ips/:id', authenticateAdminAccess, requireAdminFunctionPermission('manage_settings_security'), async (req, res) => {
  const trustedIpId = Number(req.params.id);
  if (!Number.isInteger(trustedIpId) || trustedIpId <= 0) {
    return res.status(400).json({ success: false, message: 'Identificador inválido.' });
  }
  try {
    await ensureAdminTwoFactorTables();
    const [result] = await db.query(
      'UPDATE admin_trusted_ips SET is_active = 0 WHERE id = ? AND admin_id = ?',
      [trustedIpId, req.admin.id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'IP confiável não encontrado.' });
    }
    await logAudit('ADMIN_TRUSTED_IP_REVOKED', {
      adminId: req.admin.id,
      trustedIpId
    }, req.admin.id);
    return res.json({ success: true });
  } catch (error) {
    console.error('Erro ao revogar IP confiável:', error);
    return res.status(500).json({ success: false, message: 'Erro ao revogar IP confiável.' });
  }
});

router.delete('/admin/trusted-ips', authenticateAdminAccess, requireAdminFunctionPermission('manage_settings_security'), async (req, res) => {
  try {
    await ensureAdminTwoFactorTables();
    const [result] = await db.query(
      'UPDATE admin_trusted_ips SET is_active = 0 WHERE admin_id = ? AND is_active = 1',
      [req.admin.id]
    );
    await logAudit('ADMIN_TRUSTED_IPS_REVOKED_ALL', {
      adminId: req.admin.id,
      affectedRows: result.affectedRows || 0
    }, req.admin.id);
    return res.json({ success: true, revoked: result.affectedRows || 0 });
  } catch (error) {
    console.error('Erro ao revogar todos IPs confiáveis:', error);
    return res.status(500).json({ success: false, message: 'Erro ao revogar IPs confiáveis.' });
  }
});

router.get('/admin/verify', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });

    if (!decoded.isAdmin && !decoded.adminId) {
      return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }

    const adminId = decoded.adminId || decoded.id;
    const sessionId = decoded.sessionId;
    if (!sessionId) {
      return res.status(403).json({ success: false, message: 'Sessão inválida.' });
    }

    try {
      const [sessions] = await db.query(
        'SELECT id FROM admin_sessions WHERE admin_id = ? AND session_token = ? AND revoked_at IS NULL AND expires_at > NOW()',
        [adminId, sessionId]
      );
      if (sessions.length === 0) {
        return res.status(403).json({ success: false, message: 'Sessão expirada.' });
      }

      const [admins] = await db.query(
        'SELECT id, name, email, role, is_active FROM admin_users WHERE id = ?',
        [adminId]
      );
      if (admins.length === 0 || !admins[0].is_active) {
        return res.status(403).json({ success: false, message: 'Administrador não encontrado ou inativo.' });
      }
      const admin = admins[0];
      const accessMap = await getAdminAccessMap(db, [admin.id]);
      const resolvedAccess = resolveAdminAccess({
        role: admin.role,
        storedAccess: accessMap.get(admin.id)
      });

      res.json({
        success: true,
        admin: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          permissions: resolvedAccess.permissions,
          permissionsConfigured: resolvedAccess.permissionsConfigured,
          permissionsSource: resolvedAccess.permissionsSource
        }
      });
    } catch (error) {
      console.error('Erro ao verificar sessão admin:', error);
      res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
  });
});

router.post('/admin/logout', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });

    if (!decoded.isAdmin && !decoded.adminId) {
      return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }

    const adminId = decoded.adminId || decoded.id;
    const sessionId = decoded.sessionId;
    if (!sessionId) {
      return res.status(403).json({ success: false, message: 'Sessão inválida.' });
    }

    try {
      await db.query(
        'UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE admin_id = ? AND session_token = ?',
        [adminId, sessionId]
      );
      res.json({ success: true });
    } catch (error) {
      console.error('Erro ao revogar sessão admin:', error);
      res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
  });
});

router.post('/logout', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyUserJwt(token, async (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    if (!decoded?.id || decoded?.isAdmin) {
      return res.status(403).json({ success: false, message: 'Acesso inválido.' });
    }

    const sessionId = decoded.sessionId;
    if (!sessionId) {
      return res.status(403).json({ success: false, message: 'Sessão inválida.' });
    }

    try {
      await db.query('DELETE FROM user_sessions WHERE user_id = ? AND session_token = ?', [decoded.id, sessionId]);
      res.json({ success: true });
    } catch (error) {
      console.error('Erro ao encerrar sessão do usuário:', error);
      res.status(500).json({ success: false, message: 'Erro no servidor.' });
    }
  });
});

// GOOGLE LOGIN
router.post('/google', async (req, res) => {
  const { accessToken } = req.body;

  if (!accessToken) {
    return res.status(400).json({ success: false, message: 'Token de acesso não fornecido.' });
  }

  try {
    // Verify token and get user info from Google
    const googleResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!googleResponse.ok) {
      return res.status(401).json({ success: false, message: 'Token do Google inválido.' });
    }

    const googleUser = await googleResponse.json();
    const { email, name, sub: googleId, picture } = googleUser;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email não fornecido pelo Google.' });
    }

    try {
      const [oauthRows] = await db.query(
        'SELECT google_oauth_enabled FROM site_settings LIMIT 1'
      );
      if (oauthRows.length > 0) {
        const oauthEnabled = Number(oauthRows[0].google_oauth_enabled ?? 1) === 1;
        if (!oauthEnabled) {
          return res.status(403).json({ success: false, message: 'Login com Google está desativado.' });
        }
      }
    } catch (oauthSettingsError) {
      const code = String(oauthSettingsError?.code || '');
      const message = String(oauthSettingsError?.message || '').toLowerCase();
      const missingColumn = code === 'ER_BAD_FIELD_ERROR' || message.includes('unknown column');
      if (!missingColumn) {
        throw oauthSettingsError;
      }
    }

    // Check if user exists
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    
    let user;

    if (users.length > 0) {
      user = users[0];
      
      // Optional: Update Google ID if not present
      // await db.query('UPDATE users SET google_id = ? WHERE id = ?', [googleId, user.id]);
      
      if (!user.is_active) {
        return res.status(403).json({ success: false, message: 'Conta desativada.' });
      }
    } else {
      // Create new user
      const nameParts = name ? name.trim().split(' ') : ['Usuario', 'Google'];
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || '';
      
      // Generate random password
      const randomPassword = crypto.randomBytes(16).toString('hex');
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(randomPassword, salt);
      
      // Default values
      // Leave CPF as null since it's not provided by Google. User can fill it later in their profile.
      const cpf = null;
      const gender = 'nao_informar';
      const birthDate = null; // Let user fill it later

      const [result] = await db.query(
        `INSERT INTO users (first_name, last_name, email, password_hash, cpf, gender, birth_date, is_verified, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?, true, true)`,
        [firstName, lastName, email, passwordHash, cpf, gender, birthDate]
      );
      
      user = {
        id: result.insertId,
        first_name: firstName,
        last_name: lastName,
        email: email,
        cpf: cpf,
        phone: null,
        gender: gender,
        birth_date: birthDate,
        newsletter_optin: false,
        role: 'cliente'
      };
    }

    // Capture Session Info
    const userAgent = req.headers['user-agent'];
    const parser = new UAParser(userAgent);
    const result = parser.getResult();
    const deviceType = result.device.type || 'Desktop';
    const browser = `${result.browser.name || 'Unknown'} ${result.browser.version || ''}`;
    const os = `${result.os.name || 'Unknown'} ${result.os.version || ''}`;
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    // Generate Session ID
    const sessionId = crypto.randomUUID();

    // Store Session
    await db.query(
      `INSERT INTO user_sessions (user_id, session_token, device_type, browser, os, ip_address) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, sessionId, deviceType, browser, os, ipAddress]
    );

    // Fetch address
    const [addresses] = await db.query(
        `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC LIMIT 1`,
        [user.id]
    );
    const address = addresses.length > 0 ? addresses[0] : null;

    // Generate Token
    const token = signUserJwt({ id: user.id, sessionId, role: user.role || 'cliente' }, { expiresIn: '7d' });

    await logAudit('LOGIN_SUCCESS', {
      userId: user.id,
      email: user.email,
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255),
      provider: 'google'
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.first_name,
        surname: user.last_name,
        email: user.email,
        role: user.role || 'cliente',
        cpf: user.cpf,
        phone: user.phone,
        gender: user.gender,
        birthDate: user.birth_date,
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
    console.error("Google Login Error:", error);
    res.status(500).json({ success: false, message: `Erro no servidor durante login com Google: ${error.message}` });
  }
});

// FORGOT PASSWORD REQUEST
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Email inválido')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { email } = req.body;

  try {
    const [users] = await db.query('SELECT id, first_name FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      // For security, don't reveal if user exists
      return res.json({ success: true, message: 'Se o email estiver cadastrado, você receberá um link de recuperação.' });
    }

    const user = users[0];
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

    // Using verification_token for password reset
    await db.query(
      'UPDATE users SET verification_token = ?, verification_token_expires = ? WHERE id = ?',
      [resetToken, tokenExpires, user.id]
    );

    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/redefinir-senha?token=${resetToken}`;
    console.log('🔗 Link de recuperação gerado.');

    try {
      const { transporter, from } = await getTransporter();
      await transporter.sendMail({
        from: from,
        to: email,
        subject: 'Recuperação de Senha - Artesão Conectado',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #5c3c92;">Recuperação de Senha</h1>
            <p>Olá <strong>${user.first_name}</strong>,</p>
            <p>Recebemos uma solicitação para redefinir sua senha na Artesão Conectado.</p>
            <p>Clique no botão abaixo para criar uma nova senha:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}" style="background-color: #5c3c92; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Redefinir Minha Senha</a>
            </div>
            <p>Se o botão não funcionar, copie e cole o link abaixo no seu navegador:</p>
            <p style="color: #666; font-size: 14px;">${resetLink}</p>
            <p>Este link expira em 1 hora.</p>
            <p>Se você não solicitou esta alteração, por favor ignore este email.</p>
          </div>
        `
      });
    } catch (emailError) {
      console.error("Email send error:", emailError);
      // We still return success to not block the flow, but log the error. 
      // In dev environment without SMTP, this is expected.
    }

    res.json({ success: true, message: 'Se o email estiver cadastrado, você receberá um link de recuperação.' });

  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ success: false, message: 'Erro ao processar solicitação.' });
  }
});

// RESET PASSWORD
router.post('/reset-password', [
  body('token').notEmpty(),
  body('newPassword').isLength({ min: 8 }).withMessage('Senha deve ter no mínimo 8 caracteres')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { token, newPassword } = req.body;

  try {
    const [users] = await db.query(
      'SELECT id FROM users WHERE verification_token = ? AND verification_token_expires > NOW()',
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({ success: false, message: 'Token inválido ou expirado.' });
    }

    const user = users[0];
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await db.query(
      'UPDATE users SET password_hash = ?, verification_token = NULL, verification_token_expires = NULL WHERE id = ?',
      [hashedPassword, user.id]
    );

    await logAudit('PASSWORD_RESET', {
      userId: user.id,
      ipAddress: getIpAddress(req),
      userAgent: (req.headers['user-agent'] || '').slice(0, 255)
    });
    res.json({ success: true, message: 'Senha redefinida com sucesso!' });

  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ success: false, message: 'Erro ao redefinir senha.' });
  }
});

router.__private__ = {
  getTransporter,
  getAdminTwoFactorHashSecret
};

module.exports = router;
