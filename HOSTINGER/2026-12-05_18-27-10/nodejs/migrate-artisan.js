const db = require('./database');

async function migrate() {
  try {
    const connection = await db.getConnection();
    console.log('Criando tabela artisan_profiles...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS artisan_profiles (
        user_id INT PRIMARY KEY,
        bio TEXT NULL,
        profile_image VARCHAR(255) NULL,
        instagram_url VARCHAR(255) NULL,
        facebook_url VARCHAR(255) NULL,
        website_url VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('Criando tabela artisan_products...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS artisan_products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        description TEXT NULL,
        image VARCHAR(255) NOT NULL,
        whatsapp_url VARCHAR(255) NULL,
        instagram_url VARCHAR(255) NULL,
        status ENUM('draft', 'pending', 'approved', 'rejected') DEFAULT 'pending',
        rejection_reason TEXT NULL,
        moderated_by INT NULL,
        moderated_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (moderated_by) REFERENCES admin_users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Migração de artesãos concluída com sucesso!');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração de artesãos:', error.message);
    process.exit(1);
  }
}

migrate();
