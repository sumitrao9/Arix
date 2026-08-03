import { app, BrowserWindow, ipcMain, screen, powerMonitor, nativeTheme, session } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface MemoryInfo {
  total: number
  free: number
  used: number
  usagePercent: number
  swapTotal: number
  swapFree: number
  swapUsagePercent: number
}

interface CpuInfo {
  model: string
  cores: number
  logicalProcessors: number
  usage: number
  architecture: string
}

interface DiskInfo {
  total: number
  free: number
  used: number
  usagePercent: number
}

interface SystemInfo {
  platform: string
  release: string
  arch: string
  hostname: string
  uptime: number
  totalMemory: number
  cpuCount: number
  electronVersion: string
  appVersion: string
  nodeVersion: string
}

interface HealthCheckResult {
  name: string
  status: 'ok' | 'warning' | 'error'
  message: string
  durationMs: number
  details?: Record<string, any>
}

interface DiagnosticReport {
  timestamp: string
  system: SystemInfo
  memory: MemoryInfo
  cpu: CpuInfo
  disk: DiskInfo
  displays: Array<{
    id: number
    name: string
    bounds: { x: number; y: number; width: number; height: number }
    workArea: { x: number; y: number; width: number; height: number }
    scaleFactor: number
    isPrimary: boolean
  }>
  theme: {
    source: string
    shouldUseDarkColors: boolean
  }
  power: {
    source: string
    batteryLevel: number | null
    charging: boolean
    idleTime: number
  }
  network: {
  }
  storage: {
    userDataPath: string
    userDataSize: number
    backupsCount: number
    sessionBackupsSize: number
  }
  healthChecks: HealthCheckResult[]
  uptime: number
}

interface DiagnosticsExportOptions {
  format?: 'json' | 'text'
  includeHealthChecks?: boolean
  includeStorage?: boolean
  outputPath?: string
}

