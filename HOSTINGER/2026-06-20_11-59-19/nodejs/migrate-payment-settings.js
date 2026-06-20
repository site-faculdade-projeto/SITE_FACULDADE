const db = require('./database');

async function migrate() {
  try {
    const connection = await db.getConnection();
    console.log('Connected to database for payment settings migration...');

    // Add Mercado Pago columns if they don't exist
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'bibimix_db'}' 
      AND TABLE_NAME = 'site_settings' 
      AND COLUMN_NAME = 'mp_public_key'
    `);

    if (columns.length === 0) {
      await connection.query(`
        ALTER TABLE site_settings 
        ADD COLUMN mp_public_key VARCHAR(255),
        ADD COLUMN mp_access_token VARCHAR(255);
      `);
      console.log('Mercado Pago columns added to site_settings.');
    } else {
      console.log('Mercado Pago columns already exist.');
    }

    console.log('Payment settings migration completed successfully.');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
