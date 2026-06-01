
const db = require('./database');

async function checkDb() {
  try {
    const [columns] = await db.query('DESCRIBE payments');
    console.log('Payments columns:', columns);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkDb();
