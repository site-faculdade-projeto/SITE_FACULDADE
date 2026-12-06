const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyJwt } = require('../jwt');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const { existsSync } = require('fs');
const { ensureArtisanSchema } = require('../services/artisanSchema');

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'Não autorizado' });
  }
  verifyJwt(token, (err, decoded) => {
    if (err) return res.status(401).json({ success: false, message: 'Token inválido' });
    req.userId = decoded.id;
    next();
  });
};

const maxUploadSize = 5 * 1024 * 1024;
const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const allowedSharpFormats = new Set(['jpeg', 'png', 'webp']);
const maxImageDimension = 6000;

const ensureDir = (dirPath) => {
  if (!existsSync(dirPath)) {
    require('fs').mkdirSync(dirPath, { recursive: true });
  }
};

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext) && allowedMimeTypes.has(String(file.mimetype || '').toLowerCase())) {
    cb(null, true);
  } else {
    cb(new Error('Formato não permitido. Apenas JPG, PNG e WebP.'), false);
  }
};

const validateImageBuffer = async (buffer) => {
  const metadata = await sharp(buffer, { failOn: 'error' }).metadata();
  const format = String(metadata?.format || '').toLowerCase();
  const width = Number(metadata?.width || 0);
  const height = Number(metadata?.height || 0);

  if (!allowedSharpFormats.has(format)) {
    throw new Error('Formato de imagem inválido. Use JPG, PNG ou WebP.');
  }

  if (!width || !height) {
    throw new Error('Não foi possível identificar as dimensões da imagem.');
  }

  if (width > maxImageDimension || height > maxImageDimension) {
    throw new Error(`A imagem deve ter no máximo ${maxImageDimension}px em largura e altura.`);
  }

  return metadata;
};

const processImageToWebp = async (buffer, outputPath, resizeOptions) => {
  await validateImageBuffer(buffer);
  await sharp(buffer, { failOn: 'error' })
    .rotate()
    .resize(resizeOptions)
    .webp({ quality: 85 })
    .toFile(outputPath);
};

const safeDeleteFile = async (targetPath) => {
  if (!targetPath) return;
  await fs.unlink(targetPath).catch(() => {});
};

const toSafeArtisanUploadPath = (urlPath) => {
  if (!urlPath || typeof urlPath !== 'string') return '';
  const normalized = urlPath.startsWith('/uploads/artisans/')
    ? urlPath
    : (urlPath.includes('/uploads/artisans/') ? urlPath.substring(urlPath.indexOf('/uploads/artisans/')) : '');

  if (!normalized.startsWith('/uploads/artisans/')) return '';

  const relative = normalized.replace(/^\/uploads\//, '');
  const resolved = path.resolve(uploadsRoot, relative);
  const artisanBase = path.resolve(uploadsRoot, 'artisans');
  return resolved.startsWith(artisanBase) ? resolved : '';
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: maxUploadSize }
});

const decodeHtmlEntities = (value) => String(value || '')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&amp;/gi, '&');

