const db = require('./server/database');

async function checkUsersTable() {
  try {
    const [rows] = await db.query('DESCRIBE users');
    console.log(rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
}

checkUsersTable();
