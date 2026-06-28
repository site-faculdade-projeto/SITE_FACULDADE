const db = require('./database');

async function migrate() {
  try {
    console.log('Starting shipping rules migration...');

    // 1. Create shipping_rules table
    await db.query(`
      CREATE TABLE IF NOT EXISTS shipping_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        rule_type ENUM('weight', 'volume', 'region') NOT NULL,
        criteria VARCHAR(255) NOT NULL, -- max_weight, condition, region
        method_name VARCHAR(255) NOT NULL,
        price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('shipping_rules table created/verified.');

    // 2. Create shipping_settings table
    await db.query(`
      CREATE TABLE IF NOT EXISTS shipping_settings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        free_shipping_enabled BOOLEAN DEFAULT FALSE,
        free_shipping_threshold DECIMAL(10, 2) DEFAULT 0.00,
        pickup_enabled BOOLEAN DEFAULT FALSE,
        pickup_cost DECIMAL(10, 2) DEFAULT 0.00,
        pickup_label VARCHAR(255) DEFAULT 'Retirada em Loja',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('shipping_settings table created/verified.');

    // 3. Insert default settings if empty
    const [settings] = await db.query('SELECT id FROM shipping_settings LIMIT 1');
    if (settings.length === 0) {
      await db.query(`
        INSERT INTO shipping_settings 
        (free_shipping_enabled, free_shipping_threshold, pickup_enabled, pickup_cost, pickup_label)
        VALUES (true, 299.00, true, 0.00, 'Retirada em Loja')
      `);
      console.log('Default shipping settings inserted.');
    }

    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
