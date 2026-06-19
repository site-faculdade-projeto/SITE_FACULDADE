
const db = require('./database');

async function checkDb() {
  try {
    const [tables] = await db.query('SHOW TABLES');
    console.log('Tables:', tables);

    const tableNames = tables.map(t => Object.values(t)[0]);
    if (tableNames.includes('orders')) {
        const [columns] = await db.query('DESCRIBE orders');
        console.log('Orders columns:', columns);
    } else {
        console.log('Table "orders" does not exist.');
    }
    
    if (tableNames.includes('order_items')) {
        const [columns] = await db.query('DESCRIBE order_items');
        console.log('Order Items columns:', columns);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkDb();
