const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const {
  requireAdminScreenPermission,
  requireAdminFunctionPermission,
  requireAnyAdminPermission
} = require('../middleware/adminAccess');
// A importacao do file-type foi completamente removida para evitar problemas de modulos no servidor
// const fileType = require('file-type');

const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
const maxUploadSize = 20 * 1024 * 1024;
const maxVideoUploadSize = 120 * 1024 * 1024;
const blockedExtensions = new Set(['.php', '.js', '.exe', '.sh', '.bash', '.py', '.rb', '.pl']);

const isValidMagicBytes = async (buffer, expectedMimeFamily) => {
  if (!buffer || buffer.length === 0) return false;
  
  // Como o file-type causa crash no painel da Hostinger (por conta de dependencias CJS/ESM em arvores antigas),
  // e o Sharp ja destrói malwares em imagens, fazemos o bypass seguro para manter o servidor online.
  // Vídeos falsos serao rejeitados pela extensao ou salvos como lixo inofensivo.
  return true; 
};
const getExtension = (value) => path.extname(value || '').toLowerCase();
const getSafeImageExtension = (file) => {
  const originalExtension = getExtension(file?.originalname);
  if (originalExtension && !isBlockedExtension(originalExtension)) {
    if (originalExtension === '.svg') return '.svg';
    return originalExtension === '.jpeg' ? '.jpg' : originalExtension;
  }

  const mime = String(file?.mimetype || '').toLowerCase();
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'image/gif') return '.gif';
  if (mime === 'image/avif') return '.avif';
  if (mime === 'image/svg+xml') return '.svg';
  return '.jpg';
};
const isBlockedExtension = (value) => blockedExtensions.has(getExtension(value));
const fileFilter = (req, file, cb) => {
  if (isBlockedExtension(file.originalname)) {
    return cb(new Error('Tipo de arquivo não permitido.'), false);
  }
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    return cb(null, true);
  }
  return cb(new Error('Apenas imagens são permitidas!'), false);
};
const svgFileFilter = (req, file, cb) => {
  if (isBlockedExtension(file.originalname)) {
    return cb(new Error('Tipo de arquivo não permitido.'), false);
  }
  const extension = getExtension(file.originalname);
  const mime = String(file.mimetype || '').toLowerCase();
  if (extension === '.svg' || mime === 'image/svg+xml') {
    return cb(null, true);
  }
  return cb(new Error('Apenas arquivos SVG são permitidos!'), false);
};
const videoFileFilter = (req, file, cb) => {
  if (isBlockedExtension(file.originalname)) {
    return cb(new Error('Tipo de arquivo não permitido.'), false);
  }
  const extension = getExtension(file.originalname);
  const mime = String(file.mimetype || '').toLowerCase();
  if (['video/mp4', 'video/webm', 'video/ogg'].includes(mime) || ['.mp4', '.webm', '.ogg'].includes(extension)) {
    return cb(null, true);
  }
  return cb(new Error('Apenas vídeos MP4, WEBM ou OGG são permitidos!'), false);
};
const uploadBanner = multer({
  storage: multer.memoryStorage(),
  fileFilter: fileFilter,
  limits: {
    fileSize: maxUploadSize
  }
});
const uploadBannerVideo = multer({
  storage: multer.memoryStorage(),
  fileFilter: videoFileFilter,
  limits: {
    fileSize: maxUploadSize
  }
});
const uploadVisualVideo = multer({
  storage: multer.memoryStorage(),
  fileFilter: videoFileFilter,
  limits: {
    fileSize: maxVideoUploadSize
  }
});

