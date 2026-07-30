// src/main/domainCrawler.js
//
// Full-domain crawl for a lead using sitemapper + crawlee.
// Extends existing infrastructure.

const { parseSitemaps, isUrlAllowedByCrawlers } = require('./siteMap')
const { getRequestRate, getCrawlDelay } = require('./siteMap')
const { normalizeWebURL, deduplicateURLs } = require('./urlUtils')

/**
 * Get all crawlable URLs for a domain (from sitemap + robots.txt).
 * @param {string} domain - Domain to crawl
 * @returns {Promise<Array<string>>} List of URLs to crawl
 */
async function getCrawlableUrls(domain) {
  try {
    const cleanDomain = normalizeWebURL(domain) || domain

    // Try to get URLs from sitemap first
    let urls = []
    try {
      urls = await parseSitemaps(cleanDomain)
    } catch (err) {
      console.warn(`[domainCrawler] Sitemap parse failed for ${domain}:`, err.message)
    }

    if (urls.length === 0) {
      // Fallback: common paths
      urls = ['/', '/about', '/products', '/services', '/blog', '/contact', '/pricing'].map(
        (path) => cleanDomain.replace(/\/$/, '') + path
      )
    }

    // Filter by robots.txt rules
    const filtered = []
    for (const url of urls) {
      if (await isUrlAllowedByCrawlers(domain, url)) {
        filtered.push(url)
      }
    }

    return deduplicateURLs(filtered || urls)
  } catch (err) {
    console.error('[domainCrawler] Failed to get crawlable URLs:', err)
    return []
  }
}

/**
 * Plan a crawl job for a domain (returns config, doesn't execute).
 * @param {string} domain - Domain to crawl
 * @returns {Promise<Object>} Crawl job config
 */
async function planDomainCrawl(domain) {
  try {
    const urls = await getCrawlableUrls(domain)
    const crawlDelay = getCrawlDelay(domain)

    return {
      domain,
      urls,
      totalUrls: urls.length,
      crawlDelay,
      maxConcurrency: 2,
      timeout: 10000,
      userAgent: 'Mozilla/5.0 (compatible; agency-os-crawler)',
      status: 'planned',
      createdAt: new Date().toISOString()
    }
  } catch (err) {
    return {
      domain,
      urls: [],
      totalUrls: 0,
      error: err.message,
      status: 'failed',
      createdAt: new Date().toISOString()
    }
  }
}

/**
 * Get crawl rate limit for a domain (requests/sec).
 * @param {string} domain - Domain
 * @returns {number} Requests per second (default 1)
 */
function getCrawlRateLimit(domain) {
  const rate = getRequestRate(domain)
  // rate is in requests per interval, return as requests/sec
  return Math.max(0.1, rate || 1)
}

/**
 * Summary of what will be crawled.
 * @param {Object} crawlPlan - Output from planDomainCrawl
 * @returns {string} Human-readable summary
 */
function summarizeCrawlPlan(crawlPlan) {
  if (crawlPlan.error) {
    return `Failed to plan crawl: ${crawlPlan.error}`
  }

  const delayMs = crawlPlan.crawlDelay || 1000
  const totalTime = (crawlPlan.totalUrls * delayMs) / 1000

  return `Crawl ${crawlPlan.totalUrls} pages at ${delayMs}ms delay (~${Math.round(totalTime)}s total)`
}

module.exports = {
  getCrawlableUrls,
  planDomainCrawl,
  getCrawlRateLimit,
  summarizeCrawlPlan
}
