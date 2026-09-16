const db = require('./database');

async function migrate() {
  try {
    const connection = await db.getConnection();
    console.log('Connected to database for site_name migration...');

    const [rows] = await connection.query(
      `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'site_settings' AND COLUMN_NAME = 'site_name'`
    );

    if (rows[0].count === 0) {
      await connection.query(`ALTER TABLE site_settings ADD COLUMN site_name VARCHAR(255) DEFAULT 'Artesão Conectado'`);
      console.log('Column site_name added to site_settings.');
    } else {
      console.log('Column site_name already exists in site_settings.');
    }

    console.log('Migration completed successfully.');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
