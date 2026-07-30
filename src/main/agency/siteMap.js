// src/main/siteMap.js
//
// Parse robots.txt and sitemaps to extract scrapeable URLs and respect
// crawling constraints. Uses robots-parser and sitemapper.

const robotsParser = require('robots-parser')
const Sitemapper = require('sitemapper').default

/**
 * Fetch and parse robots.txt for a domain.
 * @param {string} domain - Domain name (e.g., 'example.com')
 * @returns {Promise<Object>} robots object with isAllowed(path, userAgent) method
 */
async function parseRobotsTxt(domain) {
  try {
    const url = `https://${domain}/robots.txt`
    const response = await fetch(url, { timeout: 5000 })
    if (!response.ok) return null
    const content = await response.text()
    return robotsParser(`https://${domain}/`, content)
  } catch (err) {
    console.error(`[siteMap] Failed to parse robots.txt for ${domain}:`, err.message)
    return null
  }
}

/**
 * Check if a URL is allowed to be crawled by robots.txt.
 * @param {string} domain - Domain name
 * @param {string} path - URL path to check (e.g., '/products')
 * @param {string} userAgent - User agent to check (default: '*')
 * @returns {Promise<boolean>}
 */
async function isUrlAllowedByCrawlers(domain, path, userAgent = '*') {
  const robots = await parseRobotsTxt(domain)
  if (!robots) return true // No robots.txt, assume all paths allowed
  return robots.isAllowed(path, userAgent)
}

/**
 * Fetch and parse sitemaps for a domain.
 * @param {string} domain - Domain name (e.g., 'example.com')
 * @returns {Promise<Array>} Array of URLs found in sitemaps
 */
async function parseSitemaps(domain) {
  try {
    const sitemapper = new Sitemapper({
      url: `https://${domain}`,
      timeout: 5000
    })

    const sites = await sitemapper.fetch()
    return sites || []
  } catch (err) {
    console.error(`[siteMap] Failed to parse sitemaps for ${domain}:`, err.message)
    return []
  }
}

/**
 * Get crawl delay from robots.txt.
 * @param {string} domain - Domain name
 * @param {string} userAgent - User agent to check
 * @returns {Promise<number|null>} Delay in milliseconds, or null if not specified
 */
async function getCrawlDelay(domain, userAgent = '*') {
  const robots = await parseRobotsTxt(domain)
  if (!robots) return null
  try {
    const delay = robots.getCrawlDelay(userAgent)
    return delay ? parseInt(delay) * 1000 : null // convert seconds to ms
  } catch (err) {
    return null
  }
}

/**
 * Get request rate from robots.txt.
 * @param {string} domain - Domain name
 * @param {string} userAgent - User agent to check
 * @returns {Promise<number|null>} Requests per second, or null if not specified
 */
async function getRequestRate(domain, userAgent = '*') {
  const robots = await parseRobotsTxt(domain)
  if (!robots) return null
  try {
    const rate = robots.getRequestRate(userAgent)
    return rate || null
  } catch (err) {
    return null
  }
}

module.exports = {
  parseRobotsTxt,
  isUrlAllowedByCrawlers,
  parseSitemaps,
  getCrawlDelay,
  getRequestRate
}
