const db = require('./database');

async function migrateAuth() {
  try {
    const connection = await db.getConnection();
    
    console.log('🔒 Atualizando tabela de usuários para autenticação segura...');
    
    // Check if columns exist
    const [columns] = await connection.query("SHOW COLUMNS FROM users LIKE 'is_verified'");
    
    if (columns.length === 0) {
      await connection.query('ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT false AFTER is_active');
      await connection.query('ALTER TABLE users ADD COLUMN verification_token VARCHAR(255) AFTER is_verified');
      await connection.query('ALTER TABLE users ADD COLUMN verification_token_expires TIMESTAMP NULL AFTER verification_token');
      console.log('✅ Colunas de verificação adicionadas com sucesso!');
    } else {
      console.log('ℹ️ Colunas de verificação já existem.');
    }
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração de autenticação:', error);
    process.exit(1);
  }
}

migrateAuth();
