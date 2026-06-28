const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/search/trends
router.get('/trends', async (req, res) => {
  try {
    const [trends] = await db.query(
      'SELECT term FROM search_trends WHERE active = true ORDER BY count DESC, created_at DESC LIMIT 10'
    );
    res.json({ success: true, trends });
  } catch (error) {
    console.error('Error fetching search trends:', error);
    res.status(500).json({ success: false, message: 'Erro ao buscar tendências.' });
  }
});

module.exports = router;
