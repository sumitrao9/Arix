// src/main/siteInspector.js
//
// Deterministic, AI-free site tech/CMS/analytics detection via simple-wappalyzer.
// Analyzes HTML content sent from the renderer and returns detected technologies.
// Results are cached per domain to avoid re-analyzing the same site multiple times
// in quick succession.

const wappalyzer = require('simple-wappalyzer')

const detectionCache = new Map()

async function analyzeHTML(html, headers = {}, domain = null) {
  try {
    if (domain && detectionCache.has(domain)) {
      return detectionCache.get(domain)
    }

    const url = domain ? `https://${domain}` : 'about:blank'

    const result = await wappalyzer({ url, html, headers: headers || {} })

    const technologies = (result || []).map((app) => ({
      name: app.name,
      category: app.categories?.[0]?.name || 'Unknown',
      version: app.version,
      icon: app.icon,
      website: app.website
    }))

    if (domain) {
      detectionCache.set(domain, technologies)
      if (detectionCache.size > 100) {
        const firstKey = detectionCache.keys().next().value
        detectionCache.delete(firstKey)
      }
    }

    return technologies
  } catch (error) {
    console.error('[siteInspector] Analysis failed:', error.message)
    return []
  }
}

function clearCache() {
  detectionCache.clear()
}

module.exports = { analyzeHTML, clearCache }
