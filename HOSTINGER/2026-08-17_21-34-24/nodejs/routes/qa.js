const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyUserJwt, verifyUserJwtSync } = require('../jwt');

const sanitizeText = value => {
  if (value === undefined || value === null) return value;
  return String(value).replace(/[&<>"'`]/g, character => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#x27;';
      case '`':
        return '&#x60;';
      default:
        return character;
    }
  });
};

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Acesso negado.' });
  verifyUserJwt(token, (err, user) => {
    if (err) return res.status(403).json({ success: false, message: 'Token inválido.' });
    req.user = user;
    next();
  });
};

const moderateContent = text => {
  if (!text) return { isClean: true };
  const urlPattern = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9-]+\.(com|net|org|io|me|br|site|online))/gi;
  if (urlPattern.test(text)) return { isClean: false, reason: 'Links não são permitidos.' };
  const phonePattern = /(\(?\d{2}\)?\s?\d{4,5}-?\d{4})|(\d{10,11})/g;
  if (phonePattern.test(text)) return { isClean: false, reason: 'Números de telefone não são permitidos.' };
  const badWords = ['palavrao1', 'palavrao2', 'ofensa1'];
  const lowerText = text.toLowerCase();
  for (const word of badWords) {
    if (lowerText.includes(word)) return { isClean: false, reason: 'O texto contém palavras ofensivas.' };
  }
  return { isClean: true };
};

const maskAuthorName = (firstName, lastName) => {
  const first = (firstName || '').trim();
  const last = (lastName || '').trim();
  if (!first && !last) return 'Cliente';
  if (!last) return first;
  return `${first} ${last.charAt(0).toUpperCase()}.`;
};

const getAccessibleAnswer = async (connection, answerId, userId) => {
  const [answers] = await connection.query(
    `SELECT
       a.id,
       q.id AS question_id
     FROM product_answers a
     JOIN product_questions q ON q.id = a.question_id
     WHERE a.id = ?
       AND (
         q.status = 'PUBLISHED'
         OR (q.user_id = ? AND q.status != 'REJECTED')
       )
     LIMIT 1`,
    [answerId, userId]
  );

  return answers[0] || null;
};

