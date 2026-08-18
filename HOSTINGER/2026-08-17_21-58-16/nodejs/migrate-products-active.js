const db = require('./database');

async function migrateProductsActive() {
  try {
    console.log('🔄 Verificando coluna is_active na tabela products...');
    const connection = await db.getConnection();
    
    // Check if column exists
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'products' 
      AND COLUMN_NAME = 'is_active'
    `);

    if (columns.length === 0) {
      console.log('⚠️ Coluna is_active não encontrada. Adicionando...');
      await connection.query(`
        ALTER TABLE products 
        ADD COLUMN is_active BOOLEAN DEFAULT false
      `);
      console.log('✅ Coluna is_active adicionada com sucesso (DEFAULT false).');
    } else {
      console.log('ℹ️ Coluna is_active já existe.');
      
      // Optional: Change default to false if requested, but be careful with existing data
      // await connection.query("ALTER TABLE products ALTER COLUMN is_active SET DEFAULT false");
    }

    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateProductsActive();
