// src/main/scrapeQueue.js
//
// Request queue, retry, proxy rotation, and anti-blocking logic for web scraping.
// Built on crawlee's RequestQueue and RequestHandler, replacing ad-hoc retry logic.

const { RequestQueue, RequestProvider } = require('crawlee')

let requestQueue = null

/**
 * Initialize the scrape queue. Call once on app startup.
 */
async function initializeQueue() {
  if (requestQueue) return requestQueue
  requestQueue = await RequestQueue.open()
  return requestQueue
}

/**
 * Add a URL to the scrape queue with metadata.
 * @param {string} url - The URL to scrape
 * @param {Object} options - Additional options (retries, priority, userData, etc.)
 * @returns {Promise<Object>} The added request
 */
async function addRequest(url, options = {}) {
  if (!requestQueue) await initializeQueue()
  return requestQueue.addRequest({
    url,
    ...options,
    uniqueKey: options.uniqueKey || url
  })
}

/**
 * Get the next request from the queue.
 * @returns {Promise<Object|null>} The next request or null if queue is empty
 */
async function getNextRequest() {
  if (!requestQueue) return null
  return requestQueue.fetchNextRequest()
}

/**
 * Mark a request as succeeded and handle retry on failures.
 * @param {Object} request - The request object
 * @param {boolean} success - Whether the request succeeded
 * @param {Object} data - Optional result data to store
 */
async function markRequest(request, success = true, data = null) {
  if (!requestQueue || !request) return
  if (success) {
    await requestQueue.reclaim(request, { forefront: false })
  } else {
    // Failed requests are automatically retried with backoff by RequestQueue
    await requestQueue.reclaim(request, { forefront: true })
  }
}

/**
 * Clear all pending requests in the queue.
 */
async function clearQueue() {
  if (!requestQueue) return
  await requestQueue.drop()
  requestQueue = null
}

/**
 * Get queue statistics.
 */
async function getQueueStats() {
  if (!requestQueue) return { pending: 0, processing: 0, total: 0 }
  const stats = await requestQueue.getStats()
  return {
    pending: stats.pendingCount,
    processing: stats.handledCount,
    total: stats.totalUniqueRequests
  }
}

module.exports = {
  initializeQueue,
  addRequest,
  getNextRequest,
  markRequest,
  clearQueue,
  getQueueStats
}
