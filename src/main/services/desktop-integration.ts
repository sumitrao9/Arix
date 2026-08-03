import { app, BrowserWindow, Tray, Menu, nativeImage, globalShortcut, screen, Notification, shell, dialog, ipcMain, powerMonitor, nativeTheme, clipboard, Display } from 'electron'
import { join } from 'path'
import { pathToFileURL } from 'url'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface HotkeyBinding {
  accelerator: string
  label: string
  action: () => void
}

interface DisplayInfo {
  id: number
  name: string
  bounds: { x: number; y: number; width: number; height: number }
  workArea: { x: number; y: number; width: number; height: number }
  scaleFactor: number
  isPrimary: boolean
}

interface DiagnosticSnapshot {
  timestamp: string
  platform: string
  arch: string
  version: string
  memory: { total: number; free: number; used: number }
  cpu: { model: string; cores: number; usage: number }
  disk: { total: number; free: number; used: number }
  displays: DisplayInfo[]
  uptime: number
}

export class DesktopIntegrationService {
  private tray: Tray | null = null
  private mainWindow: BrowserWindow | null = null
  private hotkeys: Map<string, HotkeyBinding> = new Map()
  private isBackgroundMode: boolean = false
  private dockBadgeCount: number = 0
  private autoLaunchEnabled: boolean = true
  private fileOpenHandlers: Array<(filePath: string) => void> = []
  private displayChangeHandler: (() => void) | null = null
  private powerMonitorHandler: (() => void) | null = null

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow
  }

  createTray(iconPath?: string): Tray {
    const iconImg = iconPath
      ? nativeImage.createFromPath(iconPath)
      : nativeImage.createFromPath(join(__dirname, '../../resources/icon.png'))
    const finalIcon = iconImg.isEmpty() ? nativeImage.createFromBuffer(Buffer.alloc(0)) : iconImg

    this.tray = new Tray(finalIcon)
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open Arix Workspace',
        click: () => {
          if (this.mainWindow) {
            this.mainWindow.show()
            this.mainWindow.focus()
          }
        }
      },
      {
        label: 'Quick Launch Browser',
        click: () => {
          if (this.mainWindow) {
            this.mainWindow.show()
            this.mainWindow.focus()
            this.mainWindow.webContents.send('workspace:launch-browser')
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Toggle Background Mode',
        click: () => {
          this.isBackgroundMode = !this.isBackgroundMode
          if (this.mainWindow) {
            if (this.isBackgroundMode) {
              this.mainWindow.hide()
            } else {
              this.mainWindow.show()
            }
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Quit Arix',
        click: () => {
          app.quit()
        }
      }
    ])
    this.tray.setToolTip('Arix Personal OS')
    this.tray.setContextMenu(contextMenu)

    this.tray.on('click', () => {
      if (this.mainWindow) {
        this.mainWindow.show()
        this.mainWindow.focus()
      }
    })

    return this.tray
  }

  destroyTray(): void {
    if (this.tray) {
      this.tray.destroy()
      this.tray = null
    }
  }

  updateTrayIcon(iconPath: string): void {
    if (!this.tray) return
    const img = nativeImage.createFromPath(iconPath)
    if (!img.isEmpty()) {
      this.tray.setImage(img)
    }
  }

  updateTrayTooltip(tooltip: string): void {
    if (this.tray) {
      this.tray.setToolTip(tooltip)
    }
  }

  registerHotkey(accelerator: string, label: string, action: () => void): boolean {
    try {
      const registered = globalShortcut.register(accelerator, action)
      if (registered) {
        this.hotkeys.set(accelerator, { accelerator, label, action })
        log.info(`[DesktopIntegration] Registered hotkey: ${accelerator}`)
      } else {
        log.warn(`[DesktopIntegration] Failed to register hotkey: ${accelerator}`)
      }
      return registered
    } catch (err: any) {
      log.error(`[DesktopIntegration] Error registering hotkey ${accelerator}:`, err.message)
      return false
    }
  }

  unregisterHotkey(accelerator: string): boolean {
    try {
      globalShortcut.unregister(accelerator)
      this.hotkeys.delete(accelerator)
      log.info(`[DesktopIntegration] Unregistered hotkey: ${accelerator}`)
      return true
    } catch (err: any) {
      log.error(`[DesktopIntegration] Error unregistering hotkey ${accelerator}:`, err.message)
      return false
    }
  }

  unregisterAllHotkeys(): void {
    for (const accelerator of this.hotkeys.keys()) {
      try {
        globalShortcut.unregister(accelerator)
      } catch {}
    }
    this.hotkeys.clear()
    log.info('[DesktopIntegration] Unregistered all hotkeys')
  }

  getRegisteredHotkeys(): string[] {
    return Array.from(this.hotkeys.keys())
  }

  setAutoLaunch(enabled: boolean): boolean {
    try {
      app.setLoginItemSettings({
        openAtLogin: enabled,
        path: app.getPath('exe'),
        args: ['--background']
      })
      this.autoLaunchEnabled = enabled
      log.info(`[DesktopIntegration] Auto-launch ${enabled ? 'enabled' : 'disabled'}`)
      return true
    } catch (err: any) {
      log.error('[DesktopIntegration] Failed to set auto-launch:', err.message)
      return false
    }
  }

  getAutoLaunch(): boolean {
    return this.autoLaunchEnabled
  }

  enableBackgroundMode(): void {
    this.isBackgroundMode = true
    if (this.mainWindow && this.mainWindow.isVisible()) {
      this.mainWindow.hide()
    }
    log.info('[DesktopIntegration] Background mode enabled')
  }

  disableBackgroundMode(): void {
    this.isBackgroundMode = false
    if (this.mainWindow) {
      this.mainWindow.show()
      this.mainWindow.focus()
    }
    log.info('[DesktopIntegration] Background mode disabled')
  }

  isInBackgroundMode(): boolean {
    return this.isBackgroundMode
  }

  setDockBadge(count: number): void {
    if (process.platform === 'darwin' && app.dock) {
      app.dock.setBadge(count > 0 ? String(count) : '')
      this.dockBadgeCount = count
    }
  }

  clearDockBadge(): void {
    this.setDockBadge(0)
  }

  getDockBadge(): number {
    return this.dockBadgeCount
  }

  sendNotification(title: string, body: string, options?: { sound?: boolean; silent?: boolean }): void {
    try {
      const { Notification } = require('electron') as typeof import('electron')
      const notification = new Notification({
        title,
        body,
        silent: options?.silent ?? false
      })
      notification.on('click', () => {
        if (this.mainWindow) {
          this.mainWindow.show()
          this.mainWindow.focus()
        }
      })
      notification.show()
      log.info(`[DesktopIntegration] Notification sent: ${title}`)
    } catch (err: any) {
      log.error('[DesktopIntegration] Failed to send notification:', err.message)
    }
  }

  handleFileOpen(handler: (filePath: string) => void): void {
    this.fileOpenHandlers.push(handler)
  }

  setupFileHandling(): void {
    app.on('open-file', (event, filePath) => {
      event.preventDefault()
      for (const handler of this.fileOpenHandlers) {
        try {
          handler(filePath)
        } catch (err: any) {
          log.error('[DesktopIntegration] File open handler error:', err.message)
        }
      }
    })

    this.mainWindow?.webContents.session.on('will-download', (event, item) => {
      const filename = item.getFilename()
      const totalBytes = item.getTotalBytes()
      item.on('updated', (evt, state) => {
        if (state === 'progressing') {
          const received = item.getReceivedBytes()
          const percent = totalBytes > 0 ? (received / totalBytes) * 100 : 0
          if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send('download:progress', { filename, percent })
          }
        }
      })
      item.on('done', (evt, state) => {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send('download:done', { filename, state })
        }
      })
    })
  }

  showOpenDialog(options?: { title?: string; defaultPath?: string; filters?: Array<{ name: string; extensions: string[] }> }): string[] | null {
    const result = dialog.showOpenDialogSync(this.mainWindow || BrowserWindow.getAllWindows()[0] || { show: () => {} } as any, {
      title: options?.title || 'Select File',
      defaultPath: options?.defaultPath,
      filters: options?.filters || [{ name: 'All Files', extensions: ['*'] }],
      properties: ['openFile', 'multiSelections']
    })
    return result ?? null
  }

  showSaveDialog(options?: { title?: string; defaultPath?: string; filters?: Array<{ name: string; extensions: string[] }> }): string | null {
    const result = dialog.showSaveDialogSync(this.mainWindow || BrowserWindow.getAllWindows()[0] || { show: () => {} } as any, {
      title: options?.title || 'Save File',
      defaultPath: options?.defaultPath,
      filters: options?.filters || [{ name: 'All Files', extensions: ['*'] }]
    })
    return result ?? null
  }

  openPath(filePath: string): boolean {
    try {
      if (process.platform === 'win32' && filePath.includes(' ')) {
        shell.openExternal(pathToFileURL(filePath).href)
      } else {
        shell.openPath(filePath)
      }
      return true
    } catch (err: any) {
      log.error(`[DesktopIntegration] Failed to open path ${filePath}:`, err.message)
      return false
    }
  }

  openUrl(url: string): boolean {
    try {
      shell.openExternal(url)
      return true
    } catch (err: any) {
      log.error(`[DesktopIntegration] Failed to open URL ${url}:`, err.message)
      return false
    }
  }

  copyToClipboard(text: string): void {
    clipboard.writeText(text)
  }

  readClipboard(): string {
    return clipboard.readText()
  }

  getPrimaryDisplay(): DisplayInfo {
    const display = screen.getPrimaryDisplay()
    return this.formatDisplay(display)
  }

  getAllDisplays(): DisplayInfo[] {
    return screen.getAllDisplays().map((d) => this.formatDisplay(d))
  }

  getDisplayMatching(point: { x: number; y: number }): DisplayInfo {
    const display = screen.getDisplayNearestPoint(point)
    return this.formatDisplay(display)
  }

  getDisplayMatchingSize(size: { width: number; height: number }): DisplayInfo | null {
    const displays = screen.getAllDisplays()
    for (const d of displays) {
      if (d.size.width === size.width && d.size.height === size.height) {
        return this.formatDisplay(d)
      }
    }
    return null
  }

  onDisplayChange(handler: () => void): void {
    this.displayChangeHandler = handler
    screen.on('display-added', handler)
    screen.on('display-removed', handler)
    screen.on('display-metrics-changed', handler)
  }

  removeDisplayChangeHandler(): void {
    if (this.displayChangeHandler) {
      screen.removeListener('display-added', this.displayChangeHandler)
      screen.removeListener('display-removed', this.displayChangeHandler)
      screen.removeListener('display-metrics-changed', this.displayChangeHandler)
      this.displayChangeHandler = null
    }
  }

  onPowerStatusChange(handler: () => void): void {
    this.powerMonitorHandler = handler
    powerMonitor.on('on-ac', handler)
    powerMonitor.on('on-battery', handler)
  }

  removePowerStatusHandler(): void {
    if (this.powerMonitorHandler) {
      powerMonitor.removeListener('on-ac', this.powerMonitorHandler)
      powerMonitor.removeListener('on-battery', this.powerMonitorHandler)
      this.powerMonitorHandler = null
    }
  }

  isOnBatteryPower(): boolean {
    try {
      const pmAny = powerMonitor as any
      return pmAny.getSystemPowerSource ? pmAny.getSystemPowerSource() === 'battery' : false
    } catch {
      return false
    }
  }

  getSystemIdleState(idleThresholdMs: number): 'active' | 'idle' | 'locked' {
    const state = powerMonitor.getSystemIdleState(idleThresholdMs)
    if (state === 'unknown') return 'active'
    return state as 'active' | 'idle' | 'locked'
  }

  getSystemIdleTime(): number {
    return powerMonitor.getSystemIdleTime()
  }

  setThemeSource(source: 'light' | 'dark' | 'system'): void {
    nativeTheme.themeSource = source
  }

  getThemeSource(): 'light' | 'dark' | 'system' {
    return nativeTheme.themeSource
  }

  shouldUseDarkColors(): boolean {
    return nativeTheme.shouldUseDarkColors
  }

  setupIpcHandlers(): void {
    ipcMain.handle('desktop:get-display-info', () => {
      return this.getAllDisplays()
    })

    ipcMain.handle('desktop:get-primary-display', () => {
      return this.getPrimaryDisplay()
    })

    ipcMain.handle('desktop:get-tray-status', () => {
      return { hasTray: this.tray !== null, isBackgroundMode: this.isBackgroundMode }
    })

    ipcMain.handle('desktop:toggle-background-mode', () => {
      if (this.isBackgroundMode) {
        this.disableBackgroundMode()
      } else {
        this.enableBackgroundMode()
      }
      return this.isBackgroundMode
    })

    ipcMain.handle('desktop:set-dock-badge', (_, count: number) => {
      this.setDockBadge(count)
      return count
    })

    ipcMain.handle('desktop:show-notification', (_, title: string, body: string) => {
      this.sendNotification(title, body)
      return true
    })

    ipcMain.handle('desktop:show-open-dialog', (_, options?: any) => {
      return this.showOpenDialog(options)
    })

    ipcMain.handle('desktop:show-save-dialog', (_, options?: any) => {
      return this.showSaveDialog(options)
    })

    ipcMain.handle('desktop:open-path', (_, filePath: string) => {
      return this.openPath(filePath)
    })

    ipcMain.handle('desktop:open-url', (_, url: string) => {
      return this.openUrl(url)
    })

    ipcMain.handle('desktop:copy-to-clipboard', (_, text: string) => {
      this.copyToClipboard(text)
      return true
    })

    ipcMain.handle('desktop:read-clipboard', () => {
      return this.readClipboard()
    })

    ipcMain.handle('desktop:set-theme', (_, source: string) => {
      this.setThemeSource(source as any)
      return true
    })

    ipcMain.handle('desktop:get-theme', () => {
      return this.getThemeSource()
    })

    ipcMain.handle('desktop:is-dark-mode', () => {
      return this.shouldUseDarkColors()
    })

    ipcMain.handle('desktop:get-auto-launch', () => {
      return this.getAutoLaunch()
    })

    ipcMain.handle('desktop:set-auto-launch', (_, enabled: boolean) => {
      return this.setAutoLaunch(enabled)
    })
  }

  cleanup(): void {
    this.unregisterAllHotkeys()
    this.destroyTray()
    this.removeDisplayChangeHandler()
    this.removePowerStatusHandler()
    this.fileOpenHandlers = []
    log.info('[DesktopIntegration] Cleanup complete')
  }

  private formatDisplay(display: Display): DisplayInfo {
    const d = display as any
    return {
      id: display.id,
      name: d.name || `Display ${display.id}`,
      bounds: {
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height
      },
      workArea: {
        x: display.workArea.x,
        y: display.workArea.y,
        width: display.workArea.width,
        height: display.workArea.height
      },
      scaleFactor: display.scaleFactor,
      isPrimary: d.isPrimary ?? display.id === screen.getPrimaryDisplay().id
    }
  }
}