router.get('/product/:id', async (req, res) => {
  const productId = req.params.id;
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  let userId = null;

  if (token) {
    try {
      const decoded = verifyUserJwtSync(token);
      userId = decoded.id;
    } catch (e) {
      // Ignora erro de token, apenas busca sem o voto do usuário
    }
  }

  try {
    const [rows] = await db.query(
      `SELECT 
         q.id,
         q.product_id,
         q.user_id,
         q.question,
         q.status,
         q.created_at,
         u.first_name,
         u.last_name,
         a.id AS answer_id,
         a.answer,
         a.created_at AS answer_created_at,
         a.helpful_up_count,
         a.helpful_down_count,
         au.name AS admin_name,
         (SELECT vote FROM answer_feedbacks WHERE answer_id = a.id AND user_id = ?) AS user_vote
       FROM product_questions q
       JOIN products p ON q.product_id = p.id
       LEFT JOIN users u ON q.user_id = u.id
       LEFT JOIN product_answers a ON a.question_id = q.id
       LEFT JOIN admin_users au ON a.answered_by = au.id
       WHERE q.product_id = ? 
         AND (
           q.status = 'PUBLISHED' 
           OR (q.user_id = ? AND q.status != 'REJECTED')
         )
       ORDER BY (a.helpful_up_count - a.helpful_down_count) DESC, q.created_at DESC`,
      [userId, productId, userId]
    );
    const safeQuestions = rows.map(({ user_id, first_name, last_name, ...question }) => ({
      ...question,
      author_name: maskAuthorName(first_name, last_name)
    }));
    res.json({ success: true, questions: safeQuestions });
  } catch (error) {
    console.error('Erro ao buscar perguntas:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar perguntas.' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { product_id, question } = req.body;
  const userId = req.user.id;
  if (!product_id || !question || question.trim().length < 10) {
    return res.status(400).json({ success: false, message: 'Pergunta muito curta ou dados inválidos.' });
  }
  const modResult = moderateContent(question);
  if (!modResult.isClean) {
    return res.status(400).json({ success: false, message: modResult.reason });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [products] = await connection.query('SELECT id FROM products WHERE id = ?', [product_id]);
    if (products.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Produto não encontrado.' });
    }
    const [result] = await connection.query(
      'INSERT INTO product_questions (product_id, user_id, question) VALUES (?, ?, ?)',
      [product_id, userId, sanitizeText(question.trim())]
    );
    const questionId = result.insertId;
    await connection.query(
      `INSERT INTO qa_logs (entity, entity_id, actor_type, actor_id, action) 
       VALUES ('QUESTION', ?, 'USER', ?, 'CREATE')`,
      [questionId, userId]
    );
    await connection.commit();
    res.status(201).json({
      success: true,
      message: 'Pergunta enviada.'
    });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao enviar pergunta:', error);
    res.status(500).json({ success: false, message: 'Erro ao enviar pergunta.' });
  } finally {
    connection.release();
  }
});

// Feedback (Joinha) nas respostas
router.post('/answers/:id/feedback', authenticateToken, async (req, res) => {
  const answerId = Number(req.params.id);
  const { vote } = req.body; // 'UP' ou 'DOWN'
  const userId = req.user.id;

  if (!Number.isInteger(answerId) || answerId <= 0) {
    return res.status(400).json({ success: false, message: 'Resposta inválida.' });
  }

  if (!['UP', 'DOWN'].includes(vote)) {
    return res.status(400).json({ success: false, message: 'Voto inválido.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Verificar se a resposta existe
    const answer = await getAccessibleAnswer(connection, answerId, userId);
    if (!answer) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Resposta não encontrada ou indisponível.' });
    }

    // 2. Criar ou atualizar o feedback
    // Usamos INSERT ... ON DUPLICATE KEY UPDATE para garantir que o usuário só vote uma vez
    await connection.query(
      `INSERT INTO answer_feedbacks (answer_id, user_id, vote) 
       VALUES (?, ?, ?) 
       ON DUPLICATE KEY UPDATE vote = VALUES(vote)`,
      [answerId, userId, vote]
    );

    // 3. Recalcular contadores para esta resposta
    const [[{ up_count }]] = await connection.query(
      'SELECT COUNT(*) as up_count FROM answer_feedbacks WHERE answer_id = ? AND vote = "UP"',
      [answerId]
    );
    const [[{ down_count }]] = await connection.query(
      'SELECT COUNT(*) as down_count FROM answer_feedbacks WHERE answer_id = ? AND vote = "DOWN"',
      [answerId]
    );

    await connection.query(
      'UPDATE product_answers SET helpful_up_count = ?, helpful_down_count = ? WHERE id = ?',
      [up_count, down_count, answerId]
    );

    // 4. Log do feedback
    await connection.query(
      `INSERT INTO qa_logs (entity, entity_id, actor_type, actor_id, action) 
       VALUES ('ANSWER', ?, 'USER', ?, ?)`,
      [answerId, userId, vote === 'UP' ? 'FEEDBACK_UP' : 'FEEDBACK_DOWN']
    );

    await connection.commit();

    res.json({ 
      success: true, 
      up: up_count, 
      down: down_count, 
      user_vote: vote 
    });

  } catch (error) {
    await connection.rollback();
    console.error('Erro ao registrar feedback:', error);
    res.status(500).json({ success: false, message: 'Erro ao processar seu feedback.' });
  } finally {
    connection.release();
  }
});

// Remover feedback
router.delete('/answers/:id/feedback', authenticateToken, async (req, res) => {
  const answerId = Number(req.params.id);
  const userId = req.user.id;

  if (!Number.isInteger(answerId) || answerId <= 0) {
    return res.status(400).json({ success: false, message: 'Resposta inválida.' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const answer = await getAccessibleAnswer(connection, answerId, userId);
    if (!answer) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Resposta não encontrada ou indisponível.' });
    }

    // 1. Remover o feedback
    await connection.query(
      'DELETE FROM answer_feedbacks WHERE answer_id = ? AND user_id = ?',
      [answerId, userId]
    );

    // 2. Recalcular contadores sempre (para garantir consistência)
    const [[{ up_count }]] = await connection.query(
      'SELECT COUNT(*) as up_count FROM answer_feedbacks WHERE answer_id = ? AND vote = "UP"',
      [answerId]
    );
    const [[{ down_count }]] = await connection.query(
      'SELECT COUNT(*) as down_count FROM answer_feedbacks WHERE answer_id = ? AND vote = "DOWN"',
      [answerId]
    );

    await connection.query(
      'UPDATE product_answers SET helpful_up_count = ?, helpful_down_count = ? WHERE id = ?',
      [up_count, down_count, answerId]
    );

    // 3. Log
    await connection.query(
      `INSERT INTO qa_logs (entity, entity_id, actor_type, actor_id, action) 
       VALUES ('ANSWER', ?, 'USER', ?, 'FEEDBACK_REMOVE')`,
      [answerId, userId]
    );

    await connection.commit();
    res.json({ success: true, up: up_count, down: down_count, user_vote: null });

  } catch (error) {
    await connection.rollback();
    console.error('Erro ao remover feedback:', error);
    res.status(500).json({ success: false, message: 'Erro ao remover seu feedback.' });
  } finally {
    connection.release();
  }
});

module.exports = router;
