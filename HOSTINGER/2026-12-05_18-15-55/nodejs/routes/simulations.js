const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminScreenPermission } = require('../middleware/adminAccess');

const ensureExtraCostsTable = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS extra_costs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      value DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_extra_cost_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  const [sortOrderColumn] = await db.query(`SHOW COLUMNS FROM extra_costs LIKE 'sort_order'`);
  if (!Array.isArray(sortOrderColumn) || sortOrderColumn.length === 0) {
    await db.query('ALTER TABLE extra_costs ADD COLUMN sort_order INT NOT NULL DEFAULT 0 AFTER value');
  }
};

const clampExtraCostPosition = (value, total) => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return total;
  if (total <= 0) return 1;
  return Math.max(1, Math.min(total, parsed));
};

const reorderExtraCostIds = (ids, movingId, targetPosition) => {
  const currentIds = Array.isArray(ids) ? [...ids] : [];
  const fromIndex = currentIds.findIndex((id) => Number(id) === Number(movingId));
  if (fromIndex === -1) return currentIds;

  const [moving] = currentIds.splice(fromIndex, 1);
  const targetIndex = clampExtraCostPosition(targetPosition, currentIds.length + 1) - 1;
  currentIds.splice(targetIndex, 0, moving);
  return currentIds;
};

const persistExtraCostOrder = async (orderedIds) => {
  for (let index = 0; index < orderedIds.length; index += 1) {
    await db.query(
      'UPDATE extra_costs SET sort_order = ? WHERE id = ?',
      [index + 1, orderedIds[index]]
    );
  }
};

const getOrderedExtraCosts = async () => {
  await ensureExtraCostsTable();
  const [rows] = await db.query(`
    SELECT id, name, value, sort_order, created_at, updated_at
    FROM extra_costs
    ORDER BY
      CASE WHEN sort_order IS NULL OR sort_order <= 0 THEN 1 ELSE 0 END ASC,
      sort_order ASC,
      name ASC,
      id ASC
  `);

  const orderedIds = rows.map((row) => Number(row.id));
  const needsNormalization = rows.some((row, index) => Number(row.sort_order) !== index + 1);

  if (needsNormalization && orderedIds.length > 0) {
    await persistExtraCostOrder(orderedIds);
  }

  return rows.map((row, index) => ({
    ...row,
    sort_order: index + 1
  }));
};

const ensureMercadoLivreCommissionsTable = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS mercadolivre_commissions (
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
  await db.query(
    `INSERT INTO mercadolivre_commissions (id, commission_classic, commission_premium, fixed_fee, free_shipping_threshold, shipping_coparticipation)
     VALUES (1, 12.00, 17.00, 6.00, 79.00, 0.00)
     ON DUPLICATE KEY UPDATE id = id`
  );
};

const defaultMercadoLivreCategories = [
  { name: 'Acessórios para Veículos', classic: 12, premium: 17 },
  { name: 'Agro', classic: 11.5, premium: 16.5 },
  { name: 'Alimentos e Bebidas', classic: 14, premium: 19 },
  { name: 'Antiguidades e Coleções', classic: 11.5, premium: 16.5 },
  { name: 'Arte, Papelaria e Armarinho', classic: 11.5, premium: 16.5 },
  { name: 'Bebês', classic: 14, premium: 19 },
  { name: 'Beleza e Cuidado Pessoal', classic: 14, premium: 19 },
  { name: 'Brinquedos e Hobbies', classic: 11.5, premium: 16.5 },
  { name: 'Calçados, Roupas e Bolsas', classic: 14, premium: 19 },
  { name: 'Câmeras e Acessórios', classic: 11, premium: 16 },
  { name: 'Casa, Móveis e Decoração', classic: 11.5, premium: 16.5 },
  { name: 'Construção', classic: 11.5, premium: 16.5 },
  { name: 'Eletrodomésticos', classic: 11, premium: 16 },
  { name: 'Eletrônicos, Áudio e Vídeo', classic: 13, premium: 18 },
  { name: 'Esportes e Fitness', classic: 14, premium: 19 },
  { name: 'Games', classic: 13, premium: 18 },
  { name: 'Informática (Celulares, Notebooks)', classic: 11, premium: 16 },
  { name: 'Indústria e Comércio', classic: 12, premium: 17 },
  { name: 'Instrumentos Musicais', classic: 11.5, premium: 16.5 },
  { name: 'Joias e Relógios', classic: 12.5, premium: 17.5 },
  { name: 'Livros, Revistas e Comics', classic: 12, premium: 17 },
  { name: 'Música, Filmes e Seriados', classic: 12, premium: 17 },
  { name: 'Pet Shop', classic: 12.5, premium: 17.5 },
  { name: 'Saúde', classic: 12, premium: 17 },
  { name: 'Outros', classic: 12, premium: 17 }
];

