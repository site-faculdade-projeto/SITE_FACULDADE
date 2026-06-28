const db = require('./database');

async function migrateSpecs() {
  try {
    const connection = await db.getConnection();
    
    console.log('🔄 Adicionando suporte a especificações...');
    
    // Check if column exists
    const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'specs'");
    
    if (columns.length === 0) {
      await connection.query('ALTER TABLE products ADD COLUMN specs JSON AFTER description');
      console.log('✅ Coluna specs (JSON) adicionada com sucesso!');
    } else {
      console.log('ℹ️ Coluna specs já existe.');
    }
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateSpecs();
