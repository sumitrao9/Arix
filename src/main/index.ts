import { app, BrowserWindow, ipcMain, session, screen, Menu } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { TabManager } from './tab-manager'
import { setupIpcHandlers } from './ipc-handlers'
import { ElectronBlocker } from '@ghostery/adblocker-electron'
import { WorkspaceManager } from './workspace-manager'
import { SessionManager } from './session-manager'
import { PluginRegistry } from './plugin-registry'
import { TerminalManager } from './terminal-manager'

// Initialize electron-dl
// const electronDl = require('electron-dl');
// if (electronDl.default) electronDl.default();
// else if (typeof electronDl === 'function') electronDl();

let tabManager: TabManager | null = null
let workspaceManager: WorkspaceManager | null = null
let sessionManager: SessionManager | null = null
let pluginRegistry: PluginRegistry | null = null

function createWindow(): void {
  const { width, height, x, y } = screen.getPrimaryDisplay().workArea

  // Create the browser window taking up the left half of the screen workArea
  const mainWindow = new BrowserWindow({
    x: x,
    y: y,
    width: Math.floor(width / 2),
    height: height,
    minWidth: 150,
    minHeight: 150,
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0d0a1b',
      symbolColor: '#8888a0',
      height: 52
    },
    backgroundColor: '#0a0a0f',
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    const { width, height, x, y } = screen.getPrimaryDisplay().workArea
    mainWindow.setBounds({
      x: x,
      y: y,
      width: Math.floor(width / 2),
      height: height
    })
    mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.closeDevTools()
  })

  mainWindow.webContents.on('context-menu', (_, params) => {
    const menu = Menu.buildFromTemplate([
      {
        label: 'Inspect Element',
        click: () => {
          if (!mainWindow.webContents.isDevToolsOpened()) {
            mainWindow.webContents.openDevTools({ mode: 'bottom' })
          }
          mainWindow.webContents.inspectElement(params.x, params.y)
        }
      },
      { type: 'separator' },
      {
        label: 'Reload',
        role: 'reload'
      }
    ])
    menu.popup()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (tabManager) {
      const id = tabManager.createTab(details.url)
      mainWindow.webContents.send('tab:created-by-main', { id, url: details.url })
    }
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Initialize Adblocker
  ElectronBlocker.fromPrebuiltAdsAndTracking(fetch).then((blocker) => {
    blocker.enableBlockingInSession(session.defaultSession)
  })

  // SQLite DB client will load dynamically without auto-migration

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  const mainWindow = BrowserWindow.getAllWindows()[0]
  if (mainWindow) {
    mainWindow.show()
    mainWindow.focus()
    workspaceManager = new WorkspaceManager()
    sessionManager = new SessionManager()
    pluginRegistry = new PluginRegistry()
    new TerminalManager()
    tabManager = new TabManager(mainWindow, sessionManager)
    setupIpcHandlers(tabManager, workspaceManager)

    // Load plugins
    const plugins = pluginRegistry.discoverPlugins()
    console.log(`Discovered ${plugins.length} plugins`)

    // Start background JobQueue worker
    import('./job-queue').then(({ JobQueue }) => {
      const queue = new JobQueue()
      Promise.all([import('./services/enricher'), import('./services/automation')]).then(
        ([{ enrichLeadData }, { AutomationService }]) => {
          // Register lead:enrich task
          queue.registerHandler('lead:enrich', async (payload: { leadId: string }) => {
            console.log(`[Queue Worker] Processing lead enrichment for: ${payload.leadId}`)
            await enrichLeadData(payload.leadId)
            // Trigger automated next-step scoring/outreach check
            await AutomationService.handleLeadEnriched(payload.leadId, queue)
          })

          // Register lead:outreach task
          queue.registerHandler(
            'lead:outreach',
            async (payload: { leadId: string; accountId: string; to: string }) => {
              console.log(`[Queue Worker] Processing lead outreach for: ${payload.leadId}`)
              await AutomationService.executeOutreachTask(payload)
            }
          )

          queue.start()
          console.log('Background JobQueue started and registered automation event pipeline')

          // Start background IMAP reply synchronization loop
          import('./services/imap-sync').then(({ syncAllActiveAccounts }) => {
            // Sync immediately on startup
            syncAllActiveAccounts().catch(console.error)
            // Run sync cycle every 5 minutes
            setInterval(
              () => {
                console.log('[Background IMAP] Running periodic reply sync check...')
                syncAllActiveAccounts().catch(console.error)
              },
              5 * 60 * 1000
            )
          })
        }
      )
    })

    // Handle window controls
    ipcMain.on('window:minimize', () => mainWindow.minimize())
    ipcMain.on('window:maximize', () =>
      mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
    )
    ipcMain.on('window:close', () => mainWindow.close())
    ipcMain.handle('window:toggleDevTools', () => {
      if (mainWindow.webContents.isDevToolsOpened()) {
        mainWindow.webContents.closeDevTools()
      } else {
        mainWindow.webContents.openDevTools({ mode: 'bottom' })
      }
      return mainWindow.webContents.isDevToolsOpened()
    })

    ipcMain.handle('window:alwaysOnTop', (_, flag: boolean) => {
      mainWindow.setAlwaysOnTop(flag, 'floating')
      return flag
    })
  }

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
