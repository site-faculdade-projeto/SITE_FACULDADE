const db = require('./database');

async function migrateVideo() {
  try {
    const connection = await db.getConnection();
    
    console.log('🔄 Adicionando suporte a vídeo...');
    
    // Check if column exists to avoid error
    const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'video_url'");
    
    if (columns.length === 0) {
      await connection.query('ALTER TABLE products ADD COLUMN video_url VARCHAR(255) AFTER description');
      console.log('✅ Coluna video_url adicionada com sucesso!');
    } else {
      console.log('ℹ️ Coluna video_url já existe.');
    }
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateVideo();
