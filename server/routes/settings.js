const express = require('express');
const router = express.Router();
const db = require('../database');
const nodemailer = require('nodemailer');
const { verifyAdminJwt } = require('../jwt');
let oauthColumnsReady = false;

const ensureOAuthColumns = async () => {
  if (oauthColumnsReady) return;
  const columns = [
    { name: 'google_oauth_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT 1" },
    { name: 'google_client_id', ddl: "VARCHAR(255) NULL" },
    { name: 'google_support_email', ddl: "VARCHAR(255) NULL" },
    { name: 'google_allowed_domain', ddl: "VARCHAR(255) NULL" }
  ];
  for (const column of columns) {
    try {
      await db.query(`ALTER TABLE site_settings ADD COLUMN ${column.name} ${column.ddl}`);
    } catch (error) {
      const code = String(error?.code || '');
      const msg = String(error?.message || '').toLowerCase();
      const alreadyExists = code === 'ER_DUP_FIELDNAME' || msg.includes('duplicate column name');
      if (!alreadyExists) {
        throw error;
      }
    }
  }
  oauthColumnsReady = true;
};

const authenticateAdmin = (req, res, next) => {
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

    try {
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

      try {
        await db.query(
          'UPDATE admin_sessions SET last_active = CURRENT_TIMESTAMP WHERE admin_id = ? AND session_token = ?',
          [adminId, sessionId]
        );
      } catch (touchError) {
        const code = String(touchError?.code || '');
        const message = String(touchError?.message || '').toLowerCase();
        const missingLastActive = code === 'ER_BAD_FIELD_ERROR' || message.includes('unknown column') || message.includes('last_active');
        if (!missingLastActive) {
          throw touchError;
        }
      }

      const [admins] = await db.query('SELECT id FROM admin_users WHERE id = ? AND is_active = 1', [adminId]);
      if (admins.length === 0) {
        return res.status(403).json({ success: false, message: 'Administrador não encontrado ou inativo.' });
      }

      req.adminId = adminId;
      next();
    } catch (dbError) {
      console.error('Database error in auth middleware:', dbError);
      return res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
    }
  });
};

