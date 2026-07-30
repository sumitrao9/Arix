// src/main/urlUtils.js
//
// URL normalization, cleaning, and deduplication utilities.
// Uses normalize-url to standardize URLs for storage and comparison.

const normalizeUrl = require('normalize-url')

/**
 * Normalize a URL for consistent storage and comparison.
 * Removes query params (except for important ones), normalizes protocol, etc.
 * @param {string} url - URL to normalize
 * @param {Object} options - Normalization options
 * @returns {string|null} Normalized URL or null if invalid
 */
function normalizeWebURL(url, options = {}) {
  try {
    if (!url || typeof url !== 'string') return null

    const defaultOptions = {
      protocol: 'https:',
      removeQueryParameters: [
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_content',
        'utm_term',
        'fbclid',
        'gclid'
      ],
      removeTrailingSlash: false,
      ...options
    }

    return normalizeUrl(url.trim(), defaultOptions)
  } catch (err) {
    console.error('[urlUtils] Failed to normalize URL:', err.message)
    return null
  }
}

/**
 * Extract domain from a URL.
 * @param {string} url - URL to parse
 * @returns {string|null} Domain (e.g., 'example.com')
 */
function extractDomain(url) {
  try {
    if (!url) return null
    const normalized = normalizeWebURL(url)
    if (!normalized) return null
    const u = new URL(normalized)
    return u.hostname
  } catch (err) {
    return null
  }
}

/**
 * Deduplicate URLs by normalizing them.
 * @param {Array<string>} urls - Array of URLs to deduplicate
 * @returns {Array<string>} Deduplicated URLs
 */
function deduplicateURLs(urls = []) {
  const seen = new Set()
  const result = []

  urls.forEach((url) => {
    const normalized = normalizeWebURL(url)
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized)
      result.push(normalized)
    }
  })

  return result
}

/**
 * Check if two URLs point to the same resource.
 * @param {string} url1 - First URL
 * @param {string} url2 - Second URL
 * @returns {boolean}
 */
function isSameURL(url1, url2) {
  const norm1 = normalizeWebURL(url1)
  const norm2 = normalizeWebURL(url2)
  return norm1 === norm2
}

module.exports = {
  normalizeWebURL,
  extractDomain,
  deduplicateURLs,
  isSameURL
}
