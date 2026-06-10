const db = require('./database');

async function migrate() {
  try {
    console.log('Starting Melhor Envio migration...');

    const connection = await db.getConnection();
    
    // Check if columns exist
    const [columns] = await connection.query(`SHOW COLUMNS FROM shipping_settings LIKE 'melhor_envio_enabled'`);
    
    if (columns.length === 0) {
        console.log('Adding Melhor Envio columns...');
        await connection.query(`
            ALTER TABLE shipping_settings
            ADD COLUMN melhor_envio_enabled BOOLEAN DEFAULT FALSE,
            ADD COLUMN melhor_envio_token TEXT,
            ADD COLUMN origin_cep VARCHAR(20)
        `);
        console.log('Columns added successfully.');
    } else {
        console.log('Columns already exist.');
    }

    connection.release();
    console.log('Migration completed.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