const ensureMercadoLivreCategoryCommissionsTable = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS mercadolivre_category_commissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      commission_classic DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
      commission_premium DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  const [rows] = await db.query('SELECT COUNT(*) AS total FROM mercadolivre_category_commissions');
  if ((rows[0]?.total || 0) === 0) {
    const values = defaultMercadoLivreCategories.map((cat) => [cat.name, cat.classic, cat.premium]);
    const placeholders = values.map(() => '(?, ?, ?)').join(', ');
    await db.query(
      `INSERT INTO mercadolivre_category_commissions (name, commission_classic, commission_premium) VALUES ${placeholders}`,
      values.flat()
    );
  }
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

// GET all saved simulations
router.get('/', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM saved_simulations ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching simulations:', error);
    res.status(500).json({ error: 'Failed to fetch simulations' });
  }
});

// POST save a simulation
router.post('/', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  const { name, data } = req.body;
  if (!name || !data) {
    return res.status(400).json({ error: 'Name and data are required' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO saved_simulations (name, data) VALUES (?, ?)',
      [name, JSON.stringify(data)]
    );
    res.status(201).json({ id: result.insertId, name, data, created_at: new Date() });
  } catch (error) {
    console.error('Error saving simulation:', error);
    res.status(500).json({ error: 'Failed to save simulation' });
  }
});

// GET all extra costs
router.get('/extra-costs', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  try {
    const rows = await getOrderedExtraCosts();
    res.json(rows);
  } catch (error) {
    console.error('Error fetching extra costs:', error);
    res.status(500).json({ error: 'Failed to fetch extra costs' });
  }
});

// POST create extra cost
router.post('/extra-costs', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  const { name, value, sortOrder } = req.body;
  const trimmedName = (name || '').trim();
  const numericValue = Number(value) || 0;

  if (!trimmedName) {
    return res.status(400).json({ error: 'Name is required' });
  }

  try {
    const existingRows = await getOrderedExtraCosts();
    const [result] = await db.query(
      'INSERT INTO extra_costs (name, value, sort_order) VALUES (?, ?, ?)',
      [trimmedName, numericValue, existingRows.length + 1]
    );
    const reorderedIds = reorderExtraCostIds(
      [...existingRows.map((row) => row.id), result.insertId],
      result.insertId,
      clampExtraCostPosition(sortOrder, existingRows.length + 1)
    );
    await persistExtraCostOrder(reorderedIds);
    const rows = await getOrderedExtraCosts();
    res.status(201).json(rows.find((row) => Number(row.id) === Number(result.insertId)));
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Extra cost already exists' });
    }
    console.error('Error creating extra cost:', error);
    res.status(500).json({ error: 'Failed to create extra cost' });
  }
});

// PUT update extra cost
router.put('/extra-costs/:id', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  const { name, value, sortOrder } = req.body;
  const trimmedName = (name || '').trim();
  const numericValue = Number(value) || 0;
  const extraCostId = Number(req.params.id);

  if (!trimmedName) {
    return res.status(400).json({ error: 'Name is required' });
  }

  try {
    const existingRows = await getOrderedExtraCosts();
    const targetExists = existingRows.some((row) => Number(row.id) === extraCostId);
    if (!targetExists) {
      return res.status(404).json({ error: 'Extra cost not found' });
    }

    const [result] = await db.query(
      'UPDATE extra_costs SET name = ?, value = ? WHERE id = ?',
      [trimmedName, numericValue, extraCostId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ error: 'Extra cost not found' });
    }

    if (sortOrder !== undefined) {
      const reorderedIds = reorderExtraCostIds(
        existingRows.map((row) => row.id),
        extraCostId,
        clampExtraCostPosition(sortOrder, existingRows.length)
      );
      await persistExtraCostOrder(reorderedIds);
    }

    const rows = await getOrderedExtraCosts();
    res.json(rows.find((row) => Number(row.id) === extraCostId));
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Extra cost already exists' });
    }
    console.error('Error updating extra cost:', error);
    res.status(500).json({ error: 'Failed to update extra cost' });
  }
});

// DELETE extra cost
router.delete('/extra-costs/:id', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  try {
    await ensureExtraCostsTable();
    await db.query('DELETE FROM extra_costs WHERE id = ?', [req.params.id]);
    const remainingRows = await getOrderedExtraCosts();
    await persistExtraCostOrder(remainingRows.map((row) => row.id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting extra cost:', error);
    res.status(500).json({ error: 'Failed to delete extra cost' });
  }
});

router.get('/mercadolivre-commissions', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  try {
    await ensureMercadoLivreCommissionsTable();
    const [rows] = await db.query(`
      SELECT 
        commission_classic AS commissionClassic,
        commission_premium AS commissionPremium,
        fixed_fee AS fixedFee,
        free_shipping_threshold AS freeShippingThreshold,
        shipping_coparticipation AS shippingCoParticipation,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM mercadolivre_commissions
      WHERE id = 1
    `);
    res.json(rows[0] || {});
  } catch (error) {
    console.error('Error fetching Mercado Livre commissions:', error);
    res.status(500).json({ error: 'Failed to fetch Mercado Livre commissions' });
  }
});

