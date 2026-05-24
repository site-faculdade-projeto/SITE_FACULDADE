const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'bibimix_app',
    password: 'p7F#2mQ!8vL@3zT^k1',
    database: 'bibimix_db'
  });
  
  try {
    await connection.query("ALTER TABLE products ADD COLUMN color_display_shape VARCHAR(20) DEFAULT 'round'");
    console.log("Column added successfully");
  } catch(e) {
    if (e.code === 'ER_DUP_FIELDNAME') {
      console.log("Column already exists");
    } else {
      console.error(e);
    }
  }
  process.exit(0);
}
run();
