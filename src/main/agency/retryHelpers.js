const pRetry = require('p-retry')
const pTimeout = require('p-timeout')

/**
 * Wrap an async function with automatic retry logic.
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options (retries, minTimeout, etc.)
 * @returns {Function} Wrapped function that retries on failure
 */
function withRetry(fn, options = {}) {
  return async (...args) => {
    return pRetry(() => fn(...args), {
      retries: 3,
      minTimeout: 1000,
      maxTimeout: 30000,
      ...options
    })
  }
}

/**
 * Wrap an async function with a timeout.
 * @param {Function} fn - Async function to call
 * @param {number} ms - Timeout in milliseconds
 * @returns {Function} Wrapped function that rejects if timeout exceeded
 */
function withTimeout(fn, ms) {
  return async (...args) => {
    return pTimeout(fn(...args), {
      milliseconds: ms,
      message: `Operation timed out after ${ms}ms`
    })
  }
}

module.exports = { withRetry, withTimeout }
