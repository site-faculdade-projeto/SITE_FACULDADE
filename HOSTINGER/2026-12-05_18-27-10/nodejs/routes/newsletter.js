const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwt } = require('../jwt');
const { requireAdminScreenPermission } = require('../middleware/adminAccess');
const { sendCampaignEmail } = require('../emailService');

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

// Listar assinantes
router.get('/subscribers', authenticateAdmin, requireAdminScreenPermission('newsletter'), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, first_name, last_name, email, created_at FROM users WHERE newsletter_optin = 1 ORDER BY created_at DESC'
    );
    res.json({ success: true, subscribers: rows });
  } catch (error) {
    console.error('Erro ao listar assinantes:', error);
    res.status(500).json({ success: false, message: 'Erro ao listar assinantes' });
  }
});

// Listar campanhas (enviadas e rascunhos)
router.get('/campaigns', authenticateAdmin, requireAdminScreenPermission('newsletter'), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM newsletter_campaigns ORDER BY created_at DESC'
    );
    res.json({ success: true, campaigns: rows });
  } catch (error) {
    console.error('Erro ao listar campanhas:', error);
    res.status(500).json({ success: false, message: 'Erro ao listar campanhas' });
  }
});

// Salvar rascunho (Criar ou Atualizar)
router.post('/save', authenticateAdmin, requireAdminScreenPermission('newsletter'), async (req, res) => {
  const { id, subject, content } = req.body;

  if (!subject || !content) {
    return res.status(400).json({ success: false, message: 'Assunto e conteúdo são obrigatórios para salvar.' });
  }

  try {
    if (id) {
      // Atualizar rascunho existente
      await db.query(
        'UPDATE newsletter_campaigns SET subject = ?, content = ? WHERE id = ? AND status = ?',
        [subject, content, id, 'draft']
      );
      res.json({ success: true, message: 'Rascunho atualizado com sucesso!' });
    } else {
      // Criar novo rascunho
      await db.query(
        'INSERT INTO newsletter_campaigns (subject, content, status, sent_at, total_recipients, success_count, failed_count) VALUES (?, ?, ?, NULL, 0, 0, 0)',
        [subject, content, 'draft']
      );
      res.json({ success: true, message: 'Rascunho salvo com sucesso!' });
    }
  } catch (error) {
    console.error('Erro ao salvar rascunho:', error);
    res.status(500).json({ success: false, message: 'Erro ao salvar rascunho.' });
  }
});

// Enviar campanha
router.post('/send', authenticateAdmin, requireAdminScreenPermission('newsletter'), async (req, res) => {
  const { id, subject, content, recipientIds } = req.body;

  if (!subject || !content) {
    return res.status(400).json({ success: false, message: 'Assunto e conteúdo são obrigatórios' });
  }

  try {
    const hasRecipients = Array.isArray(recipientIds) && recipientIds.length > 0;
    const recipientFilter = hasRecipients ? recipientIds : [null];

    const [subscribers] = await db.query(
      'SELECT email, first_name FROM users WHERE newsletter_optin = 1 AND (? = 0 OR id IN (?))',
      [hasRecipients ? 1 : 0, recipientFilter]
    );

    if (subscribers.length === 0) {
      return res.status(400).json({ success: false, message: 'Nenhum assinante selecionado para envio.' });
    }

    let successCount = 0;
    let failCount = 0;
    
    for (const subscriber of subscribers) {
      try {
        const firstName = subscriber.first_name || 'Cliente';
        const personalizedContent = content.replace('{{nome}}', firstName);
        
        await sendCampaignEmail(subscriber.email, subject, personalizedContent);
        successCount++;
      } catch (err) {
        console.error('Erro ao enviar para assinante:', err);
        failCount++;
      }
    }

    if (id) {
      // Atualizar rascunho existente para enviado
      await db.query(
        'UPDATE newsletter_campaigns SET subject = ?, content = ?, status = ?, sent_at = NOW(), total_recipients = ?, success_count = ?, failed_count = ? WHERE id = ?',
        [subject, content, 'sent', subscribers.length, successCount, failCount, id]
      );
    } else {
      // Salvar nova campanha enviada
      await db.query(
        'INSERT INTO newsletter_campaigns (subject, content, status, sent_at, total_recipients, success_count, failed_count) VALUES (?, ?, ?, NOW(), ?, ?, ?)',
        [subject, content, 'sent', subscribers.length, successCount, failCount]
      );
    }

    res.json({ 
      success: true,
      message: 'Campanha processada', 
      stats: { 
        total: subscribers.length, 
        success: successCount, 
        failed: failCount 
      } 
    });

  } catch (error) {
    console.error('Erro ao enviar campanha:', error);
    res.status(500).json({ success: false, message: 'Erro ao processar campanha' });
  }
});

module.exports = router;
