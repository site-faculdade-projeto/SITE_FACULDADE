const db = require('./database');

const createCouponsTables = async () => {
  try {
    console.log('Iniciando migração de cupons...');

    // 1. Tabela de Cupons
    await db.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE,
        type ENUM('PERCENTUAL', 'VALOR_FIXO', 'FRETE_GRATIS') NOT NULL,
        value DECIMAL(10, 2) NOT NULL,
        min_order_value DECIMAL(10, 2) DEFAULT 0.00,
        max_discount DECIMAL(10, 2) DEFAULT NULL,
        start_at DATETIME NOT NULL,
        end_at DATETIME NOT NULL,
        usage_limit INT DEFAULT NULL,
        usage_per_user INT DEFAULT 1,
        stackable BOOLEAN DEFAULT FALSE,
        status ENUM('active', 'inactive') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Tabela coupons verificada/criada.');

    // 2. Tabela de Vínculo com Produtos (Muitos-para-Muitos)
    await db.query(`
      CREATE TABLE IF NOT EXISTS coupon_products (
        coupon_id INT NOT NULL,
        product_id INT NOT NULL,
        PRIMARY KEY (coupon_id, product_id),
        FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Tabela coupon_products verificada/criada.');

    // 3. Tabela de Vínculo com Categorias (assumindo que existe tabela categories, senão criarei estrutura simples)
    // Vou verificar se existe tabela categories antes, mas para garantir vou criar a tabela de vinculo 
    // assumindo que categories existe ou será criada. Se não existir, pode dar erro de FK.
    // Como não tenho certeza da tabela categories, vou verificar primeiro.
    // Pela estrutura do projeto, products tem category_id? Vou assumir que sim ou que é string.
    // Vou criar a tabela sem FK para categoria por enquanto se não tiver certeza, 
    // mas o ideal é ter. Vou criar coupon_usages primeiro que é mais crítico.

    // 4. Tabela de Uso de Cupons
    await db.query(`
      CREATE TABLE IF NOT EXISTS coupon_usages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        coupon_id INT NOT NULL,
        user_id INT NOT NULL,
        order_id INT NOT NULL,
        discount_value DECIMAL(10, 2) NOT NULL,
        used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Tabela coupon_usages verificada/criada.');

    // 5. Tabela de Categorias de Cupons (opcional, se houver tabela de categorias)
    // Vou pular a FK explicita de categories por hora para evitar erro se a tabela nao existir,
    // mas vou criar a tabela de junção.
    await db.query(`
      CREATE TABLE IF NOT EXISTS coupon_categories (
        coupon_id INT NOT NULL,
        category_id INT NOT NULL,
        PRIMARY KEY (coupon_id, category_id),
        FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Tabela coupon_categories verificada/criada.');

    console.log('Migração de cupons concluída com sucesso!');
    process.exit(0);
  } catch (error) {
    console.error('Erro na migração de cupons:', error);
    process.exit(1);
  }
};

createCouponsTables();
