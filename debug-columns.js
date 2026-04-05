const db = require('./server/database');

async function checkColumns() {
  try {
    const [rows] = await db.query('DESCRIBE site_settings');
    console.log('Columns:', rows.map(r => r.Field));
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkColumns();