router.put('/mercadolivre-commissions', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  const commissionClassic = Number(req.body.commissionClassic) || 0;
  const commissionPremium = Number(req.body.commissionPremium) || 0;
  const fixedFee = Number(req.body.fixedFee) || 0;
  const freeShippingThreshold = Number(req.body.freeShippingThreshold) || 0;
  const shippingCoParticipation = Number(req.body.shippingCoParticipation) || 0;

  try {
    await ensureMercadoLivreCommissionsTable();
    await db.query(
      `INSERT INTO mercadolivre_commissions (id, commission_classic, commission_premium, fixed_fee, free_shipping_threshold, shipping_coparticipation)
       VALUES (1, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         commission_classic = VALUES(commission_classic),
         commission_premium = VALUES(commission_premium),
         fixed_fee = VALUES(fixed_fee),
         free_shipping_threshold = VALUES(free_shipping_threshold),
         shipping_coparticipation = VALUES(shipping_coparticipation)`,
      [commissionClassic, commissionPremium, fixedFee, freeShippingThreshold, shippingCoParticipation]
    );
    res.json({
      commissionClassic,
      commissionPremium,
      fixedFee,
      freeShippingThreshold,
      shippingCoParticipation
    });
  } catch (error) {
    console.error('Error saving Mercado Livre commissions:', error);
    res.status(500).json({ error: 'Failed to save Mercado Livre commissions' });
  }
});

router.get('/mercadolivre-category-commissions', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  try {
    await ensureMercadoLivreCategoryCommissionsTable();
    const [rows] = await db.query(`
      SELECT
        id,
        name,
        commission_classic AS classic,
        commission_premium AS premium,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM mercadolivre_category_commissions
      ORDER BY name ASC
    `);
    res.json({ categories: rows });
  } catch (error) {
    console.error('Error fetching Mercado Livre category commissions:', error);
    res.status(500).json({ error: 'Failed to fetch Mercado Livre category commissions' });
  }
});

router.put('/mercadolivre-category-commissions', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  const categories = Array.isArray(req.body.categories) ? req.body.categories : [];
  if (categories.length === 0) {
    return res.status(400).json({ error: 'Categories are required' });
  }

  try {
    await ensureMercadoLivreCategoryCommissionsTable();
    for (const category of categories) {
      const categoryId = Number(category?.id) || null;
      const name = String(category?.name || '').trim();
      const originalName = String(category?.originalName || name).trim();
      if (!name) continue;
      const classic = Number(category?.classic) || 0;
      const premium = Number(category?.premium) || 0;

      if (categoryId) {
        await db.query(
          `UPDATE mercadolivre_category_commissions
           SET name = ?, commission_classic = ?, commission_premium = ?
           WHERE id = ?`,
          [name, classic, premium, categoryId]
        );
        continue;
      }

      if (originalName && originalName !== name) {
        const [result] = await db.query(
          `UPDATE mercadolivre_category_commissions
           SET name = ?, commission_classic = ?, commission_premium = ?
           WHERE name = ?`,
          [name, classic, premium, originalName]
        );

        if (!result.affectedRows) {
          await db.query(
            `INSERT INTO mercadolivre_category_commissions (name, commission_classic, commission_premium)
             VALUES (?, ?, ?)`,
            [name, classic, premium]
          );
        }
        continue;
      }

      await db.query(
        `INSERT INTO mercadolivre_category_commissions (name, commission_classic, commission_premium)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           commission_classic = VALUES(commission_classic),
           commission_premium = VALUES(commission_premium)`,
        [name, classic, premium]
      );
    }

    const [rows] = await db.query(`
      SELECT
        id,
        name,
        commission_classic AS classic,
        commission_premium AS premium,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM mercadolivre_category_commissions
      ORDER BY name ASC
    `);
    res.json({ categories: rows });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Category name already exists' });
    }
    console.error('Error saving Mercado Livre category commissions:', error);
    res.status(500).json({ error: 'Failed to save Mercado Livre category commissions' });
  }
});

// DELETE a simulation
router.delete('/:id', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  try {
    await db.query('DELETE FROM saved_simulations WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting simulation:', error);
    res.status(500).json({ error: 'Failed to delete simulation' });
  }
});

// PUT update a saved simulation
router.put('/:id', authenticateAdmin, requireAdminScreenPermission('calculator'), async (req, res) => {
  const { name, data } = req.body;
  if (!name || !data) {
    return res.status(400).json({ error: 'Name and data are required' });
  }

  try {
    const [result] = await db.query(
      'UPDATE saved_simulations SET name = ?, data = ? WHERE id = ?',
      [name, JSON.stringify(data), req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ error: 'Simulation not found' });
    }

    const [rows] = await db.query('SELECT * FROM saved_simulations WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    console.error('Error updating simulation:', error);
    res.status(500).json({ error: 'Failed to update simulation' });
  }
});

module.exports = router;
