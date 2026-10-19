import {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  Menu,
  Tray,
  nativeImage,
  globalShortcut
} from 'electron'

const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
  process.exit(0)
}

import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { TabManager } from './tab-manager'
import { setupIpcHandlers } from './ipc-handlers'
import { setupSystemControlHandlers } from './ipc/system-control-handlers'
import { WorkspaceManager } from './workspace-manager'
import { SessionManager } from './session-manager'
import { PluginRegistry } from './plugin-registry'
import { TerminalManager } from './terminal-manager'
import { DirectoryWatcherService } from './services/directory-watcher'
import { RestApiServer } from './services/rest-api'
import { WebhookServer } from './services/webhook-server'
import { workflowEngine } from './services/workflow-engine'
import { autoUpdater } from 'electron-updater'
import { db } from './db/client'
import { leads, emailAccounts, crmSyncQueue } from './db/schema'
import { eq } from 'drizzle-orm'
import log from 'electron-log'
import { initializeBackend } from './backend/init'
import { setupShutdownHandlers } from './backend/shutdown'
import { watchSystemAccent } from './services/system-accent'

let mainWindowRef: BrowserWindow | null = null

// Shared store instance from the backend infrastructure (single source of truth)
import { store } from './backend/store'

// Fix GPU shader cache access errors on Windows (disk_cache permission denied)
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache')
app.commandLine.appendSwitch('disable-software-rasterizer')

let tabManager: TabManager | null = null
let workspaceManager: WorkspaceManager | null = null
let sessionManager: SessionManager | null = null
let pluginRegistry: PluginRegistry | null = null
let directoryWatcher: DirectoryWatcherService | null = null
let restApi: RestApiServer | null = null
let webhookServer: WebhookServer | null = null
let tray: Tray | null = null

function createTray(mainWindow: BrowserWindow) {
  // Use in-memory nativeImage to avoid resource load crashes if icon doesn't exist
  const iconImg = nativeImage.createFromPath(join(__dirname, '../../resources/icon.png'))
  const finalIcon = iconImg.isEmpty() ? nativeImage.createFromBuffer(Buffer.alloc(0)) : iconImg

  tray = new Tray(finalIcon)
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Arix Workspace',
      click: () => {
        mainWindow.show()
        mainWindow.focus()
      }
    },
    {
      label: 'Quick Launch Browser',
      click: () => {
        mainWindow.show()
        mainWindow.focus()
        mainWindow.webContents.send('workspace:launch-browser')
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
  tray.setToolTip('Arix Personal OS')
  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    mainWindow.show()
    mainWindow.focus()
  })
}

