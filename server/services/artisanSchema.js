const db = require('../database');

let schemaPromise = null;

async function hasColumn(tableName, columnName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return Number(rows?.[0]?.count || 0) > 0;
}

const artisanProfileTableSql = `
  CREATE TABLE IF NOT EXISTS artisan_profiles (
    user_id INT PRIMARY KEY,
    bio TEXT NULL,
    profile_image VARCHAR(255) NULL,
    instagram_url VARCHAR(255) NULL,
    facebook_url VARCHAR(255) NULL,
    website_url VARCHAR(255) NULL,
    moderator_message TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

const artisanProductsTableSql = `
  CREATE TABLE IF NOT EXISTS artisan_products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    image VARCHAR(255) NOT NULL,
    whatsapp_url VARCHAR(255) NULL,
    instagram_url VARCHAR(255) NULL,
    moderator_message TEXT NULL,
    status ENUM('draft', 'pending', 'approved', 'rejected') DEFAULT 'pending',
    rejection_reason TEXT NULL,
    moderated_by INT NULL,
    moderated_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (moderated_by) REFERENCES admin_users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

async function createArtisanTables() {
  await db.query(artisanProfileTableSql);
  await db.query(artisanProductsTableSql);

  if (!(await hasColumn('artisan_products', 'category_id'))) {
    await db.query('ALTER TABLE artisan_products ADD COLUMN category_id INT NULL AFTER user_id');
  }

  if (!(await hasColumn('artisan_products', 'moderator_message'))) {
    await db.query('ALTER TABLE artisan_products ADD COLUMN moderator_message TEXT NULL AFTER instagram_url');
  }

  if (!(await hasColumn('artisan_profiles', 'moderator_message'))) {
    await db.query('ALTER TABLE artisan_profiles ADD COLUMN moderator_message TEXT NULL AFTER website_url');
  }

  if (!(await hasColumn('artisan_products', 'admin_reply'))) {
    await db.query('ALTER TABLE artisan_products ADD COLUMN admin_reply TEXT NULL AFTER moderator_message');
  }

  if (!(await hasColumn('artisan_profiles', 'admin_reply'))) {
    await db.query('ALTER TABLE artisan_profiles ADD COLUMN admin_reply TEXT NULL AFTER moderator_message');
  }
}

async function ensureArtisanSchema() {
  if (!schemaPromise) {
    schemaPromise = createArtisanTables().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }

  return schemaPromise;
}

module.exports = {
  ensureArtisanSchema
};
