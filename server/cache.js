const NodeCache = require('node-cache');
// Cache com TTL padrão de 15 minutos (900 segundos)
const myCache = new NodeCache({ stdTTL: 900, checkperiod: 120 });

module.exports = myCache;