export class DiagnosticsService {
  private mainWindow: BrowserWindow | null = null
  private healthCheckResults: Map<string, HealthCheckResult> = new Map()
  private diagnosticsDir: string

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow
    this.diagnosticsDir = path.join(app.getPath('userData'), 'diagnostics')
    this.ensureDiagnosticsDir()
  }

  getSystemInfo(): SystemInfo {
    return {
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      hostname: os.hostname(),
      uptime: os.uptime(),
      totalMemory: os.totalmem(),
      cpuCount: os.cpus().length,
      electronVersion: process.versions.electron || 'unknown',
      appVersion: app.getVersion(),
      nodeVersion: process.versions.node
    }
  }

  getMemoryInfo(): MemoryInfo {
    const total = os.totalmem()
    const free = os.freemem()
    const used = total - free
    const osAny = os as any
    const swapTotal = osAny.swapTotal || 0
    const swapFree = osAny.swapFree || 0
    const swapUsed = swapTotal - swapFree

    return {
      total,
      free,
      used,
      usagePercent: total > 0 ? Math.round((used / total) * 100 * 100) / 100 : 0,
      swapTotal,
      swapFree,
      swapUsagePercent: swapTotal > 0 ? Math.round((swapUsed / swapTotal) * 100 * 100) / 100 : 0
    }
  }

  getCpuInfo(): CpuInfo {
    const cpus = os.cpus()
    const model = cpus.length > 0 ? cpus[0].model : 'Unknown'
    const cores = cpus.length

    return {
      model,
      cores,
      logicalProcessors: os.cpus().length,
      usage: this.calculateCpuUsage(),
      architecture: os.arch()
    }
  }

  getDiskInfo(): DiskInfo {
    const total = os.totalmem()
    const free = os.freemem()
    const used = total - free

    return {
      total,
      free,
      used,
      usagePercent: total > 0 ? Math.round((used / total) * 100 * 100) / 100 : 0
    }
  }

  getDisplayInfo(): Array<{
    id: number
    name: string
    bounds: { x: number; y: number; width: number; height: number }
    workArea: { x: number; y: number; width: number; height: number }
    scaleFactor: number
    isPrimary: boolean
  }> {
    return screen.getAllDisplays().map((d) => {
      const dAny = d as any
      return {
        id: d.id,
        name: dAny.name || `Display ${d.id}`,
        bounds: {
          x: d.bounds.x,
          y: d.bounds.y,
          width: d.bounds.width,
          height: d.bounds.height
        },
        workArea: {
          x: d.workArea.x,
          y: d.workArea.y,
          width: d.workArea.width,
          height: d.workArea.height
        },
        scaleFactor: d.scaleFactor,
        isPrimary: dAny.isPrimary ?? d.id === screen.getPrimaryDisplay().id
      }
    })
  }

  getThemeInfo(): { source: string; shouldUseDarkColors: boolean } {
    return {
      source: nativeTheme.themeSource,
      shouldUseDarkColors: nativeTheme.shouldUseDarkColors
    }
  }

  getPowerInfo(): { source: string; batteryLevel: number | null; charging: boolean; idleTime: number } {
    const pmAny = powerMonitor as any
    return {
      source: pmAny.getSystemPowerSource ? pmAny.getSystemPowerSource() : 'ac',
      batteryLevel: pmAny.getBatteryLevel ? pmAny.getBatteryLevel() : null,
      charging: pmAny.isCharging ? pmAny.isCharging() : true,
      idleTime: powerMonitor.getSystemIdleTime()
    }
  }

  getStorageInfo(): { userDataPath: string; userDataSize: number; backupsCount: number; sessionBackupsSize: number } {
    const userDataPath = app.getPath('userData')
    let userDataSize = 0
    let backupsCount = 0
    let sessionBackupsSize = 0

    try {
      const stats = fs.statSync(userDataPath)
      userDataSize = stats.size
    } catch {}

    try {
      const backupsDir = path.join(userDataPath, 'backups')
      if (fs.existsSync(backupsDir)) {
        const files = fs.readdirSync(backupsDir)
        backupsCount = files.length
        for (const f of files) {
          try {
            sessionBackupsSize += fs.statSync(path.join(backupsDir, f)).size
          } catch {}
        }
      }
    } catch {}

    return { userDataPath, userDataSize, backupsCount, sessionBackupsSize }
  }

  runHealthChecks(): HealthCheckResult[] {
    const results: HealthCheckResult[] = []

    results.push(this.checkDiskSpace())
    results.push(this.checkMemory())
    results.push(this.checkCpu())
    results.push(this.checkAppData())
    results.push(this.checkDatabase())
    results.push(this.checkNetwork())
    results.push(this.checkStorage())

    for (const result of results) {
      this.healthCheckResults.set(result.name, result)
    }

    return results
  }

  getHealthCheck(name: string): HealthCheckResult | undefined {
    return this.healthCheckResults.get(name)
  }

  getAllHealthChecks(): HealthCheckResult[] {
    return Array.from(this.healthCheckResults.values())
  }

  checkDiskSpace(): HealthCheckResult {
    const start = Date.now()
    try {
      const mem = this.getMemoryInfo()
      const status = mem.usagePercent > 90 ? 'error' : mem.usagePercent > 75 ? 'warning' : 'ok'
      return {
        name: 'disk-space',
        status,
        message: `Memory usage at ${mem.usagePercent}%`,
        durationMs: Date.now() - start,
        details: { usagePercent: mem.usagePercent, free: mem.free, total: mem.total }
      }
    } catch (err: any) {
      return {
        name: 'disk-space',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  checkMemory(): HealthCheckResult {
    const start = Date.now()
    try {
      const mem = this.getMemoryInfo()
      const status = mem.usagePercent > 90 ? 'error' : mem.usagePercent > 75 ? 'warning' : 'ok'
      return {
        name: 'memory',
        status,
        message: `Memory usage at ${mem.usagePercent}%`,
        durationMs: Date.now() - start,
        details: { usagePercent: mem.usagePercent, free: mem.free, total: mem.total }
      }
    } catch (err: any) {
      return {
        name: 'memory',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  checkCpu(): HealthCheckResult {
    const start = Date.now()
    try {
      const cpu = this.getCpuInfo()
      const status = cpu.usage > 90 ? 'error' : cpu.usage > 75 ? 'warning' : 'ok'
      return {
        name: 'cpu',
        status,
        message: `CPU usage at ${cpu.usage}%`,
        durationMs: Date.now() - start,
        details: { usage: cpu.usage, cores: cpu.cores, model: cpu.model }
      }
    } catch (err: any) {
      return {
        name: 'cpu',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  checkAppData(): HealthCheckResult {
    const start = Date.now()
    try {
      const userDataPath = app.getPath('userData')
      const exists = fs.existsSync(userDataPath)
      return {
        name: 'app-data',
        status: exists ? 'ok' : 'error',
        message: exists ? `AppData directory accessible at ${userDataPath}` : 'AppData directory not found',
        durationMs: Date.now() - start,
        details: { userDataPath, exists }
      }
    } catch (err: any) {
      return {
        name: 'app-data',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  checkDatabase(): HealthCheckResult {
    const start = Date.now()
    try {
      const dbPath = path.join(app.getPath('userData'), 'arix.db')
      const exists = fs.existsSync(dbPath)
      let size = 0
      if (exists) {
        size = fs.statSync(dbPath).size
      }
      return {
        name: 'database',
        status: exists ? 'ok' : 'warning',
        message: exists ? `Database found (${this.formatBytes(size)})` : 'Database file not found',
        durationMs: Date.now() - start,
        details: { dbPath, exists, size }
      }
    } catch (err: any) {
      return {
        name: 'database',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  checkNetwork(): HealthCheckResult {
    const start = Date.now()
    try {
      const networkInterfaces = os.networkInterfaces()
      const interfaces = Object.keys(networkInterfaces)
      const activeInterfaces = interfaces.filter((name) => {
        const nets = networkInterfaces[name]
        if (!nets) return false
        return nets.some((net) => net.family === 'IPv4' && !net.internal)
      })
      return {
        name: 'network',
        status: activeInterfaces.length > 0 ? 'ok' : 'warning',
        message: activeInterfaces.length > 0 ? `${activeInterfaces.length} active network interface(s)` : 'No active network interfaces',
        durationMs: Date.now() - start,
        details: { interfaces: activeInterfaces, totalInterfaces: interfaces.length }
      }
    } catch (err: any) {
      return {
        name: 'network',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  checkStorage(): HealthCheckResult {
    const start = Date.now()
    try {
      const storage = this.getStorageInfo()
      return {
        name: 'storage',
        status: storage.userDataSize > 1024 * 1024 * 100 ? 'warning' : 'ok',
        message: `UserData size: ${this.formatBytes(storage.userDataSize)}`,
        durationMs: Date.now() - start,
        details: { userDataSize: storage.userDataSize, backupsCount: storage.backupsCount }
      }
    } catch (err: any) {
      return {
        name: 'storage',
        status: 'error',
        message: err.message,
        durationMs: Date.now() - start
      }
    }
  }

  exportDiagnostics(options?: DiagnosticsExportOptions): string {
    const format = options?.format || 'json'
    const includeHealthChecks = options?.includeHealthChecks ?? true
    const includeStorage = options?.includeStorage ?? true

    const report: DiagnosticReport = {
      timestamp: new Date().toISOString(),
      system: this.getSystemInfo(),
      memory: this.getMemoryInfo(),
      cpu: this.getCpuInfo(),
      disk: this.getDiskInfo(),
      displays: this.getDisplayInfo(),
      theme: this.getThemeInfo(),
      power: this.getPowerInfo(),
      network: {},
      storage: includeStorage ? this.getStorageInfo() : { userDataPath: '', userDataSize: 0, backupsCount: 0, sessionBackupsSize: 0 },
      healthChecks: includeHealthChecks ? this.runHealthChecks() : [],
      uptime: Math.round(process.uptime())
    }

    if (format === 'text') {
      return this.formatAsText(report)
    }

    return JSON.stringify(report, null, 2)
  }

  exportDiagnosticsToFile(options?: DiagnosticsExportOptions): { success: boolean; path?: string; error?: string } {
    try {
      const content = this.exportDiagnostics(options)
      const outputDir = options?.outputPath || this.diagnosticsDir
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]
      const filename = `diagnostics-${timestamp}.${options?.format || 'json'}`

      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true })
      }

      const filePath = path.join(outputDir, filename)
      fs.writeFileSync(filePath, content, 'utf-8')

      log.info(`[Diagnostics] Exported diagnostics to ${filePath}`)
      return { success: true, path: filePath }
    } catch (err: any) {
      log.error('[Diagnostics] Export failed:', err.message)
      return { success: false, error: err.message }
    }
  }

  getDiagnosticsDir(): string {
    return this.diagnosticsDir
  }

  listDiagnosticExports(): string[] {
    try {
      if (!fs.existsSync(this.diagnosticsDir)) {
        return []
      }
      return fs.readdirSync(this.diagnosticsDir)
        .filter((f) => f.startsWith('diagnostics-'))
        .sort()
        .reverse()
    } catch {
      return []
    }
  }

  readDiagnosticExport(filename: string): string | null {
    try {
      const filePath = path.join(this.diagnosticsDir, filename)
      if (!fs.existsSync(filePath)) {
        return null
      }
      return fs.readFileSync(filePath, 'utf-8')
    } catch {
      return null
    }
  }

  deleteDiagnosticExport(filename: string): boolean {
    try {
      const filePath = path.join(this.diagnosticsDir, filename)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
        return true
      }
      return false
    } catch {
      return false
    }
  }

  clearDiagnosticExports(): number {
    try {
      if (!fs.existsSync(this.diagnosticsDir)) {
        return 0
      }
      const files = fs.readdirSync(this.diagnosticsDir)
        .filter((f) => f.startsWith('diagnostics-'))
      for (const f of files) {
        fs.unlinkSync(path.join(this.diagnosticsDir, f))
      }
      return files.length
    } catch {
      return 0
    }
  }

  setupIpcHandlers(): void {
    ipcMain.handle('diagnostics:get-system-info', () => {
      return this.getSystemInfo()
    })

    ipcMain.handle('diagnostics:get-memory-info', () => {
      return this.getMemoryInfo()
    })

    ipcMain.handle('diagnostics:get-cpu-info', () => {
      return this.getCpuInfo()
    })

    ipcMain.handle('diagnostics:get-disk-info', () => {
      return this.getDiskInfo()
    })

    ipcMain.handle('diagnostics:get-display-info', () => {
      return this.getDisplayInfo()
    })

    ipcMain.handle('diagnostics:get-theme-info', () => {
      return this.getThemeInfo()
    })

    ipcMain.handle('diagnostics:get-power-info', () => {
      return this.getPowerInfo()
    })

    ipcMain.handle('diagnostics:get-storage-info', () => {
      return this.getStorageInfo()
    })

    ipcMain.handle('diagnostics:run-health-checks', () => {
      return this.runHealthChecks()
    })

    ipcMain.handle('diagnostics:get-health-check', (_, name: string) => {
      return this.getHealthCheck(name)
    })

    ipcMain.handle('diagnostics:get-all-health-checks', () => {
      return this.getAllHealthChecks()
    })

    ipcMain.handle('diagnostics:export', (_, options?: any) => {
      return this.exportDiagnostics(options)
    })

    ipcMain.handle('diagnostics:export-to-file', (_, options?: any) => {
      return this.exportDiagnosticsToFile(options)
    })

    ipcMain.handle('diagnostics:list-exports', () => {
      return this.listDiagnosticExports()
    })

    ipcMain.handle('diagnostics:read-export', (_, filename: string) => {
      return this.readDiagnosticExport(filename)
    })

    ipcMain.handle('diagnostics:delete-export', (_, filename: string) => {
      return this.deleteDiagnosticExport(filename)
    })

    ipcMain.handle('diagnostics:clear-exports', () => {
      return this.clearDiagnosticExports()
    })
  }

  cleanup(): void {
    this.healthCheckResults.clear()
    log.info('[Diagnostics] Cleanup complete')
  }

  private ensureDiagnosticsDir(): void {
    if (!fs.existsSync(this.diagnosticsDir)) {
      fs.mkdirSync(this.diagnosticsDir, { recursive: true })
    }
  }

  private calculateCpuUsage(): number {
    try {
      const cpus = os.cpus()
      if (cpus.length === 0) return 0

      let totalIdle = 0
      let totalTick = 0

      for (const cpu of cpus) {
        for (const type in cpu.times) {
          const val = (cpu.times as any)[type]
          if (typeof val === 'number') {
            totalTick += val
            if (type === 'idle') {
              totalIdle += val
            }
          }
        }
      }

      return totalTick > 0 ? Math.round(((totalTick - totalIdle) / totalTick) * 100 * 100) / 100 : 0
    } catch {
      return 0
    }
  }

  private formatAsText(report: DiagnosticReport): string {
    const lines: string[] = []
    lines.push('=' .repeat(60))
    lines.push('ARIX DIAGNOSTICS REPORT')
    lines.push('=' .repeat(60))
    lines.push('')
    lines.push(`Timestamp: ${report.timestamp}`)
    lines.push('')
    lines.push('SYSTEM')
    lines.push('-'.repeat(40))
    lines.push(`  Platform: ${report.system.platform}`)
    lines.push(`  Release: ${report.system.release}`)
    lines.push(`  Arch: ${report.system.arch}`)
    lines.push(`  Hostname: ${report.system.hostname}`)
    lines.push(`  Uptime: ${Math.floor(report.uptime / 60)}m ${Math.floor(report.uptime % 60)}s`)
    lines.push(`  Electron: ${report.system.electronVersion}`)
    lines.push(`  App: ${report.system.appVersion}`)
    lines.push(`  Node: ${report.system.nodeVersion}`)
    lines.push('')
    lines.push('MEMORY')
    lines.push('-'.repeat(40))
    lines.push(`  Total: ${this.formatBytes(report.memory.total)}`)
    lines.push(`  Free: ${this.formatBytes(report.memory.free)}`)
    lines.push(`  Used: ${this.formatBytes(report.memory.used)}`)
    lines.push(`  Usage: ${report.memory.usagePercent}%`)
    lines.push('')
    lines.push('CPU')
    lines.push('-'.repeat(40))
    lines.push(`  Model: ${report.cpu.model}`)
    lines.push(`  Cores: ${report.cpu.cores}`)
    lines.push(`  Usage: ${report.cpu.usage}%`)
    lines.push('')
    lines.push('DISK')
    lines.push('-'.repeat(40))
    lines.push(`  Total: ${this.formatBytes(report.disk.total)}`)
    lines.push(`  Free: ${this.formatBytes(report.disk.free)}`)
    lines.push(`  Used: ${this.formatBytes(report.disk.used)}`)
    lines.push(`  Usage: ${report.disk.usagePercent}%`)
    lines.push('')
    lines.push('THEME')
    lines.push('-'.repeat(40))
    lines.push(`  Source: ${report.theme.source}`)
    lines.push(`  Dark Mode: ${report.theme.shouldUseDarkColors}`)
    lines.push('')
    lines.push('POWER')
    lines.push('-'.repeat(40))
    lines.push(`  Source: ${report.power.source}`)
    lines.push(`  Battery: ${report.power.batteryLevel !== null ? report.power.batteryLevel * 100 + '%' : 'N/A'}`)
    lines.push(`  Charging: ${report.power.charging}`)
    lines.push(`  Idle Time: ${report.power.idleTime}s`)
    lines.push('')

    if (report.healthChecks.length > 0) {
      lines.push('HEALTH CHECKS')
      lines.push('-'.repeat(40))
      for (const check of report.healthChecks) {
        const icon = check.status === 'ok' ? '✓' : check.status === 'warning' ? '⚠' : '✗'
        lines.push(`  ${icon} ${check.name}: ${check.message} (${check.durationMs}ms)`)
      }
      lines.push('')
    }

    lines.push('=' .repeat(60))
    return lines.join('\n')
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i]
  }
}