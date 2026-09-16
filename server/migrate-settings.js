﻿﻿﻿﻿﻿﻿const db = require('./database');

async function migrate() {
  try {
    const connection = await db.getConnection();
    console.log('Connected to database for settings migration...');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        smtp_host VARCHAR(255),
        smtp_port INT,
        smtp_user VARCHAR(255),
        smtp_pass VARCHAR(255),
        smtp_secure BOOLEAN DEFAULT false,
        email_from VARCHAR(255),
        newsletter_smtp_host VARCHAR(255),
        newsletter_smtp_port INT,
        newsletter_smtp_user VARCHAR(255),
        newsletter_smtp_pass VARCHAR(255),
        newsletter_smtp_secure BOOLEAN DEFAULT false,
        newsletter_email_from VARCHAR(255),
        orders_smtp_host VARCHAR(255),
        orders_smtp_port INT,
        orders_smtp_user VARCHAR(255),
        orders_smtp_pass VARCHAR(255),
        orders_smtp_secure BOOLEAN DEFAULT false,
        orders_email_from VARCHAR(255),
        orders_notification_email VARCHAR(255),
        mp_public_key VARCHAR(255),
        mp_access_token VARCHAR(255),
        header_logo VARCHAR(500),
        header_background VARCHAR(500),
        nav_background VARCHAR(500),
        footer_logo VARCHAR(500),
        top_bar_items TEXT,
        nav_items TEXT,
        nav_hidden_ids TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const columnsToEnsure = [
      { name: 'newsletter_smtp_host', definition: 'VARCHAR(255)' },
      { name: 'newsletter_smtp_port', definition: 'INT' },
      { name: 'newsletter_smtp_user', definition: 'VARCHAR(255)' },
      { name: 'newsletter_smtp_pass', definition: 'VARCHAR(255)' },
      { name: 'newsletter_smtp_secure', definition: 'BOOLEAN DEFAULT false' },
      { name: 'newsletter_email_from', definition: 'VARCHAR(255)' },
      { name: 'orders_smtp_host', definition: 'VARCHAR(255)' },
      { name: 'orders_smtp_port', definition: 'INT' },
      { name: 'orders_smtp_user', definition: 'VARCHAR(255)' },
      { name: 'orders_smtp_pass', definition: 'VARCHAR(255)' },
      { name: 'orders_smtp_secure', definition: 'BOOLEAN DEFAULT false' },
      { name: 'orders_email_from', definition: 'VARCHAR(255)' },
      { name: 'orders_notification_email', definition: 'VARCHAR(255)' },
      { name: 'mp_public_key', definition: 'VARCHAR(255)' },
      { name: 'mp_access_token', definition: 'VARCHAR(255)' },
      { name: 'header_logo', definition: 'VARCHAR(500)' },
      { name: 'header_background', definition: 'VARCHAR(500)' },
      { name: 'nav_background', definition: 'VARCHAR(500)' },
      { name: 'footer_logo', definition: 'VARCHAR(500)' },
      { name: 'top_bar_items', definition: 'TEXT' },
      { name: 'nav_items', definition: 'TEXT' },
      { name: 'nav_hidden_ids', definition: 'TEXT' },
      { name: 'category_showcases', definition: 'TEXT' },
        { name: 'instagram_icon', definition: 'VARCHAR(500)' },
        { name: 'tiktok_icon', definition: 'VARCHAR(500)' },
        { name: 'youtube_icon', definition: 'VARCHAR(500)' },
        { name: 'shopee_icon', definition: 'VARCHAR(500)' },
        { name: 'mercadolivre_icon', definition: 'VARCHAR(500)' },
      { name: 'amazon_icon', definition: 'VARCHAR(500)' },
      { name: 'home_button_effects', definition: 'TEXT' },
      { name: 'search_bar_style', definition: 'TEXT' },
      { name: 'header_stars_effect', definition: 'TEXT' }
      ];

    for (const column of columnsToEnsure) {
      const [result] = await connection.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = ?`,
        [column.name]
      );
      if (result.length === 0) {
        await connection.query(`ALTER TABLE site_settings ADD COLUMN ${column.name} ${column.definition}`);
      }
    }

    // Insert default record if not exists
    const [rows] = await connection.query('SELECT * FROM site_settings LIMIT 1');
    if (rows.length === 0) {
      await connection.query(`
        INSERT INTO site_settings (smtp_host, smtp_port, smtp_user, smtp_pass, email_from, top_bar_items, nav_items, nav_hidden_ids)
        VALUES ('smtp.gmail.com', 587, '', '', 'noreply@Artesão Conectado.com', '[]', '[]', '[]')
      `);
      console.log('Default settings inserted.');
    }

    console.log('Settings migration completed successfully.');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
