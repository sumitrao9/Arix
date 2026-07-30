// src/main/rateLimiter.js
//
// Rate limiting for various operations (email sending, API calls, etc.)
// using p-throttle. Prevents exceeding service limits and IP bans.

const pThrottle = require('p-throttle').default

const throttlers = new Map()

/**
 * Create or get a throttler for a specific operation.
 * @param {string} name - Unique throttler name
 * @param {number} limit - Number of operations allowed per interval
 * @param {number} intervalMs - Time interval in milliseconds
 * @returns {Function} Throttled function wrapper
 */
function createThrottler(name, limit = 5, intervalMs = 1000) {
  if (throttlers.has(name)) {
    return throttlers.get(name)
  }

  const throttle = pThrottle({ limit, interval: intervalMs })
  throttlers.set(name, throttle)
  return throttle
}

/**
 * Wrap an async function with rate limiting.
 * @param {Function} fn - Async function to throttle
 * @param {string} throttlerName - Name of the throttler to use
 * @param {number} limit - Requests per interval (default: 5)
 * @param {number} intervalMs - Interval in ms (default: 1000)
 * @returns {Function} Throttled version of fn
 */
function throttle(fn, throttlerName, limit = 5, intervalMs = 1000) {
  const throttler = createThrottler(throttlerName, limit, intervalMs)
  return throttler(fn)
}

/**
 * Email send throttler: respects rate limits of email services.
 * Typical limits: Gmail ~10/min, Outlook ~60/min (but be conservative).
 * Default: 2 emails per second.
 */
const emailThrottler = createThrottler('email-send', 2, 1000)

/**
 * API request throttler for general HTTP calls.
 * Default: 5 requests per second.
 */
const apiThrottler = createThrottler('api-request', 5, 1000)

/**
 * Scraper throttler to avoid overwhelming target servers.
 * Default: 1 request per 2 seconds (respectful).
 */
const scraperThrottler = createThrottler('scraper', 1, 2000)

/**
 * Send an email with rate limiting applied.
 * @param {Function} sendFn - The actual send function
 * @param {Object} params - Email parameters
 * @returns {Promise}
 */
async function sendEmailThrottled(sendFn, params) {
  return emailThrottler(() => sendFn(params))()
}

/**
 * Make an API request with rate limiting applied.
 * @param {Function} apiFn - The API call function
 * @param {Object} params - Request parameters
 * @returns {Promise}
 */
async function makeApiRequestThrottled(apiFn, params) {
  return apiThrottler(() => apiFn(params))()
}

/**
 * Make a scrape request with rate limiting applied.
 * @param {Function} scrapeFn - The scrape function
 * @param {Object} params - Scrape parameters
 * @returns {Promise}
 */
async function scrapeThrottled(scrapeFn, params) {
  return scraperThrottler(() => scrapeFn(params))()
}

/**
 * Clear all throttlers (useful for testing).
 */
function clearThrottlers() {
  throttlers.clear()
}

module.exports = {
  createThrottler,
  throttle,
  emailThrottler,
  apiThrottler,
  scraperThrottler,
  sendEmailThrottled,
  makeApiRequestThrottled,
  scrapeThrottled,
  clearThrottlers
}
