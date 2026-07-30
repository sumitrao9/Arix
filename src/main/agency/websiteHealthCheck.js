// src/main/websiteHealthCheck.js
//
// Website uptime/health check per lead using built-in Node fetch.
// Pings website, checks HTTP status code, and records response time.

const { cache } = require('./cache')
const { withRetry } = require('./retryHelpers')
const log = require('electron-log')

const CACHE_TTL = 3600000 // 1 hour cache (redundant with LRUCache TTL, kept for compatibility)

// Wrap fetch with retry logic (3 retries by default)
const fetchWithRetry = withRetry((url, opts) => fetch(url, opts))

/**
 * Check website health for a single URL.
 * @param {string} url - Website URL to check
 * @returns {Promise<Object>} { ok: boolean, status: number, responseTime: number, lastChecked: string, error?: string }
 */
async function checkWebsiteHealth(url) {
  if (!url || typeof url !== 'string') {
    return { ok: false, status: 0, responseTime: 0, error: 'Invalid URL' }
  }

  // Check cache first
  const cached = cache.get(`health:${url}`)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.result
  }

  try {
    const httpsUrl = url.startsWith('http') ? url : `https://${url}`
    const perfStart = performance.now()

    const response = await fetchWithRetry(httpsUrl, {
      method: 'HEAD',
      timeout: 10000,
      redirect: 'follow'
    })

    const perfDelta = performance.now() - perfStart
    log.info(`[websiteHealthCheck] HEAD request to ${httpsUrl} took ${perfDelta.toFixed(2)}ms`)
    const responseTime = Math.round(perfDelta)
    const result = {
      ok: response.ok,
      status: response.status,
      responseTime,
      lastChecked: new Date().toISOString()
    }

    // Cache successful results
    cache.set(`health:${url}`, { result, timestamp: Date.now() })
    return result
  } catch (err) {
    // Try fallback with GET if HEAD fails
    try {
      const httpsUrl = url.startsWith('http') ? url : `https://${url}`
      const startTime = Date.now()

      const response = await fetch(httpsUrl, {
        method: 'GET',
        timeout: 10000,
        redirect: 'follow'
      })

      const responseTime = Date.now() - startTime
      const result = {
        ok: response.ok,
        status: response.status,
        responseTime,
        lastChecked: new Date().toISOString()
      }

      cache.set(`health:${url}`, { result, timestamp: Date.now() })
      return result
    } catch (fallbackErr) {
      const result = {
        ok: false,
        status: 0,
        responseTime: 0,
        error: fallbackErr.message || 'Network error',
        lastChecked: new Date().toISOString()
      }

      // Cache errors for shorter duration (5 minutes)
      cache.set(`health:${url}`, { result, timestamp: Date.now() - (CACHE_TTL - 300000) })
      return result
    }
  }
}

/**
 * Check health for multiple URLs (from multiple leads).
 * @param {Array<Object>} leads - Array of { id, website }
 * @returns {Promise<Object>} Map of leadId => health result
 */
async function checkMultipleLeadsHealth(leads = []) {
  const results = {}

  for (const lead of leads) {
    if (lead.website) {
      results[lead.id] = await checkWebsiteHealth(lead.website)
    }
  }

  return results
}

/**
 * Clear health cache (e.g., for testing).
 */
function clearHealthCache() {
  healthCache.clear()
}

module.exports = {
  checkWebsiteHealth,
  checkMultipleLeadsHealth,
  clearHealthCache
}
