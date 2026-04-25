const mysql = require('mysql2/promise');
require('dotenv').config({ path: 'j:/SITEBela Amori/SITEBela Amori/server/.env' });

async function checkImages() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('Connected to database.');

    // Get all images
    const [images] = await connection.execute('SELECT * FROM product_images ORDER BY id DESC LIMIT 10');
    
    console.log('Last 10 images found in DB:', images);

    await connection.end();
  } catch (error) {
    console.error('Error:', error);
  }
}

checkImages();
