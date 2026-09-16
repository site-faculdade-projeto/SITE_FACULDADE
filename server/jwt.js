﻿﻿﻿﻿﻿﻿const jwt = require('jsonwebtoken');
const jwtIssuer = process.env.JWT_ISSUER || 'Artesão Conectado-api';
const JWT_AUDIENCE_USER = 'Artesão Conectado:user';
const JWT_AUDIENCE_ADMIN = 'Artesão Conectado:admin';

const parseKeyMap = () => {
  const raw = process.env.JWT_KEYS || '';
  const entries = raw.split(',').map(value => value.trim()).filter(Boolean);
  const map = new Map();
  for (const entry of entries) {
    const index = entry.indexOf(':');
    if (index <= 0) continue;
    const kid = entry.slice(0, index).trim();
    const secret = entry.slice(index + 1).trim();
    if (kid && secret) {
      map.set(kid, secret);
    }
  }
  return map;
};

const getActiveKey = () => {
  const map = parseKeyMap();
  const activeKid = (process.env.JWT_ACTIVE_KID || '').trim();
  if (activeKid && map.has(activeKid)) {
    return { kid: activeKid, secret: map.get(activeKid) };
  }
  if (map.size === 1) {
    const [kid, secret] = map.entries().next().value;
    return { kid, secret };
  }
  return null;
};

const resolveVerifySecret = token => {
  const decoded = jwt.decode(token, { complete: true });
  const kid = decoded?.header?.kid;
  const map = parseKeyMap();
  if (kid && map.has(kid)) {
    return { secret: map.get(kid), kid };
  }
  if (process.env.JWT_SECRET) {
    return { secret: process.env.JWT_SECRET, kid: null };
  }
  if (map.size === 1) {
    const [fallbackKid, secret] = map.entries().next().value;
    return { secret, kid: fallbackKid };
  }
  return null;
};

const signJwt = (payload, options = {}) => {
  const normalizedOptions = { issuer: jwtIssuer, ...options };
  const active = getActiveKey();
  if (active) {
    return jwt.sign(payload, active.secret, { ...normalizedOptions, keyid: active.kid });
  }
  if (process.env.JWT_SECRET) {
    return jwt.sign(payload, process.env.JWT_SECRET, normalizedOptions);
  }
  throw new Error('JWT secret not configured');
};

const verifyJwt = (token, cb, options = {}) => {
  const resolved = resolveVerifySecret(token);
  if (!resolved) return cb(new Error('JWT secret not configured'));
  return jwt.verify(token, resolved.secret, { issuer: jwtIssuer, ...options }, cb);
};

const verifyJwtSync = (token, options = {}) => {
  const resolved = resolveVerifySecret(token);
  if (!resolved) throw new Error('JWT secret not configured');
  return jwt.verify(token, resolved.secret, { issuer: jwtIssuer, ...options });
};

const signUserJwt = (payload, options = {}) =>
  signJwt(payload, { ...options, audience: JWT_AUDIENCE_USER });

const signAdminJwt = (payload, options = {}) =>
  signJwt(payload, { ...options, audience: JWT_AUDIENCE_ADMIN });

const verifyUserJwt = (token, cb, options = {}) =>
  verifyJwt(token, cb, { ...options, audience: JWT_AUDIENCE_USER });

const verifyAdminJwt = (token, cb, options = {}) =>
  verifyJwt(token, cb, { ...options, audience: JWT_AUDIENCE_ADMIN });

const verifyUserJwtSync = (token, options = {}) =>
  verifyJwtSync(token, { ...options, audience: JWT_AUDIENCE_USER });

const verifyAdminJwtSync = (token, options = {}) =>
  verifyJwtSync(token, { ...options, audience: JWT_AUDIENCE_ADMIN });

module.exports = {
  signJwt,
  verifyJwt,
  verifyJwtSync,
  signUserJwt,
  signAdminJwt,
  verifyUserJwt,
  verifyAdminJwt,
  verifyUserJwtSync,
  verifyAdminJwtSync,
  JWT_AUDIENCE_USER,
  JWT_AUDIENCE_ADMIN
};
