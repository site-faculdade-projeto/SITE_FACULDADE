const express = require('express');
const router = express.Router();
const db = require('../database');
const { verifyAdminJwtSync, verifyUserJwtSync } = require('../jwt');

const EVENT_NAME_REGEX = /^[a-z0-9_]{2,80}$/i;

const parseActorFromRequest = (req) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { actorType: 'guest', actorId: null };
  }

  try {
    const decodedUser = verifyUserJwtSync(token);
    return { actorType: 'user', actorId: decodedUser?.id || decodedUser?.userId || null };
  } catch (_) {
    // Ignore and try admin token.
  }

  try {
    const decodedAdmin = verifyAdminJwtSync(token);
    return { actorType: 'admin', actorId: decodedAdmin?.adminId || decodedAdmin?.id || null };
  } catch (_) {
    return { actorType: 'guest', actorId: null };
  }
};

const normalizeEvent = (rawEvent, fallback = {}) => {
  const eventName = String(rawEvent?.event_name || rawEvent?.eventName || '').trim();
  const page = String(rawEvent?.page || fallback.page || '').trim().slice(0, 255);
  const sessionId = String(rawEvent?.session_id || rawEvent?.sessionId || fallback.sessionId || '').trim().slice(0, 120);
  const metadata = (rawEvent?.metadata && typeof rawEvent.metadata === 'object') ? rawEvent.metadata : {};
  return { eventName, page, sessionId, metadata };
};

router.post('/events', async (req, res) => {
  try {
    const inputEvents = Array.isArray(req.body?.events)
      ? req.body.events
      : [req.body];
    const fallback = {
      page: req.body?.page || '',
      sessionId: req.headers['x-session-id'] || ''
    };
    const events = inputEvents
      .map((item) => normalizeEvent(item, fallback))
      .filter((item) => item.eventName && EVENT_NAME_REGEX.test(item.eventName));

    if (events.length === 0) {
      return res.status(400).json({ success: false, message: 'Nenhum evento válido foi enviado.' });
    }

    const actor = parseActorFromRequest(req);
    for (const eventItem of events) {
      await db.query(
        `INSERT INTO analytics_events (event_name, actor_type, actor_id, session_id, page, metadata)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          eventItem.eventName,
          actor.actorType,
          actor.actorId ? String(actor.actorId) : null,
          eventItem.sessionId || null,
          eventItem.page || null,
          JSON.stringify(eventItem.metadata || {})
        ]
      );
    }

    return res.status(202).json({ success: true, accepted: events.length });
  } catch (error) {
    console.error('Erro ao registrar analytics event:', error);
    return res.status(500).json({ success: false, message: 'Erro ao registrar evento de analytics.' });
  }
});

module.exports = router;
