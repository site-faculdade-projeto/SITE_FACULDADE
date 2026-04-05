const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, 'server/.env') });

async function check() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    
    const [rows] = await connection.execute('SELECT * FROM product_images');
    console.log('Total images:', rows.length);
    console.log(JSON.stringify(rows, null, 2));
    
    // Also check products to see if we have any
    const [products] = await connection.execute('SELECT id, name FROM products');
    console.log('Total products:', products.length);
    console.log(JSON.stringify(products, null, 2));
    
    await connection.end();
  } catch (err) {
    console.error(err);
  }
}

check();
