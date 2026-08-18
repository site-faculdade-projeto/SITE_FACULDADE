const db = require('./database');

async function checkSchema() {
  try {
    const [rows] = await db.query('DESCRIBE site_settings');
    console.log(rows);
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

checkSchema();
