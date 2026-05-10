const db = require('./database');

async function migrate() {
  try {
    console.log('Starting shipping methods migration...');

    await db.query(`
      CREATE TABLE IF NOT EXISTS shipping_methods (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Insert defaults if empty
    const [rows] = await db.query('SELECT count(*) as count FROM shipping_methods');
    if (rows[0].count === 0) {
        await db.query(`
            INSERT INTO shipping_methods (name) VALUES 
            ('Correios PAC'),
            ('Correios SEDEX'),
            ('Transportadora Jadlog'),
            ('Retirada Local'),
            ('Motoboy')
        `);
        console.log('Default shipping methods inserted.');
    }
    
    console.log('Migration methods completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
