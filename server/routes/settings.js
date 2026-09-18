﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿const express = require('express');
const router = express.Router();
const db = require('../database');
const nodemailer = require('nodemailer');
const {
  ensureAdminContext,
  requireAnyAdminPermission,
  requireAdminFunctionPermission,
  hasScreenPermission,
  hasFunctionPermission
} = require('../middleware/adminAccess');
const { sanitizeLegalSectionsPayload, sanitizeLegalSettingsPayload } = require('../services/legalContentSanitizer');
const cache = require('../cache');
let settingsColumnsReady = false;
const SETTINGS_PUBLIC_CACHE_KEY = 'settings_public';
const MAINTENANCE_CACHE_KEY = 'maintenance_config';

const CATEGORY_SHOWCASE_SETTINGS_FIELDS = ['categoryShowcases'];
const NAV_SETTINGS_FIELDS = [
  'headerLogo', 'headerBackground', 'navBackground', 'headerFrieze', 'navItems', 'navHiddenIds', 'browserTabText'
];
const TOPBAR_SETTINGS_FIELDS = ['topBarItems'];
const VISUAL_SETTINGS_FIELDS = [
  'siteName', 'contactEmail', 'footerLogo', 'footerBackground', 'footerTextColor', 'scrollbar',
  'instagramIcon', 'tiktokIcon', 'youtubeIcon', 'shopeeIcon', 'mercadolivreIcon', 'amazonIcon',
  'instagramUrl', 'tiktokUrl', 'youtubeUrl', 'shopeeUrl', 'mercadolivreUrl', 'amazonUrl',
  'instagramIconEnabled', 'tiktokIconEnabled', 'youtubeIconEnabled', 'shopeeIconEnabled', 'mercadolivreIconEnabled', 'amazonIconEnabled',
  'homeButtonsEffects', 'productCardStyle', 'homeLooseCardsEnabled', 'productAddButtonMode',
  'searchBarStyle', 'headerStarsEffect', 'mainBackground', 'titlesStyle', 'themeColors'
];
const VIRTUAL_TRY_ON_SETTINGS_FIELDS = ['virtualTryOnSettings'];
const EMAIL_SETTINGS_FIELDS = [
  'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_secure', 'email_from',
  'newsletter_smtp_host', 'newsletter_smtp_port', 'newsletter_smtp_user', 'newsletter_smtp_pass', 'newsletter_smtp_secure', 'newsletter_email_from',
  'orders_smtp_host', 'orders_smtp_port', 'orders_smtp_user', 'orders_smtp_pass', 'orders_smtp_secure', 'orders_email_from', 'orders_notification_email'
];
const OAUTH_GOOGLE_SETTINGS_FIELDS = ['googleOauthEnabled', 'googleClientId', 'googleSupportEmail', 'googleAllowedDomain'];
const PAYMENT_SETTINGS_FIELDS = ['mp_public_key', 'mp_access_token'];
const MAINTENANCE_SETTINGS_FIELDS = [
  'maintenanceEnabled', 'maintenanceTitle', 'maintenanceMessage', 'maintenanceEstimatedEnd', 'maintenanceShowContact',
  'maintenanceContactEmail', 'maintenanceContactPhone', 'maintenanceCtaLabel', 'maintenanceCtaUrl',
  'maintenanceScheduleEnabled', 'maintenanceWindowStart', 'maintenanceWindowEnd', 'maintenanceIpWhitelist'
];
const LEGAL_SETTINGS_FIELDS = ['privacyPolicyText', 'termsOfServiceText'];
const CUSTOMER_SETTINGS_FIELDS = ['customerDashboardSettings'];
const SETTINGS_ROUTE_ACCESS_FUNCTIONS = [
  'manage_settings_category_showcases',
  'manage_settings_banners',
  'manage_settings_search_trends',
  'manage_settings_virtual_try_on',
  'manage_settings_nav',
  'manage_settings_topbar',
  'manage_settings_visual',
  'manage_settings_email',
  'manage_settings_maintenance',
  'manage_settings_oauth_google',
  'manage_settings_security',
  'manage_settings_olist',
  'manage_settings_legal',
  'manage_settings_customers',
  'manage_settings_admin_users'
];

const SETTINGS_GROUPS = [
  {
    name: 'category_showcases',
    fields: CATEGORY_SHOWCASE_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_category_showcases')
  },
  {
    name: 'nav',
    fields: NAV_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_nav')
  },
  {
    name: 'topbar',
    fields: TOPBAR_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_topbar')
  },
  {
    name: 'visual',
    fields: VISUAL_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_visual')
  },
  {
    name: 'virtual_try_on',
    fields: VIRTUAL_TRY_ON_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_virtual_try_on')
  },
  {
    name: 'email',
    fields: EMAIL_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_email')
  },
  {
    name: 'oauth_google',
    fields: OAUTH_GOOGLE_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_oauth_google')
  },
  {
    name: 'payments',
    fields: PAYMENT_SETTINGS_FIELDS,
    allowed: (req) => hasScreenPermission(req, 'payments')
  },
  {
    name: 'security',
    fields: MAINTENANCE_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_maintenance')
  },
  {
    name: 'legal',
    fields: LEGAL_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_legal')
  },
  {
    name: 'customers',
    fields: CUSTOMER_SETTINGS_FIELDS,
    allowed: (req) => hasFunctionPermission(req, 'manage_settings_customers')
  }
];

const parseTimestamp = (value) => {
  if (!value) return null;
  const ts = new Date(value).getTime();
  return Number.isFinite(ts) ? ts : null;
};

const computeMaintenanceActive = (settings) => {
  const manualEnabled = Boolean(Number(settings.maintenanceEnabled ?? 0));
  const scheduleEnabled = Boolean(Number(settings.maintenanceScheduleEnabled ?? 0));
  const startTs = parseTimestamp(settings.maintenanceWindowStart);
  const endTs = parseTimestamp(settings.maintenanceWindowEnd);
  const now = Date.now();
  const scheduleActive = scheduleEnabled && startTs !== null && now >= startTs && (endTs === null || now <= endTs);
  return manualEnabled || scheduleActive;
};

