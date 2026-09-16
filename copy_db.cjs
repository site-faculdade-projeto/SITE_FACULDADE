const mysql = require('mysql2/promise');
require('dotenv').config({ path: './server/.env' });

async function copyDatabase() {
  const sourceDb = 'bibimix_db';
  const targetDb = 'site_facul_db';
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: 'root',
      password: '142857',
      multipleStatements: true
    });
    
    console.log(`Creating database ${targetDb}...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${targetDb}\``);
    
    console.log(`Getting tables from ${sourceDb}...`);
    const [tables] = await connection.query(`SHOW TABLES FROM \`${sourceDb}\``);
    const tableNames = tables.map(t => Object.values(t)[0]);
    
    for (const tableName of tableNames) {
      console.log(`Copying table ${tableName}...`);
      
      // Drop target table if exists to ensure clean copy
      await connection.query(`DROP TABLE IF EXISTS \`${targetDb}\`.\`${tableName}\``);
      
      // Create table structure
      await connection.query(`CREATE TABLE \`${targetDb}\`.\`${tableName}\` LIKE \`${sourceDb}\`.\`${tableName}\``);
      
      // Copy data
      await connection.query(`INSERT INTO \`${targetDb}\`.\`${tableName}\` SELECT * FROM \`${sourceDb}\`.\`${tableName}\``);
    }
    
    console.log('Database copy completed successfully!');
    
    console.log('Granting privileges to bibimix_app...');
    await connection.query(`GRANT ALL PRIVILEGES ON \`${targetDb}\`.* TO 'bibimix_app'@'localhost'`);
    await connection.query('FLUSH PRIVILEGES');
    
    await connection.end();
  } catch (error) {
    console.error('Error copying database:', error);
    process.exit(1);
  }
}

copyDatabase();
