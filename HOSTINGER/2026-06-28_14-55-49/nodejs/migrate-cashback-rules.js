const db = require('./database');

async function migrate() {
  try {
    console.log('Starting cashback rules migration...');

    // Create cashback_rules table
    await db.query(`
      CREATE TABLE IF NOT EXISTS cashback_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type ENUM('PERCENTUAL', 'VALOR_FIXO') NOT NULL,
        value DECIMAL(10, 2) NOT NULL,
        min_order_value DECIMAL(10, 2) DEFAULT 0.00,
        start_at DATE NOT NULL,
        end_at DATE NOT NULL,
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('cashback_rules table created/verified.');

    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
