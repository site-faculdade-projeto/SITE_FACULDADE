const db = require('./database');

async function migrateSimulations() {
  try {
    console.log('🔄 Verificando tabela saved_simulations...');
    const connection = await db.getConnection();
    
    // Check if table exists
    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'saved_simulations'
    `);

    if (tables.length === 0) {
      console.log('⚠️ Tabela saved_simulations não encontrada. Criando...');
      await connection.query(`
        CREATE TABLE saved_simulations (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          data JSON NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      console.log('✅ Tabela saved_simulations criada com sucesso.');
    } else {
      console.log('ℹ️ Tabela saved_simulations já existe.');
    }

    const [extraTables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'extra_costs'
    `);

    if (extraTables.length === 0) {
      console.log('⚠️ Tabela extra_costs não encontrada. Criando...');
      await connection.query(`
        CREATE TABLE extra_costs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          value DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY unique_extra_cost_name (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      console.log('✅ Tabela extra_costs criada com sucesso.');
    } else {
      console.log('ℹ️ Tabela extra_costs já existe.');
    }

    const [mlTables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'mercadolivre_commissions'
    `);

    if (mlTables.length === 0) {
      console.log('⚠️ Tabela mercadolivre_commissions não encontrada. Criando...');
      await connection.query(`
        CREATE TABLE mercadolivre_commissions (
          id INT PRIMARY KEY,
          commission_classic DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
          commission_premium DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
          fixed_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          free_shipping_threshold DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          shipping_coparticipation DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);
      await connection.query(`
        INSERT INTO mercadolivre_commissions (id, commission_classic, commission_premium, fixed_fee, free_shipping_threshold, shipping_coparticipation)
        VALUES (1, 12.00, 17.00, 6.00, 79.00, 0.00)
      `);
      console.log('✅ Tabela mercadolivre_commissions criada com sucesso.');
    } else {
      console.log('ℹ️ Tabela mercadolivre_commissions já existe.');
    }

    const [mlCategoryTables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'mercadolivre_category_commissions'
    `);

    if (mlCategoryTables.length === 0) {
      console.log('⚠️ Tabela mercadolivre_category_commissions não encontrada. Criando...');
      await connection.query(`
        CREATE TABLE mercadolivre_category_commissions (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL UNIQUE,
          commission_classic DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
          commission_premium DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await connection.query(`
        INSERT INTO mercadolivre_category_commissions (name, commission_classic, commission_premium) VALUES
          ('Acessórios para Veículos', 12, 17),
          ('Agro', 11.5, 16.5),
          ('Alimentos e Bebidas', 14, 19),
          ('Antiguidades e Coleções', 11.5, 16.5),
          ('Arte, Papelaria e Armarinho', 11.5, 16.5),
          ('Bebês', 14, 19),
          ('Beleza e Cuidado Pessoal', 14, 19),
          ('Brinquedos e Hobbies', 11.5, 16.5),
          ('Calçados, Roupas e Bolsas', 14, 19),
          ('Câmeras e Acessórios', 11, 16),
          ('Casa, Móveis e Decoração', 11.5, 16.5),
          ('Construção', 11.5, 16.5),
          ('Eletrodomésticos', 11, 16),
          ('Eletrônicos, Áudio e Vídeo', 13, 18),
          ('Esportes e Fitness', 14, 19),
          ('Games', 13, 18),
          ('Informática (Celulares, Notebooks)', 11, 16),
          ('Indústria e Comércio', 12, 17),
          ('Instrumentos Musicais', 11.5, 16.5),
          ('Joias e Relógios', 12.5, 17.5),
          ('Livros, Revistas e Comics', 12, 17),
          ('Música, Filmes e Seriados', 12, 17),
          ('Pet Shop', 12.5, 17.5),
          ('Saúde', 12, 17),
          ('Outros', 12, 17);
      `);
      console.log('✅ Tabela mercadolivre_category_commissions criada com sucesso.');
    } else {
      console.log('ℹ️ Tabela mercadolivre_category_commissions já existe.');
    }

    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateSimulations();
