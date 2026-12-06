const db = require('./database');
const bcrypt = require('bcrypt');

const productsData = [
  // Toys
  {
    name: 'Conjunto de Blocos de Construção Arco-íris',
    category: 'Brinquedos',
    categorySlug: 'toys',
    price: 29.99,
    promotional_price: 25.49, // Calculated from discount 15%
    image: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=500&h=500&fit=crop',
    description: 'Conjunto colorido de 100 peças que desperta a criatividade e desenvolve habilidades motoras.',
    sku: 'TOY001',
    stock: 50
  },
  {
    name: 'Unicórnio de Pelúcia',
    category: 'Brinquedos',
    categorySlug: 'toys',
    price: 24.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1530325553241-4f6e7690cf36?w=500&h=500&fit=crop',
    description: 'Unicórnio de pelúcia macio e fofinho, companheiro perfeito para a hora de dormir e brincar.',
    sku: 'TOY002',
    stock: 30
  },
  {
    name: 'Boneco Robô de Ação',
    category: 'Brinquedos',
    categorySlug: 'toys',
    price: 34.99,
    promotional_price: 27.99, // 20% off
    image: 'https://images.unsplash.com/photo-1531525645387-7f14be1bdbbd?w=500&h=500&fit=crop',
    description: 'Boneco robô transformável com luzes e sons. Design futurista que as crianças adoram!',
    sku: 'TOY003',
    stock: 45
  },
  {
    name: 'Conjunto de Quebra-cabeça de Madeira',
    category: 'Brinquedos',
    categorySlug: 'toys',
    price: 19.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1566576721346-d4a3b4eaeb55?w=500&h=500&fit=crop',
    description: 'Quebra-cabeça educativo de madeira com animais e formas. Materiais seguros e ecológicos.',
    sku: 'TOY004',
    stock: 60
  },

  // Clothing
  {
    name: 'Camiseta Listrada Arco-íris',
    category: 'Roupas',
    categorySlug: 'clothing',
    price: 16.99,
    promotional_price: 15.29, // 10%
    image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=500&h=500&fit=crop',
    description: 'Camiseta de algodão macio com listras vibrantes do arco-íris. Confortável para usar o dia todo.',
    sku: 'CLO001',
    stock: 100
  },
  {
    name: 'Jardineira Jeans',
    category: 'Roupas',
    categorySlug: 'clothing',
    price: 32.99,
    promotional_price: 24.74, // 25%
    image: 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=500&h=500&fit=crop',
    description: 'Jardineira jeans moderna com alças ajustáveis. Perfeita para aventuras na hora de brincar.',
    sku: 'CLO002',
    stock: 40
  },
  {
    name: 'Conjunto de Pijama de Super-herói',
    category: 'Roupas',
    categorySlug: 'clothing',
    price: 22.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=500&h=500&fit=crop',
    description: 'Conjunto de pijama aconchegante com tema de super-herói. Torna a hora de dormir divertida e confortável.',
    sku: 'CLO003',
    stock: 80
  },
  {
    name: 'Saia Tutu com Brilho',
    category: 'Roupas',
    categorySlug: 'clothing',
    price: 18.99,
    promotional_price: 16.14, // 15%
    image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=500&h=500&fit=crop',
    description: 'Saia tutu brilhante perfeita para se fantasiar e dançar. Várias opções de cores.',
    sku: 'CLO004',
    stock: 55
  },

  // Accessories
  {
    name: 'Mochila de Dinossauro',
    category: 'Acessórios',
    categorySlug: 'accessories',
    price: 26.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&h=500&fit=crop',
    description: 'Mochila adorável de dinossauro 3D com vários compartimentos. Perfeita para a escola!',
    sku: 'ACC001',
    stock: 70
  },
  {
    name: 'Tiara de Coroa de Princesa',
    category: 'Acessórios',
    categorySlug: 'accessories',
    price: 12.99,
    promotional_price: 10.39, // 20%
    image: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=500&h=500&fit=crop',
    description: 'Tiara de coroa brilhante que faz todo dia parecer uma celebração real.',
    sku: 'ACC002',
    stock: 120
  },
  {
    name: 'Garrafa de Água Esportiva',
    category: 'Acessórios',
    categorySlug: 'accessories',
    price: 14.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500&h=500&fit=crop',
    description: 'Garrafa esportiva livre de BPA com personagens divertidos. Design à prova de vazamentos.',
    sku: 'ACC003',
    stock: 90
  },
  {
    name: 'Tênis com Luz LED',
    category: 'Acessórios',
    categorySlug: 'accessories',
    price: 39.99,
    promotional_price: 27.99, // 30%
    image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=500&h=500&fit=crop',
    description: 'Tênis legais com luzes LED que piscam a cada passo. O favorito das crianças!',
    sku: 'ACC004',
    stock: 35
  },

  // Electronics
  {
    name: 'Smartwatch Infantil',
    category: 'Eletrônicos',
    categorySlug: 'electronics',
    price: 49.99,
    promotional_price: 42.49, // 15%
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&h=500&fit=crop',
    description: 'Smartwatch rico em recursos com jogos, câmera e monitoramento de atividades para crianças.',
    sku: 'ELE001',
    stock: 25
  },
  {
    name: 'Tablet de Desenho Digital',
    category: 'Eletrônicos',
    categorySlug: 'electronics',
    price: 59.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=500&h=500&fit=crop',
    description: 'Tablet de desenho LCD para diversão criativa sem fim. Superfície ecológica e reutilizável.',
    sku: 'ELE002',
    stock: 40
  },
  {
    name: 'Fones de Ouvido Infantis',
    category: 'Eletrônicos',
    categorySlug: 'electronics',
    price: 29.99,
    promotional_price: 22.49, // 25%
    image: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=500&h=500&fit=crop',
    description: 'Fones de ouvido com limite de volume projetados para a segurança das crianças. Design confortável sobre a orelha.',
    sku: 'ELE003',
    stock: 60
  },
  {
    name: 'Globo Interativo',
    category: 'Eletrônicos',
    categorySlug: 'electronics',
    price: 69.99,
    promotional_price: 55.99, // 20%
    image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&h=500&fit=crop',
    description: 'Globo falante ativado por toque com fatos sobre países, animais e muito mais!',
    sku: 'ELE004',
    stock: 15
  },

  // Educational
  {
    name: 'Kit de Experiências Científicas',
    category: 'Educacional',
    categorySlug: 'educational',
    price: 44.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=500&h=500&fit=crop',
    description: 'Kit de ciências completo com mais de 50 experiências. Desperta a curiosidade e o aprendizado STEM.',
    sku: 'EDU001',
    stock: 30
  },
  {
    name: 'Quadro de Aprendizado de Matemática',
    category: 'Educacional',
    categorySlug: 'educational',
    price: 27.99,
    promotional_price: 25.19, // 10%
    image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=500&h=500&fit=crop',
    description: 'Quadro interativo para aprender números e matemática básica. Divertido e educativo!',
    sku: 'EDU002',
    stock: 45
  },
  {
    name: 'Cartões de Aprendizado do Alfabeto',
    category: 'Educacional',
    categorySlug: 'educational',
    price: 15.99,
    promotional_price: null,
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=500&h=500&fit=crop',
    description: 'Cartões coloridos para aprender o alfabeto. Ótimo para leitores iniciantes!',
    sku: 'EDU003',
    stock: 100
  },
  {
    name: 'Robô de Programação',
    category: 'Educacional',
    categorySlug: 'educational',
    price: 79.99,
    promotional_price: 67.99, // 15%
    image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=500&h=500&fit=crop',
    description: 'Robô programável que ensina o básico de programação através de desafios divertidos.',
    sku: 'EDU004',
    stock: 20
  },

  // Promotions
  {
    name: 'Mega Pacote de Brinquedos',
    category: 'Promoções',
    categorySlug: 'promotions',
    price: 89.99,
    promotional_price: 53.99, // 40%
    image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=500&h=500&fit=crop',
    description: 'Pacote incrível com 10 brinquedos populares! Oferta por tempo limitado - economize muito!',
    sku: 'PRO001',
    stock: 10
  },
  {
    name: 'Pacote Volta às Aulas',
    category: 'Promoções',
    categorySlug: 'promotions',
    price: 54.99,
    promotional_price: 35.74, // 35%
    image: 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=500&h=500&fit=crop',
    description: 'Pacote completo de itens essenciais para a escola. Mochila, materiais e muito mais!',
    sku: 'PRO002',
    stock: 15
  },
  {
    name: 'Conjunto para Festa de Aniversário',
    category: 'Promoções',
    categorySlug: 'promotions',
    price: 64.99,
    promotional_price: 45.49, // 30%
    image: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=500&h=500&fit=crop',
    description: 'Tudo o que é necessário para uma festa de aniversário incrível! Decorações e lembrancinhas incluídas.',
    sku: 'PRO003',
    stock: 25
  },
  {
    name: 'Mega Kit de Artes e Ofícios',
    category: 'Promoções',
    categorySlug: 'promotions',
    price: 39.99,
    promotional_price: 21.99, // 45%
    image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=500&h=500&fit=crop',
    description: 'Enorme coleção de artes e ofícios com centenas de materiais. Liberte a criatividade!',
    sku: 'PRO004',
    stock: 30
  }
];

async function seed() {
  try {
    console.log('Starting seed...');

    // Categories
    const categories = [...new Set(productsData.map(p => JSON.stringify({ name: p.category, slug: p.categorySlug })))].map(JSON.parse);
    
    for (const cat of categories) {
      await db.query(
        'INSERT IGNORE INTO categories (name, slug) VALUES (?, ?)',
        [cat.name, cat.slug]
      );
    }
    console.log('Categories seeded.');

    // Products
    for (const p of productsData) {
      // Get Category ID
      const [rows] = await db.query('SELECT id FROM categories WHERE slug = ?', [p.categorySlug]);
      if (rows.length === 0) continue;
      const categoryId = rows[0].id;

      // Insert Product
      const [prodResult] = await db.query(
        `INSERT IGNORE INTO products (category_id, name, slug, description, price, promotional_price, stock, sku) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          categoryId,
          p.name,
          p.name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''), // Simple slug generation
          p.description,
          p.price,
          p.promotional_price,
          p.stock,
          p.sku
        ]
      );

      // If product was inserted (or if we want to update images for existing ones, we'd need to fetch id)
      // For simplicity in IGNORE, we fetch ID by SKU
      const [prodRows] = await db.query('SELECT id FROM products WHERE sku = ?', [p.sku]);
      const productId = prodRows[0].id;

      // Insert Image
      await db.query(
        'INSERT IGNORE INTO product_images (product_id, image_path, is_main) VALUES (?, ?, ?)',
        [productId, p.image, true]
      );
    }
    console.log('Products seeded.');

    // Admin User (Default)
    const salt = await bcrypt.genSalt(10);
    const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
    const hash = await bcrypt.hash(adminPassword, salt);
    const adminEmail = process.env.ADMIN_DEFAULT_EMAIL || 'admin@Artesão Conectado.com';
    
    await db.query(
      `INSERT IGNORE INTO admin_users (name, email, password_hash, role) 
       VALUES (?, ?, ?, ?)`,
      ['Admin Artesão Conectado', adminEmail, hash, 'superadmin']
    );
    console.log(`Admin user seeded with email: ${adminEmail}`);

    console.log('Seed completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
