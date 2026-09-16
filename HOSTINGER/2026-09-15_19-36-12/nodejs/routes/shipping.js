const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminScreenPermission, requireAnyAdminPermission } = require('../middleware/adminAccess');
const melhorEnvioService = require('../services/melhorEnvio');
const jwt = require('jsonwebtoken');

// Helper to guess state from CEP (simplified)
const getStateFromCEP = (cep) => {
  const prefix = parseInt(cep.substring(0, 5));
  if (prefix >= 1000 && prefix <= 19999) return 'SP';
  if (prefix >= 20000 && prefix <= 28999) return 'RJ';
  if (prefix >= 29000 && prefix <= 29999) return 'ES';
  if (prefix >= 30000 && prefix <= 39999) return 'MG';
  if (prefix >= 40000 && prefix <= 48999) return 'BA';
  if (prefix >= 69000 && prefix <= 69299) return 'AM'; // Example
  // ... add more as needed
  return 'OUTRO';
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

// GET Public Shipping Settings
router.get('/public-settings', async (req, res) => {
  try {
    const [settingsRows] = await db.query('SELECT free_shipping_enabled, free_shipping_threshold FROM shipping_settings LIMIT 1');
    const settings = settingsRows[0] || {
      free_shipping_enabled: false,
      free_shipping_threshold: 0
    };

    res.json({
      success: true,
      data: {
        freeShipping: {
          enabled: Boolean(settings.free_shipping_enabled),
          threshold: parseFloat(settings.free_shipping_threshold)
        }
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar configurações de frete.' });
  }
});

// GET All Rules & Settings
router.get('/', authenticateAdmin, requireAdminScreenPermission('shipping_rules'), async (req, res) => {
  try {
    const [rules] = await db.query('SELECT * FROM shipping_rules');
    const [settingsRows] = await db.query('SELECT * FROM shipping_settings LIMIT 1');
    const [methods] = await db.query('SELECT * FROM shipping_methods ORDER BY name ASC');

    const weightRules = rules.filter(r => r.rule_type === 'weight').map(r => ({
      id: r.id, maxWeight: r.criteria, method: r.method_name, price: r.price, apiService: r.api_service
    }));

    const volumeRules = rules.filter(r => r.rule_type === 'volume').map(r => ({
      id: r.id, condition: r.criteria, carrier: r.method_name, price: r.price, apiService: r.api_service
    }));

    const regionRules = rules.filter(r => r.rule_type === 'region').map(r => ({
      id: r.id, region: r.criteria, carrier: r.method_name, price: r.price, apiService: r.api_service
    }));

    const settings = settingsRows[0] || {
      free_shipping_enabled: false,
      free_shipping_threshold: 0,
      pickup_enabled: false,
      pickup_cost: 0,
      pickup_label: 'Retirada',
      melhor_envio_enabled: false,
      melhor_envio_token: '',
      origin_cep: ''
    };

    res.json({
      success: true,
      data: {
        weightRules,
        volumeRules,
        regionRules,
        shippingMethods: methods.map(m => ({ id: m.id, name: m.name })),
        freeShipping: {
          enabled: Boolean(settings.free_shipping_enabled),
          threshold: parseFloat(settings.free_shipping_threshold)
        },
        storePickup: {
          enabled: Boolean(settings.pickup_enabled),
          cost: parseFloat(settings.pickup_cost),
          label: settings.pickup_label
        },
        melhorEnvio: {
          enabled: Boolean(settings.melhor_envio_enabled),
          token: settings.melhor_envio_token || '',
          originCep: settings.origin_cep || ''
        }
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao buscar regras.' });
  }
});

// POST Save Rules
router.post('/', authenticateAdmin, requireAdminScreenPermission('shipping_rules'), async (req, res) => {
  const { weightRules, volumeRules, regionRules, freeShipping, storePickup, shippingMethods, melhorEnvio } = req.body;
  
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Update Settings
    await connection.query('DELETE FROM shipping_settings'); // Reset to ensure 1 row
    await connection.query(`
      INSERT INTO shipping_settings 
      (free_shipping_enabled, free_shipping_threshold, pickup_enabled, pickup_cost, pickup_label, melhor_envio_enabled, melhor_envio_token, origin_cep)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      freeShipping.enabled, 
      freeShipping.threshold, 
      storePickup.enabled, 
      storePickup.cost, 
      storePickup.label,
      melhorEnvio ? melhorEnvio.enabled : false,
      melhorEnvio ? melhorEnvio.token : '',
      melhorEnvio ? melhorEnvio.originCep : ''
    ]);

    // 2. Replace Rules
    await connection.query('DELETE FROM shipping_rules');

    const values = [];
    
    weightRules.forEach(r => {
      values.push(['weight', r.maxWeight, r.method, r.price || 0, r.apiService || 'manual']);
    });
    volumeRules.forEach(r => {
      values.push(['volume', r.condition, r.carrier, r.price || 0, r.apiService || 'manual']);
    });
    regionRules.forEach(r => {
      values.push(['region', r.region, r.carrier, r.price || 0, r.apiService || 'manual']);
    });

    if (values.length > 0) {
      await connection.query(`
        INSERT INTO shipping_rules (rule_type, criteria, method_name, price, api_service)
        VALUES ?
      `, [values]);
    }

    // 3. Update Shipping Methods
    if (shippingMethods && Array.isArray(shippingMethods)) {
        await connection.query('DELETE FROM shipping_methods');
        const methodValues = shippingMethods.map(m => [m.name]);
        if (methodValues.length > 0) {
            await connection.query('INSERT INTO shipping_methods (name) VALUES ?', [methodValues]);
        }
    }

    await connection.commit();
    res.json({ success: true, message: 'Regras salvas com sucesso.' });

  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao salvar regras.' });
  } finally {
    connection.release();
  }
});

// CALCULATE ENGINE
router.post('/calculate', async (req, res) => {
  const { cep, items } = req.body;

  if (!cep) {
    return res.status(400).json({ success: false, message: 'CEP é obrigatório' });
  }

  const cleanCep = cep.replace(/\D/g, '');
  if (cleanCep.length !== 8) {
    return res.status(400).json({ success: false, message: 'CEP inválido' });
  }

  // 1. Calculate Weight & Volume
  let totalWeight = 0;
  let totalVolume = 0;
  let subtotal = 0;

  if (items && Array.isArray(items)) {
    items.forEach(item => {
      const quantity = item.quantity || 1;
      
      const variation = item.selectedColor || item.color || null;
      
      const itemWeight = variation && variation.weight !== undefined && variation.weight !== null && variation.weight !== '' ? variation.weight : item.weight;
      const itemWidth = variation && variation.width !== undefined && variation.width !== null && variation.width !== '' ? variation.width : item.width;
      const itemHeight = variation && variation.height !== undefined && variation.height !== null && variation.height !== '' ? variation.height : item.height;
      const itemDepth = variation && variation.depth !== undefined && variation.depth !== null && variation.depth !== '' ? variation.depth : item.depth;
      const itemPrice = variation && variation.price !== undefined && variation.price !== null && variation.price !== '' ? variation.price : item.price;
      
      // Update the item so that external services like Melhor Envio use the variation's properties
      item.weight = itemWeight;
      item.width = itemWidth;
      item.height = itemHeight;
      item.depth = itemDepth;
      item.price = itemPrice;

      const weight = itemWeight ? parseFloat(itemWeight) : 1.0; 
      const width = itemWidth ? parseFloat(itemWidth) : 10;
      const height = itemHeight ? parseFloat(itemHeight) : 10;
      const depth = itemDepth ? parseFloat(itemDepth) : 10;
      const volume = width * height * depth;
      const price = itemPrice ? parseFloat(itemPrice) : 0;

      totalWeight += weight * quantity;
      totalVolume += volume * quantity;
      subtotal += price * quantity;
    });
  }

  try {
    // 2. Fetch Rules & Settings
    const [rules] = await db.query('SELECT * FROM shipping_rules');
    const [settingsRows] = await db.query('SELECT * FROM shipping_settings LIMIT 1');
    const settings = settingsRows[0];

    let options = [];

    // --- MELHOR ENVIO INTEGRATION ---
    let melhorEnvioCalled = false;
    let melhorEnvioOptions = [];

    const callMelhorEnvio = async () => {
       if (melhorEnvioCalled) return melhorEnvioOptions;
       
       console.log('Calling Melhor Envio Service (On Demand)...');
       if (settings && settings.melhor_envio_enabled && settings.melhor_envio_token && settings.origin_cep) {
           try {
               const meOptions = await melhorEnvioService.calculateShipping(
                   settings.melhor_envio_token,
                   settings.origin_cep,
                   cleanCep,
                   items
               );
               if (Array.isArray(meOptions)) {
                   meOptions.forEach(opt => {
                       if (!opt.error && opt.price) {
                           melhorEnvioOptions.push({
                               id: `me_${opt.id}`,
                               name: `${opt.company.name} ${opt.name}`,
                               price: parseFloat(opt.price), 
                               days: parseInt(opt.delivery_time),
                               deadline: parseInt(opt.delivery_time),
                               icon: opt.name.toLowerCase().includes('sedex') ? 'zap' : 'truck',
                               carrier: 'Melhor Envio',
                               company: opt.company?.name || '',
                               service: opt.name || ''
                           });
                       }
                   });
               }
           } catch (e) {
               console.error('Melhor Envio Error:', e.message);
           }
       }
       melhorEnvioCalled = true;
       return melhorEnvioOptions;
    };

    // 3. Apply Weight Rules
    const validWeightRules = rules.filter(r => r.rule_type === 'weight' && parseFloat(r.criteria) >= totalWeight);
    for (const r of validWeightRules) {
        if (r.api_service === 'melhor_envio') {
            const meOpts = await callMelhorEnvio();
            options.push(...meOpts);
        } else {
            options.push({
                id: `weight_${r.id}`,
                name: r.method_name,
                price: parseFloat(r.price),
                days: 5,
                deadline: 5,
                icon: 'box'
            });
        }
    }

    // 4. Apply Region Rules
    const userState = getStateFromCEP(cleanCep);
    const validRegionRules = rules.filter(r => r.rule_type === 'region' && 
      (r.criteria.toUpperCase() === userState || cleanCep.startsWith(r.criteria))
    );
    for (const r of validRegionRules) {
        if (r.api_service === 'melhor_envio') {
            const meOpts = await callMelhorEnvio();
            options.push(...meOpts);
        } else {
            options.push({
                id: `region_${r.id}`,
                name: r.method_name,
                price: parseFloat(r.price),
                days: 7,
                deadline: 7,
                icon: 'map'
            });
        }
    }

    // 5. Apply Volume Rules
    if (totalVolume > 100000) { 
       const validVolumeRules = rules.filter(r => r.rule_type === 'volume');
       for (const r of validVolumeRules) {
           if (r.api_service === 'melhor_envio') {
               const meOpts = await callMelhorEnvio();
               options.push(...meOpts);
           } else {
               options.push({
                   id: `vol_${r.id}`,
                   name: r.method_name,
                   price: parseFloat(r.price),
                   days: 10,
                   deadline: 10,
                   icon: 'truck'
               });
           }
       }
    }

    // 6. Pickup Option
    if (settings && settings.pickup_enabled) {
      options.push({
        id: 'pickup',
        name: settings.pickup_label || 'Retirada em Loja',
        price: parseFloat(settings.pickup_cost),
        days: 0,
        deadline: 0,
        icon: 'store'
      });
    }

    // 7. Free Shipping Logic
    if (settings && settings.free_shipping_enabled && subtotal >= parseFloat(settings.free_shipping_threshold)) {
      // Add a free option or override existing?
      // Usually adds a "Frete Grátis" option
      options.unshift({
        id: 'free_shipping',
        name: 'Frete Grátis',
        price: 0.00,
        days: 5,
        deadline: 5,
        icon: 'gift'
      });
    }

    // Fallback if no rules matched
    if (options.length === 0) {
      // Default fallback so user isn't stuck
      options.push({
        id: 'pac_default',
        name: 'Correios PAC (Padrão)',
        price: 25.00 + (totalWeight * 2),
        days: 8,
        deadline: 8,
        icon: 'box'
      });
    }

    // Remove duplicates by name
    options = options.filter((v,i,a)=>a.findIndex(v2=>(v2.name===v.name))===i);

    if (!process.env.JWT_SECRET) {
      throw new Error('A chave secreta JWT_SECRET nao esta configurada no servidor.');
    }

    // Sign the calculated options to prevent tampering in the frontend
    const optionsToken = jwt.sign(
        { options: options.map(o => ({ id: o.id, name: o.name, price: o.price })) },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    );

    res.json({
      success: true,
      data: {
        cep: cleanCep,
        totalWeight,
        totalVolume,
        userState,
        options,
        token: optionsToken
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro no cálculo de frete.' });
  }
});

module.exports = router;

// --- SHIPPING PACKAGES CRUD ---

const requireShippingPackagesAccess = requireAnyAdminPermission({
    screens: ['shipping_packages', 'shipping_rules'],
    message: 'Você não possui permissão para acessar as embalagens.'
});

// Get all packages
router.get('/packages', authenticateAdmin, requireShippingPackagesAccess, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM shipping_packages ORDER BY id ASC');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching shipping packages:', error);
        res.status(500).json({ error: 'Erro ao buscar embalagens de envio' });
    }
});

// Create new package
router.post('/packages', authenticateAdmin, requireShippingPackagesAccess, async (req, res) => {
    const { name, type, length, width, height, max_weight, package_weight, is_active, image_path } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO shipping_packages (name, type, length, width, height, max_weight, package_weight, is_active, image_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name, type, length, width, height, max_weight, package_weight, is_active !== undefined ? is_active : true, image_path || null]
        );
        const [newPackage] = await db.query('SELECT * FROM shipping_packages WHERE id = ?', [result.insertId]);
        res.status(201).json(newPackage[0]);
    } catch (error) {
        console.error('Error creating shipping package:', error);
        res.status(500).json({ error: 'Erro ao criar embalagem de envio' });
    }
});

// Update package
router.put('/packages/:id', authenticateAdmin, requireShippingPackagesAccess, async (req, res) => {
    const { id } = req.params;
    const { name, type, length, width, height, max_weight, package_weight, is_active, image_path } = req.body;
    try {
        await db.query(
            'UPDATE shipping_packages SET name = ?, type = ?, length = ?, width = ?, height = ?, max_weight = ?, package_weight = ?, is_active = ?, image_path = ? WHERE id = ?',
            [name, type, length, width, height, max_weight, package_weight, is_active, image_path || null, id]
        );
        const [updatedPackage] = await db.query('SELECT * FROM shipping_packages WHERE id = ?', [id]);
        if (updatedPackage.length === 0) {
            return res.status(404).json({ error: 'Embalagem não encontrada' });
        }
        res.json(updatedPackage[0]);
    } catch (error) {
        console.error('Error updating shipping package:', error);
        res.status(500).json({ error: 'Erro ao atualizar embalagem de envio' });
    }
});

// Delete package
router.delete('/packages/:id', authenticateAdmin, requireShippingPackagesAccess, async (req, res) => {
    const { id } = req.params;
    try {
        const [result] = await db.query('DELETE FROM shipping_packages WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Embalagem não encontrada' });
        }
        res.json({ message: 'Embalagem removida com sucesso' });
    } catch (error) {
        console.error('Error deleting shipping package:', error);
        res.status(500).json({ error: 'Erro ao remover embalagem de envio' });
    }
});
