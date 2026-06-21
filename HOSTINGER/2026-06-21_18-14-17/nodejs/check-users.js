const db = require('./database');

async function checkUsers() {
  try {
    const [users] = await db.query('SELECT id, email, is_verified, verification_token FROM users ORDER BY id DESC LIMIT 5');
    console.log('Recent Users:', users);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkUsers();