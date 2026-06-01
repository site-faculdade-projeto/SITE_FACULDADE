const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
const uploadsBase = path.resolve(uploadsRoot, 'products');
const getUrlPath = (value) => {
  if (typeof value !== 'string') return '';
  if (value.startsWith('http')) {
    try {
      return new URL(value).pathname || value;
    } catch {
      return value;
    }
  }
  return value;
};
const toFilePath = (value) => {
  const urlPath = getUrlPath(value);
  if (!urlPath || !urlPath.startsWith('/uploads/')) return null;
  const relative = urlPath.replace(/^\/uploads\//, '');
  const resolved = path.resolve(uploadsRoot, relative);
  if (!resolved.startsWith(uploadsBase)) return null;
  return resolved;
};
const safeDeleteFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
};
const cleanupEmptyDirs = async (startDir) => {
  let currentDir = startDir;
  while (currentDir && currentDir.startsWith(uploadsBase) && currentDir !== uploadsBase) {
    try {
      const entries = await fs.promises.readdir(currentDir);
      if (entries.length > 0) break;
      await fs.promises.rmdir(currentDir);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
    currentDir = path.dirname(currentDir);
  }
};

const hasTable = async (tableName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [tableName]
  );
  return rows[0].count > 0;
};

const hasColumn = async (tableName, columnName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows[0].count > 0;
};

const ensureProductDisplaySupport = async () => {
  const displayColumns = [
    ['copy_image_path', 'VARCHAR(255) NULL'],
    ['show_description', 'BOOLEAN DEFAULT true'],
    ['show_details', 'BOOLEAN DEFAULT true'],
    ['show_copy_image', 'BOOLEAN DEFAULT true'],
    ['color_display_svg_path', 'VARCHAR(255) NULL'],
    ['color_image_fit', "VARCHAR(20) DEFAULT 'cover'"]
  ];
  const colorOptionDisplayColumns = [
    ['display_shape', "VARCHAR(20) DEFAULT 'round'"],
    ['display_svg_path', 'VARCHAR(255) NULL'],
    ['image_fit', "VARCHAR(20) DEFAULT 'cover'"]
  ];

  for (const [columnName, definition] of displayColumns) {
    const exists = await hasColumn('products', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE products ADD COLUMN ${columnName} ${definition}`);
    }
  }

  for (const [columnName, definition] of colorOptionDisplayColumns) {
    const exists = await hasColumn('product_color_options', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE product_color_options ADD COLUMN ${columnName} ${definition}`);
    }
  }
};

const sanitizeWindowsName = (value, fallback = 'produto') => {
  const normalized = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');

  return (normalized || fallback).slice(0, 120);
};

const getUniqueFolderName = (usedNames, baseName) => {
  const normalizedBase = sanitizeWindowsName(baseName, 'produto');
  let candidate = normalizedBase;
  let counter = 2;

  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${normalizedBase} (${counter})`;
    counter += 1;
  }

  usedNames.add(candidate.toLowerCase());
  return candidate;
};

const getRequestBaseUrl = (req) => {
  const configured = String(process.env.FRONTEND_URL || '').trim().replace(/\/+$/g, '');
  if (configured) return configured;
  const protocol = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim() || 'https';
  const host = req.get('host');
  return host ? `${protocol}://${host}` : '';
};

const buildCopyManifestText = (req, products, imagesByProductId) => {
  const baseUrl = getRequestBaseUrl(req);
  const usedFolderNames = new Set();
  const lines = [
    'Pastas Copy',
    `Gerado em: ${new Date().toISOString()}`,
    ''
  ];
  let referencedFiles = 0;

  for (const product of products) {
    const folderName = getUniqueFolderName(usedFolderNames, product.name || `produto-${product.id}`);
    lines.push(`[${folderName}]`);

    const assetPaths = [
      ...(imagesByProductId[Number(product.id)] || []),
      product.copy_image_path || ''
    ].filter(Boolean);

    if (assetPaths.length === 0) {
      lines.push('SEM ARQUIVOS');
      lines.push('');
      continue;
    }

    for (let index = 0; index < assetPaths.length; index += 1) {
      const assetPath = assetPaths[index];
      const sourceUrlPath = getUrlPath(assetPath);
      const parsed = path.parse(sourceUrlPath || assetPath);
      const extension = parsed.ext || '.webp';
      const preferredLabel = index === assetPaths.length - 1 && product.copy_image_path === assetPath
        ? 'copy'
        : `imagem-${index + 1}`;
      const fileName = `${String(index + 1).padStart(2, '0')}-${sanitizeWindowsName(preferredLabel || parsed.name || 'imagem')}${extension}`;
      const assetUrl = /^https?:\/\//i.test(String(assetPath))
        ? String(assetPath)
        : `${baseUrl}${sourceUrlPath}`;

      lines.push(`${fileName} => ${assetUrl}`);
      referencedFiles += 1;
    }

    lines.push('');
  }

  return {
    manifestText: lines.join('\n'),
    referencedFiles
  };
};

const ensureSupplierSupport = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const supplierColumnExists = await hasColumn('products', 'supplier_id');
  if (!supplierColumnExists) {
    await db.query('ALTER TABLE products ADD COLUMN supplier_id INT NULL');
  }

  return true;
};

const hasSupplierSupport = async () => {
  const suppliersTableExists = await hasTable('suppliers');
  if (!suppliersTableExists) return false;
  return hasColumn('products', 'supplier_id');
};

const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    if (!decoded.isAdmin && !decoded.adminId) {
      return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }

    try {
      const adminId = decoded.adminId || decoded.id;
      const sessionId = decoded.sessionId;
      if (!sessionId) {
        return res.status(403).json({ success: false, message: 'Sessão inválida.' });
      }

      const [sessions] = await db.query(
        'SELECT id FROM admin_sessions WHERE admin_id = ? AND session_token = ? AND revoked_at IS NULL AND expires_at > NOW()',
        [adminId, sessionId]
      );
      if (sessions.length === 0) {
        return res.status(403).json({ success: false, message: 'Sessão expirada.' });
      }

      await db.query(
        'UPDATE admin_sessions SET last_active = CURRENT_TIMESTAMP WHERE admin_id = ? AND session_token = ?',
        [adminId, sessionId]
      );

      const [admins] = await db.query('SELECT id FROM admin_users WHERE id = ? AND is_active = 1', [adminId]);
      if (admins.length === 0) {
        return res.status(403).json({ success: false, message: 'Administrador não encontrado ou inativo.' });
      }

      req.adminId = adminId;
      next();
    } catch (dbError) {
      console.error('Database error in auth middleware:', dbError);
      return res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
    }
  });
};

const hasValidAdminSession = async (req) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return false;

    const decoded = await new Promise((resolve, reject) => {
      verifyAdminJwt(token, (err, payload) => {
        if (err) return reject(err);
        resolve(payload);
      });
    });
    if (!decoded?.isAdmin && !decoded?.adminId) return false;

    const adminId = decoded.adminId || decoded.id;
    const sessionId = decoded.sessionId;
    if (!adminId || !sessionId) return false;

    const [sessions] = await db.query(
      'SELECT id FROM admin_sessions WHERE admin_id = ? AND session_token = ? AND revoked_at IS NULL AND expires_at > NOW()',
      [adminId, sessionId]
    );
    if (sessions.length === 0) return false;

    const [admins] = await db.query(
      'SELECT id FROM admin_users WHERE id = ? AND is_active = 1',
      [adminId]
    );
    return admins.length > 0;
  } catch {
    return false;
  }
};

// Validation Middleware
const productValidation = [
  body('name').notEmpty().withMessage('Nome é obrigatório'),
  body('price').isFloat({ min: 0 }).withMessage('Preço inválido'),
  body('category_id').isInt().withMessage('Categoria inválida'),
  body('stock').isInt({ min: 0 }).withMessage('Estoque inválido')
];

// BULK UPDATE Category
router.put('/bulk/category', authenticateAdmin, async (req, res) => {
  const { productIds, categoryId } = req.body;
  
  if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Nenhum produto selecionado.' });
  }
  
  if (!categoryId) {
    return res.status(400).json({ success: false, message: 'Categoria inválida.' });
  }

  try {
    // Verify category exists
    const [categories] = await db.query('SELECT id FROM categories WHERE id = ?', [categoryId]);
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    // Update products
    await db.query(
      'UPDATE products SET category_id = ? WHERE id IN (?)',
      [categoryId, productIds]
    );

    res.json({ success: true, message: `${productIds.length} produtos atualizados com sucesso.` });
  } catch (error) {
    console.error('Erro ao atualizar produtos em massa:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar produtos.' });
  }
});

// BULK UPDATE Virtual Try On
router.put('/bulk/virtual-try-on', authenticateAdmin, async (req, res) => {
  const { productIds, virtualTryOnEnabled } = req.body;

  if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Nenhum produto selecionado.' });
  }

  if (typeof virtualTryOnEnabled !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Valor inválido para o provador virtual.' });
  }

  try {
    await db.query(
      'UPDATE products SET virtual_try_on_enabled = ? WHERE id IN (?)',
      [virtualTryOnEnabled ? 1 : 0, productIds]
    );

    res.json({
      success: true,
      message: `${productIds.length} produtos atualizados com sucesso.`
    });
  } catch (error) {
    console.error('Erro ao atualizar provador virtual em massa:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar produtos.' });
  }
});

// GET all products (Public/Admin)
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await ensureProductDisplaySupport();
    const supplierSupport = await hasSupplierSupport();
    const { category, search, featured, show_all } = req.query;
    
    // Increase group_concat_max_len for this session to avoid truncated images
    await db.query('SET SESSION group_concat_max_len = 100000');

    const query = `
      SELECT 
        p.*, 
        c.name as category_name, 
        c.slug as category_slug,
        b.name as brand_name${supplierSupport ? ',\n        s.name as supplier_name' : ''},
        (SELECT image_path FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image,
        (SELECT thumb_path FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image_thumb,
        (SELECT alt_text FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image_alt,
        (SELECT GROUP_CONCAT(image_path ORDER BY is_main DESC, id ASC SEPARATOR '|||') FROM product_images WHERE product_id = p.id) as all_images,
        (SELECT GROUP_CONCAT(COALESCE(thumb_path, '') ORDER BY is_main DESC, id ASC SEPARATOR '|||') FROM product_images WHERE product_id = p.id) as all_thumbs,
        (SELECT GROUP_CONCAT(COALESCE(alt_text, '') ORDER BY is_main DESC, id ASC SEPARATOR '|||') FROM product_images WHERE product_id = p.id) as all_alts,
        (SELECT GROUP_CONCAT(video_url SEPARATOR '|||') FROM product_videos WHERE product_id = p.id) as all_videos
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      ${supplierSupport ? 'LEFT JOIN suppliers s ON p.supplier_id = s.id' : ''}
      WHERE (? = 1 OR (p.is_active = true AND COALESCE(c.is_active, 1) = 1))
        AND (? IS NULL OR c.slug = ?)
        AND (? IS NULL OR p.name LIKE ? OR p.description LIKE ?)
      ORDER BY p.created_at DESC
    `;
    
    const showAll = show_all === 'true';
    const categoryFilter = category && category !== 'all' ? category : null;
    const searchTerm = search ? `%${search}%` : null;

    const [products] = await db.query(query, [
      showAll ? 1 : 0,
      categoryFilter,
      categoryFilter,
      searchTerm,
      searchTerm,
      searchTerm
    ]);

    const productIds = products
      .map((product) => Number(product.id))
      .filter((id) => Number.isInteger(id) && id > 0);

    let colorsByProductId = {};
    if (productIds.length > 0) {
      const placeholders = productIds.map(() => '?').join(',');
      const [allColors] = await db.query(
        `SELECT *
         FROM product_color_options
         WHERE product_id IN (${placeholders})
         ORDER BY product_id ASC, sort_order ASC, id ASC`,
        productIds
      );

      colorsByProductId = allColors.reduce((acc, color) => {
        const key = Number(color.product_id);
        if (!acc[key]) acc[key] = [];
        acc[key].push({
          id: color.id,
          name: color.name,
          colorHex: color.color_hex || '',
          price: color.price ? parseFloat(color.price) : null,
          promotionalPrice: color.promotional_price ? parseFloat(color.promotional_price) : null,
          imagePath: color.image_path || '',
          linkedImagePath: color.linked_image_path || '',
          thumbPath: color.thumb_path || '',
          altText: color.alt_text || '',
          displayShape: color.display_shape || 'round',
          displaySvgPath: color.display_svg_path || '',
          imageFit: color.image_fit || 'cover',
          sortOrder: color.sort_order,
          isTextOnly: !!color.is_text_only,
          isActive: !!color.is_active
        });
        return acc;
      }, {});
    }

    // Format for frontend
    const formattedProducts = products.map(p => ({
      id: p.id,
      name: p.name,
      brand: p.brand_name || p.brand || '',
      brandId: p.brand_id || null,
      supplier: supplierSupport ? (p.supplier_name || '') : '',
      supplierId: supplierSupport ? (p.supplier_id || null) : null,
      copyImage: p.copy_image_path || '',
      showDescription: p.show_description !== undefined ? !!p.show_description : true,
      showDetails: p.show_details !== undefined ? !!p.show_details : true,
      showCopyImage: p.show_copy_image !== undefined ? !!p.show_copy_image : true,
      category: p.category_slug,
      categoryId: p.category_id,
      categoryName: p.category_name,
      price: parseFloat(p.price),
      discount: (p.promotional_price && p.price > 0) ? Math.round(((p.price - p.promotional_price) / p.price) * 100) : 0,
      promotionalPrice: p.promotional_price ? parseFloat(p.promotional_price) : null,
      stock: p.stock,
      sku: p.sku,
      image: p.main_image || '',
      imageThumb: p.main_image_thumb || '',
      imageAlt: p.main_image_alt || '',
      images: p.all_images ? p.all_images.split('|||') : [],
      imagesThumbs: p.all_thumbs ? p.all_thumbs.split('|||') : [],
      imagesAlt: p.all_alts ? p.all_alts.split('|||') : [],
      videos: p.all_videos ? p.all_videos.split('|||') : [],
      description: p.description,
      specs: p.specs || null,
      rating_avg: p.rating_avg || 0,
      rating_count: p.rating_count || 0,
      weight: p.weight,
      width: p.width,
      height: p.height,
      depth: p.depth,
      origin: p.origin,
      productType: p.product_type,
      shippingCategory: p.shipping_category,
      fiscalClass: p.fiscal_class,
      supplierPrice: p.supplier_price ? parseFloat(p.supplier_price) : null,
      boxValue: p.box_value ? parseFloat(p.box_value) : null,
      boxQuantity: p.box_quantity ? parseInt(p.box_quantity) : null,
      color_display_shape: p.color_display_shape || 'round',
      color_display_svg_path: p.color_display_svg_path || '',
      color_image_fit: p.color_image_fit || 'cover',
      colors: colorsByProductId[Number(p.id)] || [],
      virtualTryOnEnabled: p.virtual_try_on_enabled !== undefined ? !!p.virtual_try_on_enabled : true,
      virtualTryOnTarget: p.virtual_try_on_target || 'auto',
      isActive: !!p.is_active
    }));

    res.json(formattedProducts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos.' });
  }
});

// GET Categories (Helper for dropdown)
router.get('/categories/all', async (req, res) => {
  try {
    const wantsInactive = req.query.include_inactive === 'true';
    const includeInactive = wantsInactive ? await hasValidAdminSession(req) : false;
    const query = includeInactive
      ? 'SELECT id, name, slug, is_active FROM categories ORDER BY name'
      : 'SELECT id, name, slug, is_active FROM categories WHERE is_active = 1 ORDER BY name';
    const [categories] = await db.query(query);
    res.json(categories);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar categorias.' });
  }
});