function createWindow(): void {
  const { width, height, x, y } = screen.getPrimaryDisplay().workArea
  const savedBounds = (store.get('window-bounds') || {}) as any

  // Create the browser window taking up the left half of the screen workArea
  const mainWindow = new BrowserWindow({
    x: savedBounds.x !== undefined ? savedBounds.x : x,
    y: savedBounds.y !== undefined ? savedBounds.y : y,
    width: savedBounds.width || width,
    height: savedBounds.height || height,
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
      sandbox: true
    }
  })

  mainWindowRef = mainWindow

  // Mirror the OS accent / light-dark mode into the renderer for as long as
  // this window lives.
  const stopAccentWatch = watchSystemAccent(() => mainWindowRef)
  mainWindow.on('closed', stopAccentWatch)

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    mainWindow.focus()
  })

  // One-shot guard: if Vite triggers a dep-optimization reload and leaves the
  // window on about:blank, reload the renderer URL exactly once.
  let blankGuardFired = false
  mainWindow.webContents.on('did-finish-load', () => {
    if (blankGuardFired) return
    const url = mainWindow.webContents.getURL()
    if (!url || url === 'about:blank') {
      blankGuardFired = true
      setTimeout(() => {
        if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
          mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
        } else {
          mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
        }
      }, 600)
    }
  })

  mainWindow.webContents.on('did-fail-load', (_event, errorCode) => {
    // -3 = ERR_ABORTED (normal for HMR reloads), ignore it
    if (errorCode === -3) return
    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      setTimeout(() => mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']!), 1000)
    }
  })

  mainWindow.on('close', () => {
    try {
      const bounds = mainWindow.getBounds()
      store.set('window-bounds', bounds)
    } catch (e) {
      console.error('Failed to save window bounds:', e)
    }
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

  // Check for auto-updates on startup in production
  if (!is.dev) {
    autoUpdater.checkForUpdatesAndNotify().catch((err) => {
      console.error('Failed to check for updates:', err)
    })
  }

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // SQLite DB client will load dynamically without auto-migration

  // IPC test
  app.on('second-instance', () => {
    if (mainWindowRef) {
      if (mainWindowRef.isMinimized()) mainWindowRef.restore()
      mainWindowRef.show()
      mainWindowRef.focus()
    }
  })

  createWindow()

  const mainWindow = BrowserWindow.getAllWindows()[0]
  if (mainWindow) {
    createTray(mainWindow)

    // Register Alt+Space global hotkey to show/hide Arix window
    globalShortcut.register('Alt+Space', () => {
      if (mainWindow.isVisible() && mainWindow.isFocused()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
      }
    })

    // Enable autostart on system boot
    try {
      app.setLoginItemSettings({
        openAtLogin: true,
        path: app.getPath('exe')
      })
    } catch (e) {
      console.error('Failed to configure login item settings:', e)
    }

    workspaceManager = new WorkspaceManager()
    sessionManager = new SessionManager()
    pluginRegistry = new PluginRegistry()
    pluginRegistry.setMainWindow(mainWindow)
    directoryWatcher = new DirectoryWatcherService()
    new TerminalManager()
    restApi = new RestApiServer()
    restApi.setMainWindow(mainWindow)
    restApi.start()
    webhookServer = new WebhookServer(workflowEngine)
    webhookServer.start()
    tabManager = new TabManager(mainWindow, sessionManager)
    // setupIpcHandlers is called after window creation since tabManager requires a window
    setupIpcHandlers({ tabManager, workspaceManager, sessionManager, db, store, pluginRegistry })
    setupSystemControlHandlers()
    setupShutdownHandlers()
    initializeBackend()
      .then(() => {
        log.info('Backend initialization complete')
      })
      .catch((err) => {
        log.error('Backend initialization failed:', err)
      })

    // Handle proxy login authentication
    app.on('login', (event, webContents, _request, authInfo, callback) => {
      if (authInfo.isProxy && sessionManager && tabManager) {
        const profileId = tabManager.getProfileIdForWebContentsId(webContents.id)
        if (profileId) {
          const creds = sessionManager.getProxyCredentials(profileId)
          if (creds && creds.username && creds.password) {
            event.preventDefault()
            callback(creds.username, creds.password)
          }
        }
      }
    })

    // Load plugins
    const plugins = pluginRegistry.discoverPlugins()
    console.log(`Discovered ${plugins.length} plugins`)

    // Start background JobQueue worker
    import('./job-queue').then(({ JobQueue }) => {
      const queue = new JobQueue()
      // @ts-ignore
      global.jobQueue = queue
      Promise.all([
        import('./services/enricher'),
        import('./services/automation-engine'),
        import('./services/automation')
      ]).then(([{ enrichLeadData }, { automationEngine }, { AutomationService }]) => {
        // Register lead:enrich task
        queue.registerHandler('lead:enrich', async (payload: { leadId: string }) => {
          console.log(`[Queue Worker] Processing lead enrichment for: ${payload.leadId}`)
          await enrichLeadData(payload.leadId)
          // Trigger automated next-step scoring/outreach check via unified engine
          await automationEngine.onLeadEnriched(payload.leadId, queue)
        })

        // Register lead:outreach task (legacy single-shot, backwards-compatible)
        queue.registerHandler(
          'lead:outreach',
          async (payload: { leadId: string; accountId: string; to: string }) => {
            console.log(`[Queue Worker] Processing lead outreach for: ${payload.leadId}`)
            await automationEngine.startDripSequence(payload.leadId, payload.accountId, queue)
          }
        )

        // Register lead:outreach:drip task (3-touch drip sequence handler)
        queue.registerHandler(
          'lead:outreach:drip',
          async (payload: {
            leadId: string
            accountId: string
            to: string | null
            touchIndex: number
          }) => {
            console.log(
              `[Queue Worker] Processing drip touch ${payload.touchIndex + 1}/3 for lead: ${payload.leadId}`
            )
            await AutomationService.executeDripTouch(payload)
          }
        )

        // Register lead:scrape task
        queue.registerHandler('lead:scrape', async (payload: { leadId: string; url: string }) => {
          console.log(`[Queue Worker] Scraping website for lead: ${payload.leadId}`)
          const { ScraperService } = await import('./services/scraper')
          await ScraperService.scrapeWebsite(payload.url)
          await ScraperService.enrichLead(payload.leadId)
        })

        // Register lead:crawl task
        queue.registerHandler('lead:crawl', async (payload: { domain: string }) => {
          console.log(`[Queue Worker] Crawling domain: ${payload.domain}`)
          const { executeDomainCrawl } = await import('./services/crawler')
          await executeDomainCrawl(payload.domain)
        })

        // Register automation:pipeline task (scrape → enrich → email → follow-up)
        queue.registerHandler(
          'automation:pipeline',
          async (payload: { domain?: string; leadId?: string }) => {
            console.log(`[Queue Worker] Running automation pipeline`)
            const { ScraperService } = await import('./services/scraper')
            const { EmailService } = await import('./services/email')
            const { createSequence } = await import('./services/email-sequences')

            if (payload.domain) {
              await ScraperService.scrapeWebsite(payload.domain)
            }

            if (payload.leadId) {
              const lead = (await db.select().from(leads).where(eq(leads.id, payload.leadId)))[0]
              if (lead && lead.email) {
                const activeAccount = await db
                  .select()
                  .from(emailAccounts)
                  .where(eq(emailAccounts.status, 'active'))
                  .limit(1)
                if (activeAccount.length) {
                  const account = activeAccount[0]
                  const { MailEngine } = await import('./services/mail-engine')
                  const engine = new MailEngine()

                  const result = await engine.send(account.id, {
                    to: lead.email,
                    subject: `Following up on our connection`,
                    body: `Hi,\n\nI wanted to reach out regarding ${lead.businessName}. I believe there's a strong opportunity to work together.\n\nWould you be open to a brief conversation?\n\nBest regards`,
                    leadId: payload.leadId
                  })

                  if (result.ok) {
                    await db
                      .update(leads)
                      .set({ status: 'Contacted', updatedAt: Date.now() })
                      .where(eq(leads.id, payload.leadId))
                  }

                  await createSequence({
                    leadId: payload.leadId,
                    accountId: account.id,
                    name: 'Follow-up Sequence',
                    steps: [
                      {
                        type: 'email',
                        delay: 0,
                        subject: 'Following up',
                        body: 'Just checking in...'
                      },
                      { type: 'wait', delay: 3, delayUnit: 'days' },
                      {
                        type: 'email',
                        delay: 0,
                        subject: 'Second follow-up',
                        body: 'Still interested?'
                      },
                      { type: 'wait', delay: 7, delayUnit: 'days' },
                      { type: 'email', delay: 0, subject: 'Final check-in', body: 'Last note...' }
                    ]
                  })
                }
              }
            }
          }
        )

        // Register automation:checkReplies task (reply detection & sentiment)
        queue.registerHandler('automation:checkReplies', async () => {
          console.log('[Queue Worker] Checking for prospect replies')
          const { checkReplySentiments } = await import('./services/automation-extension')
          const results = await checkReplySentiments()
          console.log(`[Queue Worker] Processed ${results.length} replies`)
        })

        // Register automation:syncCRM task
        queue.registerHandler('automation:syncCRM', async () => {
          console.log('[Queue Worker] Syncing leads to CRM')
          const { syncLeadToCRM } = await import('./services/automation-extension')
          const unsynced = await db
            .select()
            .from(crmSyncQueue)
            .where(eq(crmSyncQueue.status, 'queued'))
            .limit(10)
          for (const item of unsynced) {
            await syncLeadToCRM(item.leadId, item.crmType as any)
          }
        })

        // Register automation:checkReputation task
        queue.registerHandler(
          'automation:checkReputation',
          async (payload: { domain?: string }) => {
            console.log('[Queue Worker] Checking domain reputation')
            const { checkDomainReputation } = await import('./services/automation-extension')
            const domains = payload.domain
              ? [payload.domain]
              : (
                  await db
                    .select({ website: leads.website })
                    .from(leads)
                    .where(eq(leads.status, 'Contacted'))
                ).map((d: any) => d.website)
            for (const d of domains) {
              if (d) await checkDomainReputation(d)
            }
          }
        )

        queue.start()
        console.log('Background JobQueue started and registered automation event pipeline')

        // Schedule automation monitoring (reply checks, CRM sync, reputation)
        Promise.all([import('./services/automation-extension')]).then(
          ([{ scheduleAutomationMonitoring }]) => {
            scheduleAutomationMonitoring(queue).catch(console.error)
            console.log('[Automation] Scheduled monitoring tasks (replies, CRM sync, reputation)')
          }
        )

        // Start background IMAP reply synchronization loop
        Promise.all([
          import('./services/mail-engine'),
          import('./services/email-account-manager'),
          import('./services/imap-daemon')
        ]).then(([{ MailEngine }, { EmailAccountManager }, { ImapIdleDaemon }]) => {
          const mailEngine = new MailEngine({ accountManager: new EmailAccountManager() })
          global.mailEngine = mailEngine

          const idleDaemon = new ImapIdleDaemon()
          global.imapIdleDaemon = idleDaemon
          idleDaemon.start().catch(console.error)

          idleDaemon.on('messages:received', (evt: any) => {
            console.log(`[IMAP Daemon] New messages from ${evt.email}`)
            if (mainWindowRef && !mainWindowRef.isDestroyed()) {
              mainWindowRef.webContents.send('email:new-messages', evt)
            }
          })

          mailEngine.on('message:received', (msg: any) => {
            console.log(`[MailEngine] New message received from ${msg.fromAddr}`)
          })

          // Sync immediately on startup
          mailEngine.syncAll().catch(console.error)
          // Run sync cycle every 5 minutes as fallback
          setInterval(
            () => {
              console.log('[Background IMAP] Running periodic reply sync check...')
              mailEngine.syncAll().catch(console.error)
            },
            5 * 60 * 1000
          )

          // Register send retry handler with JobQueue
          queue.registerHandler(
            'email:send:retry',
            async (payload: { accountId: string; mail: any }) => {
              console.log(`[Queue Worker] Retrying email send to ${payload.mail.to}`)
              await mailEngine.send(payload.accountId, payload.mail)
            }
          )

          // On send failure, queue for retry
          mailEngine.on('send:failed', (info: { accountId: string; mail: any }) => {
            const sendQueue = global.jobQueue
            if (sendQueue) {
              sendQueue
                .enqueue({
                  type: 'email:send:retry',
                  payload: { accountId: info.accountId, mail: info.mail },
                  maxAttempts: 3,
                  runAt: Date.now() + 60000
                })
                .catch(() => {})
            }
          })
        })

        // Start auto-backup service
        import('./services/backup').then(({ BackupService }) => {
          BackupService.startScheduler()
        })
      })
    })

    // Handle window controls
    ipcMain.on('window:minimize', () => mainWindow.minimize())
    ipcMain.on('window:maximize', () =>
      mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
    )
    ipcMain.on('window:close', () => mainWindow.close())

    // File Download Manager integration
    mainWindow.webContents.session.on('will-download', (event, item) => {
      const filename = item.getFilename()
      const totalBytes = item.getTotalBytes()

      item.on('updated', (evt, state) => {
        if (state === 'progressing') {
          const received = item.getReceivedBytes()
          const percent = totalBytes > 0 ? (received / totalBytes) * 100 : 0
          mainWindow.webContents.send('download:progress', { filename, percent })
        }
      })

      item.on('done', (evt, state) => {
        mainWindow.webContents.send('download:done', { filename, state })
      })
    })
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