const getRequestIpAddress = (req) => {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.ip || req.connection?.remoteAddress || '';
};

const normalizeIpAddress = (rawIp) => String(rawIp || '').trim().replace(/^::ffff:/, '');

const ipv4ToInt = (ip) => {
  const parts = String(ip || '').split('.').map((v) => Number(v));
  if (parts.length !== 4 || parts.some((v) => !Number.isInteger(v) || v < 0 || v > 255)) return null;
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
};

const ipMatchesWhitelistEntry = (ipAddress, rawEntry) => {
  const ip = normalizeIpAddress(ipAddress);
  const entry = normalizeIpAddress(rawEntry);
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

const parseIpWhitelist = (rawValue) =>
  String(rawValue || '')
    .split(/[\n,;\r\t ]+/)
    .map((value) => value.trim())
    .filter(Boolean);

const normalizeCategoryKey = (value) => String(value || '')
  .trim()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '');

const isActiveCategory = (value) => {
  if (value === null || value === undefined || value === '') return true;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['0', 'false', 'off', 'no'].includes(normalized)) return false;
  if (['1', 'true', 'on', 'yes'].includes(normalized)) return true;
  return Boolean(value);
};

const filterRestrictedNavItems = (navItems, categories) => {
  const sourceNavItems = Array.isArray(navItems) ? navItems : [];
  const sourceCategories = Array.isArray(categories) ? categories : [];
  const restrictedKeys = new Set(
    sourceCategories
      .filter((category) => !isActiveCategory(category?.is_active))
      .flatMap((category) => [
        normalizeCategoryKey(category?.id),
        normalizeCategoryKey(category?.slug),
        normalizeCategoryKey(category?.name)
      ])
      .filter(Boolean)
  );
  if (restrictedKeys.size === 0) return sourceNavItems;
  return sourceNavItems.filter((item) => {
    const itemIdKey = normalizeCategoryKey(item?.id);
    const itemLabelKey = normalizeCategoryKey(item?.label);
    return !restrictedKeys.has(itemIdKey) && !restrictedKeys.has(itemLabelKey);
  });
};

const normalizeNavItemsOrder = (navItems) => {
  const sourceNavItems = Array.isArray(navItems) ? navItems : [];
  return sourceNavItems
    .map((item, index) => ({
      ...item,
      _originalIndex: index,
      _resolvedOrder: Number.isFinite(Number(item?.order))
        ? Math.max(1, Math.round(Number(item.order)))
        : (index + 1)
    }))
    .sort((a, b) => a._resolvedOrder - b._resolvedOrder || a._originalIndex - b._originalIndex)
    .map(({ _originalIndex, _resolvedOrder, ...item }, index) => ({
      ...item,
      order: index + 1
    }));
};

const pickAllowedSettingsFields = (req, payload) => {
  const allowedFields = new Set(
    SETTINGS_GROUPS
      .filter((group) => group.allowed(req))
      .flatMap((group) => group.fields)
  );

  const filtered = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      filtered[field] = payload[field];
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'maintenanceActive') && hasFunctionPermission(req, 'manage_settings_maintenance')) {
    filtered.maintenanceActive = payload.maintenanceActive;
  }

  return filtered;
};

const sanitizeSensitiveSettingsResponse = (payload) => {
  const nextPayload = { ...payload };
  if (Object.prototype.hasOwnProperty.call(nextPayload, 'smtp_pass')) nextPayload.smtp_pass = '';
  if (Object.prototype.hasOwnProperty.call(nextPayload, 'newsletter_smtp_pass')) nextPayload.newsletter_smtp_pass = '';
  if (Object.prototype.hasOwnProperty.call(nextPayload, 'orders_smtp_pass')) nextPayload.orders_smtp_pass = '';
  if (Object.prototype.hasOwnProperty.call(nextPayload, 'mp_access_token')) {
    nextPayload.mp_access_token = nextPayload.mp_access_token ? '__configured__' : '';
  }
  return nextPayload;
};

const getForbiddenSettingsGroups = (req, body) => SETTINGS_GROUPS
  .filter((group) => group.fields.some((field) => Object.prototype.hasOwnProperty.call(body, field)))
  .filter((group) => !group.allowed(req))
  .map((group) => group.name);

