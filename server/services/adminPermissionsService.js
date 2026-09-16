const SCREEN_PERMISSIONS = [
  'dashboard',
  'products',
  'suppliers',
  'brands',
  'categories',
  'calculator',
  'orders',
  'shipping_rules',
  'shipping_packages',
  'settings',
  'payments',
  'coupons',
  'cashback_rules',
  'reviews',
  'qa',
  'contact_messages',
  'stock_alerts',
  'newsletter',
  'audit_logs',
  'observability',
  'custom_pages'
];

const LEGACY_FUNCTION_PERMISSION_GROUPS = {
  manage_storefront_content: [
    'manage_settings_category_showcases',
    'manage_settings_banners',
    'manage_settings_search_trends',
    'manage_settings_virtual_try_on',
    'manage_settings_nav',
    'manage_settings_topbar',
    'manage_settings_visual'
  ],
  manage_integrations: [
    'manage_settings_email',
    'manage_settings_oauth_google',
    'manage_settings_olist'
  ],
  manage_site_security: [
    'manage_settings_maintenance',
    'manage_settings_security'
  ],
  manage_legal_content: ['manage_settings_legal'],
  manage_customers: ['manage_settings_customers'],
  manage_admin_users: ['manage_settings_admin_users']
};

const FUNCTION_PERMISSIONS = [
  'authorize_admin_access',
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
  'manage_settings_admin_users',
  ...Object.keys(LEGACY_FUNCTION_PERMISSION_GROUPS)
];

const parseJsonArray = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
};

const normalizePermissionList = (values, allowedKeys) => {
  if (!Array.isArray(values)) return [];
  const allowedSet = new Set(allowedKeys);
  return [...new Set(
    values
      .map((value) => String(value || '').trim())
      .filter((value) => value && allowedSet.has(value))
  )];
};

const LEGACY_FUNCTION_KEYS = Object.keys(LEGACY_FUNCTION_PERMISSION_GROUPS);

const expandFunctionPermissions = (values) => {
  const normalized = normalizePermissionList(values, FUNCTION_PERMISSIONS);
  const expanded = new Set();

  for (const key of normalized) {
    if (LEGACY_FUNCTION_PERMISSION_GROUPS[key]) {
      LEGACY_FUNCTION_PERMISSION_GROUPS[key].forEach((childKey) => expanded.add(childKey));
      continue;
    }
    expanded.add(key);
  }

  return [...expanded].filter((key) => !LEGACY_FUNCTION_KEYS.includes(key));
};

const buildPermissionsPayload = (rawPermissions) => ({
  screens: normalizePermissionList(rawPermissions?.screens, SCREEN_PERMISSIONS),
  functions: expandFunctionPermissions(rawPermissions?.functions)
});

let adminAccessControlReady = false;
const ensureAdminAccessControlTable = async (db) => {
  if (adminAccessControlReady) return;

  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_access_control (
        admin_id INT NOT NULL PRIMARY KEY,
        screens_json LONGTEXT NULL,
        functions_json LONGTEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    adminAccessControlReady = true;
  } catch (error) {
    const message = String(error?.message || '');
    if (error?.code !== 'ER_TABLEACCESS_DENIED_ERROR' || !message.includes('REFERENCES')) {
      throw error;
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_access_control (
        admin_id INT NOT NULL PRIMARY KEY,
        screens_json LONGTEXT NULL,
        functions_json LONGTEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    adminAccessControlReady = true;
  }
};

const getAdminAccessMap = async (db, adminIds) => {
  const normalizedIds = [...new Set(
    (Array.isArray(adminIds) ? adminIds : [])
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value > 0)
  )];
  const result = new Map();

  if (normalizedIds.length === 0) {
    return result;
  }

  await ensureAdminAccessControlTable(db);
  const [rows] = await db.query(
    'SELECT admin_id, screens_json, functions_json FROM admin_access_control WHERE admin_id IN (?)',
    [normalizedIds]
  );

  for (const row of rows) {
    result.set(Number(row.admin_id), {
      configured: true,
      screens: normalizePermissionList(parseJsonArray(row.screens_json), SCREEN_PERMISSIONS),
      functions: normalizePermissionList(parseJsonArray(row.functions_json), FUNCTION_PERMISSIONS)
    });
  }

  return result;
};

const resolveAdminAccess = ({ role, storedAccess }) => {
  if (role === 'superadmin') {
    return {
      permissionsConfigured: true,
      permissionsSource: 'superadmin',
      permissions: {
        screens: [...SCREEN_PERMISSIONS],
        functions: FUNCTION_PERMISSIONS.filter((key) => !LEGACY_FUNCTION_KEYS.includes(key))
      }
    };
  }

  if (storedAccess?.configured) {
    return {
      permissionsConfigured: true,
      permissionsSource: 'custom',
      permissions: buildPermissionsPayload(storedAccess)
    };
  }

  return {
    permissionsConfigured: false,
    permissionsSource: 'legacy-full-access',
    permissions: {
      screens: [...SCREEN_PERMISSIONS],
      functions: FUNCTION_PERMISSIONS.filter((key) => !LEGACY_FUNCTION_KEYS.includes(key))
    }
  };
};

const upsertAdminAccess = async (db, adminId, rawPermissions) => {
  const normalizedAdminId = Number(adminId);
  if (!Number.isInteger(normalizedAdminId) || normalizedAdminId <= 0) {
    throw new Error('Invalid admin id');
  }

  await ensureAdminAccessControlTable(db);
  const payload = buildPermissionsPayload(rawPermissions);

  await db.query(
    `INSERT INTO admin_access_control (admin_id, screens_json, functions_json)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       screens_json = VALUES(screens_json),
       functions_json = VALUES(functions_json),
       updated_at = CURRENT_TIMESTAMP`,
    [
      normalizedAdminId,
      JSON.stringify(payload.screens),
      JSON.stringify(payload.functions)
    ]
  );

  return payload;
};

const deleteAdminAccess = async (db, adminId) => {
  const normalizedAdminId = Number(adminId);
  if (!Number.isInteger(normalizedAdminId) || normalizedAdminId <= 0) {
    return;
  }

  await ensureAdminAccessControlTable(db);
  await db.query('DELETE FROM admin_access_control WHERE admin_id = ?', [normalizedAdminId]);
};

module.exports = {
  SCREEN_PERMISSIONS,
  FUNCTION_PERMISSIONS,
  LEGACY_FUNCTION_PERMISSION_GROUPS,
  buildPermissionsPayload,
  ensureAdminAccessControlTable,
  getAdminAccessMap,
  resolveAdminAccess,
  upsertAdminAccess,
  deleteAdminAccess
};
