const { LRUCache } = require('lru-cache')

// Shared cache instance for all modules
const cache = new LRUCache({
  max: 500, // Maximum number of entries
  maxSize: 50 * 1024 * 1024, // 50 MB max size
  ttl: 1000 * 60 * 60, // 1 hour default TTL
  sizeCalculation: (entry) => JSON.stringify(entry).length
})

module.exports = { cache }
