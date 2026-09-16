const fs = require('fs');
const path = require('path');
const db = require('./database');

async function migrate() {
  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    // Split commands by semicolon, but be careful with stored procedures (simple split works for this schema)
    const queries = schemaSql.split(';').filter(q => q.trim());

    console.log(`Running ${queries.length} migration queries...`);

    const connection = await db.getConnection();
    
    for (const query of queries) {
      if (query.trim()) {
        await connection.query(query);
      }
    }

    const ensureColumn = async (table, column, definition) => {
      const [rows] = await connection.query(
        `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column]
      );
      if (rows[0].count === 0) {
        await connection.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    };

    await connection.query(`
      CREATE TABLE IF NOT EXISTS brands (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS product_color_options (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        color_hex VARCHAR(20) NULL,
        price DECIMAL(10, 2) NULL,
        promotional_price DECIMAL(10, 2) NULL,
        image_path VARCHAR(255) NULL,
        linked_image_path VARCHAR(255) NULL,
        thumb_path VARCHAR(255) NULL,
        alt_text VARCHAR(255) NULL,
        media_image_paths JSON NULL,
        media_video_urls JSON NULL,
        sort_order INT DEFAULT 0,
        is_text_only BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await ensureColumn('product_images', 'thumb_path', 'VARCHAR(255)');
    await ensureColumn('product_images', 'alt_text', 'VARCHAR(255)');
    await ensureColumn('products', 'brand', 'VARCHAR(120)');
    await ensureColumn('products', 'brand_id', 'INT NULL');
    await ensureColumn('products', 'supplier_id', 'INT NULL');
    await ensureColumn('products', 'description_style', 'TEXT NULL');
    await ensureColumn('products', 'color_display_shape', "VARCHAR(20) DEFAULT 'round'");
    await ensureColumn('products', 'color_display_svg_path', 'VARCHAR(255) NULL');
    await ensureColumn('products', 'color_image_fit', "VARCHAR(20) DEFAULT 'cover'");
    await ensureColumn('products', 'card_color_swatch_size', 'INT DEFAULT 32');
    await ensureColumn('products', 'virtual_try_on_enabled', 'BOOLEAN DEFAULT true');
    await ensureColumn('products', 'virtual_try_on_target', "VARCHAR(30) DEFAULT 'auto'");
    await ensureColumn('products', 'copy_image_path', 'VARCHAR(255) NULL');
    await ensureColumn('products', 'show_description', 'BOOLEAN DEFAULT true');
    await ensureColumn('products', 'show_details', 'BOOLEAN DEFAULT true');
    await ensureColumn('products', 'show_copy_image', 'BOOLEAN DEFAULT true');
    await ensureColumn('product_color_options', 'color_hex', 'VARCHAR(20) NULL');
    await ensureColumn('product_color_options', 'price', 'DECIMAL(10, 2) NULL');
    await ensureColumn('product_color_options', 'promotional_price', 'DECIMAL(10, 2) NULL');
    await ensureColumn('product_color_options', 'image_path', 'VARCHAR(255) NULL');
    await ensureColumn('product_color_options', 'linked_image_path', 'VARCHAR(255) NULL');
    await ensureColumn('product_color_options', 'thumb_path', 'VARCHAR(255) NULL');
    await ensureColumn('product_color_options', 'alt_text', 'VARCHAR(255) NULL');
    await ensureColumn('product_color_options', 'media_image_paths', 'JSON NULL');
    await ensureColumn('product_color_options', 'media_video_urls', 'JSON NULL');
    await ensureColumn('product_color_options', 'display_shape', "VARCHAR(20) DEFAULT 'round'");
    await ensureColumn('product_color_options', 'display_svg_path', 'VARCHAR(255) NULL');
    await ensureColumn('product_color_options', 'image_fit', "VARCHAR(20) DEFAULT 'cover'");
    await ensureColumn('product_color_options', 'texture_preprocess_enabled', 'BOOLEAN DEFAULT false');
    await ensureColumn('product_color_options', 'texture_remove_lighting_enabled', 'BOOLEAN DEFAULT false');
    await ensureColumn('product_color_options', 'texture_uniform_brightness_enabled', 'BOOLEAN DEFAULT false');
    await ensureColumn('product_color_options', 'texture_opacity', 'INT DEFAULT 100');
    await ensureColumn('product_color_options', 'texture_intensity', 'INT DEFAULT 100');
    await ensureColumn('product_color_options', 'sort_order', 'INT DEFAULT 0');
    await ensureColumn('product_color_options', 'is_text_only', 'BOOLEAN DEFAULT false');
    await ensureColumn('product_color_options', 'is_active', 'BOOLEAN DEFAULT true');
    await ensureColumn('order_items', 'color_option_id', 'INT NULL');
    await ensureColumn('order_items', 'color_name', 'VARCHAR(120) NULL');
    await ensureColumn('order_items', 'color_hex', 'VARCHAR(20) NULL');
    await ensureColumn('order_items', 'color_image', 'VARCHAR(255) NULL');
    await ensureColumn('banners', 'link_type', 'VARCHAR(20)');
    await ensureColumn('banners', 'link_value', 'VARCHAR(255)');

    await connection.query(`
      INSERT INTO brands (name)
      SELECT DISTINCT TRIM(p.brand) as name
      FROM products p
      WHERE p.brand IS NOT NULL AND TRIM(p.brand) <> ''
        AND NOT EXISTS (SELECT 1 FROM brands b WHERE b.name = TRIM(p.brand))
    `);

    await connection.query(`
      UPDATE products p
      JOIN brands b ON b.name = TRIM(p.brand)
      SET p.brand_id = b.id
      WHERE p.brand_id IS NULL AND p.brand IS NOT NULL AND TRIM(p.brand) <> ''
    `);

    await connection.query(`
      ALTER TABLE products
      ADD CONSTRAINT fk_products_supplier_id
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
    `).catch(() => {});

    await connection.query(`
      UPDATE products
      SET virtual_try_on_target = 'auto'
      WHERE virtual_try_on_target IS NULL OR TRIM(virtual_try_on_target) = ''
    `);

    console.log('✅ Migração concluída com sucesso!');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error.message);
    process.exit(1);
  }
}

migrate();
