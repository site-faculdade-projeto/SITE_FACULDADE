const db = require('./database');

async function clearProducts() {
  try {
    const connection = await db.getConnection();
    
    console.log('🗑️ Limpando produtos do banco de dados...');
    
    // Disable foreign key checks to allow truncation
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    
    await connection.query('TRUNCATE TABLE product_images');
    await connection.query('TRUNCATE TABLE order_items'); // Also clear order items linked to products
    await connection.query('TRUNCATE TABLE cart_items'); // Also clear cart items linked to products
    await connection.query('TRUNCATE TABLE products');
    
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    
    console.log('✅ Todos os produtos foram removidos com sucesso!');
    console.log('Agora o site mostrará apenas o que você cadastrar manualmente.');
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao limpar produtos:', error);
    process.exit(1);
  }
}

clearProducts();
