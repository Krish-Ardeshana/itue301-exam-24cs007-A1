const NodeCache = require('node-cache');

// Cache with 60-second default TTL (Time To Live)
const hubCache = new NodeCache({ stdTTL: 60 });

module.exports = hubCache;
