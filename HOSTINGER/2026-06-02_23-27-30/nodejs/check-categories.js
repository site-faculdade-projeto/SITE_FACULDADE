const db = require('./database');

async function checkCategories() {
  try {
    const [rows] = await db.query('SELECT * FROM categories');
    console.log('Categorias no banco de dados:');
    console.table(rows);
    process.exit(0);
  } catch (error) {
    console.error('Erro ao ler categorias:', error);
    process.exit(1);
  }
}

checkCategories();