// POST test-email
router.post('/test-email', authenticateAdmin, async (req, res) => {
  const { 
    type = 'transactional', // 'transactional', 'newsletter', 'orders'
    smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from,
    newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from,
    orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from
  } = req.body;

  try {
    let host, port, user, pass, secure, from;

    if (type === 'newsletter') {
        host = newsletter_smtp_host;
        port = newsletter_smtp_port;
        user = newsletter_smtp_user;
        pass = newsletter_smtp_pass;
        secure = newsletter_smtp_secure;
        from = newsletter_email_from;
    } else if (type === 'orders') {
        host = orders_smtp_host;
        port = orders_smtp_port;
        user = orders_smtp_user;
        pass = orders_smtp_pass;
        secure = orders_smtp_secure;
        from = orders_email_from;
    } else {
        host = smtp_host;
        port = smtp_port;
        user = smtp_user;
        pass = smtp_pass;
        secure = smtp_secure;
        from = email_from;
    }

    // Se a senha não foi enviada (campo vazio no form), buscar do banco
    let passwordToUse = pass;
    if (!passwordToUse) {
        const [rows] = await db.query('SELECT smtp_pass, newsletter_smtp_pass, orders_smtp_pass FROM site_settings LIMIT 1');
        if (rows.length > 0) {
            if (type === 'newsletter') passwordToUse = rows[0].newsletter_smtp_pass;
            else if (type === 'orders') passwordToUse = rows[0].orders_smtp_pass;
            else passwordToUse = rows[0].smtp_pass;
        }
    }

    if (!passwordToUse) {
        return res.status(400).json({ message: 'Senha SMTP necessária para teste.' });
    }

    const transporter = nodemailer.createTransport({
      host: host,
      port: port,
      secure: port == 465, 
      auth: {
        user: user,
        pass: passwordToUse,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.verify();

    // Send test email
    await transporter.sendMail({
        from: from || user,
        to: user, // Send to self (the account being tested)
        subject: `Teste de Configuração SMTP (${type}) - BIBIMIX`,
        text: 'Se você recebeu este e-mail, suas configurações SMTP estão corretas e funcionando!'
    });

    res.json({ success: true, message: 'Conexão bem-sucedida e e-mail de teste enviado!' });

  } catch (error) {
    console.error('SMTP Test Error:', error);
    res.status(500).json({ message: `Falha no teste: ${error.message}` });
  }
});

// GET public settings (for frontend checkout/layout)
router.get('/public', async (req, res) => {
  try {
    await ensureOAuthColumns();
    const [rows] = await db.query(`
      SELECT
        mp_public_key,
        email_from,
        site_name AS siteName,
        contact_email AS contactEmail,
        header_logo AS headerLogo,
        header_background AS headerBackground,
        nav_background AS navBackground,
        header_frieze AS headerFrieze,
        footer_logo AS footerLogo,
        footer_background AS footerBackground,
        footer_text_color AS footerTextColor,
        instagram_icon AS instagramIcon,
        tiktok_icon AS tiktokIcon,
        youtube_icon AS youtubeIcon,
        shopee_icon AS shopeeIcon,
        mercadolivre_icon AS mercadolivreIcon,
        amazon_icon AS amazonIcon,
        home_button_effects AS homeButtonsEffects,
        search_bar_style AS searchBarStyle,
        header_stars_effect AS headerStarsEffect,
        google_oauth_enabled AS googleOauthEnabled,
        google_client_id AS googleClientId,
        google_support_email AS googleSupportEmail,
        google_allowed_domain AS googleAllowedDomain,
        main_background AS mainBackground,
        titles_style AS titlesStyle,
        theme_colors AS themeColors,
        scrollbar,
        top_bar_items AS topBarItems,
        nav_items AS navItems,
        nav_hidden_ids AS navHiddenIds
  FROM site_settings
  LIMIT 1
`);
if (rows.length > 0) {
  const settings = rows[0];
  settings.googleOauthEnabled = Boolean(Number(settings.googleOauthEnabled ?? 1));
  settings.topBarItems = parseJsonField(settings.topBarItems, []);
  settings.navItems = parseJsonField(settings.navItems, []);
  settings.navHiddenIds = parseJsonField(settings.navHiddenIds, []);
  settings.navBackground = parseMixedField(settings.navBackground);
  settings.headerBackground = parseMixedField(settings.headerBackground);
  settings.footerBackground = parseMixedField(settings.footerBackground);
  settings.headerFrieze = parseJsonField(settings.headerFrieze, null);
  settings.scrollbar = parseJsonField(settings.scrollbar, null);
  settings.homeButtonsEffects = parseJsonField(settings.homeButtonsEffects, null);
  settings.searchBarStyle = parseJsonField(settings.searchBarStyle, null);
      settings.headerStarsEffect = parseJsonField(settings.headerStarsEffect, null);
      settings.mainBackground = parseJsonField(settings.mainBackground, null);
      settings.titlesStyle = parseJsonField(settings.titlesStyle, null);
      settings.themeColors = parseJsonField(settings.themeColors, null);
      res.json(settings);
} else {
      res.json({});
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro ao buscar configurações públicas.' });
  }
});

const parseJsonField = (value, fallback) => {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
};

const serializeJsonField = (value, fallback) => {
  if (value === undefined) return null;
  if (typeof value === 'string') return value;
  return JSON.stringify(value ?? fallback);
};

const parseMixedField = (value) => {
  if (!value) return value;
  try {
    const parsed = JSON.parse(value);
    // Se for apenas um número ou booleano, talvez queiramos manter como está ou não,
    // mas para navBackground esperamos objeto ou string url.
    return parsed;
  } catch {
    return value;
  }
};

// GET settings (admin only - should add middleware ideally)
router.get('/', authenticateAdmin, async (req, res) => {
  try {
    await ensureOAuthColumns();
    const [rows] = await db.query(`
      SELECT
        id,
        smtp_host,
        smtp_port,
        smtp_user,
        smtp_pass,
        smtp_secure,
        email_from,
        newsletter_smtp_host,
        newsletter_smtp_port,
        newsletter_smtp_user,
        newsletter_smtp_pass,
        newsletter_smtp_secure,
        newsletter_email_from,
        orders_smtp_host,
        orders_smtp_port,
        orders_smtp_user,
        orders_smtp_pass,
        orders_smtp_secure,
        orders_email_from,
        orders_notification_email,
        mp_public_key,
        mp_access_token,
        site_name AS siteName,
        contact_email AS contactEmail,
        header_logo AS headerLogo,
        header_background AS headerBackground,
        nav_background AS navBackground,
        header_frieze AS headerFrieze,
        footer_logo AS footerLogo,
        footer_background AS footerBackground,
        footer_text_color AS footerTextColor,
        instagram_icon AS instagramIcon,
        tiktok_icon AS tiktokIcon,
        youtube_icon AS youtubeIcon,
        shopee_icon AS shopeeIcon,
        mercadolivre_icon AS mercadolivreIcon,
        amazon_icon AS amazonIcon,
        home_button_effects AS homeButtonsEffects,
        search_bar_style AS searchBarStyle,
        header_stars_effect AS headerStarsEffect,
        google_oauth_enabled AS googleOauthEnabled,
        google_client_id AS googleClientId,
        google_support_email AS googleSupportEmail,
        google_allowed_domain AS googleAllowedDomain,
        main_background AS mainBackground,
        titles_style AS titlesStyle,
        theme_colors AS themeColors,
        scrollbar,
        top_bar_items AS topBarItems,
        nav_items AS navItems,
        nav_hidden_ids AS navHiddenIds,
        created_at,
        updated_at
      FROM site_settings
      LIMIT 1
    `);
    if (rows.length > 0) {
      const settings = rows[0];
      settings.googleOauthEnabled = Boolean(Number(settings.googleOauthEnabled ?? 1));
      settings.topBarItems = parseJsonField(settings.topBarItems, []);
      settings.navItems = parseJsonField(settings.navItems, []);
      settings.navHiddenIds = parseJsonField(settings.navHiddenIds, []);
      settings.navBackground = parseMixedField(settings.navBackground);
      settings.headerBackground = parseMixedField(settings.headerBackground);
      settings.footerBackground = parseMixedField(settings.footerBackground);
      settings.headerFrieze = parseJsonField(settings.headerFrieze, null);
      settings.scrollbar = parseJsonField(settings.scrollbar, null);
      settings.homeButtonsEffects = parseJsonField(settings.homeButtonsEffects, null);
      settings.searchBarStyle = parseJsonField(settings.searchBarStyle, null);
      settings.headerStarsEffect = parseJsonField(settings.headerStarsEffect, null);
      settings.mainBackground = parseJsonField(settings.mainBackground, null);
      settings.titlesStyle = parseJsonField(settings.titlesStyle, null);
      settings.themeColors = parseJsonField(settings.themeColors, null);
      res.json(settings);
    } else {
      res.json({});
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro ao buscar configurações.' });
  }
});

// PUT settings
router.put('/', authenticateAdmin, async (req, res) => {
  const { 
    smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from,
    newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from,
    orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email,
    mp_public_key, mp_access_token,
    siteName, contactEmail,
    headerLogo, headerBackground, navBackground, headerFrieze, footerLogo, footerBackground, footerTextColor, scrollbar,
    topBarItems, navItems, navHiddenIds,
    instagramIcon, tiktokIcon, youtubeIcon, shopeeIcon, mercadolivreIcon, amazonIcon,
    homeButtonsEffects,
    searchBarStyle,
    headerStarsEffect,
    mainBackground,
    titlesStyle,
    themeColors
    , googleOauthEnabled, googleClientId, googleSupportEmail, googleAllowedDomain
  } = req.body;
  const hasField = (field) => Object.prototype.hasOwnProperty.call(req.body, field);
  const pickPayload = (field, fallbackValue) => (hasField(field) ? req.body[field] : fallbackValue);

  try {
    await ensureOAuthColumns();
    const [rows] = await db.query('SELECT * FROM site_settings LIMIT 1');
    
    if (rows.length > 0) {
      const current = rows[0];
      const topBarItemsJson = serializeJsonField(pickPayload('topBarItems', current.top_bar_items), []);
      const navItemsJson = serializeJsonField(pickPayload('navItems', current.nav_items), []);
      const navHiddenIdsJson = serializeJsonField(pickPayload('navHiddenIds', current.nav_hidden_ids), []);
      const navBackgroundJson = serializeJsonField(pickPayload('navBackground', current.nav_background), '');
      const headerBackgroundJson = serializeJsonField(pickPayload('headerBackground', current.header_background), '');
      const mainBackgroundJson = serializeJsonField(pickPayload('mainBackground', current.main_background), null);
      const titlesStyleJson = serializeJsonField(pickPayload('titlesStyle', current.titles_style), null);
      const themeColorsJson = serializeJsonField(pickPayload('themeColors', current.theme_colors), null);
      const footerBackgroundJson = serializeJsonField(pickPayload('footerBackground', current.footer_background), '');
      const headerFriezeJson = serializeJsonField(pickPayload('headerFrieze', current.header_frieze), null);
      const scrollbarJson = serializeJsonField(pickPayload('scrollbar', current.scrollbar), null);
      const homeButtonsEffectsJson = serializeJsonField(pickPayload('homeButtonsEffects', current.home_button_effects), null);
      const searchBarStyleJson = serializeJsonField(pickPayload('searchBarStyle', current.search_bar_style), null);
      const headerStarsEffectJson = serializeJsonField(pickPayload('headerStarsEffect', current.header_stars_effect), null);
      const params = [
        pickPayload('smtp_host', current.smtp_host),
        pickPayload('smtp_port', current.smtp_port),
        pickPayload('smtp_user', current.smtp_user),
        pickPayload('smtp_secure', current.smtp_secure),
        pickPayload('email_from', current.email_from),
        pickPayload('newsletter_smtp_host', current.newsletter_smtp_host),
        pickPayload('newsletter_smtp_port', current.newsletter_smtp_port),
        pickPayload('newsletter_smtp_user', current.newsletter_smtp_user),
        pickPayload('newsletter_smtp_secure', current.newsletter_smtp_secure),
        pickPayload('newsletter_email_from', current.newsletter_email_from),
        pickPayload('orders_smtp_host', current.orders_smtp_host),
        pickPayload('orders_smtp_port', current.orders_smtp_port),
        pickPayload('orders_smtp_user', current.orders_smtp_user),
        pickPayload('orders_smtp_secure', current.orders_smtp_secure),
        pickPayload('orders_email_from', current.orders_email_from),
        pickPayload('orders_notification_email', current.orders_notification_email),
        pickPayload('mp_public_key', current.mp_public_key),
        Number(Boolean(pickPayload('googleOauthEnabled', current.google_oauth_enabled ?? 1))),
        pickPayload('googleClientId', current.google_client_id ?? null),
        pickPayload('googleSupportEmail', current.google_support_email ?? null),
        pickPayload('googleAllowedDomain', current.google_allowed_domain ?? null),
        pickPayload('siteName', current.site_name || 'BibiMix') || 'BibiMix',
        pickPayload('contactEmail', current.contact_email || 'contato@bibimix.com.br') || 'contato@bibimix.com.br',
        pickPayload('headerLogo', current.header_logo ?? '') ?? '',
        headerBackgroundJson,
        navBackgroundJson,
        headerFriezeJson,
        scrollbarJson,
        homeButtonsEffectsJson,
        searchBarStyleJson,
        headerStarsEffectJson,
        mainBackgroundJson,
        titlesStyleJson,
        themeColorsJson,
        pickPayload('footerLogo', current.footer_logo ?? '') ?? '',
        footerBackgroundJson,
        pickPayload('footerTextColor', current.footer_text_color ?? '#ffffff') ?? '#ffffff',
        topBarItemsJson,
        navItemsJson,
        navHiddenIdsJson,
        pickPayload('instagramIcon', current.instagram_icon ?? '') ?? '',
        pickPayload('tiktokIcon', current.tiktok_icon ?? '') ?? '',
        pickPayload('youtubeIcon', current.youtube_icon ?? '') ?? '',
        pickPayload('shopeeIcon', current.shopee_icon ?? '') ?? '',
        pickPayload('mercadolivreIcon', current.mercadolivre_icon ?? '') ?? '',
        pickPayload('amazonIcon', current.amazon_icon ?? '') ?? '',
        hasField('smtp_pass') && smtp_pass ? smtp_pass : null,
        hasField('newsletter_smtp_pass') && newsletter_smtp_pass ? newsletter_smtp_pass : null,
        hasField('orders_smtp_pass') && orders_smtp_pass ? orders_smtp_pass : null,
        hasField('mp_access_token') && mp_access_token ? mp_access_token : null,
        current.id
      ];

      await db.query(
        `UPDATE site_settings SET 
          smtp_host=?, smtp_port=?, smtp_user=?, smtp_secure=?, email_from=?, 
          newsletter_smtp_host=?, newsletter_smtp_port=?, newsletter_smtp_user=?, newsletter_smtp_secure=?, newsletter_email_from=?,
          orders_smtp_host=?, orders_smtp_port=?, orders_smtp_user=?, orders_smtp_secure=?, orders_email_from=?, orders_notification_email=?,
          mp_public_key=?,
          google_oauth_enabled=?,
          google_client_id=?,
          google_support_email=?,
          google_allowed_domain=?,
          site_name=?,
          contact_email=?,
          header_logo=?,
          header_background=?,
          nav_background=?,
          header_frieze=?,
          scrollbar=?,
          home_button_effects=?,
          search_bar_style=?,
          header_stars_effect=?,
          main_background=?,
          titles_style=?,
          theme_colors=?,
          footer_logo=?,
          footer_background=?,
          footer_text_color=?,
          top_bar_items=?,
          nav_items=?,
          nav_hidden_ids=?,
          instagram_icon=?,
          tiktok_icon=?,
          youtube_icon=?,
          shopee_icon=?,
          mercadolivre_icon=?,
          amazon_icon=?,
          smtp_pass=COALESCE(?, smtp_pass),
          newsletter_smtp_pass=COALESCE(?, newsletter_smtp_pass),
          orders_smtp_pass=COALESCE(?, orders_smtp_pass),
          mp_access_token=COALESCE(?, mp_access_token),
          updated_at=NOW()
         WHERE id=?`,
        params
      );
    } else {
      const topBarItemsJson = serializeJsonField(topBarItems, []);
      const navItemsJson = serializeJsonField(navItems, []);
      const navHiddenIdsJson = serializeJsonField(navHiddenIds, []);
      const navBackgroundJson = serializeJsonField(navBackground, '');
      const headerBackgroundJson = serializeJsonField(headerBackground, '');
      const mainBackgroundJson = serializeJsonField(mainBackground, null);
      const titlesStyleJson = serializeJsonField(titlesStyle, null);
      const themeColorsJson = serializeJsonField(themeColors, null);
      const footerBackgroundJson = serializeJsonField(footerBackground, '');
      const headerFriezeJson = serializeJsonField(headerFrieze, null);
      const scrollbarJson = serializeJsonField(scrollbar, null);
      const homeButtonsEffectsJson = serializeJsonField(homeButtonsEffects, null);
      const searchBarStyleJson = serializeJsonField(searchBarStyle, null);
      await db.query(
        'INSERT INTO site_settings (smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from, newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from, orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email, mp_public_key, mp_access_token, google_oauth_enabled, google_client_id, google_support_email, google_allowed_domain, header_logo, header_background, nav_background, header_frieze, scrollbar, home_button_effects, search_bar_style, main_background, titles_style, theme_colors, footer_logo, footer_background, footer_text_color, top_bar_items, nav_items, nav_hidden_ids) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from,
          newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from,
          orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email,
          mp_public_key, mp_access_token,
          Number(Boolean(googleOauthEnabled ?? true)),
          googleClientId || null,
          googleSupportEmail || null,
          googleAllowedDomain || null,
          headerLogo ?? '',
          headerBackgroundJson,
          navBackgroundJson,
          headerFriezeJson,
          scrollbarJson,
          homeButtonsEffectsJson,
          searchBarStyleJson,
          mainBackgroundJson,
          titlesStyleJson,
          themeColorsJson,
          footerLogo ?? '',
          footerBackgroundJson,
          footerTextColor ?? '#ffffff',
          topBarItemsJson,
          navItemsJson,
          navHiddenIdsJson
        ]
      );
    }
    res.json({ success: true, message: 'Configurações salvas com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro ao salvar configurações.' });
  }
});

module.exports = router;
