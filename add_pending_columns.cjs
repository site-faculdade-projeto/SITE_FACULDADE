const db = require('./server/database');

async function migrate() {
  try {
    console.log('Adding pending_change columns...');
    await db.query(`
      ALTER TABLE users 
      ADD COLUMN pending_change_type VARCHAR(20) NULL,
      ADD COLUMN pending_change_value VARCHAR(255) NULL
    `);
    console.log('Columns added successfully.');
  } catch (err) {
    if (err.code === 'ER_DUP_FIELDNAME') {
      console.log('Columns already exist.');
    } else {
      console.error(err);
    }
  } finally {
    process.exit();
  }
}

migrate();
