import * as fs from 'fs'
import * as path from 'path'
import { app } from 'electron'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const LAST_BACKUP_KEY = 'last-auto-backup-date'

export class BackupService {
  static performBackup(): { success: boolean; path?: string; error?: string } {
    try {
      const dbPath = path.join(app.getPath('userData'), 'arix.db')
      const backupsDir = path.join(app.getPath('userData'), 'backups')

      if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true })
      }

      if (!fs.existsSync(dbPath)) {
        return { success: false, error: 'Database file not found' }
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]
      const backupPath = path.join(backupsDir, `arix-backup-${timestamp}.db`)

      fs.copyFileSync(dbPath, backupPath)

      // Clean up old backups, keeping only the last 5
      this.cleanupOldBackups(backupsDir, 5)

      return { success: true, path: backupPath }
    } catch (err: any) {
      console.error('[BackupService] Backup failed:', err)
      return { success: false, error: err.message || 'Backup failed' }
    }
  }

  static cleanupOldBackups(backupsDir: string, keepCount = 5) {
    try {
      const files = fs
        .readdirSync(backupsDir)
        .filter((f) => f.startsWith('arix-backup-') && f.endsWith('.db'))
        .map((f) => ({
          name: f,
          path: path.join(backupsDir, f),
          stat: fs.statSync(path.join(backupsDir, f))
        }))
        .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs) // newest first

      const filesToDelete = files.slice(keepCount)
      for (const file of filesToDelete) {
        fs.unlinkSync(file.path)
      }
    } catch (err) {
      console.warn('[BackupService] Failed to cleanup old backups:', err)
    }
  }

  static checkAndRunAutoBackup() {
    const today = new Date().toISOString().split('T')[0]
    const lastBackup = store.get(LAST_BACKUP_KEY) as string

    if (lastBackup !== today) {
      console.log(`[BackupService] Running scheduled daily backup for ${today}...`)
      const res = this.performBackup()
      if (res.success) {
        store.set(LAST_BACKUP_KEY, today)
        console.log(`[BackupService] Daily auto-backup completed successfully: ${res.path}`)
      }
    }
  }

  static startScheduler() {
    // Check immediately on startup
    this.checkAndRunAutoBackup()

    // Periodically check every 6 hours
    setInterval(
      () => {
        this.checkAndRunAutoBackup()
      },
      6 * 60 * 60 * 1000
    )
  }
}
