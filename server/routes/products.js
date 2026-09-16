const express = require('express');
const router = express.Router();
const db = require('../database');
const cache = require('../cache');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminScreenPermission } = require('../middleware/adminAccess');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { processPendingStockAlertsForProduct } = require('../services/stockAlertService');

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
const countPathReferences = async (storedPath) => {
  const urlPath = getUrlPath(storedPath);
  if (!urlPath) return 0;
  const [[result]] = await db.query(
    `SELECT (
      (SELECT COUNT(*) FROM brands WHERE image_path = ?) +
      (SELECT COUNT(*) FROM products WHERE copy_image_path = ?) +
      (SELECT COUNT(*) FROM products WHERE color_display_svg_path = ?) +
      (SELECT COUNT(*) FROM product_images WHERE image_path = ?) +
      (SELECT COUNT(*) FROM product_images WHERE thumb_path = ?) +
      (SELECT COUNT(*) FROM product_videos WHERE video_url = ?) +
      (SELECT COUNT(*) FROM product_color_options WHERE image_path = ?) +
      (SELECT COUNT(*) FROM product_color_options WHERE linked_image_path = ?) +
      (SELECT COUNT(*) FROM product_color_options WHERE thumb_path = ?) +
      (SELECT COUNT(*) FROM product_color_options WHERE display_svg_path = ?) +
      (SELECT COUNT(*) FROM product_color_options WHERE JSON_SEARCH(media_image_paths, 'one', ?) IS NOT NULL) +
      (SELECT COUNT(*) FROM product_color_options WHERE JSON_SEARCH(media_video_urls, 'one', ?) IS NOT NULL)
    ) AS total`,
    [urlPath, urlPath, urlPath, urlPath, urlPath, urlPath, urlPath, urlPath, urlPath, urlPath, urlPath, urlPath]
  );
  return Number(result?.total || 0);
};

const hasTable = async (tableName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [tableName]
  );
  return Number(rows?.[0]?.count || 0) > 0;
};

const hasColumn = async (tableName, columnName) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) as count
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return Number(rows?.[0]?.count || 0) > 0;
};

const getColumnMetadata = async (tableName, columnName) => {
  const [rows] = await db.query(
    `SELECT DATA_TYPE, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH, COLUMN_DEFAULT, IS_NULLABLE
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
     LIMIT 1`,
    [tableName, columnName]
  );
  return rows[0] || null;
};

const getDefaultDescriptionStyle = () => ({
  fontFamily: '"DM Sans", sans-serif',
  fontSize: 18,
  color: '#4b5563',
  fontWeight: 400,
  italic: false,
  uppercase: false
});

const normalizeDescriptionStyle = (value, fallback = getDefaultDescriptionStyle()) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fallback;
  }

  return {
    ...fallback,
    fontFamily: String(value.fontFamily || fallback.fontFamily),
    fontSize: Math.max(10, Math.min(48, Number(value.fontSize) || fallback.fontSize)),
    color: String(value.color || fallback.color),
    fontWeight: Number(value.fontWeight) >= 700 ? 700 : 400,
    italic: Boolean(value.italic),
    uppercase: Boolean(value.uppercase)
  };
};

const parseDescriptionStyle = (value) => {
  if (!value) return null;

  let parsed = value;
  if (typeof parsed === 'string') {
    const trimmed = parsed.trim();
    if (!trimmed) return null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  return normalizeDescriptionStyle(parsed);
};

const serializeDescriptionStyle = (value) => {
  const normalized = parseDescriptionStyle(value);
  return normalized ? JSON.stringify(normalized) : null;
};

const normalizeProductVideos = (videos) => (
  Array.isArray(videos)
    ? videos.map((video) => {
      if (typeof video === 'string') {
        return {
          video_url: video.trim(),
          floating_preview_enabled: false,
          preview_duration_seconds: 5
        };
      }

      if (!video || typeof video !== 'object') {
        return {
          video_url: '',
          floating_preview_enabled: false,
          preview_duration_seconds: 5
        };
      }

      return {
        video_url: String(video.videoUrl || video.video_url || video.url || '').trim(),
        floating_preview_enabled: Boolean(
          video.floatingPreviewEnabled
          ?? video.floating_preview_enabled
          ?? video.previewDetached
          ?? video.preview_detached
        ),
        preview_duration_seconds: Math.max(
          1,
          Math.min(
            30,
            Number(
              video.previewDurationSeconds
              ?? video.preview_duration_seconds
              ?? video.floatingPreviewDurationSeconds
              ?? video.floating_preview_duration_seconds
              ?? 5
            ) || 5
          )
        )
      };
    }).filter((video) => video.video_url)
    : []
);

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((entry) => String(entry || '').trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((entry) => String(entry || '').trim())
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  return [];
};

const serializeStringArray = (value) => {
  const normalized = normalizeStringArray(value);
  return normalized.length > 0 ? JSON.stringify(normalized) : null;
};

const parseContentSections = (value) => {
  if (!value) return null;
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const serializeContentSections = (value) => {
  const normalized = parseContentSections(value);
  return normalized ? JSON.stringify(normalized) : null;
};

const normalizeNonNegativeInteger = (value, fallback = 0) => {
  if (value === '' || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return fallback;
  return parsed;
};

const normalizeOptionalNonNegativeInteger = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
};

const normalizeOptionalSku = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed || null;
};

const normalizeOptionalRemoteProductId = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
};

const normalizeSkuToken = (value) => {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

const buildCompactColorSkuCode = (value) => {
  const parts = normalizeSkuToken(value)
    .split('-')
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) return '';
  return parts.map((part) => part.slice(0, 3)).filter(Boolean).join('-');
};

const buildCompactColorSkuBase = (productSku, colorName) => {
  const baseSku = normalizeSkuToken(productSku);
  const colorCode = buildCompactColorSkuCode(colorName);
  if (!baseSku || !colorCode) return '';
  return `${baseSku}-${colorCode}`;
};

const generateUniqueColorSku = (baseSku, usedSkus) => {
  if (!baseSku) return '';

  let suffix = 2;
  let candidate = baseSku;
  while (usedSkus.has(candidate.toLowerCase())) {
    candidate = `${baseSku}-${suffix}`;
    suffix += 1;
  }
  usedSkus.add(candidate.toLowerCase());
  return candidate;
};

const hasMeaningfulColors = (colors) => (
  Array.isArray(colors) &&
  colors.some((color) => String(color?.name || '').trim())
);

const ensureProductDisplaySupport = async () => {
  const displayColumns = [
    ['weight', 'DECIMAL(10,3) NULL'],
    ['width', 'DECIMAL(10,2) NULL'],
    ['height', 'DECIMAL(10,2) NULL'],
    ['depth', 'DECIMAL(10,2) NULL'],
    ['product_weight', 'DECIMAL(10,3) NULL'],
    ['product_width', 'DECIMAL(10,2) NULL'],
    ['product_height', 'DECIMAL(10,2) NULL'],
    ['product_depth', 'DECIMAL(10,2) NULL'],
    ['origin', 'VARCHAR(100) NULL'],
    ['product_type', "VARCHAR(50) DEFAULT 'standard'"],
    ['shipping_category', "VARCHAR(50) DEFAULT 'normal'"],
    ['packaging_type', "VARCHAR(50) DEFAULT 'envelope'"],
    ['fiscal_class', 'VARCHAR(255) NULL'],
    ['supplier_price', 'DECIMAL(10,2) NULL'],
    ['box_value', 'DECIMAL(10,2) NULL'],
    ['box_quantity', 'INT NULL'],
    ['observations', 'TEXT NULL'],
    ['description_style', 'TEXT NULL'],
    ['content_sections', 'TEXT NULL'],
    ['kit_items', 'LONGTEXT NULL'],
    ['saved_kits', 'LONGTEXT NULL'],
    ['virtual_try_on_enabled', 'BOOLEAN DEFAULT true'],
    ['virtual_try_on_target', "VARCHAR(30) DEFAULT 'auto'"],
    ['virtual_try_on_custom_calibration', 'BOOLEAN DEFAULT false'],
    ['virtual_try_on_calibration', 'TEXT NULL'],
    ['color_display_shape', "VARCHAR(20) DEFAULT 'round'"],
    ['copy_image_path', 'VARCHAR(255) NULL'],
    ['show_description', 'BOOLEAN DEFAULT true'],
    ['show_details', 'BOOLEAN DEFAULT true'],
    ['show_copy_image', 'BOOLEAN DEFAULT true'],
    ['palette_name', 'VARCHAR(255) NULL'],
    ['palette_case_style', "VARCHAR(20) DEFAULT 'classic'"],
    ['show_palette_color_names', 'BOOLEAN DEFAULT true'],
    ['palette_preview_rows', 'INT DEFAULT 2'],
    ['palette_preview_columns', 'INT DEFAULT 5'],
    ['palette_colors', 'JSON NULL'],
    ['color_display_svg_path', 'VARCHAR(255) NULL'],
    ['color_image_fit', "VARCHAR(20) DEFAULT 'cover'"],
    ['card_color_swatch_size', 'INT DEFAULT 32'],
    ['low_stock_alert_threshold', 'INT NULL DEFAULT NULL'],
    ['palette_lid_text_size', "VARCHAR(10) DEFAULT 'lg'"],
    ['palette_lid_text_font', "VARCHAR(255) DEFAULT 'sans'"],
    ['palette_lid_text_color', 'VARCHAR(30) NULL'],
    ['palette_lid_trim_enabled', 'BOOLEAN DEFAULT false'],
    ['palette_lid_trim_color', 'VARCHAR(30) NULL'],
    ['palette_lid_trim_width', 'INT DEFAULT 4'],
    ['palette_colors_gap', 'INT DEFAULT 20'],
    ['palette_padding', 'INT DEFAULT 24']
  ];
  const colorOptionDisplayColumns = [
    ['stock', 'INT DEFAULT 0'],
    ['sku', 'VARCHAR(50) NULL'],
    ['low_stock_alert_threshold', 'INT NULL DEFAULT NULL'],
    ['bling_product_id', 'BIGINT NULL'],
    ['olist_product_id', 'BIGINT NULL'],
    ['supplier_price', 'DECIMAL(10,2) NULL'],
    ['product_weight', 'DECIMAL(10,3) NULL'],
    ['product_width', 'DECIMAL(10,2) NULL'],
    ['product_height', 'DECIMAL(10,2) NULL'],
    ['product_depth', 'DECIMAL(10,2) NULL'],
    ['display_shape', "VARCHAR(20) DEFAULT 'round'"],
    ['display_svg_path', 'VARCHAR(255) NULL'],
    ['image_fit', "VARCHAR(20) DEFAULT 'cover'"],
    ['texture_preprocess_enabled', 'BOOLEAN DEFAULT false'],
    ['texture_remove_lighting_enabled', 'BOOLEAN DEFAULT false'],
    ['texture_uniform_brightness_enabled', 'BOOLEAN DEFAULT false'],
    ['texture_opacity', 'INT DEFAULT 100'],
    ['texture_intensity', 'INT DEFAULT 100'],
    ['media_image_paths', 'JSON NULL'],
    ['media_video_urls', 'JSON NULL']
  ];

  for (const [columnName, definition] of displayColumns) {
    const exists = await hasColumn('products', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE products ADD COLUMN ${columnName} ${definition}`);
    }
  }

  const paletteLidTextFontColumn = await getColumnMetadata('products', 'palette_lid_text_font');
  const paletteLidTextFontLength = Number(paletteLidTextFontColumn?.CHARACTER_MAXIMUM_LENGTH || 0);
  if (paletteLidTextFontColumn && paletteLidTextFontLength > 0 && paletteLidTextFontLength < 255) {
    await db.query("ALTER TABLE products MODIFY COLUMN palette_lid_text_font VARCHAR(255) DEFAULT 'sans'");
  }

  for (const [columnName, definition] of colorOptionDisplayColumns) {
    const exists = await hasColumn('product_color_options', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE product_color_options ADD COLUMN ${columnName} ${definition}`);
    }
  }

  const productVideosTableExists = await hasTable('product_videos');
  if (!productVideosTableExists) {
    await db.query(`
      CREATE TABLE IF NOT EXISTS product_videos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        video_url VARCHAR(500) NOT NULL,
        floating_preview_enabled BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  const floatingPreviewColumnExists = await hasColumn('product_videos', 'floating_preview_enabled');
  if (!floatingPreviewColumnExists) {
    await db.query('ALTER TABLE product_videos ADD COLUMN floating_preview_enabled BOOLEAN DEFAULT false');
  }

  const previewDurationColumnExists = await hasColumn('product_videos', 'preview_duration_seconds');
  if (!previewDurationColumnExists) {
    await db.query('ALTER TABLE product_videos ADD COLUMN preview_duration_seconds INT DEFAULT 5');
  }
};

const ensureCategoryDisplaySupport = async () => {
  const categoryColumns = [
    ['image_path', 'VARCHAR(255) NULL'],
    ['display_shape', "VARCHAR(20) DEFAULT 'round'"],
    ['display_svg_path', 'VARCHAR(255) NULL'],
    ['image_fit_mode', "VARCHAR(20) DEFAULT 'contain'"],
    ['display_size', 'INT DEFAULT 84'],
    ['display_width', 'INT DEFAULT 84'],
    ['display_height', 'INT DEFAULT 84']
  ];

  for (const [columnName, definition] of categoryColumns) {
    const exists = await hasColumn('categories', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE categories ADD COLUMN ${columnName} ${definition}`);
    }
  }
};

