const db = require('./server/database');

async function checkSettings() {
  try {
    const [rows] = await db.query('SELECT mp_public_key FROM site_settings');
    console.log('Settings found:', rows);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkSettings();
