const db = require('./database');

async function migrate() {
  try {
    await db.query('ALTER TABLE site_settings ADD COLUMN main_background JSON DEFAULT NULL');
    console.log('Migration successful');
    process.exit(0);
  } catch (error) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('Column already exists');
      process.exit(0);
    }
    console.error(error);
    process.exit(1);
  }
}

migrate();