// Toggle category visibility in public site
router.put('/categories/:id/status', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;
  if (typeof is_active !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    await db.query('UPDATE categories SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    res.json({ success: true, message: is_active ? 'Categoria habilitada no site.' : 'Categoria mantida apenas para uso interno.' });
  } catch (error) {
    console.error('Erro ao atualizar status da categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status da categoria.' });
  }
});

// GET Brands (Helper for dropdown)
router.get('/brands/all', async (req, res) => {
  try {
    const [brands] = await db.query('SELECT id, name FROM brands ORDER BY name');
    res.json(brands);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar marcas.' });
  }
});

// GET Suppliers (Helper for dropdown)
router.get('/suppliers/all', async (req, res) => {
  try {
    await ensureSupplierSupport();
    const [suppliers] = await db.query('SELECT id, name FROM suppliers ORDER BY name');
    res.json(suppliers);
  } catch (error) {
    console.error('Erro ao buscar fornecedores:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar fornecedores.' });
  }
});

// CHECK Category Usage (by slug)
router.get('/categories/check-usage/:slug', async (req, res) => {
  const { slug } = req.params;
  try {
    // 1. Find category by slug
    const [categories] = await db.query('SELECT id FROM categories WHERE slug = ?', [slug]);
    
    if (categories.length === 0) {
      return res.json({ inUse: false, count: 0 });
    }

    const categoryId = categories[0].id;

    // 2. Check products
    const [products] = await db.query('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [categoryId]);
    const count = products[0].count;

    res.json({ inUse: count > 0, count });
  } catch (error) {
    console.error('Erro ao verificar uso da categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao verificar categoria.' });
  }
});