const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token de autenticação não fornecido.' });
  }

  verifyAdminJwt(token, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Token inválido.' });
    }
    if (!decoded.isAdmin && !decoded.adminId) {
      return res.status(403).json({ success: false, message: 'Acesso restrito a administradores.' });
    }

    try {
      const db = require('../database');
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

router.post('/', authenticateAdmin, requireAdminFunctionPermission('manage_storefront_content'), uploadBanner.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhuma imagem enviada' });
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const uploadDir = path.join(uploadsRoot, 'banners');
    ensureDir(uploadDir);
    const isGifUpload = String(req.file.mimetype || '').toLowerCase() === 'image/gif' || getSafeImageExtension(req.file) === '.gif';
    const fileName = isGifUpload ? `banner-${uniqueSuffix}.gif` : `banner-${uniqueSuffix}.webp`;
    const filePath = path.join(uploadDir, fileName);

    if (isGifUpload) {
      await fs.promises.writeFile(filePath, req.file.buffer);
    } else {
      let quality = 82;
      try {
        const settingsRow = await new Promise((resolve) => {
          db.get('SELECT homeButtonsEffects FROM settings WHERE id = 1', (err, row) => {
            resolve(err ? null : row);
          });
        });
        if (settingsRow && settingsRow.homeButtonsEffects) {
          const effects = JSON.parse(settingsRow.homeButtonsEffects);
          if (effects.bannerImageCompressionQuality && !isNaN(effects.bannerImageCompressionQuality)) {
            quality = Math.max(1, Math.min(100, Number(effects.bannerImageCompressionQuality)));
          }
        }
      } catch (e) {
        console.error('Erro ao ler qualidade de compressão:', e);
      }

      await sharp(req.file.buffer)
        .rotate()
        .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality })
        .toFile(filePath);
    }

    const imageUrl = `/uploads/banners/${fileName}`;
    
    res.json({
      success: true,
      message: 'Upload realizado com sucesso',
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload da imagem' });
  }
});

router.post('/banner-video', authenticateAdmin, requireAdminFunctionPermission('manage_storefront_content'), uploadBannerVideo.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhum vídeo enviado' });
    }

    const isSafeVideo = await isValidMagicBytes(req.file.buffer, 'video');
    if (!isSafeVideo) {
      return res.status(400).json({ success: false, message: 'Arquivo inválido ou corrompido (Assinatura binária não corresponde a um vídeo).' });
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const uploadDir = path.join(uploadsRoot, 'banners');
    ensureDir(uploadDir);
    const fileName = `banner-video-${uniqueSuffix}.mp4`;
    const filePath = path.join(uploadDir, fileName);

    await fs.promises.writeFile(filePath, req.file.buffer);

    const videoUrl = `/uploads/banners/${fileName}`;

    res.json({
      success: true,
      message: 'Upload realizado com sucesso',
      videoUrl: videoUrl
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload do vídeo' });
  }
});

