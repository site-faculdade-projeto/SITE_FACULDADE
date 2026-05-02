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

    await ensureColumn('product_images', 'thumb_path', 'VARCHAR(255)');
    await ensureColumn('product_images', 'alt_text', 'VARCHAR(255)');
    await ensureColumn('products', 'brand', 'VARCHAR(120)');
    await ensureColumn('products', 'brand_id', 'INT NULL');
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

    console.log('✅ Migração concluída com sucesso!');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error.message);
    process.exit(1);
  }
}

migrate();
