const Papa = require('papaparse')

/**
 * Export leads as CSV string.
 * @param {Array<Object>} leads - Array of lead objects
 * @returns {string} CSV string
 */
function exportLeadsAsCsv(leads) {
  if (!Array.isArray(leads) || leads.length === 0) {
    return ''
  }

  return Papa.unparse(leads)
}

module.exports = { exportLeadsAsCsv }