const ensureBrandImageSupport = async () => {
  const brandColumns = [
    ['image_path', 'VARCHAR(500) NULL']
  ];

  for (const [columnName, definition] of brandColumns) {
    const exists = await hasColumn('brands', columnName);
    if (!exists) {
      await db.query(`ALTER TABLE brands ADD COLUMN ${columnName} ${definition}`);
    }
  }
};

const normalizeCategoryDisplayShape = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'rounded') return 'rounded';
  if (normalized === 'rectangle_horizontal') return 'rectangle_horizontal';
  if (normalized === 'rectangle_vertical') return 'rectangle_vertical';
  if (normalized === 'svg') return 'svg';
  return 'round';
};

const normalizeCategoryImageFitMode = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'cover') return 'cover';
  return 'contain';
};

const normalizeCategoryDisplaySize = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 84;
  return Math.min(160, Math.max(56, Math.round(parsed)));
};

const normalizeCategoryDisplayDimension = (value, fallback = 84) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(220, Math.max(56, Math.round(parsed)));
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
const duplicateLocalProductAsset = async (value, productId, cloneMap, eligiblePathsSet, options = {}) => {
  const urlPath = getUrlPath(value);
  if (!urlPath) return value || '';
  if (eligiblePathsSet && eligiblePathsSet.size > 0 && !eligiblePathsSet.has(urlPath)) {
    return urlPath;
  }
  if (!urlPath.startsWith('/uploads/products/')) {
    return urlPath;
  }
  if (cloneMap.has(urlPath)) {
    return cloneMap.get(urlPath);
  }

  const sourceFilePath = toFilePath(urlPath);
  if (!sourceFilePath) {
    if (options.allowMissingSource) {
      return '';
    }
    throw new Error(`Arquivo de origem inválido para duplicação: ${urlPath}`);
  }

  try {
    await fs.promises.access(sourceFilePath, fs.constants.F_OK);
  } catch {
    if (options.allowMissingSource) {
      return '';
    }
    throw new Error(`Arquivo de origem não encontrado para duplicação: ${urlPath}`);
  }

  const parsed = path.parse(sourceFilePath);
  const normalizedBaseName = sanitizeWindowsName(parsed.name, 'arquivo')
    .replace(/\s+/g, '-')
    .toLowerCase();
  const duplicateDir = path.join(uploadsRoot, 'products', 'duplicated', `product-${productId}`);
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const targetFileName = `${normalizedBaseName || 'arquivo'}-${uniqueSuffix}${parsed.ext || ''}`;
  const targetFilePath = path.join(duplicateDir, targetFileName);

  await fs.promises.mkdir(duplicateDir, { recursive: true });
  await fs.promises.copyFile(sourceFilePath, targetFilePath);

  const duplicatedUrl = `/uploads/products/duplicated/product-${productId}/${targetFileName}`;
  cloneMap.set(urlPath, duplicatedUrl);
  return duplicatedUrl;
};
const cleanupDuplicatedAssets = async (duplicatedUrlPaths = []) => {
  const uniquePaths = [...new Set((duplicatedUrlPaths || []).map((value) => getUrlPath(value)).filter(Boolean))];

  for (const storedPath of uniquePaths) {
    const resolved = toFilePath(storedPath);
    if (!resolved) continue;
    await safeDeleteFile(resolved);
    await cleanupEmptyDirs(path.dirname(resolved));
  }
};
const isManagedLocalProductAsset = (value) => {
  const urlPath = getUrlPath(value);
  return Boolean(urlPath && urlPath.startsWith('/uploads/products/'));
};
const doesManagedLocalProductAssetExist = async (value, existenceCache = new Map()) => {
  const urlPath = getUrlPath(value);
  if (!isManagedLocalProductAsset(urlPath)) return true;
  if (existenceCache.has(urlPath)) {
    return existenceCache.get(urlPath);
  }

  const resolved = toFilePath(urlPath);
  if (!resolved) {
    existenceCache.set(urlPath, false);
    return false;
  }

  try {
    await fs.promises.access(resolved, fs.constants.F_OK);
    existenceCache.set(urlPath, true);
    return true;
  } catch {
    existenceCache.set(urlPath, false);
    return false;
  }
};
const PRODUCT_ASSET_REFERENCE_SPECS = [
  { table: 'products', idColumn: 'id', productIdColumn: 'id', field: 'copy_image_path' },
  { table: 'products', idColumn: 'id', productIdColumn: 'id', field: 'color_display_svg_path' },
  { table: 'product_images', idColumn: 'id', productIdColumn: 'product_id', field: 'image_path' },
  { table: 'product_images', idColumn: 'id', productIdColumn: 'product_id', field: 'thumb_path' },
  { table: 'product_videos', idColumn: 'id', productIdColumn: 'product_id', field: 'video_url' },
  { table: 'product_color_options', idColumn: 'id', productIdColumn: 'product_id', field: 'image_path' },
  { table: 'product_color_options', idColumn: 'id', productIdColumn: 'product_id', field: 'linked_image_path' },
  { table: 'product_color_options', idColumn: 'id', productIdColumn: 'product_id', field: 'thumb_path' },
  { table: 'product_color_options', idColumn: 'id', productIdColumn: 'product_id', field: 'display_svg_path' },
  { table: 'product_color_options', idColumn: 'id', productIdColumn: 'product_id', field: 'media_image_paths', valueType: 'json_array' },
  { table: 'product_color_options', idColumn: 'id', productIdColumn: 'product_id', field: 'media_video_urls', valueType: 'json_array' }
];
const listProductAssetReferences = async (connection) => {
  const references = [];

  for (const spec of PRODUCT_ASSET_REFERENCE_SPECS) {
    const [rows] = await connection.query(
      `SELECT ${spec.idColumn} AS row_id, ${spec.productIdColumn} AS product_id, ${spec.field} AS stored_path
       FROM ${spec.table}
       WHERE ${spec.field} IS NOT NULL AND TRIM(${spec.field}) <> ''`
    );

    rows.forEach((row) => {
      if (spec.valueType === 'json_array') {
        const arrayValue = normalizeStringArray(row.stored_path);
        arrayValue.forEach((storedPath, arrayIndex) => {
          const urlPath = getUrlPath(storedPath);
          if (!urlPath || !urlPath.startsWith('/uploads/products/')) return;
          references.push({
            ...spec,
            rowId: Number(row.row_id),
            productId: Number(row.product_id),
            storedPath,
            urlPath,
            arrayIndex,
            arrayValue
          });
        });
        return;
      }

      const urlPath = getUrlPath(row.stored_path);
      if (!urlPath || !urlPath.startsWith('/uploads/products/')) return;
      references.push({
        ...spec,
        rowId: Number(row.row_id),
        productId: Number(row.product_id),
        storedPath: row.stored_path,
        urlPath
      });
    });
  }

  return references;
};
const updateProductAssetReference = async (connection, reference, nextPath) => {
  if (!reference?.table || !reference?.field || !reference?.rowId) {
    throw new Error('Referencia de asset invalida para atualizacao.');
  }

  if (reference.valueType === 'json_array') {
    const currentValues = Array.isArray(reference.arrayValue)
      ? [...reference.arrayValue]
      : [];
    const arrayIndex = Number(reference.arrayIndex);
    if (!Number.isInteger(arrayIndex) || arrayIndex < 0 || arrayIndex >= currentValues.length) {
      throw new Error('Referencia de asset JSON invalida para atualizacao.');
    }

    currentValues[arrayIndex] = nextPath;
    await connection.query(
      `UPDATE ${reference.table} SET ${reference.field} = ? WHERE ${reference.idColumn} = ?`,
      [serializeStringArray(currentValues), reference.rowId]
    );
    reference.arrayValue = currentValues;
    reference.storedPath = nextPath;
    reference.urlPath = getUrlPath(nextPath);
    return;
  }

  await connection.query(
    `UPDATE ${reference.table} SET ${reference.field} = ? WHERE ${reference.idColumn} = ?`,
    [nextPath, reference.rowId]
  );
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
    if (err) {
      return res.status(403).json({ success: false, message: 'Token inválido.' });
    }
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

const sanitizePublicProductColor = (color, isAdminSession) => {
  if (isAdminSession) return color;
  const {
    blingProductId,
    olistProductId,
    ...safeColor
  } = color;
  return safeColor;
};

const sanitizeProductPayloadForAccess = (payload, { isAdminSession = false } = {}) => {
  if (isAdminSession) return payload;

  const {
    supplier,
    supplierId,
    fiscalClass,
    supplierPrice,
    boxValue,
    boxQuantity,
    ...safePayload
  } = payload;

  if (Array.isArray(safePayload.colors)) {
    safePayload.colors = safePayload.colors.map((color) => sanitizePublicProductColor(color, isAdminSession));
  }

  return safePayload;
};

// Validation Middleware
const productValidation = [
  body('name').notEmpty().withMessage('Nome é obrigatório'),
  body('price').isFloat({ min: 0 }).withMessage('Preço inválido'),
  body('category_id').isInt().withMessage('Categoria inválida'),
  body('stock').custom((value, { req }) => {
    const colors = Array.isArray(req.body?.colors) ? req.body.colors : [];
    const meaningfulColors = colors.filter((color) => String(color?.name || '').trim());

    if (meaningfulColors.length > 0) {
      const hasInvalidColorStock = meaningfulColors.some((color) => {
        const parsed = Number(color?.stock);
        return !Number.isInteger(parsed) || parsed < 0;
      });

      if (hasInvalidColorStock) {
        throw new Error('Cada cor precisa ter um estoque válido.');
      }

      if (value === '' || value === null || value === undefined) {
        return true;
      }
    }

    const parsedStock = Number(value);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      throw new Error('Estoque inválido');
    }

    return true;
  })
];