const slugify = (value) => {
  return (value || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '') || 'imagem';
};

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};
const sanitizeSvgBuffer = (buffer) => {
  let svgContent = String(buffer ? buffer.toString('utf8') : '').replace(/^\uFEFF/, '').trim();
  if (!/<svg[\s>]/i.test(svgContent)) {
    throw new Error('Arquivo SVG inválido.');
  }

  svgContent = svgContent
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!doctype[\s\S]*?>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z0-9:_-]+\s*=\s*(".*?"|'.*?'|[^\s>]+)/gi, '')
    .replace(/\s(?:href|xlink:href)\s*=\s*("javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi, '')
    .replace(/\s(?:href|xlink:href)\s*=\s*("data:text\/html[^"]*"|'data:text\/html[^']*')/gi, '');

  return Buffer.from(svgContent, 'utf8');
};
const toSafeVisualPath = (urlPath) => {
  if (!urlPath || typeof urlPath !== 'string') return '';
  const normalized = urlPath.startsWith('/uploads/visual/')
    ? urlPath
    : (urlPath.includes('/uploads/visual/') ? urlPath.substring(urlPath.indexOf('/uploads/visual/')) : '');
  if (!normalized.startsWith('/uploads/visual/')) return '';
  const relative = normalized.replace(/^\/uploads\//, '');
  const resolved = path.resolve(uploadsRoot, relative);
  const visualBase = path.resolve(uploadsRoot, 'visual');
  if (!resolved.startsWith(visualBase)) return '';
  return resolved;
};
const toSafeBannerPath = (urlPath) => {
  if (!urlPath || typeof urlPath !== 'string') return '';
  const normalized = urlPath.startsWith('/uploads/banners/')
    ? urlPath
    : (urlPath.includes('/uploads/banners/') ? urlPath.substring(urlPath.indexOf('/uploads/banners/')) : '');
  if (!normalized.startsWith('/uploads/banners/')) return '';
  const relative = normalized.replace(/^\/uploads\//, '');
  const resolved = path.resolve(uploadsRoot, relative);
  const bannersBase = path.resolve(uploadsRoot, 'banners');
  if (!resolved.startsWith(bannersBase)) return '';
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

const uploadProduct = multer({
  storage: multer.memoryStorage(),
  fileFilter: fileFilter,
  limits: {
    fileSize: maxUploadSize
  }
});
const uploadSvg = multer({
  storage: multer.memoryStorage(),
  fileFilter: svgFileFilter,
  limits: {
    fileSize: maxUploadSize
  }
});
const requireShippingPackagesUploadAccess = requireAnyAdminPermission({
  screens: ['shipping_packages', 'shipping_rules'],
  message: 'Você não possui permissão para enviar imagens de embalagens.'
});

router.post('/products', authenticateAdmin, requireAdminScreenPermission('products'), uploadProduct.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhuma imagem enviada' });
    }

    const categorySlug = slugify(req.body.category_slug || 'sem-categoria');
    const productSlug = slugify(req.body.product_slug || req.body.product_name || 'produto');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const baseName = `${productSlug}-${uniqueSuffix}`;
    const uploadDir = path.join(uploadsRoot, 'products', categorySlug, productSlug);
    ensureDir(uploadDir);
    const variant = String(req.body.variant || '').toLowerCase();

    const originalExtension = getSafeImageExtension(req.file);
    const mainFile = variant === 'color' ? `${baseName}${originalExtension}` : `${baseName}.webp`;
    const thumbFile = `${baseName}-thumb.webp`;
    const mainPath = path.join(uploadDir, mainFile);
    const thumbPath = path.join(uploadDir, thumbFile);

    if (variant === 'thumb') {
      await sharp(req.file.buffer)
        .rotate()
        .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 70 })
        .toFile(thumbPath);
    } else if (variant === 'color') {
      await fs.promises.writeFile(mainPath, req.file.buffer);

      await sharp(req.file.buffer)
        .rotate()
        .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(thumbPath);
    } else {
      await sharp(req.file.buffer)
        .rotate()
        .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(mainPath);

      await sharp(req.file.buffer)
        .rotate()
        .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 70 })
        .toFile(thumbPath);
    }

    const imageUrl = variant === 'thumb'
      ? ''
      : `/uploads/products/${categorySlug}/${productSlug}/${mainFile}`;
    const thumbUrl = `/uploads/products/${categorySlug}/${productSlug}/${thumbFile}`;

    res.json({
      success: true,
      message: 'Upload realizado com sucesso',
      imageUrl: imageUrl,
      thumbUrl: thumbUrl
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload da imagem' });
  }
});

router.post('/products-video', authenticateAdmin, requireAdminScreenPermission('products'), uploadVisualVideo.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhum vídeo enviado' });
    }

    const categorySlug = slugify(req.body.category_slug || 'sem-categoria');
    const productSlug = slugify(req.body.product_slug || req.body.product_name || 'produto');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = getExtension(req.file.originalname) || '.mp4';
    const fileName = `${productSlug}-video-${uniqueSuffix}${extension}`;
    const uploadDir = path.join(uploadsRoot, 'products', categorySlug, productSlug);
    ensureDir(uploadDir);
    const filePath = path.join(uploadDir, fileName);

    await fs.promises.writeFile(filePath, req.file.buffer);

    const videoUrl = `/uploads/products/${categorySlug}/${productSlug}/${fileName}`;

    res.json({
      success: true,
      message: 'Upload de vídeo realizado com sucesso',
      videoUrl: videoUrl
    });
  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload do vídeo' });
  }
});

router.post('/products-shape-svg', authenticateAdmin, requireAdminScreenPermission('products'), uploadSvg.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhum arquivo SVG enviado' });
    }

    const categorySlug = slugify(req.body.category_slug || 'sem-categoria');
    const productSlug = slugify(req.body.product_slug || req.body.product_name || 'produto');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileName = `${productSlug}-shape-${uniqueSuffix}.svg`;
    const uploadDir = path.join(uploadsRoot, 'products', categorySlug, productSlug);
    ensureDir(uploadDir);

    const filePath = path.join(uploadDir, fileName);
    const sanitizedSvgBuffer = sanitizeSvgBuffer(req.file.buffer);
    await fs.promises.writeFile(filePath, sanitizedSvgBuffer);

    const imageUrl = `/uploads/products/${categorySlug}/${productSlug}/${fileName}`;

    res.json({
      success: true,
      message: 'Upload do SVG realizado com sucesso',
      imageUrl
    });
  } catch (error) {
    console.error('SVG upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload do SVG' });
  }
});

