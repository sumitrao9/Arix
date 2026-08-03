import { app, BrowserWindow, ipcMain } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import Store from 'electron-store'
import log from 'electron-log'
import { randomUUID } from 'crypto'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const AUTO_SAVE_KEY = 'autosave-interval-ms'
const SESSION_STATE_KEY = 'session-state'
const CRASH_RECOVERY_KEY = 'crash-recovery'
const SAFE_MODE_KEY = 'safe-mode'
const SESSION_BACKUP_DIR = 'session-backups'
const MAX_BACKUP_FILES = 10

interface SessionState {
  windows: Array<{ width: number; height: number; x: number; y: number; maximized: boolean }>
  tabs: Array<{ url: string; title: string }>
  activeTabId: string | null
  workspaceId: string | null
  theme: 'light' | 'dark' | 'system'
  sidebarVisible: boolean
  lastActiveAt: number
}

interface CrashRecoveryData {
  crashed: boolean
  lastCrashTime: string | null
  lastSessionState: SessionState | null
  recoveryAvailable: boolean
  recoveryPath: string | null
}

interface AutoSaveResult {
  success: boolean
  path?: string
  error?: string
}

export class AutoSaveRecoveryService {
  private mainWindow: BrowserWindow | null = null
  private autoSaveInterval: NodeJS.Timeout | null = null
  private autoSaveEnabled: boolean = true
  private autoSaveIntervalMs: number = 30000
  private isSafeMode: boolean = false
  private sessionState: SessionState
  private backupDir: string

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow
    this.backupDir = path.join(app.getPath('userData'), SESSION_BACKUP_DIR)
    this.sessionState = this.loadDefaultSessionState()
    this.ensureBackupDir()
    this.checkCrashRecovery()
    this.loadSafeModeState()
  }

  startAutoSave(intervalMs?: number): void {
    if (intervalMs !== undefined) {
      this.autoSaveIntervalMs = intervalMs
    }
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval)
    }
    this.autoSaveEnabled = true
    this.autoSaveInterval = setInterval(() => {
      this.performAutoSave()
    }, this.autoSaveIntervalMs)
    log.info(`[AutoSaveRecovery] Auto-save started with interval ${this.autoSaveIntervalMs}ms`)
  }

  stopAutoSave(): void {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval)
      this.autoSaveInterval = null
    }
    this.autoSaveEnabled = false
    log.info('[AutoSaveRecovery] Auto-save stopped')
  }

  isAutoSaveRunning(): boolean {
    return this.autoSaveInterval !== null
  }

  setAutoSaveInterval(intervalMs: number): void {
    this.autoSaveIntervalMs = intervalMs
    if (this.autoSaveEnabled && this.autoSaveInterval) {
      this.stopAutoSave()
      this.startAutoSave(intervalMs)
    }
  }

  performAutoSave(): AutoSaveResult {
    try {
      const state = this.captureSessionState()
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]
      const filename = `autosave-${timestamp}.json`
      const filePath = path.join(this.backupDir, filename)

      if (!fs.existsSync(this.backupDir)) {
        fs.mkdirSync(this.backupDir, { recursive: true })
      }

      fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf-8')
      this.cleanupOldBackups()
      this.sessionState = state
      store.set(SESSION_STATE_KEY, state)

      log.info(`[AutoSaveRecovery] Auto-save completed: ${filePath}`)
      return { success: true, path: filePath }
    } catch (err: any) {
      log.error('[AutoSaveRecovery] Auto-save failed:', err.message)
      return { success: false, error: err.message }
    }
  }

  captureSessionState(): SessionState {
    const bounds = this.mainWindow?.getBounds() || { width: 1200, height: 800, x: 0, y: 0, maximized: false }
    return {
      windows: [
        {
          width: bounds.width,
          height: bounds.height,
          x: bounds.x,
          y: bounds.y,
          maximized: this.mainWindow?.isMaximized() || false
        }
      ],
      tabs: [],
      activeTabId: null,
      workspaceId: store.get('current-workspace-id') as string | null,
      theme: (store.get('theme', 'system') as 'light' | 'dark' | 'system'),
      sidebarVisible: store.get('sidebar-visible', true) as boolean,
      lastActiveAt: Date.now()
    }
  }

  restoreSession(): SessionState | null {
    try {
      const saved = store.get(SESSION_STATE_KEY) as SessionState | undefined
      if (saved) {
        this.sessionState = saved
        return saved
      }
      return null
    } catch (err: any) {
      log.error('[AutoSaveRecovery] Failed to restore session:', err.message)
      return null
    }
  }

  saveSession(state: Partial<SessionState>): AutoSaveResult {
    try {
      this.sessionState = { ...this.sessionState, ...state }
      store.set(SESSION_STATE_KEY, this.sessionState)
      log.info('[AutoSaveRecovery] Session saved')
      return { success: true }
    } catch (err: any) {
      log.error('[AutoSaveRecovery] Failed to save session:', err.message)
      return { success: false, error: err.message }
    }
  }

  checkCrashRecovery(): CrashRecoveryData {
    try {
      const recoveryData = store.get(CRASH_RECOVERY_KEY) as CrashRecoveryData | undefined
      const lastCrashTime = store.get('last-crash-time') as string | null

      if (recoveryData && recoveryData.crashed) {
        log.warn('[AutoSaveRecovery] Crash detected on previous session')
        return recoveryData
      }

      const data: CrashRecoveryData = {
        crashed: false,
        lastCrashTime: lastCrashTime || null,
        lastSessionState: null,
        recoveryAvailable: false,
        recoveryPath: null
      }

      store.set(CRASH_RECOVERY_KEY, data)
      return data
    } catch (err: any) {
      log.error('[AutoSaveRecovery] Crash recovery check failed:', err.message)
      return {
        crashed: false,
        lastCrashTime: null,
        lastSessionState: null,
        recoveryAvailable: false,
        recoveryPath: null
      }
    }
  }

  markCrashRecovered(): void {
    try {
      const recoveryData = store.get(CRASH_RECOVERY_KEY) as CrashRecoveryData
      if (recoveryData) {
        recoveryData.crashed = false
        recoveryData.recoveryAvailable = false
        store.set(CRASH_RECOVERY_KEY, recoveryData)
      }
      log.info('[AutoSaveRecovery] Crash recovery marked as completed')
    } catch (err: any) {
      log.error('[AutoSaveRecovery] Failed to mark crash recovered:', err.message)
    }
  }

  getCrashRecoveryData(): CrashRecoveryData {
    return (store.get(CRASH_RECOVERY_KEY) as CrashRecoveryData) || {
      crashed: false,
      lastCrashTime: null,
      lastSessionState: null,
      recoveryAvailable: false,
      recoveryPath: null
    }
  }

  enableSafeMode(): void {
    this.isSafeMode = true
    store.set(SAFE_MODE_KEY, true)
    this.stopAutoSave()
    log.warn('[AutoSaveRecovery] Safe mode enabled')
  }

  disableSafeMode(): void {
    this.isSafeMode = false
    store.set(SAFE_MODE_KEY, false)
    this.startAutoSave()
    log.info('[AutoSaveRecovery] Safe mode disabled')
  }

  isSafeModeEnabled(): boolean {
    return this.isSafeMode
  }

  loadSafeModeState(): void {
    this.isSafeMode = store.get(SAFE_MODE_KEY, false) as boolean
    if (this.isSafeMode) {
      log.warn('[AutoSaveRecovery] Safe mode was active from previous session')
    }
  }

  getSessionState(): SessionState {
    return { ...this.sessionState }
  }

  updateSessionState(updater: (state: SessionState) => void): void {
    updater(this.sessionState)
    store.set(SESSION_STATE_KEY, this.sessionState)
  }

  exportSessionState(): string {
    return JSON.stringify(this.sessionState, null, 2)
  }

  importSessionState(json: string): AutoSaveResult {
    try {
      const state = JSON.parse(json) as SessionState
      this.sessionState = state
      store.set(SESSION_STATE_KEY, state)
      log.info('[AutoSaveRecovery] Session state imported')
      return { success: true }
    } catch (err: any) {
      log.error('[AutoSaveRecovery] Failed to import session state:', err.message)
      return { success: false, error: err.message }
    }
  }

  private ensureBackupDir(): void {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true })
    }
  }

  private cleanupOldBackups(): void {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter((f) => f.startsWith('autosave-') && f.endsWith('.json'))
        .map((f) => ({
          name: f,
          path: path.join(this.backupDir, f),
          stat: fs.statSync(path.join(this.backupDir, f))
        }))
        .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)

      const filesToDelete = files.slice(MAX_BACKUP_FILES)
      for (const file of filesToDelete) {
        fs.unlinkSync(file.path)
      }
    } catch (err: any) {
      log.warn('[AutoSaveRecovery] Failed to cleanup old backups:', err.message)
    }
  }

  private loadDefaultSessionState(): SessionState {
    return {
      windows: [{ width: 1200, height: 800, x: 0, y: 0, maximized: false }],
      tabs: [],
      activeTabId: null,
      workspaceId: null,
      theme: 'system',
      sidebarVisible: true,
      lastActiveAt: Date.now()
    }
  }

  setupIpcHandlers(): void {
    ipcMain.handle('autosave:start', (_, intervalMs?: number) => {
      this.startAutoSave(intervalMs)
      return { running: this.isAutoSaveRunning(), intervalMs: this.autoSaveIntervalMs }
    })

    ipcMain.handle('autosave:stop', () => {
      this.stopAutoSave()
      return { running: this.isAutoSaveRunning() }
    })

    ipcMain.handle('autosave:save', () => {
      return this.performAutoSave()
    })

    ipcMain.handle('autosave:get-interval', () => {
      return this.autoSaveIntervalMs
    })

    ipcMain.handle('autosave:set-interval', (_, intervalMs: number) => {
      this.setAutoSaveInterval(intervalMs)
      return this.autoSaveIntervalMs
    })

    ipcMain.handle('autosave:get-state', () => {
      return this.getSessionState()
    })

    ipcMain.handle('autosave:save-state', (_, state: Partial<SessionState>) => {
      return this.saveSession(state)
    })

    ipcMain.handle('autosave:restore', () => {
      return this.restoreSession()
    })

    ipcMain.handle('autosave:crash-recovery', () => {
      return this.checkCrashRecovery()
    })

    ipcMain.handle('autosave:mark-recovered', () => {
      this.markCrashRecovered()
      return true
    })

    ipcMain.handle('autosafe:enable', () => {
      this.enableSafeMode()
      return { safeMode: this.isSafeModeEnabled() }
    })

    ipcMain.handle('autosafe:disable', () => {
      this.disableSafeMode()
      return { safeMode: this.isSafeModeEnabled() }
    })

    ipcMain.handle('autosafe:status', () => {
      return { safeMode: this.isSafeModeEnabled() }
    })

    ipcMain.handle('autosave:export', () => {
      return this.exportSessionState()
    })

    ipcMain.handle('autosave:import', (_, json: string) => {
      return this.importSessionState(json)
    })
  }

  cleanup(): void {
    this.stopAutoSave()
    log.info('[AutoSaveRecovery] Cleanup complete')
  }
}