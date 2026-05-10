const db = require('./database');

async function migrate() {
  let connection;
  try {
    connection = await db.getConnection();
    const [result] = await connection.query('UPDATE categories SET slug = id');
    console.log(`Categorias atualizadas: ${result.affectedRows}`);
    connection.release();
    process.exit(0);
  } catch (error) {
    if (connection) {
      connection.release();
    }
    console.error('Erro ao atualizar slugs:', error.message);
    process.exit(1);
  }
}

migrate();
