// src/main/autoBackup.js
//
// Scheduled auto-backup using node-cron and built-in fs.

const fs = require('fs')
const path = require('path')
const cron = require('node-cron')
const log = require('electron-log')
const { exportLeadsAsCsv } = require('./csvExport')
const { auditLog } = require('./auditLog')

let backupTask = null

/**
 * Create a backup of the database.
 * @param {Object} db - Database instance
 * @param {string} backupDir - Directory to store backups
 * @returns {Object} Backup result
 */
function createBackup(db, backupDir) {
  try {
    // Ensure backup directory exists
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true })
    }

    // Create timestamped backup file
    const timestamp =
      new Date().toISOString().replace(/[:.]/g, '-').split('T')[0] + '-' + Date.now()
    const backupPath = path.join(backupDir, `backup-${timestamp}.json`)

    // Export all leads
    const leads = db.getAllLeads?.() || []
    const backup = {
      timestamp: new Date().toISOString(),
      version: '1.0',
      leads,
      count: leads.length
    }

    fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2))

    // Also export as CSV with same timestamp
    const csvPath = backupPath.replace(/\.json$/, '.csv')
    const csvData = exportLeadsAsCsv(leads)
    if (csvData) {
      fs.writeFileSync(csvPath, csvData)
      log.info(`[autoBackup] Created CSV export: ${csvPath}`)
    }

    log.info(`[autoBackup] Created backup: ${backupPath} (${leads.length} leads)`)

    auditLog('backup_created', 'system', { count: leads.length, path: backupPath })

    return {
      ok: true,
      path: backupPath,
      count: leads.length,
      size: fs.statSync(backupPath).size
    }
  } catch (err) {
    log.error('[autoBackup] Backup failed:', err)
    return {
      ok: false,
      error: err.message
    }
  }
}

/**
 * Clean up old backups, keeping only the last N.
 * @param {string} backupDir - Directory containing backups
 * @param {number} keepCount - Number of backups to keep
 */
function cleanupOldBackups(backupDir, keepCount = 10) {
  try {
    if (!fs.existsSync(backupDir)) return { ok: true, deletedCount: 0 }

    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('backup-'))
      .sort()
      .reverse()

    const filesToDelete = files.slice(keepCount)
    let deletedCount = 0

    for (const file of filesToDelete) {
      const filePath = path.join(backupDir, file)
      try {
        fs.unlinkSync(filePath)
        deletedCount++
        log.info(`[autoBackup] Deleted old backup: ${file}`)
      } catch (err) {
        log.warn(`[autoBackup] Failed to delete ${file}:`, err.message)
      }
    }

    return { ok: true, deletedCount }
  } catch (err) {
    log.error('[autoBackup] Cleanup failed:', err)
    return { ok: false, error: err.message }
  }
}

/**
 * Start scheduled auto-backup.
 * @param {Object} db - Database instance
 * @param {string} backupDir - Directory for backups
 * @param {string} cronExpression - Cron schedule (default: daily at 2 AM)
 * @returns {Object} Backup task
 */
function startAutoBackup(db, backupDir, cronExpression = '0 2 * * *') {
  if (backupTask) {
    log.warn('[autoBackup] Backup task already running')
    return { ok: false, error: 'Backup task already running' }
  }

  try {
    backupTask = cron.schedule(cronExpression, () => {
      const result = createBackup(db, backupDir)
      if (result.ok) {
        cleanupOldBackups(backupDir, 10)
      }
    })

    log.info(`[autoBackup] Started auto-backup (schedule: ${cronExpression})`)
    return { ok: true, task: backupTask }
  } catch (err) {
    log.error('[autoBackup] Failed to start backup task:', err)
    return { ok: false, error: err.message }
  }
}

/**
 * Stop scheduled auto-backup.
 */
function stopAutoBackup() {
  if (backupTask) {
    backupTask.stop()
    backupTask.destroy()
    backupTask = null
    log.info('[autoBackup] Backup task stopped')
    return { ok: true }
  }
  return { ok: false, error: 'No backup task running' }
}

/**
 * Restore from a backup file.
 * @param {string} backupPath - Path to backup file
 * @param {Object} db - Database instance
 * @returns {Object} Restore result
 */
function restoreFromBackup(backupPath, db) {
  try {
    if (!fs.existsSync(backupPath)) {
      return { ok: false, error: 'Backup file not found' }
    }

    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf-8'))

    if (!backupData.leads || !Array.isArray(backupData.leads)) {
      return { ok: false, error: 'Invalid backup format' }
    }

    // Clear existing data and restore
    if (db.clearAll?.()) {
      for (const lead of backupData.leads) {
        db.addLead?.(lead)
      }

      log.info(`[autoBackup] Restored ${backupData.leads.length} leads from backup`)
      auditLog('backup_restored', 'system', { count: backupData.leads.length, path: backupPath })
      return { ok: true, restored: backupData.leads.length }
    }

    return { ok: false, error: 'Failed to clear database' }
  } catch (err) {
    log.error('[autoBackup] Restore failed:', err)
    return { ok: false, error: err.message }
  }
}

/**
 * List available backups.
 * @param {string} backupDir - Directory containing backups
 * @returns {Array<Object>} List of backup files
 */
function listBackups(backupDir) {
  try {
    if (!fs.existsSync(backupDir)) return []

    return fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('backup-'))
      .map((f) => {
        const filePath = path.join(backupDir, f)
        const stat = fs.statSync(filePath)
        return {
          filename: f,
          path: filePath,
          size: stat.size,
          createdAt: stat.mtime.toISOString()
        }
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  } catch (err) {
    log.error('[autoBackup] List failed:', err)
    return []
  }
}

module.exports = {
  createBackup,
  cleanupOldBackups,
  startAutoBackup,
  stopAutoBackup,
  restoreFromBackup,
  listBackups
}