// BULK UPDATE Category
router.put('/bulk/category', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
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
router.put('/bulk/virtual-try-on', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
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

router.post('/colors/backfill-skus', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
  const limit = Math.min(Math.max(Number(req.body?.limit) || 1000, 1), 10000);
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    await ensureProductDisplaySupport();
    await connection.beginTransaction();
    transactionStarted = true;

    const [existingSkuRows] = await connection.query(
      `SELECT LOWER(TRIM(sku)) AS sku
       FROM products
       WHERE sku IS NOT NULL AND TRIM(sku) <> ''
       UNION
       SELECT LOWER(TRIM(sku)) AS sku
       FROM product_color_options
       WHERE sku IS NOT NULL AND TRIM(sku) <> ''`
    );
    const usedSkus = new Set(
      existingSkuRows
        .map((row) => String(row.sku || '').trim())
        .filter(Boolean)
    );

    const [rows] = await connection.query(
      `SELECT
         pco.id,
         pco.product_id,
         pco.name,
         p.sku AS product_sku,
         p.name AS product_name
       FROM product_color_options pco
       INNER JOIN products p ON p.id = pco.product_id
       WHERE (pco.sku IS NULL OR TRIM(pco.sku) = '')
         AND pco.name IS NOT NULL
         AND TRIM(pco.name) <> ''
       ORDER BY pco.product_id DESC, pco.sort_order ASC, pco.id ASC
       LIMIT ?`,
      [limit]
    );

    const updated = [];
    const skipped = [];

    for (const row of rows) {
      const baseSku = buildCompactColorSkuBase(row.product_sku, row.name);
      if (!baseSku) {
        skipped.push({
          colorOptionId: Number(row.id),
          productId: Number(row.product_id),
          productName: row.product_name,
          colorName: row.name,
          reason: 'missing_product_sku_or_color_name'
        });
        continue;
      }

      const nextSku = generateUniqueColorSku(baseSku, usedSkus);
      await connection.query(
        'UPDATE product_color_options SET sku = ? WHERE id = ?',
        [nextSku, row.id]
      );

      updated.push({
        colorOptionId: Number(row.id),
        productId: Number(row.product_id),
        productName: row.product_name,
        colorName: row.name,
        sku: nextSku
      });
    }

    await connection.commit();
    return res.json({
      success: true,
      summary: {
        analyzed: rows.length,
        updated: updated.length,
        skipped: skipped.length
      },
      updated: updated.slice(0, 50),
      skipped: skipped.slice(0, 50)
    });
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    console.error('Erro ao preencher SKUs de cores em lote:', error);
    return res.status(500).json({ success: false, message: 'Erro ao preencher SKUs de cores em lote.' });
  } finally {
    connection.release();
  }
});

// GET all products (Public/Admin)
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const { category, search, featured, show_all } = req.query;
    const isAdminSession = await hasValidAdminSession(req);
    
    const isCacheableRequest = !category && !search && !featured && !show_all && !isAdminSession;
    if (isCacheableRequest) {
      const cachedProducts = cache.get('products_public');
      if (cachedProducts) {
        return res.json(cachedProducts);
      }
    }

    await ensureProductDisplaySupport();
    const supplierSupport = await hasSupplierSupport();
    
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
        (SELECT GROUP_CONCAT(COALESCE(alt_text, '') ORDER BY is_main DESC, id ASC SEPARATOR '|||') FROM product_images WHERE product_id = p.id) as all_alts
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      ${supplierSupport ? 'LEFT JOIN suppliers s ON p.supplier_id = s.id' : ''}
      WHERE (? = 1 OR (p.is_active = true AND COALESCE(c.is_active, 1) = 1))
        AND (? IS NULL OR c.slug = ?)
        AND (? IS NULL OR p.name LIKE ? OR p.description LIKE ?)
      ORDER BY p.created_at DESC
    `;
    
    const showAll = show_all === 'true' && isAdminSession;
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
          stock: normalizeNonNegativeInteger(color.stock, 0),
          lowStockAlertThreshold: normalizeOptionalNonNegativeInteger(color.low_stock_alert_threshold),
          sku: color.sku || '',
          blingProductId: normalizeOptionalRemoteProductId(color.bling_product_id),
          olistProductId: normalizeOptionalRemoteProductId(color.olist_product_id),
          imagePath: color.image_path || '',
          linkedImagePath: color.linked_image_path || '',
          thumbPath: color.thumb_path || '',
          altText: color.alt_text || '',
          mediaImagePaths: normalizeStringArray(color.media_image_paths),
          media_image_paths: normalizeStringArray(color.media_image_paths),
          mediaVideoUrls: normalizeStringArray(color.media_video_urls),
          media_video_urls: normalizeStringArray(color.media_video_urls),
          displayShape: color.display_shape || 'round',
          displaySvgPath: color.display_svg_path || '',
          imageFit: color.image_fit || 'cover',
          texturePreprocessEnabled: !!color.texture_preprocess_enabled,
          textureRemoveLightingEnabled: color.texture_remove_lighting_enabled !== undefined ? !!color.texture_remove_lighting_enabled : !!color.texture_preprocess_enabled,
          textureUniformBrightnessEnabled: color.texture_uniform_brightness_enabled !== undefined ? !!color.texture_uniform_brightness_enabled : !!color.texture_preprocess_enabled,
          textureOpacity: Math.max(0, Math.min(100, Number(color.texture_opacity) || 100)),
          textureIntensity: Math.max(0, Math.min(100, Number(color.texture_intensity) || 100)),
          sortOrder: color.sort_order,
          isTextOnly: !!color.is_text_only,
          isActive: !!color.is_active
        });
        return acc;
      }, {});
    }

    let videosByProductId = {};
    if (productIds.length > 0) {
      const placeholders = productIds.map(() => '?').join(',');
      const [allVideos] = await db.query(
        `SELECT product_id, video_url, floating_preview_enabled, preview_duration_seconds
         FROM product_videos
         WHERE product_id IN (${placeholders})
         ORDER BY product_id ASC, id ASC`,
        productIds
      );

      videosByProductId = allVideos.reduce((acc, video) => {
        const key = Number(video.product_id);
        if (!acc[key]) acc[key] = [];
        acc[key].push({
          videoUrl: video.video_url || '',
          video_url: video.video_url || '',
          floatingPreviewEnabled: !!video.floating_preview_enabled,
          floating_preview_enabled: !!video.floating_preview_enabled,
          previewDurationSeconds: Math.max(1, Math.min(30, Number(video.preview_duration_seconds) || 5)),
          preview_duration_seconds: Math.max(1, Math.min(30, Number(video.preview_duration_seconds) || 5))
        });
        return acc;
      }, {});
    }

    // Format for frontend
    const formattedProducts = products.map(p => sanitizeProductPayloadForAccess({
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
      palette_name: p.palette_name || '',
      palette_case_style: p.palette_case_style || 'classic',
      palette_lid_text_size: p.palette_lid_text_size || 'lg',
      palette_lid_text_font: p.palette_lid_text_font || 'sans',
      palette_lid_text_color: p.palette_lid_text_color || '',
      palette_lid_trim_enabled: p.palette_lid_trim_enabled !== undefined ? !!p.palette_lid_trim_enabled : false,
      palette_lid_trim_color: p.palette_lid_trim_color || '',
      palette_lid_trim_width: p.palette_lid_trim_width !== undefined ? p.palette_lid_trim_width : 4,
      palette_colors_gap: p.palette_colors_gap !== undefined ? p.palette_colors_gap : 20,
      palette_padding: p.palette_padding !== undefined ? p.palette_padding : 24,
      show_palette_color_names: p.show_palette_color_names !== undefined ? !!p.show_palette_color_names : true,
      palette_preview_rows: p.palette_preview_rows || 2,
      palette_preview_columns: p.palette_preview_columns || 5,
      palette_colors: typeof p.palette_colors === 'string' ? JSON.parse(p.palette_colors || '[]') : (p.palette_colors || []),
      category: p.category_slug,
      categoryId: p.category_id,
      categoryName: p.category_name,
      price: parseFloat(p.price),
      discount: (p.promotional_price && p.price > 0) ? Math.round(((p.price - p.promotional_price) / p.price) * 100) : 0,
      promotionalPrice: p.promotional_price ? parseFloat(p.promotional_price) : null,
      stock: p.stock,
      lowStockAlertThreshold: normalizeOptionalNonNegativeInteger(p.low_stock_alert_threshold),
      sku: p.sku,
      observations: p.observations || '',
      image: p.main_image || '',
      imageThumb: p.main_image_thumb || '',
      imageAlt: p.main_image_alt || '',
      images: p.all_images ? p.all_images.split('|||') : [],
      imagesThumbs: p.all_thumbs ? p.all_thumbs.split('|||') : [],
      imagesAlt: p.all_alts ? p.all_alts.split('|||') : [],
      videos: videosByProductId[Number(p.id)] || [],
      description: p.description,
      descriptionStyle: parseDescriptionStyle(p.description_style),
      description_style: parseDescriptionStyle(p.description_style),
      contentSections: parseContentSections(p.content_sections),
      content_sections: parseContentSections(p.content_sections),
      specs: p.specs || null,
      rating_avg: p.rating_avg || 0,
      rating_count: p.rating_count || 0,
      weight: p.weight,
      width: p.width,
      height: p.height,
      depth: p.depth,
      productWeight: p.product_weight,
      product_weight: p.product_weight,
      productWidth: p.product_width,
      productHeight: p.product_height,
      productDepth: p.product_depth,
      product_width: p.product_width,
      product_height: p.product_height,
      product_depth: p.product_depth,
      origin: p.origin,
      productType: p.product_type,
      shippingCategory: p.shipping_category,
      packagingType: p.packaging_type,
      packaging_type: p.packaging_type,
      fiscalClass: p.fiscal_class,
      supplierPrice: p.supplier_price ? parseFloat(p.supplier_price) : null,
      boxValue: p.box_value ? parseFloat(p.box_value) : null,
      boxQuantity: p.box_quantity ? parseInt(p.box_quantity) : null,
      cardColorSwatchSize: p.card_color_swatch_size ? parseInt(p.card_color_swatch_size, 10) : 32,
      color_display_shape: p.color_display_shape || 'round',
      color_display_svg_path: p.color_display_svg_path || '',
      color_image_fit: p.color_image_fit || 'cover',
      colors: colorsByProductId[Number(p.id)] || [],
      virtualTryOnEnabled: p.virtual_try_on_enabled !== undefined ? !!p.virtual_try_on_enabled : true,
      virtualTryOnTarget: p.virtual_try_on_target || 'auto',
      virtualTryOnCustomCalibration: !!p.virtual_try_on_custom_calibration,
      virtualTryOnCalibration: typeof p.virtual_try_on_calibration === 'string' ? JSON.parse(p.virtual_try_on_calibration || '{}') : (p.virtual_try_on_calibration || {}),
      isActive: !!p.is_active
    }, { isAdminSession }));

    if (isCacheableRequest) {
      cache.set('products_public', formattedProducts);
    }

    res.json(formattedProducts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produtos.' });
  }
});

// GET Categories (Helper for dropdown)
router.get('/categories/all', async (req, res) => {
  try {
    await ensureCategoryDisplaySupport();
    const wantsInactive = req.query.include_inactive === 'true';
    const includeInactive = wantsInactive ? await hasValidAdminSession(req) : false;
    
    // Cache apenas para chamadas públicas (onde includeInactive é false)
    if (!includeInactive) {
      const cachedCategories = cache.get('categories_public');
      if (cachedCategories) {
        return res.json(cachedCategories);
      }
    }

    const query = includeInactive
      ? 'SELECT id, name, slug, is_active, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height FROM categories ORDER BY name'
      : 'SELECT id, name, slug, is_active, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height FROM categories WHERE is_active = 1 ORDER BY name';
    const [categories] = await db.query(query);

    if (!includeInactive) {
      cache.set('categories_public', categories);
    }

    res.json(categories);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erro ao buscar categorias.' });
  }
});

// Toggle category visibility in public site
router.put('/categories/:id/status', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;
  if (typeof is_active !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Status inválido.' });
  }

  try {
    await ensureCategoryDisplaySupport();
    const [existing] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
    }

    await db.query('UPDATE categories SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    cache.del('categories_public');
    res.json({ success: true, message: is_active ? 'Categoria habilitada no site.' : 'Categoria mantida apenas para uso interno.' });
  } catch (error) {
    console.error('Erro ao atualizar status da categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar status da categoria.' });
  }
});

// GET Brands (Helper for dropdown)
router.get('/brands/all', async (req, res) => {
  try {
    await ensureBrandImageSupport();
    const [brands] = await db.query('SELECT id, name, image_path FROM brands ORDER BY name');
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
router.post('/categories', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
  const { name, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  const normalizedDisplayShape = normalizeCategoryDisplayShape(display_shape);
  const normalizedDisplayWidth = normalizeCategoryDisplayDimension(display_width, normalizeCategoryDisplaySize(display_size));
  const normalizedDisplayHeight = normalizeCategoryDisplayDimension(display_height, normalizeCategoryDisplaySize(display_size));
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await ensureCategoryDisplaySupport();
    const tempSlug = `temp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const [result] = await connection.query(
      'INSERT INTO categories (name, slug, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        name.trim(),
        tempSlug,
        image_path || null,
        normalizedDisplayShape,
        display_svg_path || null,
        normalizeCategoryImageFitMode(image_fit_mode),
        normalizeCategoryDisplaySize(display_size ?? Math.min(normalizedDisplayWidth, normalizedDisplayHeight)),
        normalizedDisplayWidth,
        normalizedDisplayHeight
      ]
    );
    const categoryId = result.insertId;
    await connection.query('UPDATE categories SET slug = ? WHERE id = ?', [String(categoryId), categoryId]);
    await connection.commit();
    cache.del('categories_public');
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
  router.put('/categories/:id', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
    const { id } = req.params;
    const { name, image_path, display_shape, display_svg_path, image_fit_mode, display_size, display_width, display_height } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
    }
    try {
      await ensureCategoryDisplaySupport();
      const normalizedDisplayWidth = normalizeCategoryDisplayDimension(display_width, normalizeCategoryDisplaySize(display_size));
      const normalizedDisplayHeight = normalizeCategoryDisplayDimension(display_height, normalizeCategoryDisplaySize(display_size));
      const [existing] = await db.query('SELECT id FROM categories WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({ success: false, message: 'Categoria não encontrada.' });
      }
      await db.query(
        'UPDATE categories SET name = ?, image_path = ?, display_shape = ?, display_svg_path = ?, image_fit_mode = ?, display_size = ?, display_width = ?, display_height = ? WHERE id = ?',
        [
          name.trim(),
          image_path || null,
          normalizeCategoryDisplayShape(display_shape),
          display_svg_path || null,
          normalizeCategoryImageFitMode(image_fit_mode),
          normalizeCategoryDisplaySize(display_size ?? Math.min(normalizedDisplayWidth, normalizedDisplayHeight)),
          normalizedDisplayWidth,
          normalizedDisplayHeight,
          id
        ]
      );
      cache.del('categories_public');
      res.json({ success: true, message: 'Categoria atualizada com sucesso.' });
    } catch (error) {
      console.error('Erro ao atualizar categoria:', error);
      res.status(500).json({ success: false, message: 'Erro ao atualizar categoria.' });
    }
  });

  // DELETE Category
