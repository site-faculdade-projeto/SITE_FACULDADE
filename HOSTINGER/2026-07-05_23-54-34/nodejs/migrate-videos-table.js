const db = require('./database');

async function migrateMultipleVideos() {
  try {
    const connection = await db.getConnection();
    
    console.log('🔄 Criando tabela para múltiplos vídeos...');
    
    // Create product_videos table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS product_videos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        video_url TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);
    console.log('✅ Tabela product_videos criada.');

    // Migrate existing videos from products table
    console.log('🔄 Migrando vídeos existentes...');
    const [products] = await connection.query("SELECT id, video_url FROM products WHERE video_url IS NOT NULL AND video_url != ''");
    
    for (const p of products) {
      await connection.query('INSERT INTO product_videos (product_id, video_url) VALUES (?, ?)', [p.id, p.video_url]);
    }
    console.log(`✅ ${products.length} vídeos migrados.`);

    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateMultipleVideos();