const ensureSettingsColumns = async () => {
  if (settingsColumnsReady) return;
  const columns = [
    { name: 'smtp_host', ddl: "VARCHAR(255) NULL" },
    { name: 'smtp_port', ddl: "INT NULL" },
    { name: 'smtp_user', ddl: "VARCHAR(255) NULL" },
    { name: 'smtp_pass', ddl: "VARCHAR(255) NULL" },
    { name: 'smtp_secure', ddl: "TINYINT(1) NULL DEFAULT '0'" },
    { name: 'email_from', ddl: "VARCHAR(255) NULL" },
    { name: 'newsletter_smtp_host', ddl: "VARCHAR(255) NULL" },
    { name: 'newsletter_smtp_port', ddl: "INT NULL" },
    { name: 'newsletter_smtp_user', ddl: "VARCHAR(255) NULL" },
    { name: 'newsletter_smtp_pass', ddl: "VARCHAR(255) NULL" },
    { name: 'newsletter_smtp_secure', ddl: "TINYINT(1) NULL DEFAULT '0'" },
    { name: 'newsletter_email_from', ddl: "VARCHAR(255) NULL" },
    { name: 'mp_public_key', ddl: "VARCHAR(255) NULL" },
    { name: 'mp_access_token', ddl: "VARCHAR(255) NULL" },
    { name: 'orders_smtp_host', ddl: "VARCHAR(255) NULL" },
    { name: 'orders_smtp_port', ddl: "INT NULL" },
    { name: 'orders_smtp_user', ddl: "VARCHAR(255) NULL" },
    { name: 'orders_smtp_pass', ddl: "VARCHAR(255) NULL" },
    { name: 'orders_smtp_secure', ddl: "TINYINT(1) NULL DEFAULT '0'" },
    { name: 'orders_email_from', ddl: "VARCHAR(255) NULL" },
    { name: 'orders_notification_email', ddl: "VARCHAR(255) NULL" },
    { name: 'header_logo', ddl: "VARCHAR(500) NULL" },
    { name: 'header_background', ddl: "VARCHAR(500) NULL" },
    { name: 'nav_background', ddl: "VARCHAR(500) NULL" },
    { name: 'footer_logo', ddl: "VARCHAR(500) NULL" },
    { name: 'top_bar_items', ddl: "TEXT NULL" },
    { name: 'nav_items', ddl: "TEXT NULL" },
    { name: 'nav_hidden_ids', ddl: "TEXT NULL" },
    { name: 'header_frieze', ddl: "TEXT NULL" },
    { name: 'scrollbar', ddl: "TEXT NULL" },
    { name: 'footer_background', ddl: "TEXT NULL" },
    { name: 'footer_text_color', ddl: "VARCHAR(20) NULL DEFAULT '#ffffff'" },
    { name: 'instagram_icon', ddl: "VARCHAR(500) NULL" },
    { name: 'tiktok_icon', ddl: "VARCHAR(500) NULL" },
    { name: 'youtube_icon', ddl: "VARCHAR(500) NULL" },
    { name: 'shopee_icon', ddl: "VARCHAR(500) NULL" },
    { name: 'mercadolivre_icon', ddl: "VARCHAR(500) NULL" },
    { name: 'amazon_icon', ddl: "VARCHAR(500) NULL" },
    { name: 'instagram_icon_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'tiktok_icon_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'youtube_icon_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'shopee_icon_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'mercadolivre_icon_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'amazon_icon_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'home_button_effects', ddl: "TEXT NULL" },
    { name: 'product_card_style', ddl: "TEXT NULL" },
    { name: 'search_bar_style', ddl: "TEXT NULL" },
    { name: 'header_stars_effect', ddl: "TEXT NULL" },
    { name: 'main_background', ddl: "TEXT NULL" },
    { name: 'titles_style', ddl: "TEXT NULL" },
    { name: 'theme_colors', ddl: "TEXT NULL" },
    { name: 'site_name', ddl: "VARCHAR(255) NULL DEFAULT 'Artesão Conectado'" },
    { name: 'contact_email', ddl: "VARCHAR(255) NULL DEFAULT 'contato@ArtesaoConectado.com.br'" },
    { name: 'google_oauth_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'google_client_id', ddl: "VARCHAR(255) NULL" },
    { name: 'google_support_email', ddl: "VARCHAR(255) NULL" },
    { name: 'google_allowed_domain', ddl: "VARCHAR(255) NULL" },
    { name: 'maintenance_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '0'" },
    { name: 'maintenance_title', ddl: "VARCHAR(180) NULL" },
    { name: 'maintenance_message', ddl: "TEXT NULL" },
    { name: 'maintenance_estimated_end', ddl: "DATETIME NULL" },
    { name: 'maintenance_show_contact', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'maintenance_contact_email', ddl: "VARCHAR(255) NULL" },
    { name: 'maintenance_contact_phone', ddl: "VARCHAR(60) NULL" },
    { name: 'maintenance_cta_label', ddl: "VARCHAR(120) NULL" },
    { name: 'maintenance_cta_url', ddl: "VARCHAR(500) NULL" },
    { name: 'maintenance_schedule_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '0'" },
    { name: 'maintenance_window_start', ddl: "DATETIME NULL" },
    { name: 'maintenance_window_end', ddl: "DATETIME NULL" },
    { name: 'maintenance_ip_whitelist', ddl: "TEXT NULL" },
    { name: 'instagram_url', ddl: "VARCHAR(500) NULL" },
    { name: 'tiktok_url', ddl: "VARCHAR(500) NULL" },
    { name: 'youtube_url', ddl: "VARCHAR(500) NULL" },
    { name: 'shopee_url', ddl: "VARCHAR(500) NULL" },
    { name: 'mercadolivre_url', ddl: "VARCHAR(500) NULL" },
    { name: 'amazon_url', ddl: "VARCHAR(500) NULL" },
    { name: 'category_showcases', ddl: "TEXT NULL" },
    { name: 'customer_dashboard_settings', ddl: "TEXT NULL" },
    { name: 'home_loose_cards_enabled', ddl: "TINYINT(1) NOT NULL DEFAULT '1'" },
    { name: 'browser_tab_text', ddl: "VARCHAR(255) NULL" },
    { name: 'product_add_button_mode', ddl: "VARCHAR(20) NULL" },
    { name: 'virtual_try_on_settings', ddl: "TEXT NULL" },
    { name: 'privacy_policy_text', ddl: "LONGTEXT NULL" },
    { name: 'terms_of_service_text', ddl: "LONGTEXT NULL" }
  ];
  for (const column of columns) {
    let columnExists = false;
    try {
      const [existing] = await db.query(`SHOW COLUMNS FROM site_settings LIKE ?`, [column.name]);
      columnExists = Array.isArray(existing) && existing.length > 0;
    } catch (probeError) {
      const code = String(probeError?.code || '');
      const msg = String(probeError?.message || '').toLowerCase();
      const tableMissing = code === 'ER_NO_SUCH_TABLE' || msg.includes('doesn\'t exist');
      if (tableMissing) {
        throw probeError;
      }
      // Se não conseguir verificar existência por permissão, segue para tentativa de ALTER
      // e deixa o tratamento padrão decidir.
    }
    if (columnExists) continue;

    try {
      await db.query(`ALTER TABLE site_settings ADD COLUMN ${column.name} ${column.ddl}`);
    } catch (error) {
      const code = String(error?.code || '');
      const msg = String(error?.message || '').toLowerCase();
      const alreadyExists = code === 'ER_DUP_FIELDNAME' || msg.includes('duplicate column name');
      const noAlterPermission =
        code === 'ER_TABLEACCESS_DENIED_ERROR' ||
        code === 'ER_DBACCESS_DENIED_ERROR' ||
        msg.includes('alter command denied');
      if (!alreadyExists && !noAlterPermission) {
        throw error;
      }
    }
  }
  settingsColumnsReady = true;
};

const authenticateAdmin = ensureAdminContext;

// POST test-email
router.post('/test-email', authenticateAdmin, requireAdminFunctionPermission('manage_settings_email'), async (req, res) => {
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
        subject: `Teste de Configuração SMTP (${type}) - Artesão Conectado`,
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
    const cachedSettings = cache.get(SETTINGS_PUBLIC_CACHE_KEY);
    if (cachedSettings) {
      return res.json(buildPublicSettingsResponse(cachedSettings, req));
    }
    
    await ensureSettingsColumns();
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
        instagram_icon_enabled AS instagramIconEnabled,
        tiktok_icon_enabled AS tiktokIconEnabled,
        youtube_icon_enabled AS youtubeIconEnabled,
        shopee_icon_enabled AS shopeeIconEnabled,
        mercadolivre_icon_enabled AS mercadolivreIconEnabled,
        amazon_icon_enabled AS amazonIconEnabled,
        instagram_url AS instagramUrl,
        tiktok_url AS tiktokUrl,
        youtube_url AS youtubeUrl,
        shopee_url AS shopeeUrl,
        mercadolivre_url AS mercadolivreUrl,
        amazon_url AS amazonUrl,
        home_button_effects AS homeButtonsEffects,
        product_card_style AS productCardStyle,
        home_loose_cards_enabled AS homeLooseCardsEnabled,
        browser_tab_text AS browserTabText,
        product_add_button_mode AS productAddButtonMode,
        search_bar_style AS searchBarStyle,
        header_stars_effect AS headerStarsEffect,
        google_oauth_enabled AS googleOauthEnabled,
        google_client_id AS googleClientId,
        google_support_email AS googleSupportEmail,
        google_allowed_domain AS googleAllowedDomain,
        maintenance_enabled AS maintenanceEnabled,
        maintenance_title AS maintenanceTitle,
        maintenance_message AS maintenanceMessage,
        maintenance_estimated_end AS maintenanceEstimatedEnd,
        maintenance_show_contact AS maintenanceShowContact,
        maintenance_contact_email AS maintenanceContactEmail,
        maintenance_contact_phone AS maintenanceContactPhone,
        maintenance_cta_label AS maintenanceCtaLabel,
        maintenance_cta_url AS maintenanceCtaUrl,
        maintenance_schedule_enabled AS maintenanceScheduleEnabled,
        maintenance_window_start AS maintenanceWindowStart,
        maintenance_window_end AS maintenanceWindowEnd,
        maintenance_ip_whitelist AS __maintenanceIpWhitelist,
        main_background AS mainBackground,
        titles_style AS titlesStyle,
        theme_colors AS themeColors,
        scrollbar,
        top_bar_items AS topBarItems,
        nav_items AS navItems,
        nav_hidden_ids AS navHiddenIds,
        category_showcases AS categoryShowcases,
        customer_dashboard_settings AS customerDashboardSettings,
        virtual_try_on_settings AS virtualTryOnSettings,
        privacy_policy_text AS privacyPolicyText,
        terms_of_service_text AS termsOfServiceText
  FROM site_settings
  LIMIT 1
`);
if (rows.length > 0) {
  const settings = rows[0];
  settings.googleOauthEnabled = Boolean(Number(settings.googleOauthEnabled ?? 1));
  settings.maintenanceEnabled = Boolean(Number(settings.maintenanceEnabled ?? 0));
  settings.maintenanceShowContact = Boolean(Number(settings.maintenanceShowContact ?? 1));
  settings.maintenanceScheduleEnabled = Boolean(Number(settings.maintenanceScheduleEnabled ?? 0));
  settings.topBarItems = parseJsonField(settings.topBarItems, []);
  settings.navItems = parseJsonField(settings.navItems, []);
  settings.navHiddenIds = parseJsonField(settings.navHiddenIds, []);
  settings.categoryShowcases = parseJsonField(settings.categoryShowcases, []);
  settings.customerDashboardSettings = parseJsonField(settings.customerDashboardSettings, null);
  settings.virtualTryOnSettings = parseJsonField(settings.virtualTryOnSettings, null);
  const [categories] = await db.query('SELECT id, name, slug, is_active FROM categories');
  settings.navItems = normalizeNavItemsOrder(filterRestrictedNavItems(settings.navItems, categories));
  settings.navBackground = parseMixedField(settings.navBackground);
  settings.headerBackground = parseMixedField(settings.headerBackground);
  settings.footerBackground = parseMixedField(settings.footerBackground);
  settings.headerFrieze = parseJsonField(settings.headerFrieze, null);
  settings.scrollbar = parseJsonField(settings.scrollbar, null);
  settings.homeButtonsEffects = parseJsonField(settings.homeButtonsEffects, null);
  settings.productCardStyle = parseJsonField(settings.productCardStyle, null);
  settings.homeLooseCardsEnabled = Boolean(Number(settings.homeLooseCardsEnabled ?? 1));
  settings.searchBarStyle = parseJsonField(settings.searchBarStyle, null);
  settings.instagramIconEnabled = Boolean(Number(settings.instagramIconEnabled ?? 1));
  settings.tiktokIconEnabled = Boolean(Number(settings.tiktokIconEnabled ?? 1));
  settings.youtubeIconEnabled = Boolean(Number(settings.youtubeIconEnabled ?? 1));
  settings.shopeeIconEnabled = Boolean(Number(settings.shopeeIconEnabled ?? 1));
  settings.mercadolivreIconEnabled = Boolean(Number(settings.mercadolivreIconEnabled ?? 1));
  settings.amazonIconEnabled = Boolean(Number(settings.amazonIconEnabled ?? 1));
  settings.headerStarsEffect = parseJsonField(settings.headerStarsEffect, null);
  settings.mainBackground = parseJsonField(settings.mainBackground, null);
  settings.titlesStyle = parseJsonField(settings.titlesStyle, null);
  settings.themeColors = parseJsonField(settings.themeColors, null);
    cache.set(SETTINGS_PUBLIC_CACHE_KEY, settings);
    res.json(buildPublicSettingsResponse(settings, req));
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
  if (value === undefined || value === null || value === '') return fallback === '' ? null : fallback;
  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      return value;
    } catch {
      // If it's a string but not valid JSON (e.g. an empty string or plain text),
      // we need to wrap it in quotes to be valid JSON, or return null.
      // But if it's meant to be a string, JSON.stringify will add quotes.
      return JSON.stringify(value);
    }
  }
  return JSON.stringify(value);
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

const buildPublicSettingsResponse = (cachedSettings, req) => {
  const settings = { ...(cachedSettings || {}) };
  const requestIp = normalizeIpAddress(getRequestIpAddress(req));
  const whitelistEntries = parseIpWhitelist(settings.__maintenanceIpWhitelist);
  settings.maintenanceBypass = whitelistEntries.some((entry) => ipMatchesWhitelistEntry(requestIp, entry));
  settings.maintenanceActive = computeMaintenanceActive(settings);
  const sanitizedSettings = sanitizeLegalSettingsPayload(settings);
  delete sanitizedSettings.__maintenanceIpWhitelist;
  return sanitizedSettings;
};

// GET settings (admin only - should add middleware ideally)
router.get(
  '/',
  authenticateAdmin,
  requireAnyAdminPermission({
    screens: ['payments'],
    functions: SETTINGS_ROUTE_ACCESS_FUNCTIONS
  }),
  async (req, res) => {
  try {
    await ensureSettingsColumns();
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
        instagram_icon_enabled AS instagramIconEnabled,
        tiktok_icon_enabled AS tiktokIconEnabled,
        youtube_icon_enabled AS youtubeIconEnabled,
        shopee_icon_enabled AS shopeeIconEnabled,
        mercadolivre_icon_enabled AS mercadolivreIconEnabled,
        amazon_icon_enabled AS amazonIconEnabled,
        instagram_url AS instagramUrl,
        tiktok_url AS tiktokUrl,
        youtube_url AS youtubeUrl,
        shopee_url AS shopeeUrl,
        mercadolivre_url AS mercadolivreUrl,
        amazon_url AS amazonUrl,
        home_button_effects AS homeButtonsEffects,
        product_card_style AS productCardStyle,
        home_loose_cards_enabled AS homeLooseCardsEnabled,
        browser_tab_text AS browserTabText,
        product_add_button_mode AS productAddButtonMode,
        search_bar_style AS searchBarStyle,
        header_stars_effect AS headerStarsEffect,
        google_oauth_enabled AS googleOauthEnabled,
        google_client_id AS googleClientId,
        google_support_email AS googleSupportEmail,
        google_allowed_domain AS googleAllowedDomain,
        maintenance_enabled AS maintenanceEnabled,
        maintenance_title AS maintenanceTitle,
        maintenance_message AS maintenanceMessage,
        maintenance_estimated_end AS maintenanceEstimatedEnd,
        maintenance_show_contact AS maintenanceShowContact,
        maintenance_contact_email AS maintenanceContactEmail,
        maintenance_contact_phone AS maintenanceContactPhone,
        maintenance_cta_label AS maintenanceCtaLabel,
        maintenance_cta_url AS maintenanceCtaUrl,
        maintenance_schedule_enabled AS maintenanceScheduleEnabled,
        maintenance_window_start AS maintenanceWindowStart,
        maintenance_window_end AS maintenanceWindowEnd,
        maintenance_ip_whitelist AS maintenanceIpWhitelist,
        main_background AS mainBackground,
        titles_style AS titlesStyle,
        theme_colors AS themeColors,
        scrollbar,
        top_bar_items AS topBarItems,
        nav_items AS navItems,
        nav_hidden_ids AS navHiddenIds,
        category_showcases AS categoryShowcases,
        customer_dashboard_settings AS customerDashboardSettings,
        virtual_try_on_settings AS virtualTryOnSettings,
        privacy_policy_text AS privacyPolicyText,
        terms_of_service_text AS termsOfServiceText,
        created_at,
        updated_at
      FROM site_settings
      LIMIT 1
    `);
    if (rows.length > 0) {
      const settings = rows[0];
      settings.googleOauthEnabled = Boolean(Number(settings.googleOauthEnabled ?? 1));
      settings.maintenanceEnabled = Boolean(Number(settings.maintenanceEnabled ?? 0));
      settings.maintenanceShowContact = Boolean(Number(settings.maintenanceShowContact ?? 1));
      settings.maintenanceScheduleEnabled = Boolean(Number(settings.maintenanceScheduleEnabled ?? 0));
      settings.maintenanceActive = computeMaintenanceActive(settings);
      settings.topBarItems = parseJsonField(settings.topBarItems, []);
      settings.navItems = normalizeNavItemsOrder(parseJsonField(settings.navItems, []));
      settings.navHiddenIds = parseJsonField(settings.navHiddenIds, []);
      settings.categoryShowcases = parseJsonField(settings.categoryShowcases, []);
      settings.customerDashboardSettings = parseJsonField(settings.customerDashboardSettings, null);
      settings.virtualTryOnSettings = parseJsonField(settings.virtualTryOnSettings, null);
      settings.navBackground = parseMixedField(settings.navBackground);
      settings.headerBackground = parseMixedField(settings.headerBackground);
      settings.footerBackground = parseMixedField(settings.footerBackground);
      settings.headerFrieze = parseJsonField(settings.headerFrieze, null);
      settings.scrollbar = parseJsonField(settings.scrollbar, null);
      settings.homeButtonsEffects = parseJsonField(settings.homeButtonsEffects, null);
      settings.productCardStyle = parseJsonField(settings.productCardStyle, null);
      settings.homeLooseCardsEnabled = Boolean(Number(settings.homeLooseCardsEnabled ?? 1));
      settings.searchBarStyle = parseJsonField(settings.searchBarStyle, null);
      settings.instagramIconEnabled = Boolean(Number(settings.instagramIconEnabled ?? 1));
      settings.tiktokIconEnabled = Boolean(Number(settings.tiktokIconEnabled ?? 1));
      settings.youtubeIconEnabled = Boolean(Number(settings.youtubeIconEnabled ?? 1));
      settings.shopeeIconEnabled = Boolean(Number(settings.shopeeIconEnabled ?? 1));
      settings.mercadolivreIconEnabled = Boolean(Number(settings.mercadolivreIconEnabled ?? 1));
      settings.amazonIconEnabled = Boolean(Number(settings.amazonIconEnabled ?? 1));
      settings.headerStarsEffect = parseJsonField(settings.headerStarsEffect, null);
      settings.mainBackground = parseJsonField(settings.mainBackground, null);
      settings.titlesStyle = parseJsonField(settings.titlesStyle, null);
      settings.themeColors = parseJsonField(settings.themeColors, null);
      const allowedSettings = pickAllowedSettingsFields(req, settings);
      res.json(sanitizeSensitiveSettingsResponse(sanitizeLegalSettingsPayload(allowedSettings)));
    } else {
      res.json({});
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro ao buscar configurações.' });
  }
});

router.get('/maintenance/my-ip', authenticateAdmin, requireAdminFunctionPermission('manage_settings_maintenance'), async (req, res) => {
  try {
    const ipAddress = normalizeIpAddress(getRequestIpAddress(req));
    if (!ipAddress) {
      return res.status(400).json({ success: false, message: 'Não foi possível detectar o IP desta conexão.' });
    }
    return res.json({ success: true, ipAddress });
  } catch (error) {
    console.error('Erro ao capturar IP da manutenção:', error);
    return res.status(500).json({ success: false, message: 'Erro ao capturar o IP atual.' });
  }
});

// PUT settings
router.put(
  '/',
  authenticateAdmin,
  requireAnyAdminPermission({
    screens: ['payments'],
    functions: SETTINGS_ROUTE_ACCESS_FUNCTIONS
  }),
  async (req, res) => {
  const { 
    smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from,
    newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from,
    orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email,
    mp_public_key, mp_access_token,
    siteName, contactEmail,
    headerLogo, headerBackground, navBackground, headerFrieze, footerLogo, footerBackground, footerTextColor, scrollbar,
    topBarItems, navItems, navHiddenIds, categoryShowcases,
    instagramIcon, tiktokIcon, youtubeIcon, shopeeIcon, mercadolivreIcon, amazonIcon,
    instagramUrl, tiktokUrl, youtubeUrl, shopeeUrl, mercadolivreUrl, amazonUrl,
    instagramIconEnabled, tiktokIconEnabled, youtubeIconEnabled, shopeeIconEnabled, mercadolivreIconEnabled, amazonIconEnabled,
    homeButtonsEffects,
    productCardStyle,
    homeLooseCardsEnabled,
    browserTabText,
    productAddButtonMode,
    searchBarStyle,
    headerStarsEffect,
    mainBackground,
    titlesStyle,
    themeColors,
    customerDashboardSettings,
    virtualTryOnSettings,
    privacyPolicyText,
    termsOfServiceText,
    maintenanceEnabled, maintenanceTitle, maintenanceMessage, maintenanceEstimatedEnd, maintenanceShowContact, maintenanceContactEmail, maintenanceContactPhone, maintenanceCtaLabel, maintenanceCtaUrl, maintenanceScheduleEnabled, maintenanceWindowStart, maintenanceWindowEnd, maintenanceIpWhitelist
    , googleOauthEnabled, googleClientId, googleSupportEmail, googleAllowedDomain
  } = req.body;
  const hasField = (field) => Object.prototype.hasOwnProperty.call(req.body, field);
  const pickPayload = (field, fallbackValue) => (hasField(field) ? req.body[field] : fallbackValue);

  try {
    const forbiddenGroups = getForbiddenSettingsGroups(req, req.body || {});
    if (forbiddenGroups.length > 0) {
      return res.status(403).json({
        success: false,
        message: 'Você não possui permissão para alterar uma ou mais áreas desta configuração.',
        forbiddenGroups
      });
    }

    await ensureSettingsColumns();
    const [rows] = await db.query('SELECT * FROM site_settings LIMIT 1');
    
    if (rows.length > 0) {
      const current = rows[0];
      const sanitizedPrivacyPolicyText = sanitizeLegalSectionsPayload(
        hasField('privacyPolicyText') ? privacyPolicyText : (current.privacy_policy_text ?? null)
      );
      const sanitizedTermsOfServiceText = sanitizeLegalSectionsPayload(
        hasField('termsOfServiceText') ? termsOfServiceText : (current.terms_of_service_text ?? null)
      );
      const topBarItemsJson = serializeJsonField(pickPayload('topBarItems', current.top_bar_items), []);
      const navItemsJson = serializeJsonField(
        normalizeNavItemsOrder(parseJsonField(pickPayload('navItems', current.nav_items), [])),
        []
      );
      const navHiddenIdsJson = serializeJsonField(pickPayload('navHiddenIds', current.nav_hidden_ids), []);
      const categoryShowcasesJson = serializeJsonField(pickPayload('categoryShowcases', current.category_showcases), []);
      const customerDashboardSettingsJson = serializeJsonField(
        pickPayload('customerDashboardSettings', current.customer_dashboard_settings),
        null
      );
      const navBackgroundJson = serializeJsonField(pickPayload('navBackground', current.nav_background), '');
      const headerBackgroundJson = serializeJsonField(pickPayload('headerBackground', current.header_background), '');
      const mainBackgroundJson = serializeJsonField(pickPayload('mainBackground', current.main_background), null);
      const titlesStyleJson = serializeJsonField(pickPayload('titlesStyle', current.titles_style), null);
      const themeColorsJson = serializeJsonField(pickPayload('themeColors', current.theme_colors), null);
      const footerBackgroundJson = serializeJsonField(pickPayload('footerBackground', current.footer_background), '');
      const headerFriezeJson = serializeJsonField(pickPayload('headerFrieze', current.header_frieze), null);
      const scrollbarJson = serializeJsonField(pickPayload('scrollbar', current.scrollbar), null);
      const homeButtonsEffectsJson = serializeJsonField(pickPayload('homeButtonsEffects', current.home_button_effects), null);
      const productCardStyleJson = serializeJsonField(pickPayload('productCardStyle', current.product_card_style), null);
      const searchBarStyleJson = serializeJsonField(pickPayload('searchBarStyle', current.search_bar_style), null);
      const headerStarsEffectJson = serializeJsonField(pickPayload('headerStarsEffect', current.header_stars_effect), null);
      const virtualTryOnSettingsJson = serializeJsonField(pickPayload('virtualTryOnSettings', current.virtual_try_on_settings), null);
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
        Number(Boolean(pickPayload('maintenanceEnabled', current.maintenance_enabled ?? 0))),
        pickPayload('maintenanceTitle', current.maintenance_title ?? null),
        pickPayload('maintenanceMessage', current.maintenance_message ?? null),
        pickPayload('maintenanceEstimatedEnd', current.maintenance_estimated_end ?? null),
        Number(Boolean(pickPayload('maintenanceShowContact', current.maintenance_show_contact ?? 1))),
        pickPayload('maintenanceContactEmail', current.maintenance_contact_email ?? null),
        pickPayload('maintenanceContactPhone', current.maintenance_contact_phone ?? null),
        pickPayload('maintenanceCtaLabel', current.maintenance_cta_label ?? null),
        pickPayload('maintenanceCtaUrl', current.maintenance_cta_url ?? null),
        Number(Boolean(pickPayload('maintenanceScheduleEnabled', current.maintenance_schedule_enabled ?? 0))),
        pickPayload('maintenanceWindowStart', current.maintenance_window_start ?? null),
        pickPayload('maintenanceWindowEnd', current.maintenance_window_end ?? null),
        pickPayload('maintenanceIpWhitelist', current.maintenance_ip_whitelist ?? null),
        Number(Boolean(pickPayload('googleOauthEnabled', current.google_oauth_enabled ?? 1))),
        pickPayload('googleClientId', current.google_client_id ?? null),
        pickPayload('googleSupportEmail', current.google_support_email ?? null),
        pickPayload('googleAllowedDomain', current.google_allowed_domain ?? null),
        pickPayload('siteName', current.site_name || 'Artesão Conectado') || 'Artesão Conectado',
        pickPayload('contactEmail', current.contact_email || 'contato@ArtesaoConectado.com.br') || 'contato@ArtesaoConectado.com.br',
        pickPayload('headerLogo', current.header_logo ?? '') ?? '',
        headerBackgroundJson,
        navBackgroundJson,
        headerFriezeJson,
        scrollbarJson,
        homeButtonsEffectsJson,
        productCardStyleJson,
        Number(Boolean(pickPayload('homeLooseCardsEnabled', current.home_loose_cards_enabled ?? 1))),
        pickPayload('browserTabText', current.browser_tab_text ?? null),
        pickPayload('productAddButtonMode', current.product_add_button_mode ?? 'text_icon'),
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
        Number(Boolean(pickPayload('instagramIconEnabled', current.instagram_icon_enabled ?? 1))),
        Number(Boolean(pickPayload('tiktokIconEnabled', current.tiktok_icon_enabled ?? 1))),
        Number(Boolean(pickPayload('youtubeIconEnabled', current.youtube_icon_enabled ?? 1))),
        Number(Boolean(pickPayload('shopeeIconEnabled', current.shopee_icon_enabled ?? 1))),
        Number(Boolean(pickPayload('mercadolivreIconEnabled', current.mercadolivre_icon_enabled ?? 1))),
        Number(Boolean(pickPayload('amazonIconEnabled', current.amazon_icon_enabled ?? 1))),
        pickPayload('instagramUrl', current.instagram_url ?? null),
        pickPayload('tiktokUrl', current.tiktok_url ?? null),
        pickPayload('youtubeUrl', current.youtube_url ?? null),
        pickPayload('shopeeUrl', current.shopee_url ?? null),
        pickPayload('mercadolivreUrl', current.mercadolivre_url ?? null),
        pickPayload('amazonUrl', current.amazon_url ?? null),
        categoryShowcasesJson,
        customerDashboardSettingsJson,
        virtualTryOnSettingsJson,
        sanitizedPrivacyPolicyText,
        sanitizedTermsOfServiceText,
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
          maintenance_enabled=?,
          maintenance_title=?,
          maintenance_message=?,
          maintenance_estimated_end=?,
          maintenance_show_contact=?,
          maintenance_contact_email=?,
          maintenance_contact_phone=?,
          maintenance_cta_label=?,
          maintenance_cta_url=?,
          maintenance_schedule_enabled=?,
          maintenance_window_start=?,
          maintenance_window_end=?,
          maintenance_ip_whitelist=?,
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
          product_card_style=?,
          home_loose_cards_enabled=?,
          browser_tab_text=?,
          product_add_button_mode=?,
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
          instagram_icon_enabled=?,
          tiktok_icon_enabled=?,
          youtube_icon_enabled=?,
          shopee_icon_enabled=?,
          mercadolivre_icon_enabled=?,
          amazon_icon_enabled=?,
          instagram_url=?,
          tiktok_url=?,
          youtube_url=?,
          shopee_url=?,
          mercadolivre_url=?,
          amazon_url=?,
          category_showcases=?,
          customer_dashboard_settings=?,
          virtual_try_on_settings=?,
          privacy_policy_text=?,
          terms_of_service_text=?,
          smtp_pass=COALESCE(?, smtp_pass),
          newsletter_smtp_pass=COALESCE(?, newsletter_smtp_pass),
          orders_smtp_pass=COALESCE(?, orders_smtp_pass),
          mp_access_token=COALESCE(?, mp_access_token),
          updated_at=NOW()
         WHERE id=?`,
        params
      );
    } else {
      const sanitizedPrivacyPolicyText = sanitizeLegalSectionsPayload(privacyPolicyText || null);
      const sanitizedTermsOfServiceText = sanitizeLegalSectionsPayload(termsOfServiceText || null);
      const topBarItemsJson = serializeJsonField(topBarItems, []);
      const navItemsJson = serializeJsonField(normalizeNavItemsOrder(navItems), []);
      const navHiddenIdsJson = serializeJsonField(navHiddenIds, []);
      const categoryShowcasesJson = serializeJsonField(categoryShowcases, []);
      const customerDashboardSettingsJson = serializeJsonField(customerDashboardSettings, null);
      const navBackgroundJson = serializeJsonField(navBackground, '');
      const headerBackgroundJson = serializeJsonField(headerBackground, '');
      const mainBackgroundJson = serializeJsonField(mainBackground, null);
      const titlesStyleJson = serializeJsonField(titlesStyle, null);
      const themeColorsJson = serializeJsonField(themeColors, null);
      const footerBackgroundJson = serializeJsonField(footerBackground, '');
      const headerFriezeJson = serializeJsonField(headerFrieze, null);
      const scrollbarJson = serializeJsonField(scrollbar, null);
      const homeButtonsEffectsJson = serializeJsonField(homeButtonsEffects, null);
      const productCardStyleJson = serializeJsonField(productCardStyle, null);
      const searchBarStyleJson = serializeJsonField(searchBarStyle, null);
      const virtualTryOnSettingsJson = serializeJsonField(virtualTryOnSettings, null);
      await db.query(
        'INSERT INTO site_settings (smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from, newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from, orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email, mp_public_key, mp_access_token, maintenance_enabled, maintenance_title, maintenance_message, maintenance_estimated_end, maintenance_show_contact, maintenance_contact_email, maintenance_contact_phone, maintenance_cta_label, maintenance_cta_url, maintenance_schedule_enabled, maintenance_window_start, maintenance_window_end, maintenance_ip_whitelist, google_oauth_enabled, google_client_id, google_support_email, google_allowed_domain, header_logo, header_background, nav_background, header_frieze, scrollbar, home_button_effects, product_card_style, home_loose_cards_enabled, browser_tab_text, product_add_button_mode, search_bar_style, main_background, titles_style, theme_colors, footer_logo, footer_background, footer_text_color, top_bar_items, nav_items, nav_hidden_ids, instagram_icon, tiktok_icon, youtube_icon, shopee_icon, mercadolivre_icon, amazon_icon, instagram_icon_enabled, tiktok_icon_enabled, youtube_icon_enabled, shopee_icon_enabled, mercadolivre_icon_enabled, amazon_icon_enabled, instagram_url, tiktok_url, youtube_url, shopee_url, mercadolivre_url, amazon_url, category_showcases, customer_dashboard_settings, virtual_try_on_settings, privacy_policy_text, terms_of_service_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          smtp_host, smtp_port, smtp_user, smtp_pass, smtp_secure, email_from,
          newsletter_smtp_host, newsletter_smtp_port, newsletter_smtp_user, newsletter_smtp_pass, newsletter_smtp_secure, newsletter_email_from,
          orders_smtp_host, orders_smtp_port, orders_smtp_user, orders_smtp_pass, orders_smtp_secure, orders_email_from, orders_notification_email,
          mp_public_key, mp_access_token,
          Number(Boolean(maintenanceEnabled ?? false)),
          maintenanceTitle || null,
          maintenanceMessage || null,
          maintenanceEstimatedEnd || null,
          Number(Boolean(maintenanceShowContact ?? true)),
          maintenanceContactEmail || null,
          maintenanceContactPhone || null,
          maintenanceCtaLabel || null,
          maintenanceCtaUrl || null,
          Number(Boolean(maintenanceScheduleEnabled ?? false)),
          maintenanceWindowStart || null,
          maintenanceWindowEnd || null,
          maintenanceIpWhitelist || null,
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
          productCardStyleJson,
          Number(Boolean(homeLooseCardsEnabled ?? true)),
          browserTabText || null,
          productAddButtonMode === 'icon_only' ? 'icon_only' : 'text_icon',
          searchBarStyleJson,
          mainBackgroundJson,
          titlesStyleJson,
          themeColorsJson,
          footerLogo ?? '',
          footerBackgroundJson,
          footerTextColor ?? '#ffffff',
          topBarItemsJson,
          navItemsJson,
          navHiddenIdsJson,
          instagramIcon ?? '',
          tiktokIcon ?? '',
          youtubeIcon ?? '',
          shopeeIcon ?? '',
          mercadolivreIcon ?? '',
          amazonIcon ?? '',
          Number(Boolean(instagramIconEnabled ?? true)),
          Number(Boolean(tiktokIconEnabled ?? true)),
          Number(Boolean(youtubeIconEnabled ?? true)),
          Number(Boolean(shopeeIconEnabled ?? true)),
          Number(Boolean(mercadolivreIconEnabled ?? true)),
          Number(Boolean(amazonIconEnabled ?? true)),
          instagramUrl || null,
          tiktokUrl || null,
          youtubeUrl || null,
          shopeeUrl || null,
          mercadolivreUrl || null,
          amazonUrl || null,
          categoryShowcasesJson,
          customerDashboardSettingsJson,
          virtualTryOnSettingsJson,
          sanitizedPrivacyPolicyText,
          sanitizedTermsOfServiceText
        ]
      );
    }
    
    cache.del(SETTINGS_PUBLIC_CACHE_KEY);
    cache.del(MAINTENANCE_CACHE_KEY);
    
    res.json({ message: 'Configurações atualizadas com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro ao salvar configurações.', error: error.message });
  }
});

module.exports = router;