router.delete('/categories/:id', authenticateAdmin, requireAdminScreenPermission('categories'), async (req, res) => {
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
    cache.del('categories_public');
    res.json({ success: true, message: 'Categoria excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir categoria:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir categoria.' });
  }
});

// ADD Brand
router.post('/brands', authenticateAdmin, requireAdminScreenPermission('brands'), async (req, res) => {
  const { name, image_path } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  try {
    await ensureBrandImageSupport();
    await db.query('INSERT INTO brands (name, image_path) VALUES (?, ?)', [name.trim(), image_path || null]);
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
router.put('/brands/:id', authenticateAdmin, requireAdminScreenPermission('brands'), async (req, res) => {
  const { id } = req.params;
  const { name, image_path } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nome é obrigatório.' });
  }
  try {
    await ensureBrandImageSupport();
    await ensureProductDisplaySupport();
    const [brands] = await db.query('SELECT id, image_path FROM brands WHERE id = ?', [id]);
    if (brands.length === 0) {
      return res.status(404).json({ success: false, message: 'Marca não encontrada.' });
    }
    const previousImagePath = brands[0].image_path || null;
    const nextImagePath = image_path || null;
    await db.query('UPDATE brands SET name = ?, image_path = ? WHERE id = ?', [name.trim(), nextImagePath, id]);
    if (previousImagePath && previousImagePath !== nextImagePath && (await countPathReferences(previousImagePath)) === 0) {
      const resolved = toFilePath(previousImagePath);
      if (resolved) {
        await safeDeleteFile(resolved);
        await cleanupEmptyDirs(path.dirname(resolved));
      }
    }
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
router.delete('/brands/:id', authenticateAdmin, requireAdminScreenPermission('brands'), async (req, res) => {
  const { id } = req.params;
  try {
    await ensureBrandImageSupport();
    await ensureProductDisplaySupport();
    const [brands] = await db.query('SELECT id, image_path FROM brands WHERE id = ?', [id]);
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
    const removedImagePath = brands[0].image_path || null;
    if (removedImagePath && (await countPathReferences(removedImagePath)) === 0) {
      const resolved = toFilePath(removedImagePath);
      if (resolved) {
        await safeDeleteFile(resolved);
        await cleanupEmptyDirs(path.dirname(resolved));
      }
    }
    res.json({ success: true, message: 'Marca excluída com sucesso.' });
  } catch (error) {
    console.error('Erro ao excluir marca:', error);
    res.status(500).json({ success: false, message: 'Erro ao excluir marca.' });
  }
});

// ADD Supplier
router.post('/suppliers', authenticateAdmin, requireAdminScreenPermission('suppliers'), async (req, res) => {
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
router.put('/suppliers/:id', authenticateAdmin, requireAdminScreenPermission('suppliers'), async (req, res) => {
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
router.delete('/suppliers/:id', authenticateAdmin, requireAdminScreenPermission('suppliers'), async (req, res) => {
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
router.post('/copy-folders', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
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

router.post('/repair-independent-assets', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
  const connection = await db.getConnection();
  const createdAssetPaths = new Set();
  const skippedMissingAssets = new Set();

  try {
    await connection.beginTransaction();
    await ensureProductDisplaySupport();

    const references = await listProductAssetReferences(connection);
    const pathUsageMap = new Map();

    references.forEach((reference) => {
      if (!pathUsageMap.has(reference.urlPath)) {
        pathUsageMap.set(reference.urlPath, new Set());
      }
      pathUsageMap.get(reference.urlPath).add(reference.productId);
    });

    const sharedPaths = new Set(
      [...pathUsageMap.entries()]
        .filter(([, productIds]) => productIds.size > 1)
        .map(([urlPath]) => urlPath)
    );

    if (sharedPaths.size === 0) {
      await connection.commit();
      return res.json({
        success: true,
        message: 'Nenhuma dependencia entre produtos foi encontrada.',
        scannedReferences: references.length,
        affectedProducts: 0,
        sharedPathsFound: 0,
        updatedReferences: 0,
        createdFiles: 0
      });
    }

    const referencesByProduct = new Map();
    references.forEach((reference) => {
      if (!sharedPaths.has(reference.urlPath)) return;
      if (!referencesByProduct.has(reference.productId)) {
        referencesByProduct.set(reference.productId, []);
      }
      referencesByProduct.get(reference.productId).push(reference);
    });

    let updatedReferences = 0;
    let createdFiles = 0;

    for (const [productId, productReferences] of referencesByProduct.entries()) {
      const cloneMap = new Map();

      for (const reference of productReferences) {
        const nextPath = await duplicateLocalProductAsset(
          reference.urlPath,
          productId,
          cloneMap,
          null,
          { allowMissingSource: true }
        );
        if (!nextPath) {
          skippedMissingAssets.add(reference.urlPath);
          continue;
        }
        if (nextPath && nextPath !== reference.urlPath) {
          createdAssetPaths.add(nextPath);
        }
        if (!nextPath || nextPath === reference.storedPath) continue;
        await updateProductAssetReference(connection, reference, nextPath);
        updatedReferences += 1;
      }

      createdFiles += cloneMap.size;
    }

    await connection.commit();
    res.json({
      success: true,
      message: 'Dependencias de arquivos entre produtos corrigidas com sucesso.',
      scannedReferences: references.length,
      affectedProducts: referencesByProduct.size,
      sharedPathsFound: sharedPaths.size,
      updatedReferences,
      createdFiles,
      skippedMissingAssets: skippedMissingAssets.size
    });
  } catch (error) {
    await connection.rollback();
    if (createdAssetPaths.size > 0) {
      try {
        await cleanupDuplicatedAssets([...createdAssetPaths]);
      } catch (cleanupError) {
        console.error('Erro ao limpar arquivos gerados no reparo em lote:', cleanupError);
      }
    }
    console.error('Erro ao reparar dependencias entre produtos:', error);
    res.status(500).json({ success: false, message: 'Erro ao reparar dependencias de arquivos entre produtos.' });
  } finally {
    connection.release();
  }
});

router.post('/cleanup-orphan-asset-references', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
  const connection = await db.getConnection();
  const existenceCache = new Map();
  const affectedProductIds = new Set();

  try {
    await connection.beginTransaction();
    await ensureProductDisplaySupport();

    let scannedLocalPaths = 0;
    let clearedProductFields = 0;
    let clearedColorFields = 0;
    let clearedImageThumbs = 0;
    let removedImageRows = 0;
    let removedVideoRows = 0;

    const [productsRows] = await connection.query(
      'SELECT id, copy_image_path, color_display_svg_path FROM products'
    );

    for (const row of productsRows) {
      const updates = [];
      const values = [];

      if (isManagedLocalProductAsset(row.copy_image_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.copy_image_path, existenceCache);
        if (!exists) {
          updates.push('copy_image_path = NULL');
          affectedProductIds.add(Number(row.id));
          clearedProductFields += 1;
        }
      }

      if (isManagedLocalProductAsset(row.color_display_svg_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.color_display_svg_path, existenceCache);
        if (!exists) {
          updates.push('color_display_svg_path = NULL');
          affectedProductIds.add(Number(row.id));
          clearedProductFields += 1;
        }
      }

      if (updates.length > 0) {
        await connection.query(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`, [...values, row.id]);
      }
    }

    const [imageRows] = await connection.query(
      'SELECT id, product_id, image_path, thumb_path, is_main FROM product_images'
    );

    for (const row of imageRows) {
      let shouldDeleteRow = false;

      if (isManagedLocalProductAsset(row.image_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.image_path, existenceCache);
        if (!exists) {
          shouldDeleteRow = true;
        }
      }

      if (shouldDeleteRow) {
        await connection.query('DELETE FROM product_images WHERE id = ?', [row.id]);
        removedImageRows += 1;
        affectedProductIds.add(Number(row.product_id));

        if (row.is_main) {
          const [replacementRows] = await connection.query(
            'SELECT id FROM product_images WHERE product_id = ? ORDER BY id ASC LIMIT 1',
            [row.product_id]
          );
          if (replacementRows.length > 0) {
            await connection.query('UPDATE product_images SET is_main = 1 WHERE id = ?', [replacementRows[0].id]);
          }
        }
        continue;
      }

      if (isManagedLocalProductAsset(row.thumb_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.thumb_path, existenceCache);
        if (!exists) {
          await connection.query('UPDATE product_images SET thumb_path = NULL WHERE id = ?', [row.id]);
          clearedImageThumbs += 1;
          affectedProductIds.add(Number(row.product_id));
        }
      }
    }

    const [videoRows] = await connection.query(
      'SELECT id, product_id, video_url FROM product_videos'
    );

    for (const row of videoRows) {
      if (!isManagedLocalProductAsset(row.video_url)) continue;
      scannedLocalPaths += 1;
      const exists = await doesManagedLocalProductAssetExist(row.video_url, existenceCache);
      if (!exists) {
        await connection.query('DELETE FROM product_videos WHERE id = ?', [row.id]);
        removedVideoRows += 1;
        affectedProductIds.add(Number(row.product_id));
      }
    }

    const [colorRows] = await connection.query(
      'SELECT id, product_id, image_path, linked_image_path, thumb_path, display_svg_path, media_image_paths, media_video_urls FROM product_color_options'
    );

    for (const row of colorRows) {
      const updates = [];
      const values = [];

      if (isManagedLocalProductAsset(row.image_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.image_path, existenceCache);
        if (!exists) {
          updates.push('image_path = NULL');
          clearedColorFields += 1;
        }
      }

      if (isManagedLocalProductAsset(row.linked_image_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.linked_image_path, existenceCache);
        if (!exists) {
          updates.push('linked_image_path = NULL');
          clearedColorFields += 1;
        }
      }

      if (isManagedLocalProductAsset(row.thumb_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.thumb_path, existenceCache);
        if (!exists) {
          updates.push('thumb_path = NULL');
          clearedColorFields += 1;
        }
      }

      if (isManagedLocalProductAsset(row.display_svg_path)) {
        scannedLocalPaths += 1;
        const exists = await doesManagedLocalProductAssetExist(row.display_svg_path, existenceCache);
        if (!exists) {
          updates.push('display_svg_path = NULL');
          clearedColorFields += 1;
        }
      }

      const originalMediaImagePaths = normalizeStringArray(row.media_image_paths);
      for (const mediaPath of originalMediaImagePaths) {
        if (!isManagedLocalProductAsset(mediaPath)) continue;
        scannedLocalPaths += 1;
        if (!existenceCache.has(mediaPath)) {
          const exists = await doesManagedLocalProductAssetExist(mediaPath, existenceCache);
          existenceCache.set(mediaPath, exists);
        }
      }
      const finalMediaImagePaths = originalMediaImagePaths.filter((mediaPath) => !isManagedLocalProductAsset(mediaPath) || existenceCache.get(mediaPath));
      if (finalMediaImagePaths.length !== originalMediaImagePaths.length) {
        updates.push('media_image_paths = ?');
        values.push(serializeStringArray(finalMediaImagePaths));
        clearedColorFields += (originalMediaImagePaths.length - finalMediaImagePaths.length);
      }

      const originalMediaVideoUrls = normalizeStringArray(row.media_video_urls);
      for (const videoUrl of originalMediaVideoUrls) {
        if (!isManagedLocalProductAsset(videoUrl)) continue;
        scannedLocalPaths += 1;
        if (!existenceCache.has(videoUrl)) {
          const exists = await doesManagedLocalProductAssetExist(videoUrl, existenceCache);
          existenceCache.set(videoUrl, exists);
        }
      }
      const cleanedMediaVideoUrls = originalMediaVideoUrls.filter((videoUrl) => !isManagedLocalProductAsset(videoUrl) || existenceCache.get(videoUrl));
      if (cleanedMediaVideoUrls.length !== originalMediaVideoUrls.length) {
        updates.push('media_video_urls = ?');
        values.push(serializeStringArray(cleanedMediaVideoUrls));
        clearedColorFields += (originalMediaVideoUrls.length - cleanedMediaVideoUrls.length);
      }

      if (updates.length > 0) {
        await connection.query(`UPDATE product_color_options SET ${updates.join(', ')} WHERE id = ?`, [...values, row.id]);
        affectedProductIds.add(Number(row.product_id));
      }
    }

    await connection.commit();
    res.json({
      success: true,
      message: 'Referencias orfas limpas com sucesso.',
      affectedProducts: affectedProductIds.size,
      scannedLocalPaths,
      clearedProductFields,
      clearedColorFields,
      clearedImageThumbs,
      removedImageRows,
      removedVideoRows
    });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao limpar referencias orfas de assets:', error);
    res.status(500).json({ success: false, message: 'Erro ao limpar referencias orfas de arquivos.' });
  } finally {
    connection.release();
  }
});

// GET single product by ID (Public)
router.get('/:id', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await ensureProductDisplaySupport();
    const isAdminSession = await hasValidAdminSession(req);
    const showAll = req.query.show_all === 'true' && isAdminSession;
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
    const [videos] = await db.query('SELECT video_url, floating_preview_enabled, preview_duration_seconds FROM product_videos WHERE product_id = ? ORDER BY id ASC', [product.id]);

    res.json(sanitizeProductPayloadForAccess({
      id: product.id,
      name: product.name,
      category: product.category_slug,
      categoryId: product.category_id,
      categoryName: product.category_name,
      price: parseFloat(product.price),
      discount: (product.promotional_price && product.price > 0) ? Math.round(((product.price - product.promotional_price) / product.price) * 100) : 0,
      promotionalPrice: product.promotional_price ? parseFloat(product.promotional_price) : null,
      stock: product.stock,
      lowStockAlertThreshold: normalizeOptionalNonNegativeInteger(product.low_stock_alert_threshold),
      sku: product.sku,
      observations: product.observations || '',
      description: product.description,
      descriptionStyle: parseDescriptionStyle(product.description_style),
      description_style: parseDescriptionStyle(product.description_style),
      contentSections: parseContentSections(product.content_sections),
      content_sections: parseContentSections(product.content_sections),
      brand: product.brand_name || product.brand || '',
      brandId: product.brand_id || null,
      supplier: supplierSupport ? (product.supplier_name || '') : '',
      supplierId: supplierSupport ? (product.supplier_id || null) : null,
      copyImage: product.copy_image_path || '',
      showDescription: product.show_description !== undefined ? !!product.show_description : true,
      showDetails: product.show_details !== undefined ? !!product.show_details : true,
      showCopyImage: product.show_copy_image !== undefined ? !!product.show_copy_image : true,
      palette_name: product.palette_name || '',
      palette_case_style: product.palette_case_style || 'classic',
      palette_lid_text_size: product.palette_lid_text_size || 'lg',
      palette_lid_text_font: product.palette_lid_text_font || 'sans',
      palette_lid_text_color: product.palette_lid_text_color || '',
      palette_lid_trim_enabled: product.palette_lid_trim_enabled !== undefined ? !!product.palette_lid_trim_enabled : false,
      palette_lid_trim_color: product.palette_lid_trim_color || '',
      palette_lid_trim_width: product.palette_lid_trim_width !== undefined ? product.palette_lid_trim_width : 4,
      palette_colors_gap: product.palette_colors_gap !== undefined ? product.palette_colors_gap : 20,
      palette_padding: product.palette_padding !== undefined ? product.palette_padding : 24,
      show_palette_color_names: product.show_palette_color_names !== undefined ? !!product.show_palette_color_names : true,
      palette_preview_rows: product.palette_preview_rows || 2,
      palette_preview_columns: product.palette_preview_columns || 5,
      palette_colors: typeof product.palette_colors === 'string' ? JSON.parse(product.palette_colors || '[]') : (product.palette_colors || []),
      kit_items: typeof product.kit_items === 'string' ? JSON.parse(product.kit_items || '[]') : (product.kit_items || []),
      saved_kits: typeof product.saved_kits === 'string' ? JSON.parse(product.saved_kits || '[]') : (product.saved_kits || []),
      specs: product.specs || null,
      rating_avg: product.rating_avg || 0,
      rating_count: product.rating_count || 0,
      weight: product.weight,
      width: product.width,
      height: product.height,
      depth: product.depth,
      productWeight: product.product_weight,
      product_weight: product.product_weight,
      productWidth: product.product_width,
      productHeight: product.product_height,
      productDepth: product.product_depth,
      product_width: product.product_width,
      product_height: product.product_height,
      product_depth: product.product_depth,
      origin: product.origin,
      productType: product.product_type,
      shippingCategory: product.shipping_category,
      packagingType: product.packaging_type,
      packaging_type: product.packaging_type,
      fiscalClass: product.fiscal_class,
      supplierPrice: product.supplier_price ? parseFloat(product.supplier_price) : null,
      boxValue: product.box_value ? parseFloat(product.box_value) : null,
      boxQuantity: product.box_quantity ? parseInt(product.box_quantity) : null,
      cardColorSwatchSize: product.card_color_swatch_size ? parseInt(product.card_color_swatch_size, 10) : 32,
      color_display_shape: product.color_display_shape || 'round',
      color_display_svg_path: product.color_display_svg_path || '',
      color_image_fit: product.color_image_fit || 'cover',
      virtualTryOnEnabled: product.virtual_try_on_enabled !== undefined ? !!product.virtual_try_on_enabled : true,
      virtualTryOnTarget: product.virtual_try_on_target || 'auto',
      virtualTryOnCustomCalibration: !!product.virtual_try_on_custom_calibration,
      virtualTryOnCalibration: typeof product.virtual_try_on_calibration === 'string' ? JSON.parse(product.virtual_try_on_calibration || '{}') : (product.virtual_try_on_calibration || {}),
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
        supplierPrice: c.supplier_price !== null && c.supplier_price !== undefined ? parseFloat(c.supplier_price) : null,
        supplier_price: c.supplier_price !== null && c.supplier_price !== undefined ? parseFloat(c.supplier_price) : null,
        stock: normalizeNonNegativeInteger(c.stock, 0),
        lowStockAlertThreshold: normalizeOptionalNonNegativeInteger(c.low_stock_alert_threshold),
        sku: c.sku || '',
        blingProductId: normalizeOptionalRemoteProductId(c.bling_product_id),
        olistProductId: normalizeOptionalRemoteProductId(c.olist_product_id),
        imagePath: c.image_path || '',
        linkedImagePath: c.linked_image_path || '',
        thumbPath: c.thumb_path || '',
        altText: c.alt_text || '',
        mediaImagePaths: normalizeStringArray(c.media_image_paths),
        media_image_paths: normalizeStringArray(c.media_image_paths),
        mediaVideoUrls: normalizeStringArray(c.media_video_urls),
        media_video_urls: normalizeStringArray(c.media_video_urls),
        displayShape: c.display_shape || product.color_display_shape || 'round',
        displaySvgPath: c.display_svg_path || product.color_display_svg_path || '',
        imageFit: c.image_fit || product.color_image_fit || 'cover',
        texturePreprocessEnabled: !!c.texture_preprocess_enabled,
        textureRemoveLightingEnabled: c.texture_remove_lighting_enabled !== undefined ? !!c.texture_remove_lighting_enabled : !!c.texture_preprocess_enabled,
        textureUniformBrightnessEnabled: c.texture_uniform_brightness_enabled !== undefined ? !!c.texture_uniform_brightness_enabled : !!c.texture_preprocess_enabled,
        textureOpacity: Math.max(0, Math.min(100, Number(c.texture_opacity) || 100)),
        textureIntensity: Math.max(0, Math.min(100, Number(c.texture_intensity) || 100)),
        sortOrder: c.sort_order,
        isTextOnly: !!c.is_text_only,
        isActive: !!c.is_active,
        productWeight: c.product_weight ? parseFloat(c.product_weight) : '',
        productWidth: c.product_width ? parseFloat(c.product_width) : '',
        productHeight: c.product_height ? parseFloat(c.product_height) : '',
        productDepth: c.product_depth ? parseFloat(c.product_depth) : '',
        product_weight: c.product_weight ? parseFloat(c.product_weight) : '',
        product_width: c.product_width ? parseFloat(c.product_width) : '',
        product_height: c.product_height ? parseFloat(c.product_height) : '',
        product_depth: c.product_depth ? parseFloat(c.product_depth) : '',
        packaging_type: c.packaging_type || 'envelope',
        weight: c.weight ? parseFloat(c.weight) : '',
        width: c.width ? parseFloat(c.width) : '',
        height: c.height ? parseFloat(c.height) : '',
        depth: c.depth ? parseFloat(c.depth) : ''
      })),
      videos: videos.map((v) => ({
        videoUrl: v.video_url || '',
        video_url: v.video_url || '',
        floatingPreviewEnabled: !!v.floating_preview_enabled,
        floating_preview_enabled: !!v.floating_preview_enabled,
        previewDurationSeconds: Math.max(1, Math.min(30, Number(v.preview_duration_seconds) || 5)),
        preview_duration_seconds: Math.max(1, Math.min(30, Number(v.preview_duration_seconds) || 5))
      }))
    }, { isAdminSession }));

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar produto.' });
  }
});

// POST Create Product (Admin)
router.post('/', authenticateAdmin, requireAdminScreenPermission('products'), productValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, brand_id, supplier_id, category_id, description, observations, description_style, content_sections, price, promotional_price, stock, low_stock_alert_threshold, sku, images, videos, colors, specs, weight, width, height, depth, product_weight, product_width, product_height, product_depth, origin, product_type, shipping_category, packaging_type, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, card_color_swatch_size, virtual_try_on_enabled, virtual_try_on_target,
    virtual_try_on_custom_calibration, virtual_try_on_calibration,
    copy_image_path, show_description, show_details, show_copy_image, palette_name, palette_case_style, palette_lid_text_size, palette_lid_text_font, palette_lid_text_color, palette_lid_trim_enabled, palette_lid_trim_color, palette_lid_trim_width, palette_colors_gap, palette_padding, show_palette_color_names, palette_preview_rows, palette_preview_columns, palette_colors, kit_items, saved_kits, duplicateSourceProductId, duplicateAssetPaths } = req.body;
  const slug = name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + '-' + Date.now();

  const connection = await db.getConnection();
  let duplicatedAssetMap = new Map();
  try {
    await connection.beginTransaction();
    await ensureProductDisplaySupport();
    const supplierSupport = await hasSupplierSupport();
    const usesColorInventory = hasMeaningfulColors(colors);
    const normalizedProductStock = normalizeNonNegativeInteger(stock, 0);
    const normalizedLowStockAlertThreshold = normalizeOptionalNonNegativeInteger(low_stock_alert_threshold);

    // Generate temporary SKU if not provided, to satisfy NOT NULL constraint if it exists
    // We will update it to BBM-{ID} after insertion
    let finalSku = sku;
    const serializedDescriptionStyle = serializeDescriptionStyle(description_style);
    const serializedContentSections = serializeContentSections(content_sections);
    const normalizedVideos = normalizeProductVideos(videos);
    if (!finalSku) {
      finalSku = 'TEMP-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    const normalizedObservations = typeof observations === 'string'
      ? observations.trim() || null
      : null;
    const insertColumns = supplierSupport
      ? 'category_id, brand_id, supplier_id, name, slug, description, observations, description_style, content_sections, price, promotional_price, stock, low_stock_alert_threshold, sku, specs, weight, width, height, depth, product_weight, product_width, product_height, product_depth, origin, product_type, shipping_category, packaging_type, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, card_color_swatch_size, virtual_try_on_enabled, virtual_try_on_target, virtual_try_on_custom_calibration, virtual_try_on_calibration, copy_image_path, show_description, show_details, show_copy_image, palette_name, palette_case_style, palette_lid_text_size, palette_lid_text_font, palette_lid_text_color, palette_lid_trim_enabled, palette_lid_trim_color, palette_lid_trim_width, palette_colors_gap, palette_padding, show_palette_color_names, palette_preview_rows, palette_preview_columns, palette_colors, kit_items, saved_kits'
      : 'category_id, brand_id, name, slug, description, observations, description_style, content_sections, price, promotional_price, stock, low_stock_alert_threshold, sku, specs, weight, width, height, depth, product_weight, product_width, product_height, product_depth, origin, product_type, shipping_category, packaging_type, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, card_color_swatch_size, virtual_try_on_enabled, virtual_try_on_target, virtual_try_on_custom_calibration, virtual_try_on_calibration, copy_image_path, show_description, show_details, show_copy_image, palette_name, palette_case_style, palette_lid_text_size, palette_lid_text_font, palette_lid_text_color, palette_lid_trim_enabled, palette_lid_trim_color, palette_lid_trim_width, palette_colors_gap, palette_padding, show_palette_color_names, palette_preview_rows, palette_preview_columns, palette_colors, kit_items, saved_kits';
    const insertValues = supplierSupport
      ? [category_id, brand_id || null, supplier_id || null, name, slug, description, normalizedObservations, serializedDescriptionStyle, serializedContentSections, price, promotional_price || null, usesColorInventory ? 0 : normalizedProductStock, normalizedLowStockAlertThreshold, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, product_weight || null, product_width || null, product_height || null, product_depth || null, origin, product_type, shipping_category, packaging_type || 'envelope', fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active !== undefined ? is_active : false, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', Math.max(18, Math.min(60, Number(card_color_swatch_size) || 32)), virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', virtual_try_on_custom_calibration ? 1 : 0, virtual_try_on_calibration ? JSON.stringify(virtual_try_on_calibration) : null, copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true, String(palette_name || '').trim() || null, ['acrylic', 'glass'].includes(String(palette_case_style || '').trim().toLowerCase()) ? String(palette_case_style || '').trim().toLowerCase() : 'classic', String(palette_lid_text_size || 'lg').trim(), String(palette_lid_text_font || 'sans').trim(), palette_lid_text_color ? String(palette_lid_text_color).trim() : null, palette_lid_trim_enabled !== undefined ? !!palette_lid_trim_enabled : false, palette_lid_trim_color ? String(palette_lid_trim_color).trim() : null, Math.max(1, Math.min(12, Number(palette_lid_trim_width) || 4)), Math.max(0, Math.min(100, Number(palette_colors_gap) || 20)), Math.max(0, Math.min(100, Number(palette_padding) !== undefined && !isNaN(Number(palette_padding)) ? Number(palette_padding) : 24)), show_palette_color_names !== undefined ? !!show_palette_color_names : true, Math.max(1, Math.min(6, Number(palette_preview_rows) || 2)), Math.max(1, Math.min(6, Number(palette_preview_columns) || 5)), palette_colors ? JSON.stringify(palette_colors) : null, kit_items ? JSON.stringify(kit_items) : null, saved_kits ? JSON.stringify(saved_kits) : null]
      : [category_id, brand_id || null, name, slug, description, normalizedObservations, serializedDescriptionStyle, serializedContentSections, price, promotional_price || null, usesColorInventory ? 0 : normalizedProductStock, normalizedLowStockAlertThreshold, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, product_weight || null, product_width || null, product_height || null, product_depth || null, origin, product_type, shipping_category, packaging_type || 'envelope', fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active !== undefined ? is_active : false, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', Math.max(18, Math.min(60, Number(card_color_swatch_size) || 32)), virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', virtual_try_on_custom_calibration ? 1 : 0, virtual_try_on_calibration ? JSON.stringify(virtual_try_on_calibration) : null, copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true, String(palette_name || '').trim() || null, ['acrylic', 'glass'].includes(String(palette_case_style || '').trim().toLowerCase()) ? String(palette_case_style || '').trim().toLowerCase() : 'classic', String(palette_lid_text_size || 'lg').trim(), String(palette_lid_text_font || 'sans').trim(), palette_lid_text_color ? String(palette_lid_text_color).trim() : null, palette_lid_trim_enabled !== undefined ? !!palette_lid_trim_enabled : false, palette_lid_trim_color ? String(palette_lid_trim_color).trim() : null, Math.max(1, Math.min(12, Number(palette_lid_trim_width) || 4)), Math.max(0, Math.min(100, Number(palette_colors_gap) || 20)), Math.max(0, Math.min(100, Number(palette_padding) !== undefined && !isNaN(Number(palette_padding)) ? Number(palette_padding) : 24)), show_palette_color_names !== undefined ? !!show_palette_color_names : true, Math.max(1, Math.min(6, Number(palette_preview_rows) || 2)), Math.max(1, Math.min(6, Number(palette_preview_columns) || 5)), palette_colors ? JSON.stringify(palette_colors) : null, kit_items ? JSON.stringify(kit_items) : null, saved_kits ? JSON.stringify(saved_kits) : null];
    const insertPlaceholders = insertValues.map(() => '?').join(', ');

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

    const shouldDuplicateAssets = Boolean(duplicateSourceProductId) && Array.isArray(duplicateAssetPaths) && duplicateAssetPaths.length > 0;
    const eligiblePathsSet = shouldDuplicateAssets
      ? new Set(duplicateAssetPaths.map((value) => getUrlPath(value)).filter(Boolean))
      : new Set();
    const cloneMap = new Map();
    duplicatedAssetMap = cloneMap;
    const preparedImages = shouldDuplicateAssets
      ? await Promise.all((images || []).map(async (img) => {
          if (typeof img === 'string') {
            return duplicateLocalProductAsset(img, productId, cloneMap, eligiblePathsSet);
          }
          return {
            ...img,
            url: await duplicateLocalProductAsset(img.url || img.image_path || '', productId, cloneMap, eligiblePathsSet),
            thumb: await duplicateLocalProductAsset(img.thumb || img.thumb_path || '', productId, cloneMap, eligiblePathsSet)
          };
        }))
      : (images || []);
    const preparedVideos = shouldDuplicateAssets
      ? await Promise.all(normalizedVideos.map(async (video) => ({
        ...video,
        video_url: await duplicateLocalProductAsset(video.video_url || '', productId, cloneMap, eligiblePathsSet)
      })))
      : normalizedVideos;
    const preparedColors = shouldDuplicateAssets
      ? await Promise.all((colors || []).map(async (color) => ({
          ...color,
          imagePath: await duplicateLocalProductAsset(color.imagePath || color.image_path || '', productId, cloneMap, eligiblePathsSet),
          linkedImagePath: await duplicateLocalProductAsset(color.linkedImagePath || color.linked_image_path || '', productId, cloneMap, eligiblePathsSet),
          thumbPath: await duplicateLocalProductAsset(color.thumbPath || color.thumb_path || '', productId, cloneMap, eligiblePathsSet),
          displaySvgPath: await duplicateLocalProductAsset(color.displaySvgPath || color.display_svg_path || '', productId, cloneMap, eligiblePathsSet),
          mediaImagePaths: await Promise.all(
            normalizeStringArray(color.mediaImagePaths || color.media_image_paths).map((mediaPath) =>
              duplicateLocalProductAsset(mediaPath, productId, cloneMap, eligiblePathsSet)
            )
          ),
          mediaVideoUrls: await Promise.all(
            normalizeStringArray(color.mediaVideoUrls || color.media_video_urls).map((videoUrl) =>
              duplicateLocalProductAsset(videoUrl, productId, cloneMap, eligiblePathsSet)
            )
          )
        })))
      : (colors || []);
    const preparedCopyImagePath = shouldDuplicateAssets
      ? await duplicateLocalProductAsset(copy_image_path || '', productId, cloneMap, eligiblePathsSet)
      : (copy_image_path || null);
    const preparedColorDisplaySvgPath = shouldDuplicateAssets
      ? await duplicateLocalProductAsset(color_display_svg_path || '', productId, cloneMap, eligiblePathsSet)
      : (color_display_svg_path || null);

    if (shouldDuplicateAssets) {
      await connection.query(
        'UPDATE products SET copy_image_path = ?, color_display_svg_path = ? WHERE id = ?',
        [preparedCopyImagePath || null, preparedColorDisplaySvgPath || null, productId]
      );
    }

    if (preparedImages && preparedImages.length > 0) {
      const imageValues = preparedImages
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

    if (preparedVideos && preparedVideos.length > 0) {
      const videoValues = preparedVideos.map((video) => [productId, video.video_url, !!video.floating_preview_enabled, Math.max(1, Math.min(30, Number(video.preview_duration_seconds) || 5))]);
      await connection.query(
        'INSERT INTO product_videos (product_id, video_url, floating_preview_enabled, preview_duration_seconds) VALUES ?',
        [videoValues]
      );
    }

    if (preparedColors && preparedColors.length > 0) {
      const colorValues = preparedColors.map((c, index) => [
        productId,
        String(c.name || '').trim(),
        c.colorHex && c.colorHex.trim() !== '' ? c.colorHex : null,
        c.price !== undefined && c.price !== '' && c.price !== null ? parseFloat(c.price) : null,
        c.promotionalPrice !== undefined && c.promotionalPrice !== '' && c.promotionalPrice !== null ? parseFloat(c.promotionalPrice) : null,
        normalizeNonNegativeInteger(c.stock, 0),
        normalizeOptionalNonNegativeInteger(c.lowStockAlertThreshold ?? c.low_stock_alert_threshold),
        normalizeOptionalSku(c.sku),
        normalizeOptionalRemoteProductId(c.blingProductId ?? c.bling_product_id),
        normalizeOptionalRemoteProductId(c.olistProductId ?? c.olist_product_id),
        c.imagePath || c.image_path || null,
        c.linkedImagePath || c.linked_image_path || null,
        c.thumbPath || c.thumb_path || null,
        c.altText || c.alt_text || null,
        serializeStringArray(c.mediaImagePaths || c.media_image_paths),
        serializeStringArray(c.mediaVideoUrls || c.media_video_urls),
        c.displayShape || c.display_shape || color_display_shape || 'round',
        c.displaySvgPath || c.display_svg_path || preparedColorDisplaySvgPath || null,
        c.imageFit || c.image_fit || color_image_fit || 'cover',
        (c.texturePreprocessEnabled !== undefined ? !!c.texturePreprocessEnabled : !!c.texture_preprocess_enabled) || !!c.textureRemoveLightingEnabled || !!c.texture_remove_lighting_enabled || !!c.textureUniformBrightnessEnabled || !!c.texture_uniform_brightness_enabled,
        c.textureRemoveLightingEnabled !== undefined ? !!c.textureRemoveLightingEnabled : !!c.texture_remove_lighting_enabled,
        c.textureUniformBrightnessEnabled !== undefined ? !!c.textureUniformBrightnessEnabled : !!c.texture_uniform_brightness_enabled,
        Math.max(0, Math.min(100, Number(c.textureOpacity ?? c.texture_opacity) || 100)),
        Math.max(0, Math.min(100, Number(c.textureIntensity ?? c.texture_intensity) || 100)),
        c.sortOrder !== undefined && c.sortOrder !== null ? parseInt(c.sortOrder) : index,
        c.isTextOnly !== undefined ? !!c.isTextOnly : !!c.is_text_only,
        c.isActive !== undefined ? !!c.isActive : !!c.is_active,
        c.supplierPrice !== undefined && c.supplierPrice !== null && c.supplierPrice !== ''
          ? parseFloat(c.supplierPrice)
          : (c.supplier_price !== undefined && c.supplier_price !== null && c.supplier_price !== '' ? parseFloat(c.supplier_price) : null),
        c.product_weight ? parseFloat(c.product_weight) : null,
        c.product_width ? parseFloat(c.product_width) : null,
        c.product_height ? parseFloat(c.product_height) : null,
        c.product_depth ? parseFloat(c.product_depth) : null,
        c.packaging_type || 'envelope',
        c.weight ? parseFloat(c.weight) : null,
        c.width ? parseFloat(c.width) : null,
        c.height ? parseFloat(c.height) : null,
        c.depth ? parseFloat(c.depth) : null
      ]);
      await connection.query(
        'INSERT INTO product_color_options (product_id, name, color_hex, price, promotional_price, stock, low_stock_alert_threshold, sku, bling_product_id, olist_product_id, image_path, linked_image_path, thumb_path, alt_text, media_image_paths, media_video_urls, display_shape, display_svg_path, image_fit, texture_preprocess_enabled, texture_remove_lighting_enabled, texture_uniform_brightness_enabled, texture_opacity, texture_intensity, sort_order, is_text_only, is_active, supplier_price, product_weight, product_width, product_height, product_depth, packaging_type, weight, width, height, depth) VALUES ?',
        [colorValues]
      );
    }

    await connection.commit();
    res.status(201).json({ success: true, message: 'Produto criado com sucesso!', id: productId });

  } catch (error) {
    await connection.rollback();
    if (duplicatedAssetMap.size > 0) {
      try {
        await cleanupDuplicatedAssets([...duplicatedAssetMap.values()]);
      } catch (cleanupError) {
        console.error('Erro ao limpar arquivos duplicados apos falha na criacao do produto:', cleanupError);
      }
    }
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
router.put('/:id', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
  const { name, brand_id, supplier_id, category_id, description, observations, description_style, content_sections, price, promotional_price, stock, low_stock_alert_threshold, sku, images, videos, colors, specs, weight, width, height, depth, product_weight, product_width, product_height, product_depth, origin, product_type, shipping_category, packaging_type, fiscal_class, supplier_price, box_value, box_quantity, is_active, color_display_shape, color_display_svg_path, color_image_fit, card_color_swatch_size, virtual_try_on_enabled, virtual_try_on_target, virtual_try_on_custom_calibration, virtual_try_on_calibration, copy_image_path, show_description, show_details, show_copy_image, palette_name, palette_case_style, palette_lid_text_size, palette_lid_text_font, palette_lid_text_color, palette_lid_trim_enabled, palette_lid_trim_color, palette_lid_trim_width, palette_colors_gap, palette_padding, show_palette_color_names, palette_preview_rows, palette_preview_columns, palette_colors, kit_items, saved_kits } = req.body;
  const productId = req.params.id;

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await ensureProductDisplaySupport();
    const supplierSupport = await hasSupplierSupport();
    const usesColorInventory = hasMeaningfulColors(colors);
    const normalizedProductStock = normalizeNonNegativeInteger(stock, 0);
    const normalizedLowStockAlertThreshold = normalizeOptionalNonNegativeInteger(low_stock_alert_threshold);

    const [existingImages] = await connection.query(
      'SELECT image_path, thumb_path FROM product_images WHERE product_id = ?',
      [productId]
    );
    const [existingColors] = await connection.query(
      'SELECT image_path, linked_image_path, thumb_path, display_svg_path, media_image_paths, media_video_urls FROM product_color_options WHERE product_id = ?',
      [productId]
    );
    const [existingVideos] = await connection.query(
      'SELECT video_url FROM product_videos WHERE product_id = ?',
      [productId]
    );
    const existingPaths = new Set();
    existingImages.forEach((img) => {
      if (img.image_path) existingPaths.add(img.image_path);
      if (img.thumb_path) existingPaths.add(img.thumb_path);
    });
    existingColors.forEach((color) => {
      if (color.image_path) existingPaths.add(color.image_path);
      if (color.linked_image_path) existingPaths.add(color.linked_image_path);
      if (color.thumb_path) existingPaths.add(color.thumb_path);
      if (color.display_svg_path) existingPaths.add(color.display_svg_path);
      normalizeStringArray(color.media_image_paths).forEach((mediaPath) => existingPaths.add(mediaPath));
      normalizeStringArray(color.media_video_urls).forEach((videoUrl) => existingPaths.add(videoUrl));
    });
    existingVideos.forEach((video) => {
      if (video.video_url) existingPaths.add(video.video_url);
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
    const serializedDescriptionStyle = serializeDescriptionStyle(description_style);
    const serializedContentSections = serializeContentSections(content_sections);
    const normalizedObservations = typeof observations === 'string'
      ? observations.trim() || null
      : null;
    const normalizedVideos = normalizeProductVideos(videos);
    if (!finalSku) {
        finalSku = `BBM-${productId.toString().padStart(6, '0')}`;
    }

    // Update Product Info
    const updateSql = supplierSupport
      ? `UPDATE products 
         SET category_id = ?, brand_id = ?, supplier_id = ?, name = ?, description = ?, observations = ?, description_style = ?, content_sections = ?, price = ?, promotional_price = ?, stock = ?, low_stock_alert_threshold = ?, sku = ?, specs = ?, weight = ?, width = ?, height = ?, depth = ?, product_weight = ?, product_width = ?, product_height = ?, product_depth = ?, origin = ?, product_type = ?, shipping_category = ?, packaging_type = ?, fiscal_class = ?, supplier_price = ?, box_value = ?, box_quantity = ?, is_active = ?, color_display_shape = ?, color_display_svg_path = ?, color_image_fit = ?, card_color_swatch_size = ?, virtual_try_on_enabled = ?, virtual_try_on_target = ?, virtual_try_on_custom_calibration = ?, virtual_try_on_calibration = ?, copy_image_path = ?, show_description = ?, show_details = ?, show_copy_image = ?, palette_name = ?, palette_case_style = ?, palette_lid_text_size = ?, palette_lid_text_font = ?, palette_lid_text_color = ?, palette_lid_trim_enabled = ?, palette_lid_trim_color = ?, palette_lid_trim_width = ?, palette_colors_gap = ?, palette_padding = ?, show_palette_color_names = ?, palette_preview_rows = ?, palette_preview_columns = ?, palette_colors = ?, kit_items = ?, saved_kits = ?
         WHERE id = ?`
      : `UPDATE products 
         SET category_id = ?, brand_id = ?, name = ?, description = ?, observations = ?, description_style = ?, content_sections = ?, price = ?, promotional_price = ?, stock = ?, low_stock_alert_threshold = ?, sku = ?, specs = ?, weight = ?, width = ?, height = ?, depth = ?, product_weight = ?, product_width = ?, product_height = ?, product_depth = ?, origin = ?, product_type = ?, shipping_category = ?, packaging_type = ?, fiscal_class = ?, supplier_price = ?, box_value = ?, box_quantity = ?, is_active = ?, color_display_shape = ?, color_display_svg_path = ?, color_image_fit = ?, card_color_swatch_size = ?, virtual_try_on_enabled = ?, virtual_try_on_target = ?, virtual_try_on_custom_calibration = ?, virtual_try_on_calibration = ?, copy_image_path = ?, show_description = ?, show_details = ?, show_copy_image = ?, palette_name = ?, palette_case_style = ?, palette_lid_text_size = ?, palette_lid_text_font = ?, palette_lid_text_color = ?, palette_lid_trim_enabled = ?, palette_lid_trim_color = ?, palette_lid_trim_width = ?, palette_colors_gap = ?, palette_padding = ?, show_palette_color_names = ?, palette_preview_rows = ?, palette_preview_columns = ?, palette_colors = ?, kit_items = ?, saved_kits = ?
         WHERE id = ?`;
    const updateValues = supplierSupport
      ? [category_id, brand_id || null, supplier_id || null, name, description, normalizedObservations, serializedDescriptionStyle, serializedContentSections, price, promotional_price || null, usesColorInventory ? 0 : normalizedProductStock, normalizedLowStockAlertThreshold, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, product_weight || null, product_width || null, product_height || null, product_depth || null, origin, product_type, shipping_category, packaging_type || 'envelope', fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', Math.max(18, Math.min(60, Number(card_color_swatch_size) || 32)), virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', virtual_try_on_custom_calibration ? 1 : 0, virtual_try_on_calibration ? JSON.stringify(virtual_try_on_calibration) : null, copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true, String(palette_name || '').trim() || null, ['acrylic', 'glass'].includes(String(palette_case_style || '').trim().toLowerCase()) ? String(palette_case_style || '').trim().toLowerCase() : 'classic', String(palette_lid_text_size || 'lg').trim(), String(palette_lid_text_font || 'sans').trim(), palette_lid_text_color ? String(palette_lid_text_color).trim() : null, palette_lid_trim_enabled !== undefined ? !!palette_lid_trim_enabled : false, palette_lid_trim_color ? String(palette_lid_trim_color).trim() : null, Math.max(1, Math.min(12, Number(palette_lid_trim_width) || 4)), Math.max(0, Math.min(100, Number(palette_colors_gap) || 20)), Math.max(0, Math.min(100, Number(palette_padding) !== undefined && !isNaN(Number(palette_padding)) ? Number(palette_padding) : 24)), show_palette_color_names !== undefined ? !!show_palette_color_names : true, Math.max(1, Math.min(6, Number(palette_preview_rows) || 2)), Math.max(1, Math.min(6, Number(palette_preview_columns) || 5)), palette_colors ? JSON.stringify(palette_colors) : null, kit_items ? JSON.stringify(kit_items) : null, saved_kits ? JSON.stringify(saved_kits) : null, productId]
      : [category_id, brand_id || null, name, description, normalizedObservations, serializedDescriptionStyle, serializedContentSections, price, promotional_price || null, usesColorInventory ? 0 : normalizedProductStock, normalizedLowStockAlertThreshold, finalSku, specs ? JSON.stringify(specs) : null, weight, width, height, depth, product_weight || null, product_width || null, product_height || null, product_depth || null, origin, product_type, shipping_category, packaging_type || 'envelope', fiscal_class, supplier_price || null, box_value || null, box_quantity || null, is_active, color_display_shape || 'round', color_display_svg_path || null, color_image_fit || 'cover', Math.max(18, Math.min(60, Number(card_color_swatch_size) || 32)), virtual_try_on_enabled !== undefined ? !!virtual_try_on_enabled : true, virtual_try_on_target || 'auto', virtual_try_on_custom_calibration ? 1 : 0, virtual_try_on_calibration ? JSON.stringify(virtual_try_on_calibration) : null, copy_image_path || null, show_description !== undefined ? !!show_description : true, show_details !== undefined ? !!show_details : true, show_copy_image !== undefined ? !!show_copy_image : true, String(palette_name || '').trim() || null, ['acrylic', 'glass'].includes(String(palette_case_style || '').trim().toLowerCase()) ? String(palette_case_style || '').trim().toLowerCase() : 'classic', String(palette_lid_text_size || 'lg').trim(), String(palette_lid_text_font || 'sans').trim(), palette_lid_text_color ? String(palette_lid_text_color).trim() : null, palette_lid_trim_enabled !== undefined ? !!palette_lid_trim_enabled : false, palette_lid_trim_color ? String(palette_lid_trim_color).trim() : null, Math.max(1, Math.min(12, Number(palette_lid_trim_width) || 4)), Math.max(0, Math.min(100, Number(palette_colors_gap) || 20)), Math.max(0, Math.min(100, Number(palette_padding) !== undefined && !isNaN(Number(palette_padding)) ? Number(palette_padding) : 24)), show_palette_color_names !== undefined ? !!show_palette_color_names : true, Math.max(1, Math.min(6, Number(palette_preview_rows) || 2)), Math.max(1, Math.min(6, Number(palette_preview_columns) || 5)), palette_colors ? JSON.stringify(palette_colors) : null, kit_items ? JSON.stringify(kit_items) : null, saved_kits ? JSON.stringify(saved_kits) : null, productId];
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
      
      if (normalizedVideos.length > 0) {
        const videoValues = normalizedVideos.map((video) => [productId, video.video_url, !!video.floating_preview_enabled, Math.max(1, Math.min(30, Number(video.preview_duration_seconds) || 5))]);
        await connection.query(
          'INSERT INTO product_videos (product_id, video_url, floating_preview_enabled, preview_duration_seconds) VALUES ?',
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
          normalizeNonNegativeInteger(c.stock, 0),
          normalizeOptionalNonNegativeInteger(c.lowStockAlertThreshold ?? c.low_stock_alert_threshold),
          normalizeOptionalSku(c.sku),
          normalizeOptionalRemoteProductId(c.blingProductId ?? c.bling_product_id),
          normalizeOptionalRemoteProductId(c.olistProductId ?? c.olist_product_id),
          c.imagePath || c.image_path || null,
          c.linkedImagePath || c.linked_image_path || null,
          c.thumbPath || c.thumb_path || null,
          c.altText || c.alt_text || null,
          serializeStringArray(c.mediaImagePaths || c.media_image_paths),
          serializeStringArray(c.mediaVideoUrls || c.media_video_urls),
          c.displayShape || c.display_shape || color_display_shape || 'round',
          c.displaySvgPath || c.display_svg_path || color_display_svg_path || null,
          c.imageFit || c.image_fit || color_image_fit || 'cover',
          (c.texturePreprocessEnabled !== undefined ? !!c.texturePreprocessEnabled : !!c.texture_preprocess_enabled) || !!c.textureRemoveLightingEnabled || !!c.texture_remove_lighting_enabled || !!c.textureUniformBrightnessEnabled || !!c.texture_uniform_brightness_enabled,
          c.textureRemoveLightingEnabled !== undefined ? !!c.textureRemoveLightingEnabled : !!c.texture_remove_lighting_enabled,
          c.textureUniformBrightnessEnabled !== undefined ? !!c.textureUniformBrightnessEnabled : !!c.texture_uniform_brightness_enabled,
          Math.max(0, Math.min(100, Number(c.textureOpacity ?? c.texture_opacity) || 100)),
          Math.max(0, Math.min(100, Number(c.textureIntensity ?? c.texture_intensity) || 100)),
          c.sortOrder !== undefined && c.sortOrder !== null ? parseInt(c.sortOrder) : index,
          c.isTextOnly !== undefined ? !!c.isTextOnly : !!c.is_text_only,
          c.isActive !== undefined ? !!c.isActive : !!c.is_active,
          c.supplierPrice !== undefined && c.supplierPrice !== null && c.supplierPrice !== ''
            ? parseFloat(c.supplierPrice)
            : (c.supplier_price !== undefined && c.supplier_price !== null && c.supplier_price !== '' ? parseFloat(c.supplier_price) : null),
          c.product_weight ? parseFloat(c.product_weight) : null,
          c.product_width ? parseFloat(c.product_width) : null,
          c.product_height ? parseFloat(c.product_height) : null,
          c.product_depth ? parseFloat(c.product_depth) : null,
          c.packaging_type || 'envelope',
          c.weight ? parseFloat(c.weight) : null,
          c.width ? parseFloat(c.width) : null,
          c.height ? parseFloat(c.height) : null,
          c.depth ? parseFloat(c.depth) : null
        ]);
        await connection.query(
          'INSERT INTO product_color_options (product_id, name, color_hex, price, promotional_price, stock, low_stock_alert_threshold, sku, bling_product_id, olist_product_id, image_path, linked_image_path, thumb_path, alt_text, media_image_paths, media_video_urls, display_shape, display_svg_path, image_fit, texture_preprocess_enabled, texture_remove_lighting_enabled, texture_uniform_brightness_enabled, texture_opacity, texture_intensity, sort_order, is_text_only, is_active, supplier_price, product_weight, product_width, product_height, product_depth, packaging_type, weight, width, height, depth) VALUES ?',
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
      if (normalizedVideos.length > 0) {
        normalizedVideos.forEach((video) => {
          if (video.video_url) incomingPaths.add(video.video_url);
        });
      }
      if (colors) {
        colors.forEach((color) => {
          const imagePath = color.imagePath || color.image_path || '';
          const linkedImagePath = color.linkedImagePath || color.linked_image_path || '';
          const thumbPath = color.thumbPath || color.thumb_path || '';
          const displaySvgPath = color.displaySvgPath || color.display_svg_path || '';
          if (imagePath) incomingPaths.add(imagePath);
          if (linkedImagePath) incomingPaths.add(linkedImagePath);
          if (thumbPath) incomingPaths.add(thumbPath);
          if (displaySvgPath) incomingPaths.add(displaySvgPath);
          normalizeStringArray(color.mediaImagePaths || color.media_image_paths).forEach((mediaPath) => incomingPaths.add(mediaPath));
          normalizeStringArray(color.mediaVideoUrls || color.media_video_urls).forEach((videoUrl) => incomingPaths.add(videoUrl));
        });
      }
      const removedPaths = [...existingPaths].filter((p) => !incomingPaths.has(p));
      for (const removedPath of removedPaths) {
        const referenceCount = await countPathReferences(removedPath);
        if (referenceCount > 0) continue;
        const resolved = toFilePath(removedPath);
        if (resolved) {
          await safeDeleteFile(resolved);
          await cleanupEmptyDirs(path.dirname(resolved));
        }
      }
    }
    processPendingStockAlertsForProduct(productId).catch((stockAlertError) => {
      console.error('Erro ao processar avisos de reposição após atualização do produto:', stockAlertError);
    });

    cache.del('products_public');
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
router.delete('/:id', authenticateAdmin, requireAdminScreenPermission('products'), async (req, res) => {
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
      'SELECT image_path, linked_image_path, thumb_path, display_svg_path, media_image_paths, media_video_urls FROM product_color_options WHERE product_id = ?',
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
      if (color.linked_image_path) pathsToDelete.add(color.linked_image_path);
      if (color.thumb_path) pathsToDelete.add(color.thumb_path);
      if (color.display_svg_path) pathsToDelete.add(color.display_svg_path);
      normalizeStringArray(color.media_image_paths).forEach((mediaPath) => pathsToDelete.add(mediaPath));
      normalizeStringArray(color.media_video_urls).forEach((videoUrl) => pathsToDelete.add(videoUrl));
    });
    if (product?.copy_image_path) {
      pathsToDelete.add(product.copy_image_path);
    }
    if (product?.color_display_svg_path) {
      pathsToDelete.add(product.color_display_svg_path);
    }

    for (const storedPath of pathsToDelete) {
      const referenceCount = await countPathReferences(storedPath);
      if (referenceCount > 0) continue;
      const resolved = toFilePath(storedPath);
      if (resolved) {
        await safeDeleteFile(resolved);
        await cleanupEmptyDirs(path.dirname(resolved));
      }
    }

    cache.del('products_public');
    res.json({ success: true, message: 'Produto removido com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao remover produto.' });
  }
});

module.exports = router;