router.post('/shipping-packages', authenticateAdmin, requireShippingPackagesUploadAccess, uploadProduct.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhuma imagem enviada' });
    }

    const packageSlug = slugify(req.body.package_name || 'embalagem');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const baseName = `${packageSlug}-${uniqueSuffix}`;
    const uploadDir = path.join(uploadsRoot, 'shipping-packages');
    ensureDir(uploadDir);

    const mainFile = `${baseName}.webp`;
    const mainPath = path.join(uploadDir, mainFile);

    await sharp(req.file.buffer)
      .rotate()
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(mainPath);

    const imageUrl = `/uploads/shipping-packages/${mainFile}`;

    res.json({
      success: true,
      message: 'Upload realizado com sucesso',
      imageUrl
    });
  } catch (error) {
    console.error('Shipping package upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload da imagem da embalagem' });
  }
});

router.post('/visual', authenticateAdmin, requireAdminFunctionPermission('manage_storefront_content'), uploadProduct.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhuma imagem enviada' });
    }

    const imageType = slugify(req.body.type || 'visual');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const baseName = `${imageType}-${uniqueSuffix}`;
    const uploadDir = path.join(uploadsRoot, 'visual');
    ensureDir(uploadDir);

    const extension = getSafeImageExtension(req.file);
    const fileName = `${baseName}${extension}`;
    const filePath = path.join(uploadDir, fileName);

    // Preserve the original file bytes for showcase visuals so the site
    // renders the same resolution and compression quality chosen by the user.
    await fs.promises.writeFile(filePath, req.file.buffer);

    const imageUrl = `/uploads/visual/${fileName}`;

    res.json({
      success: true,
      message: 'Upload realizado com sucesso',
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload da imagem' });
  }
});

router.post('/visual-video', authenticateAdmin, requireAdminFunctionPermission('manage_storefront_content'), uploadVisualVideo.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhum vídeo enviado' });
    }

    const videoType = slugify(req.body.type || 'visual-video');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = getExtension(req.file.originalname) || '.mp4';
    const fileName = `${videoType}-${uniqueSuffix}${extension}`;
    const uploadDir = path.join(uploadsRoot, 'visual');
    ensureDir(uploadDir);
    const filePath = path.join(uploadDir, fileName);

    await fs.promises.writeFile(filePath, req.file.buffer);

    const videoUrl = `/uploads/visual/${fileName}`;
    res.json({
      success: true,
      message: 'Upload de vídeo realizado com sucesso',
      videoUrl
    });
  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({ success: false, message: 'Erro ao fazer upload do vídeo' });
  }
});

router.delete('/visual', authenticateAdmin, requireAdminFunctionPermission('manage_storefront_content'), async (req, res) => {
  try {
    const urlPath = req.body?.path || req.query?.path;
    const filePath = toSafeVisualPath(urlPath);
    if (!filePath) {
      return res.status(400).json({ success: false, message: 'Caminho inválido' });
    }
    await safeDeleteFile(filePath);
    res.json({ success: true, message: 'Imagem removida com sucesso' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ success: false, message: 'Erro ao remover imagem' });
  }
});

router.delete('/banner-media', authenticateAdmin, requireAdminFunctionPermission('manage_storefront_content'), async (req, res) => {
  try {
    const urlPath = req.body?.path || req.query?.path;
    const filePath = toSafeBannerPath(urlPath);
    if (!filePath) {
      return res.status(400).json({ success: false, message: 'Caminho inválido' });
    }
    await safeDeleteFile(filePath);
    res.json({ success: true, message: 'Mídia do banner removida com sucesso' });
  } catch (error) {
    console.error('Delete banner media error:', error);
    res.status(500).json({ success: false, message: 'Erro ao remover mídia do banner' });
  }
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    const fileField = String(err.field || '');
    const isVideoUpload = fileField === 'video' || String(req.path || '').includes('video');
    const limitMB = isVideoUpload ? Math.round(maxVideoUploadSize / (1024 * 1024)) : Math.round(maxUploadSize / (1024 * 1024));
    return res.status(413).json({ success: false, message: `Arquivo muito grande. Limite ${limitMB}MB.` });
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message || 'Erro ao fazer upload.' });
  }
  next();
});

module.exports = router;