const sanitizePlainText = (value) => decodeHtmlEntities(value)
  .replace(/<[^>]*>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const decodeArtisanTextFields = (record) => {
  if (!record || typeof record !== 'object') return record;

  const textFields = [
    'name',
    'description',
    'bio',
    'moderator_message',
    'admin_reply',
    'rejection_reason',
    'category_name'
  ];

  return textFields.reduce((acc, field) => {
    if (field in acc && typeof acc[field] === 'string') {
      acc[field] = decodeHtmlEntities(acc[field]);
    }
    return acc;
  }, { ...record });
};

const createValidationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const sanitizeOptionalText = (value, maxLength) => {
  const sanitized = sanitizePlainText(value || '');
  if (!sanitized) return '';
  if (maxLength && sanitized.length > maxLength) {
    throw createValidationError(`O texto informado excede o limite de ${maxLength} caracteres.`);
  }
  return sanitized;
};

const normalizeOptionalUrl = (value, fieldLabel) => {
  const raw = String(value || '').trim();
  if (!raw) return null;

  let parsed;
  try {
    parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
  } catch {
    throw createValidationError(`${fieldLabel} inválido. Informe uma URL completa.`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw createValidationError(`${fieldLabel} inválido. Use apenas links HTTP ou HTTPS.`);
  }

  return parsed.toString();
};

router.use(async (req, res, next) => {
  try {
    await ensureArtisanSchema();
    next();
  } catch (error) {
    console.error('Erro ao preparar estrutura de artesãos:', error);
    res.status(500).json({ success: false, message: 'Erro ao preparar a área do artesão' });
  }
});

router.get('/profile', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM artisan_profiles WHERE user_id = ?', [req.userId]);
    if (rows.length === 0) {
      return res.json({ success: true, profile: null });
    }
    res.json({ success: true, profile: decodeArtisanTextFields(rows[0]) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar perfil' });
  }
});

router.post('/profile/message', authenticate, async (req, res) => {
  try {
    const { moderator_message } = req.body;
    const safeModeratorMessage = sanitizeOptionalText(moderator_message, 5000);

    const [existing] = await db.query('SELECT * FROM artisan_profiles WHERE user_id = ?', [req.userId]);
    
    if (existing.length > 0) {
      await db.query(
        'UPDATE artisan_profiles SET moderator_message = ? WHERE user_id = ?',
        [safeModeratorMessage, req.userId]
      );
    } else {
      await db.query(
        'INSERT INTO artisan_profiles (user_id, moderator_message) VALUES (?, ?)',
        [req.userId, safeModeratorMessage]
      );
    }
    
    res.json({ success: true, message: 'Mensagem enviada com sucesso' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao enviar mensagem' });
  }
});

router.post('/profile', authenticate, upload.single('profile_image'), async (req, res) => {
  let filePath = '';
  try {
    const { bio, instagram_url, facebook_url, website_url, remove_profile_image } = req.body;
    let imageUrl = null;
    let previousProfileImagePath = '';
    const shouldRemoveProfileImage = String(remove_profile_image || '') === '1';

    const [existing] = await db.query('SELECT * FROM artisan_profiles WHERE user_id = ?', [req.userId]);
    if (existing.length > 0) {
      previousProfileImagePath = toSafeArtisanUploadPath(existing[0].profile_image);
    }

    if (req.file) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const fileName = `artisan-${req.userId}-${uniqueSuffix}.webp`;
      const uploadDir = path.join(uploadsRoot, 'artisans', 'profiles');
      ensureDir(uploadDir);
      filePath = path.join(uploadDir, fileName);

      await processImageToWebp(req.file.buffer, filePath, {
        width: 1200,
        height: 1200,
        fit: 'inside',
        withoutEnlargement: true
      });

      imageUrl = `/uploads/artisans/profiles/${fileName}`;
    }
    
    if (existing.length > 0) {
      if (imageUrl) {
        await db.query(
          'UPDATE artisan_profiles SET bio = ?, profile_image = ?, instagram_url = ?, facebook_url = ?, website_url = ? WHERE user_id = ?',
          [bio, imageUrl, instagram_url, facebook_url, website_url, req.userId]
        );
        await safeDeleteFile(previousProfileImagePath);
      } else if (shouldRemoveProfileImage) {
        await db.query(
          'UPDATE artisan_profiles SET bio = ?, profile_image = NULL, instagram_url = ?, facebook_url = ?, website_url = ? WHERE user_id = ?',
          [bio, instagram_url, facebook_url, website_url, req.userId]
        );
        await safeDeleteFile(previousProfileImagePath);
      } else {
        await db.query(
          'UPDATE artisan_profiles SET bio = ?, instagram_url = ?, facebook_url = ?, website_url = ? WHERE user_id = ?',
          [bio, instagram_url, facebook_url, website_url, req.userId]
        );
      }
    } else {
      await db.query(
        'INSERT INTO artisan_profiles (user_id, bio, profile_image, instagram_url, facebook_url, website_url) VALUES (?, ?, ?, ?, ?, ?)',
        [req.userId, bio, imageUrl, instagram_url, facebook_url, website_url]
      );
    }
    res.json({ success: true, message: 'Perfil salvo com sucesso' });
  } catch (error) {
    console.error(error);
    await safeDeleteFile(filePath);
    res.status(500).json({ success: false, message: error.message || 'Erro ao salvar perfil' });
  }
});

router.get('/products', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.*,
        c.name AS category_name
      FROM artisan_products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.user_id = ?
      ORDER BY p.updated_at DESC, p.created_at DESC
    `, [req.userId]);
    res.json({ success: true, products: rows.map(decodeArtisanTextFields) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos' });
  }
});

router.post('/products', authenticate, upload.single('image'), async (req, res) => {
  let filePath = '';
  try {
    const { name, description, whatsapp_url, instagram_url, category_id, moderator_message } = req.body;
    const normalizedCategoryId = Number.parseInt(category_id, 10);
    const safeName = sanitizeOptionalText(name, 120);
    const safeDescription = sanitizeOptionalText(description, 5000);
    const safeModeratorMessage = sanitizeOptionalText(moderator_message, 5000);
    const normalizedWhatsappUrl = normalizeOptionalUrl(whatsapp_url, 'O link do WhatsApp');
    const normalizedInstagramUrl = normalizeOptionalUrl(instagram_url, 'O link do Instagram');
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'A imagem do produto é obrigatória' });
    }

    if (!safeName) {
      return res.status(400).json({ success: false, message: 'Informe o nome do produto.' });
    }

    if (!Number.isInteger(normalizedCategoryId) || normalizedCategoryId <= 0) {
      return res.status(400).json({ success: false, message: 'Selecione uma categoria válida para o produto.' });
    }

    const [categories] = await db.query('SELECT id FROM categories WHERE id = ? AND is_active = 1', [normalizedCategoryId]);
    if (categories.length === 0) {
      return res.status(400).json({ success: false, message: 'A categoria selecionada não está disponível.' });
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileName = `product-${req.userId}-${uniqueSuffix}.webp`;
    const uploadDir = path.join(uploadsRoot, 'artisans', 'products');
    ensureDir(uploadDir);
    filePath = path.join(uploadDir, fileName);

    await processImageToWebp(req.file.buffer, filePath, {
      width: 1600,
      height: 1600,
      fit: 'inside',
      withoutEnlargement: true
    });

    const imageUrl = `/uploads/artisans/products/${fileName}`;

    await db.query(
      'INSERT INTO artisan_products (user_id, category_id, name, description, image, whatsapp_url, instagram_url, moderator_message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [req.userId, normalizedCategoryId, safeName, safeDescription, imageUrl, normalizedWhatsappUrl, normalizedInstagramUrl, safeModeratorMessage, 'pending']
    );

    res.json({ success: true, message: 'Produto enviado para análise com sucesso' });
  } catch (error) {
    console.error(error);
    await safeDeleteFile(filePath);
    res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Erro ao cadastrar produto' });
  }
});

router.put('/products/:id', authenticate, upload.single('image'), async (req, res) => {
  let newFilePath = '';
  try {
    const { name, whatsapp_url, instagram_url, moderator_message } = req.body;
    const safeName = sanitizeOptionalText(name, 120);
    const safeModeratorMessage = sanitizeOptionalText(moderator_message, 5000);
    const normalizedWhatsappUrl = normalizeOptionalUrl(whatsapp_url, 'O link do WhatsApp');
    const normalizedInstagramUrl = normalizeOptionalUrl(instagram_url, 'O link do Instagram');

    if (!safeName) {
      return res.status(400).json({ success: false, message: 'Informe o nome do produto.' });
    }

    const [rows] = await db.query(
      'SELECT id, image FROM artisan_products WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produto não encontrado ou não pertence a você.' });
    }

    const currentProduct = rows[0];
    let nextImageUrl = currentProduct.image;

    if (req.file) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const fileName = `product-${req.userId}-${uniqueSuffix}.webp`;
      const uploadDir = path.join(uploadsRoot, 'artisans', 'products');
      ensureDir(uploadDir);
      newFilePath = path.join(uploadDir, fileName);

      await processImageToWebp(req.file.buffer, newFilePath, {
        width: 1600,
        height: 1600,
        fit: 'inside',
        withoutEnlargement: true
      });

      nextImageUrl = `/uploads/artisans/products/${fileName}`;
    }

    await db.query(
      `UPDATE artisan_products
       SET name = ?,
           image = ?,
           whatsapp_url = ?,
           instagram_url = ?,
           moderator_message = ?,
           admin_reply = NULL,
           status = 'pending',
           rejection_reason = NULL,
           moderated_by = NULL,
           moderated_at = NULL
       WHERE id = ? AND user_id = ?`,
      [safeName, nextImageUrl, normalizedWhatsappUrl, normalizedInstagramUrl, safeModeratorMessage, req.params.id, req.userId]
    );

    if (req.file) {
      const previousImagePath = toSafeArtisanUploadPath(currentProduct.image);
      await safeDeleteFile(previousImagePath);
    }

    res.json({ success: true, message: 'Produto atualizado e enviado para nova análise.' });
  } catch (error) {
    console.error(error);
    await safeDeleteFile(newFilePath);
    res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Erro ao atualizar produto' });
  }
});

router.delete('/products/:id', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT image FROM artisan_products WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    const productImagePath = toSafeArtisanUploadPath(rows[0]?.image);
    const [result] = await db.query('DELETE FROM artisan_products WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Produto não encontrado ou não pertence a você' });
    }
    await safeDeleteFile(productImagePath);
    res.json({ success: true, message: 'Produto removido com sucesso' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao remover produto' });
  }
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const limitMB = Math.round(maxUploadSize / (1024 * 1024));
      return res.status(413).json({ success: false, message: `O arquivo é muito grande. O limite permitido é de ${limitMB}MB.` });
    }
    return res.status(400).json({ success: false, message: `Erro no upload: ${err.message}` });
  }
  next(err);
});

module.exports = router;
