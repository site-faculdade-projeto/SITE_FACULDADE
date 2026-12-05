const db = require('./database');

async function testConnection() {
  try {
    const connection = await db.getConnection();
    console.log('✅ SUCESSO: Conectado ao banco de dados MySQL!');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ ERRO: Não foi possível conectar ao banco de dados.');
    console.error('Detalhes do erro:', error.message);
    console.error('\nVerifique seu arquivo .env:');
    console.error(`Host: ${process.env.DB_HOST}`);
    console.error(`User: ${process.env.DB_USER}`);
    console.error(`Database: ${process.env.DB_NAME}`);
    process.exit(1);
  }
}

testConnection();