// ADD Category
router.post('/categories', authenticateAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const tempSlug = `temp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const [result] = await connection.query('INSERT INTO categories (name, slug) VALUES (?, ?)', [name.trim(), tempSlug]);
    const categoryId = result.insertId;
    await connection.query('UPDATE categories SET slug = ? WHERE id = ?', [String(categoryId), categoryId]);
    await connection.commit();
    res.json({ success: true, message: 'Categoria criada com sucesso.' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao criar categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao criar categoria.' });
  } finally {
    connection.release();
  }
});

// UPDATE Category
  router.put('/categories/:id', authenticateAdmin, async (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
    }
    try {
      const [existing] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
      }
      await db.query('UPDATE categories SET name = ? WHERE id = ?', [name.trim(), id]);
      res.json({ success: true, message: 'Categoria atualizada com sucesso.' });
    } catch (error) {
      console.error('Erro ao atualizar categoria:', error);
      res.status(500).json({ success: false, message: 'Erro ao atualizar categoria.' });
    }
  });

  // DELETE Category
router.delete('/categories/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    // 1. Check if category exists
    const [categories] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    // 2. Check for products (Double check for safety)
    const [products] = await db.query('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [id]);
    if (products[0].count > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Não é possível excluir: Existem produtos associados a esta categoria.',
        inUse: true,
        count: products[0].count
      });
    }

    // 3. Delete
    await db.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Categoria excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir categoria.' });
  }
});

// ADD Brand
router.post('/brands', authenticateAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  try {
    await db.query('INSERT INTO brands (name) VALUES (?)', [name.trim()]);
    res.json({ success: true, message: 'Marca criada com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Marca já existe.' });
    }
    console.error('Erro ao criar marca:', error);
    res.status(500).json({ success: false, message: 'Erro ao criar marca.' });
  }
});

// UPDATE Brand
router.put('/brands/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  try {
    const [brands] = await db.query('SELECT id FROM brands WHERE id = ?', [id]);
    if (brands.length === 0) {
      return res.status(404).json({ success: false, message: 'Marca não encontrada.' });
    }
    await db.query('UPDATE brands SET name = ? WHERE id = ?', [name.trim(), id]);
    res.json({ success: true, message: 'Marca atualizada com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Marca já existe.' });
    }
    console.error('Erro ao atualizar marca:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar marca.' });
  }
});

// DELETE Brand
router.delete('/brands/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const [brands] = await db.query('SELECT id FROM brands WHERE id = ?', [id]);
    if (brands.length === 0) {
      return res.status(404).json({ success: false, message: 'Marca não encontrada.' });
    }

    const [products] = await db.query('SELECT COUNT(*) as count FROM products WHERE brand_id = ?', [id]);
    if (products[0].count > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Não é possível excluir: Existem produtos associados a esta marca.',
        inUse: true,
        count: products[0].count
      });
    }

    await db.query('DELETE FROM brands WHERE id = ?', [id]);
    res.json({ success: true, message: 'Marca excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir marca:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir marca.' });
  }
});

// ADD Supplier
router.post('/suppliers', authenticateAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  try {
    await ensureSupplierSupport();
    await db.query('INSERT INTO suppliers (name) VALUES (?)', [name.trim()]);
    res.json({ success: true, message: 'Fornecedor criado com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Fornecedor já existe.' });
    }
    console.error('Erro ao criar fornecedor:', error);
    res.status(500).json({ success: false, message: 'Erro ao criar fornecedor.' });
  }
});

// UPDATE Supplier
router.put('/suppliers/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  try {
    await ensureSupplierSupport();
    const [suppliers] = await db.query('SELECT id FROM suppliers WHERE id = ?', [id]);
    if (suppliers.length === 0) {
      return res.status(404).json({ success: false, message: 'Fornecedor não encontrado.' });
    }
    await db.query('UPDATE suppliers SET name = ? WHERE id = ?', [name.trim(), id]);
    res.json({ success: true, message: 'Fornecedor atualizado com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Fornecedor já existe.' });
    }
    console.error('Erro ao atualizar fornecedor:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar fornecedor.' });
  }
});

// DELETE Supplier
router.delete('/suppliers/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await ensureSupplierSupport();
    const [suppliers] = await db.query('SELECT id FROM suppliers WHERE id = ?', [id]);
    if (suppliers.length === 0) {
      return res.status(404).json({ success: false, message: 'Fornecedor não encontrado.' });
    }

    const [products] = await db.query('SELECT COUNT(*) as count FROM products WHERE supplier_id = ?', [id]);
    if (products[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Não é possível excluir: Existem produtos associados a este fornecedor.',
        inUse: true,
        count: products[0].count
      });
    }

    await db.query('DELETE FROM suppliers WHERE id = ?', [id]);
    res.json({ success: true, message: 'Fornecedor excluído com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir fornecedor:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir fornecedor.' });
  }
});

// DOWNLOAD Copy folders manifest (Hostinger-compatible fallback)
router.post('/copy-folders', authenticateAdmin, async (req, res) => {
  try {
    await ensureProductDisplaySupport();
    const rawIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const productIds = rawIds
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);

    if (!productIds.length) {
      return res.status(400).json({ success: false, message: 'Nenhum produto informado para gerar as pastas.' });
    }

    const placeholders = productIds.map(() => '?').join(',');
    const [products] = await db.query(
      `SELECT id, name, copy_image_path FROM products WHERE id IN (${placeholders}) ORDER BY name ASC`,
      productIds
    );

    const [images] = await db.query(
      `SELECT product_id, image_path
       FROM product_images
       WHERE product_id IN (${placeholders})
       ORDER BY product_id ASC, is_main DESC, id ASC`,
      productIds
    );

    const imagesByProductId = images.reduce((acc, imageRow) => {
      const key = Number(imageRow.product_id);
      if (!acc[key]) acc[key] = [];
      if (imageRow.image_path) acc[key].push(imageRow.image_path);
      return acc;
    }, {});

    const { manifestText, referencedFiles } = buildCopyManifestText(req, products, imagesByProductId);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const downloadName = `pastas-copy-${timestamp}.txt`;
    const manifestBuffer = Buffer.from(manifestText, 'utf8');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Content-Length', manifestBuffer.length);
    res.setHeader('X-Copy-Files-Count', String(referencedFiles));
    res.send(manifestBuffer);
  } catch (error) {
    console.error('Erro ao gerar Pastas Copy:', error);
    res.status(500).json({ success: false, message: 'Erro ao gerar o arquivo das Pastas Copy.' });
  }
});

// GET single product by ID (Public)
router.get('/:id', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await ensureProductDisplaySupport();
    const showAll = req.query.show_all === 'true';
    const supplierSupport = await hasSupplierSupport();
    const [products] = await db.query(`
      SELECT 
        p.*, 
        c.name as category_name, 
        c.slug as category_slug,
        b.name as brand_name${supplierSupport ? ',\n        s.name as supplier_name' : ''}
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      ${supplierSupport ? 'LEFT JOIN suppliers s ON p.supplier_id = s.id' : ''}
      WHERE p.id = ?
        AND (? = 1 OR (p.is_active = true AND COALESCE(c.is_active, 1) = 1))
    `, [req.params.id, showAll ? 1 : 0]);

    if (products.length === 0) {
      return res.status(404).json({ success: false, message: 'Produto não encontrado.' });
    }

    const product = products[0];

    // Get images
    const [images] = await db.query('SELECT image_path, thumb_path, alt_text, is_main FROM product_images WHERE product_id = ? ORDER BY is_main DESC, id ASC', [product.id]);
    
    // Get colors
    const [colors] = await db.query('SELECT * FROM product_color_options WHERE product_id = ? ORDER BY sort_order ASC, id ASC', [product.id]);

    // Get videos
    const [videos] = await db.query('SELECT video_url FROM product_videos WHERE product_id = ?', [product.id]);

    res.json({
      id: product.id,
      name: product.name,
      category: product.category_slug,
      categoryId: product.category_id,
      categoryName: product.category_name,
      price: parseFloat(product.price),
      discount: (product.promotional_price && product.price > 0) ? Math.round(((product.price - product.promotional_price) / product.price) * 100) : 0,
      promotionalPrice: product.promotional_price ? parseFloat(product.promotional_price) : null,
      stock: product.stock,
      sku: product.sku,
      description: product.description,
      brand: product.brand_name || product.brand || '',
      brandId: product.brand_id || null,
      supplier: supplierSupport ? (product.supplier_name || '') : '',
      supplierId: supplierSupport ? (product.supplier_id || null) : null,
      copyImage: product.copy_image_path || '',
      showDescription: product.show_description !== undefined ? !!product.show_description : true,
      showDetails: product.show_details !== undefined ? !!product.show_details : true,
      showCopyImage: product.show_copy_image !== undefined ? !!product.show_copy_image : true,
      specs: product.specs || null,
      rating_avg: product.rating_avg || 0,
      rating_count: product.rating_count || 0,
      weight: product.weight,
      width: product.width,
      height: product.height,
      depth: product.depth,
      origin: product.origin,
      productType: product.product_type,
      shippingCategory: product.shipping_category,
      fiscalClass: product.fiscal_class,
      supplierPrice: product.supplier_price ? parseFloat(product.supplier_price) : null,
      boxValue: product.box_value ? parseFloat(product.box_value) : null,
      boxQuantity: product.box_quantity ? parseInt(product.box_quantity) : null,
      color_display_shape: product.color_display_shape || 'round',
      color_display_svg_path: product.color_display_svg_path || '',
      color_image_fit: product.color_image_fit || 'cover',
      virtualTryOnEnabled: product.virtual_try_on_enabled !== undefined ? !!product.virtual_try_on_enabled : true,
      virtualTryOnTarget: product.virtual_try_on_target || 'auto',
      isActive: !!product.is_active,
      images: images.map(img => img.image_path),
      imageThumbs: images.map(img => img.thumb_path || ''),
      imageAlts: images.map(img => img.alt_text || ''),
      imagesDetailed: images.map(img => ({
        url: img.image_path,
        thumb: img.thumb_path || '',
        alt: img.alt_text || '',
        isMain: !!img.is_main
      })),
      colors: colors.map(c => ({
        id: c.id,
        name: c.name,
        colorHex: c.color_hex || '',
        price: c.price ? parseFloat(c.price) : null,
        promotionalPrice: c.promotional_price ? parseFloat(c.promotional_price) : null,
        imagePath: c.image_path || '',
        linkedImagePath: c.linked_image_path || '',
        thumbPath: c.thumb_path || '',
        altText: c.alt_text || '',
        displayShape: c.display_shape || product.color_display_shape || 'round',
        displaySvgPath: c.display_svg_path || product.color_display_svg_path || '',
        imageFit: c.image_fit || product.color_image_fit || 'cover',
        sortOrder: c.sort_order,
        isTextOnly: !!c.is_text_only,
        isActive: !!c.is_active
      })),
      videos: videos.map(v => v.video_url)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produto.' });
  }
});

// POST Create Product (Admin)
router.post('/', authenticateAdmin, productValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, brand_id, supplier_id, category_id, description, price, promotional_price, stock, sku, images, videos, colors, specs, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, virtual_try_on_enabled, virtual_try_on_target, copy_image_path, show_description, show_details, show_copy_image } = req.body;
  const slug = name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + '-' + Date.now();

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await ensureProductDisplaySupport();
    const supplierSupport = await hasSupplierSupport();

    // Generate temporary SKU if not provided, to satisfy NOT NULL constraint if it exists
    // We will update it to BBM-{ID} after insertion
    let finalSku = sku;
    if (!finalSku) {
      finalSku = 'TEMP-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    const insertColumns = supplierSupport
      ? 'category_id, brand_id, supplier_id, name, slug, description, price, promotional_price, stock, sku, specs, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, virtual_try_on_enabled, virtual_try_on_target, copy_image_path, show_description, show_details, show_copy_image'
      : 'category_id, brand_id, name, slug, description, price, promotional_price, stock, sku, specs, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, virtual_try_on_enabled, virtual_try_on_target, copy_image_path, show_description, show_details, show_copy_image';
    const insertPlaceholders = supplierSupport
      ? '?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?'
      : '?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?';
    const insertValues = supplierSupport
      ? [category_id, brand_id || null, supplier_id || null, name, slug, description, price, promotional_price || null, stock, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active !== undefined ? is_active : false, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true]
      : [category_id, brand_id || null, name, slug, description, price, promotional_price || null, stock, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active !== undefined ? is_active : false, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true];

    const [result] = await connection.query(
      `INSERT INTO products (${insertColumns}) VALUES (${insertPlaceholders})`,
      insertValues
    );

    const productId = result.insertId;

    // If SKU was auto-generated, update it to the final format BBM-{ID}
    if (!sku) {
        finalSku = `BBM-${productId.toString().padStart(6, '0')}`;
        await connection.query(
            'UPDATE products SET sku = ? WHERE id = ?',
            [finalSku, productId]
        );
    }

    if (images && images.length > 0) {
      const imageValues = images
        .map((img, index) => {
          if (typeof img === 'string') {
            return [productId, img, null, null, index === 0];
          }
          const imagePath = img.url || img.image_path || '';
          return [
            productId,
            imagePath,
            img.alt || img.alt_text || null,
            img.thumb || img.thumb_path || null,
            index === 0
          ];
        })
        .filter((values) => values[1]); // Ensure image_path is not empty
            
            if (imageValues.length > 0) {
        await connection.query(
          'INSERT INTO product_images (product_id, image_path, alt_text, thumb_path, is_main) VALUES ?',
          [imageValues]
        );
      }
    }

    if (videos && videos.length > 0) {
      const videoValues = videos.map(v => [productId, v]);
      await connection.query(
        'INSERT INTO product_videos (product_id, video_url) VALUES ?',
        [videoValues]
      );
    }

    if (colors && colors.length > 0) {
      const colorValues = colors.map((c, index) => [
        productId,
        String(c.name || '').trim(),
        c.colorHex && c.colorHex.trim() !== '' ? c.colorHex : null,
        c.price !== undefined && c.price !== '' && c.price !== null ? parseFloat(c.price) : null,
        c.promotionalPrice !== undefined && c.promotionalPrice !== '' && c.promotionalPrice !== null ? parseFloat(c.promotionalPrice) : null,
        c.imagePath || c.image_path || null,
        c.linkedImagePath || c.linked_image_path || null,
        c.thumbPath || c.thumb_path || null,
        c.altText || c.alt_text || null,
        c.displayShape || c.display_shape || color_display_shape || 'round',
        c.displaySvgPath || c.display_svg_path || color_display_svg_path || null,
        c.imageFit || c.image_fit || color_image_fit || 'cover',
        c.sortOrder !== undefined && c.sortOrder !== null ? parseInt(c.sortOrder) : index,
        c.isTextOnly !== undefined ? !!c.isTextOnly : !!c.is_text_only,
        c.isActive !== undefined ? !!c.isActive : !!c.is_active
      ]);
      await connection.query(
        'INSERT INTO product_color_options (product_id, name, color_hex, price, promotional_price, image_path, linked_image_path, thumb_path, alt_text, display_shape, display_svg_path, image_fit, sort_order, is_text_only, is_active) VALUES ?',
        [colorValues]
      );
    }

    await connection.commit();
    res.status(201).json({ success: true, message: 'Produto criado com sucesso!', id: productId });

  } catch (error) {
    await connection.rollback();
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'SKU ou Slug já existe.' });
    }
    res.status(500).json({ success: false, message: 'Erro ao criar produto.' });
  } finally {
    connection.release();
  }
});

// UPDATE Product (Admin)
router.put('/:id', authenticateAdmin, async (req, res) => {
  const { name, brand_id, supplier_id, category_id, description, price, promotional_price, stock, sku, images, videos, colors, specs, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, virtual_try_on_enabled, virtual_try_on_target, copy_image_path, show_description, show_details, show_copy_image } = req.body;
  const productId = req.params.id;

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await ensureProductDisplaySupport();
    const supplierSupport = await hasSupplierSupport();
    const [existingImages] = await connection.query(
      'SELECT image_path, thumb_path FROM product_images WHERE product_id = ?',
      [productId]
    );
    const [existingColors] = await connection.query(
      'SELECT image_path, thumb_path, display_svg_path FROM product_color_options WHERE product_id = ?',
      [productId]
    );
    const existingPaths = new Set();
    existingImages.forEach((img) => {
      if (img.image_path) existingPaths.add(img.image_path);
      if (img.thumb_path) existingPaths.add(img.thumb_path);
    });
    existingColors.forEach((color) => {
      if (color.image_path) existingPaths.add(color.image_path);
      if (color.thumb_path) existingPaths.add(color.thumb_path);
      if (color.display_svg_path) existingPaths.add(color.display_svg_path);
    });
    const [[existingProduct]] = await connection.query(
      'SELECT copy_image_path, color_display_svg_path FROM products WHERE id = ? LIMIT 1',
      [productId]
    );
    if (existingProduct?.copy_image_path) {
      existingPaths.add(existingProduct.copy_image_path);
    }
    if (existingProduct?.color_display_svg_path) {
      existingPaths.add(existingProduct.color_display_svg_path);
    }

    // If SKU is empty, fallback to BBM-{ID}
    let finalSku = sku;
    if (!finalSku) {
        finalSku = `BBM-${productId.toString().padStart(6, '0')}`;
    }

    // Update Product Info
    const updateSql = supplierSupport
      ? `UPDATE products 
         SET category_id = ?, brand_id = ?, supplier_id = ?, name = ?, description = ?, price = ?, promotional_price = ?, stock = ?, sku = ?, specs = ?, weight = ?, width = ?, height = ?, depth = ?, origin = ?, product_type = ?, shipping_category = ?, fiscal_class = ?, supplier_price = ?, box_value = ?, box_quantity = ?, is_active = ?, color_display_shape = ?, color_display_svg_path = ?, color_image_fit = ?, virtual_try_on_enabled = ?, virtual_try_on_target = ?, copy_image_path = ?, show_description = ?, show_details = ?, show_copy_image = ?
         WHERE id = ?`
      : `UPDATE products 
         SET category_id = ?, brand_id = ?, name = ?, description = ?, price = ?, promotional_price = ?, stock = ?, sku = ?, specs = ?, weight = ?, width = ?, height = ?, depth = ?, origin = ?, product_type = ?, shipping_category = ?, fiscal_class = ?, supplier_price = ?, box_value = ?, box_quantity = ?, is_active = ?, color_display_shape = ?, color_display_svg_path = ?, color_image_fit = ?, virtual_try_on_enabled = ?, virtual_try_on_target = ?, copy_image_path = ?, show_description = ?, show_details = ?, show_copy_image = ?
         WHERE id = ?`;
    const updateValues = supplierSupport
      ? [category_id, brand_id || null, supplier_id || null, name, description, price, promotional_price || null, stock, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true, productId]
      : [category_id, brand_id || null, name, description, price, promotional_price || null, stock, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, origin, product_type, shipping_category, fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true, productId];

    await connection.query(updateSql, updateValues);

    // Update Images
    if (images) {
      await connection.query('DELETE FROM product_images WHERE product_id = ?', [productId]);
      
      if (images.length > 0) {
        const imageValues = images
          .map((img, index) => {
            if (typeof img === 'string') {
              return [productId, img, null, null, index === 0];
            }
            const imagePath = img.url || img.image_path || '';
            return [
              productId,
              imagePath,
              img.alt || img.alt_text || null,
              img.thumb || img.thumb_path || null,
              index === 0
            ];
          })
          .filter((values) => values[1]);
        if (imageValues.length > 0) {
          await connection.query(
            'INSERT INTO product_images (product_id, image_path, alt_text, thumb_path, is_main) VALUES ?',
            [imageValues]
          );
        }
      }
    }

    if (videos) {
      await connection.query('DELETE FROM product_videos WHERE product_id = ?', [productId]);
      
      const validVideos = videos.filter(v => v && v.trim() !== '');
      if (validVideos.length > 0) {
        const videoValues = validVideos.map(v => [productId, v]);
        await connection.query(
          'INSERT INTO product_videos (product_id, video_url) VALUES ?',
          [videoValues]
        );
      }
    }

    if (colors) {
      await connection.query('DELETE FROM product_color_options WHERE product_id = ?', [productId]);
      
      if (colors.length > 0) {
        const colorValues = colors.map((c, index) => [
          productId,
          String(c.name || '').trim(),
          c.colorHex && c.colorHex.trim() !== '' ? c.colorHex : null,
          c.price !== undefined && c.price !== '' && c.price !== null ? parseFloat(c.price) : null,
          c.promotionalPrice !== undefined && c.promotionalPrice !== '' && c.promotionalPrice !== null ? parseFloat(c.promotionalPrice) : null,
          c.imagePath || c.image_path || null,
          c.linkedImagePath || c.linked_image_path || null,
          c.thumbPath || c.thumb_path || null,
          c.altText || c.alt_text || null,
          c.displayShape || c.display_shape || color_display_shape || 'round',
          c.displaySvgPath || c.display_svg_path || color_display_svg_path || null,
          c.imageFit || c.image_fit || color_image_fit || 'cover',
          c.sortOrder !== undefined && c.sortOrder !== null ? parseInt(c.sortOrder) : index,
          c.isTextOnly !== undefined ? !!c.isTextOnly : !!c.is_text_only,
          c.isActive !== undefined ? !!c.isActive : !!c.is_active
        ]);
        await connection.query(
          'INSERT INTO product_color_options (product_id, name, color_hex, price, promotional_price, image_path, linked_image_path, thumb_path, alt_text, display_shape, display_svg_path, image_fit, sort_order, is_text_only, is_active) VALUES ?',
          [colorValues]
        );
      }
    }

    await connection.commit();
    if (images) {
      const incomingPaths = new Set();
      images.forEach((img) => {
        if (typeof img === 'string') {
          if (img) incomingPaths.add(img);
          return;
        }
        const imagePath = img.url || img.image_path || '';
        const thumbPath = img.thumb || img.thumb_path || '';
        if (imagePath) incomingPaths.add(imagePath);
        if (thumbPath) incomingPaths.add(thumbPath);
      });
      if (copy_image_path) {
        incomingPaths.add(copy_image_path);
      }
      if (color_display_svg_path) {
        incomingPaths.add(color_display_svg_path);
      }
      if (colors) {
        colors.forEach((color) => {
          const imagePath = color.imagePath || color.image_path || '';
          const thumbPath = color.thumbPath || color.thumb_path || '';
          const displaySvgPath = color.displaySvgPath || color.display_svg_path || '';
          if (imagePath) incomingPaths.add(imagePath);
          if (thumbPath) incomingPaths.add(thumbPath);
          if (displaySvgPath) incomingPaths.add(displaySvgPath);
        });
      }
      const removedPaths = [...existingPaths].filter((p) => !incomingPaths.has(p));
      for (const removedPath of removedPaths) {
        const resolved = toFilePath(removedPath);
        if (resolved) {
          await safeDeleteFile(resolved);
          await cleanupEmptyDirs(path.dirname(resolved));
        }
      }
    }
    res.json({ success: true, message: 'Produto atualizado com sucesso!' });

  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar produto.' });
  } finally {
    connection.release();
  }
});

// DELETE Product (Admin)
router.delete('/:id', authenticateAdmin, async (req, res) => {
  try {
    const [[product]] = await db.query(
      'SELECT copy_image_path, color_display_svg_path FROM products WHERE id = ? LIMIT 1',
      [req.params.id]
    );
    const [images] = await db.query(
      'SELECT image_path, thumb_path FROM product_images WHERE product_id = ?',
      [req.params.id]
    );
    const [colors] = await db.query(
      'SELECT image_path, thumb_path, display_svg_path FROM product_color_options WHERE product_id = ?',
      [req.params.id]
    );
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);

    const pathsToDelete = new Set();
    images.forEach((img) => {
      if (img.image_path) pathsToDelete.add(img.image_path);
      if (img.thumb_path) pathsToDelete.add(img.thumb_path);
    });
    colors.forEach((color) => {
      if (color.image_path) pathsToDelete.add(color.image_path);
      if (color.thumb_path) pathsToDelete.add(color.thumb_path);
      if (color.display_svg_path) pathsToDelete.add(color.display_svg_path);
    });
    if (product?.copy_image_path) {
      pathsToDelete.add(product.copy_image_path);
    }
    if (product?.color_display_svg_path) {
      pathsToDelete.add(product.color_display_svg_path);
    }

    for (const storedPath of pathsToDelete) {
      const resolved = toFilePath(storedPath);
      if (resolved) {
        await safeDeleteFile(resolved);
        await cleanupEmptyDirs(path.dirname(resolved));
      }
    }

    res.json({ success: true, message: 'Produto removido com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao remover produto.' });
  }
});

module.exports = router;
