const mysql = require('mysql2/promise');
require('dotenv').config();

async function createDatabase() {
  try {
    // Connect without database selected to create it
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    });

    console.log('✅ Conectado ao MySQL com a senha correta!');
    
    await connection.query('CREATE DATABASE IF NOT EXISTS ??', [process.env.DB_NAME]);
    console.log(`✅ Banco de dados '${process.env.DB_NAME}' criado/verificado com sucesso.`);

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao criar banco:', error.message);
    process.exit(1);
  }
}

createDatabase();
