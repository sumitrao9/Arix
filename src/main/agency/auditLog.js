const winston = require('winston')
const path = require('path')
const { app } = require('electron')

// Lazy-initialize logger after app is ready
let auditLogger = null

function getAuditLogger() {
  if (!auditLogger) {
    auditLogger = winston.createLogger({
      format: winston.format.json(),
      transports: [
        new winston.transports.File({
          filename: path.join(app.getPath('userData'), 'audit.log'),
          maxsize: 10 * 1024 * 1024, // 10 MB
          maxFiles: 5
        })
      ]
    })
  }
  return auditLogger
}

/**
 * Log an audit event.
 * @param {string} action - Action performed (e.g., 'lead_created', 'lead_updated', 'lead_deleted')
 * @param {string} entityId - ID of the entity affected
 * @param {Object} meta - Additional metadata
 */
function auditLog(action, entityId, meta = {}) {
  try {
    getAuditLogger().info({
      timestamp: new Date().toISOString(),
      action,
      entityId,
      ...meta
    })
  } catch (err) {
    console.error('[auditLog] Failed to log audit event:', err)
  }
}

module.exports = { auditLog }
