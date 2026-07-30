// src/main/main.js — Electron entry point
const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  shell,
  session,
  webContents,
  Tray,
  Menu,
  Notification
} = require('electron')
const path = require('path')
const fs = require('fs')
const cron = require('node-cron')
const log = require('electron-log')
const ElectronWinState = require('electron-win-state').default
const { createAppRuntime } = require('./appRuntime')
const { parseCsv, stringifyCsv } = require('./csv')
const { applyRules } = require('./ruleEngine')
const { attachBrowserContextMenu } = require('./browserContextMenu')
const { analyzeHTML } = require('./siteInspector')
const { checkWebsiteHealth, checkMultipleLeadsHealth } = require('./websiteHealthCheck')
const {
  validatePhone,
  isPhoneValid,
  isEmailValid,
  parseAddressString,
  validateLead
} = require('./validation')
const { findDuplicates } = require('./duplicateDetection')
const { mergeLeads, suggestMerges } = require('./mergeDuplicates')
const { detectLeadChanges, detectWebsiteChanges } = require('./changeDetection')
const { planDomainCrawl, summarizeCrawlPlan } = require('./domainCrawler')
const { startAutoBackup } = require('./autoBackup')
const { auditLog } = require('./auditLog')
const { leadSchema, emailAccountSchema, validate } = require('./schemas')
const { setupAppLock, verifyAppLock, disableAppLock, isAppLockEnabled } = require('./appLock')
const { sendEmailThrottled, makeApiRequestThrottled } = require('./rateLimiter')
// Lazy — importing electron-updater at module load time constructs its
// NsisUpdater singleton immediately, which reads app.getVersion() before
// Electron has finished wiring up the app module in this entry point,
// crashing the whole process before a window is ever created.
let autoUpdater
function getAutoUpdater() {
  if (!autoUpdater) ({ autoUpdater } = require('electron-updater'))
  return autoUpdater
}

// Last-resort safety net: without these, any unhandled error/rejection
// anywhere in the main process (e.g. a stray socket 'error' event from a
// background IMAP sync) surfaces as Electron's fatal "A JavaScript error
// occurred in the main process" dialog and kills the whole app. Individual
// modules should still handle their own errors (see ImapSmtpProvider's
// client.on('error', ...)) — this is only the floor beneath that.
process.on('uncaughtException', (err) => {
  console.error('[Agency OS] Uncaught exception (main process, recovered):', err)
})
process.on('unhandledRejection', (reason) => {
  console.error('[Agency OS] Unhandled promise rejection (main process, recovered):', reason)
})

const LEAD_CSV_HEADERS = [
  'businessName',
  'category',
  'website',
  'phone',
  'email',
  'address',
  'rating',
  'reviewCount',
  'status',
  'priority',
  'closeProbability',
  'revenueLow',
  'revenueHigh',
  'leadSource',
  'notes'
]

// Must match BROWSER_PARTITION in src/renderer/lib/webviewProfile.ts —
// the webview tag's `partition` attribute is what actually creates/selects
// this session; this constant is only used here to reach the *same*
// session from the main process for extension loading.
const BROWSER_PARTITION = 'persist:agencyos-chrome'

// Electron only supports *unpacked* extensions via session.loadExtension()
// — no Chrome Web Store, no packed .crx installs, and MV3 support is
// partial (background service workers and content scripts work; some
// Chrome-only APIs don't exist in Electron). That's the honest ceiling;
// this is not "Chrome extension support," it's "load a local unpacked
// extension folder," which is what Electron actually provides for free.
function extensionsConfigPath() {
  return path.join(app.getPath('userData'), 'browser-extensions.json')
}

function loadExtensionPaths() {
  try {
    return JSON.parse(fs.readFileSync(extensionsConfigPath(), 'utf-8'))
  } catch {
    return []
  }
}

function saveExtensionPaths(paths) {
  try {
    fs.writeFileSync(extensionsConfigPath(), JSON.stringify(paths))
  } catch {
    /* non-fatal */
  }
}

async function loadPersistedExtensions() {
  const ses = session.fromPartition(BROWSER_PARTITION)
  const paths = loadExtensionPaths()
  const stillValid = []
  for (const dir of paths) {
    try {
      await ses.extensions.loadExtension(dir, { allowFileAccess: true })
      stillValid.push(dir)
    } catch (e) {
      console.warn(`[Agency OS] Could not reload extension at ${dir}: ${e.message || e}`)
    }
  }
  if (stillValid.length !== paths.length) saveExtensionPaths(stillValid)
}

// Tracks download progress per browser-profile session and forwards it to
// the renderer — each profile is its own session partition (see
// BROWSER_PARTITION above), so this attaches once per partition the first
// time a webview using it is created, rather than once globally.
const downloadTrackedSessions = new Set()
function attachDownloadTracking(ses, win) {
  if (downloadTrackedSessions.has(ses)) return
  downloadTrackedSessions.add(ses)
  ses.on('will-download', (_event, item) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const savePath = item.getSavePath()
    const send = (extra) => {
      if (win.isDestroyed()) return
      win.webContents.send('browser:downloadUpdate', {
        id,
        filename: item.getFilename(),
        url: item.getURL(),
        state: item.getState(),
        receivedBytes: item.getReceivedBytes(),
        totalBytes: item.getTotalBytes(),
        savePath: item.getSavePath(),
        ...extra
      })
    }
    send({})
    item.on('updated', () => send({}))
    item.on('done', () => send({ done: true, savePath: savePath || item.getSavePath() }))
  })
}

let runtime

// Checks GitHub Releases (see "publish" in package.json's build config) for
// a newer version, downloads it in the background, and prompts to restart —
// this repo is private, so electron-updater needs a GH_TOKEN with `repo`
// scope in the environment the packaged app runs under to read releases.
function setupAutoUpdater() {
  const autoUpdater = getAutoUpdater()
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  const notify = (channel, payload) => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload)
  }

  autoUpdater.on('update-available', (info) =>
    notify('updater:status', { state: 'available', version: info.version })
  )
  autoUpdater.on('update-not-available', () => notify('updater:status', { state: 'not-available' }))
  autoUpdater.on('error', (err) =>
    notify('updater:status', { state: 'error', message: String(err.message || err) })
  )
  autoUpdater.on('download-progress', (p) =>
    notify('updater:status', { state: 'downloading', percent: p.percent })
  )
  autoUpdater.on('update-downloaded', (info) =>
    notify('updater:status', { state: 'downloaded', version: info.version })
  )

  ipcMain.handle('updater:check', () =>
    autoUpdater.checkForUpdates().catch((e) => ({ error: String(e.message || e) }))
  )
  ipcMain.handle('updater:installNow', () => autoUpdater.quitAndInstall())

  if (app.isPackaged) {
    autoUpdater.checkForUpdates().catch(() => {})
  }
}

function setupTray() {
  try {
    const iconPath = path.join(__dirname, '..', '..', 'assets', 'icon.png')
    if (!fs.existsSync(iconPath)) return // Skip if icon not found

    const tray = new Tray(iconPath)
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open',
        click: () => {
          const win = BrowserWindow.getAllWindows()[0]
          if (win) {
            if (win.isMinimized()) win.restore()
            win.focus()
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          app.quit()
        }
      }
    ])
    tray.setContextMenu(contextMenu)
    tray.on('click', () => {
      const win = BrowserWindow.getAllWindows()[0]
      if (win) {
        if (win.isMinimized()) win.restore()
        else if (win.isVisible()) win.hide()
        else win.show()
      }
    })
  } catch (e) {
    log.warn('[Tray] Setup failed:', e)
  }
}

async function createWindow() {
  const state = await runtime.initialize()
  if (state.mainWindow) runtime.emitEvent('windowCreated', { windowId: state.mainWindow.id })
}

// Configure electron-log for main process logging
log.transports.file.level = 'info'
log.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}] {text}'

app.on('ready', async () => {
  // Initialize logging path after app is ready
  const logsPath = path.join(app.getPath('userData'), 'logs')
  if (!fs.existsSync(logsPath)) fs.mkdirSync(logsPath, { recursive: true })
  log.transports.file.file = path.join(logsPath, 'main.log')
  runtime = createAppRuntime({
    app,
    browserWindowFactory: async () => {
      const winState = new ElectronWinState({
        defaultWidth: 1440,
        defaultHeight: 900,
        electronStoreOptions: { name: 'window-state' }
      })
      const win = new BrowserWindow({
        ...winState.winOptions,
        backgroundColor: '#0f1115',
        icon: path.join(__dirname, '..', '..', 'build-assets', 'icon.png'),
        frame: false,
        transparent: false,
        webPreferences: {
          preload: path.join(__dirname, '..', 'preload', 'preload.js'),
          contextIsolation: true,
          nodeIntegration: false,
          // The preload requires ../scraper/pageScraper to expose the scraper
          // scripts; Electron's default preload sandbox blocks requiring app
          // files. contextIsolation + nodeIntegration:false still keep the
          // renderer itself off Node.
          sandbox: false,
          webviewTag: true
        }
      })
      winState.manage(win)
      win.webContents.on('will-attach-webview', (e, prefs) => {
        prefs.preload = path.join(__dirname, '..', 'renderer', 'webviewPreload.js')
        prefs.contextIsolation = false
        if (prefs.partition) attachDownloadTracking(session.fromPartition(prefs.partition), win)
      })
      attachBrowserContextMenu(win, runtime)

      // The renderer is a Vite/React app: src/renderer/index.html references
      // main.tsx, which Chromium cannot execute directly. Always load the
      // compiled bundle, or the dev server when one is running.
      if (process.env.VITE_DEV_SERVER_URL) {
        await win.loadURL(process.env.VITE_DEV_SERVER_URL)
      } else {
        const bundledIndex = path.join(__dirname, '..', '..', 'dist', 'renderer', 'index.html')
        if (!fs.existsSync(bundledIndex)) {
          throw new Error(`Renderer bundle missing at ${bundledIndex} — run "npm run build" first.`)
        }
        await win.loadFile(bundledIndex)
      }
      win.webContents.on('console-message', (event, level, message, line, sourceId) => {
        console.log(`[RENDERER] ${message} (${sourceId}:${line})`)
      })
      win.show()
      win.moveTop()
      win.focus()
      win.setAlwaysOnTop(true)
      setTimeout(() => win.setAlwaysOnTop(false), 1500)
      win.webContents.openDevTools({ mode: 'detach' })
      return win
    }
  })

  setupIpcHandlers()
  setupAutoUpdater()
  const backupDir = path.join(app.getPath('userData'), 'backups')
  startAutoBackup(runtime, backupDir)
  await createWindow()
  await loadPersistedExtensions()
  startReplyPolling()
  startDailyJobScheduler()
  setupTray()

  // Dev-only: nodemon (in package.json) watches src/main and gracefully restarts
  // the Electron process. We no longer manually watch and relaunch here to avoid
  // race conditions and zombie processes.
})

function setupIpcHandlers() {
  ipcMain.handle('leads:getAll', async (_, p) => runtime.handleIpcRequest('leads:getAll', p))
  ipcMain.handle('leads:update', async (_, p) => {
    // Updates are partial (e.g. { status: 'Qualified' }) — validating against
    // the full leadSchema (which requires businessName etc.) rejected every
    // single-field update. .partial() validates only the fields present.
    const validation = validate(leadSchema.partial(), p.fields || {})
    if (!validation.success) {
      return { ok: false, error: `Validation failed: ${JSON.stringify(validation.errors)}` }
    }
    const result = await runtime.handleIpcRequest('leads:update', p)
    if (result.ok && p.id) {
      auditLog('lead_updated', p.id, { fields: Object.keys(p.fields || {}) })
    }
    return result
  })
  ipcMain.handle('leads:capture', async (_, p) => {
    const validation = validate(leadSchema, p)
    if (!validation.success) {
      return { ok: false, error: `Validation failed: ${JSON.stringify(validation.errors)}` }
    }
    const result = await runtime.handleIpcRequest('leads:capture', p)
    if (result.ok && result.id) {
      auditLog('lead_created', result.id, { businessName: p.businessName, email: p.email })
    }
    return result
  })
  ipcMain.handle('spoof:save', async (_, p) => runtime.handleIpcRequest('spoof:save', p))
  ipcMain.handle('spoof:get', async (_, p) => runtime.handleIpcRequest('spoof:get', p))
  ipcMain.handle('health:get', async (_, p) => runtime.handleIpcRequest('health:get', p))
  ipcMain.handle('leads:enrichEmail', async (_, p) =>
    runtime.handleIpcRequest('leads:enrichEmail', p)
  )
  ipcMain.handle('leads:applyRules', async (_, p) =>
    runtime.handleIpcRequest('leads:applyRules', p)
  )
  ipcMain.handle('leads:applyRulesBatch', async (_, p) =>
    runtime.handleIpcRequest('leads:applyRulesBatch', p)
  )
  ipcMain.handle('email:renderTemplate', async (_, p) =>
    runtime.handleIpcRequest('email:renderTemplate', p)
  )
  ipcMain.handle('email:renderFollowUp', async (_, p) =>
    runtime.handleIpcRequest('email:renderFollowUp', p)
  )
  ipcMain.handle('email:getSendCount', async (_, p) =>
    runtime.handleIpcRequest('email:getSendCount', p)
  )
  ipcMain.handle('email:accounts:list', async (_, p) =>
    runtime.handleIpcRequest('email:accounts:list', p)
  )
  ipcMain.handle('email:accounts:add', async (_, p) => {
    const validation = validate(emailAccountSchema, p)
    if (!validation.success) {
      return { ok: false, error: `Validation failed: ${JSON.stringify(validation.errors)}` }
    }
    return runtime.handleIpcRequest('email:accounts:add', p)
  })
  ipcMain.handle('email:accounts:remove', async (_, p) =>
    runtime.handleIpcRequest('email:accounts:remove', p)
  )
  ipcMain.handle('email:accounts:verify', async (_, p) =>
    runtime.handleIpcRequest('email:accounts:verify', p)
  )
  ipcMain.handle('email:oauth:start', async (_, p) =>
    runtime.handleIpcRequest('email:oauth:start', p)
  )
  ipcMain.handle('email:oauthApp:get', async (_, p) =>
    runtime.handleIpcRequest('email:oauthApp:get', p)
  )
  ipcMain.handle('email:oauthApp:save', async (_, p) =>
    runtime.handleIpcRequest('email:oauthApp:save', p)
  )
  ipcMain.handle('email:send', async (_, p) => runtime.handleIpcRequest('email:send', p))
  ipcMain.handle('email:sync', async (_, p) => runtime.handleIpcRequest('email:sync', p))
  ipcMain.handle('email:threads:list', async (_, p) =>
    runtime.handleIpcRequest('email:threads:list', p)
  )
  ipcMain.handle('email:threads:messages', async (_, p) =>
    runtime.handleIpcRequest('email:threads:messages', p)
  )
  ipcMain.handle('email:threads:markRead', async (_, p) =>
    runtime.handleIpcRequest('email:threads:markRead', p)
  )
  ipcMain.handle('email:threads:star', async (_, p) =>
    runtime.handleIpcRequest('email:threads:star', p)
  )
  ipcMain.handle('email:threads:move', async (_, p) =>
    runtime.handleIpcRequest('email:threads:move', p)
  )
  ipcMain.handle('email:threads:delete', async (_, p) =>
    runtime.handleIpcRequest('email:threads:delete', p)
  )
  ipcMain.handle('email:threads:deleteAll', async (_, p) =>
    runtime.handleIpcRequest('email:threads:deleteAll', p)
  )
  ipcMain.handle('automation:consoleAction', async (_, p) =>
    runtime.handleIpcRequest('automation:consoleAction', p)
  )
  ipcMain.handle('automation:consoleState', async (_, p) =>
    runtime.handleIpcRequest('automation:consoleState', p)
  )
  ipcMain.handle('automation:runAutoOutreach', async () =>
    runtime.handleIpcRequest('automation:runAutoOutreach')
  )
  ipcMain.handle('leads:get', async (_, p) => runtime.handleIpcRequest('leads:get', p))
  ipcMain.handle('leads:delete', async (_, p) => {
    const result = await runtime.handleIpcRequest('leads:delete', p)
    if (result.ok && p.id) {
      auditLog('lead_deleted', p.id, {})
    }
    return result
  })
  ipcMain.handle('leads:deepScan', async (_, p) => runtime.handleIpcRequest('leads:deepScan', p))
  ipcMain.handle('leads:getNormalized', async (_, p) =>
    runtime.handleIpcRequest('leads:getNormalized', p)
  )
  ipcMain.handle('leads:getScreenshot', async (_, p) =>
    runtime.handleIpcRequest('leads:getScreenshot', p)
  )
  ipcMain.handle('browser:extractLead', async (_, p) =>
    runtime.handleIpcRequest('browser:extractLead', p)
  )

  // Single, user-provided proxy per profile — not rotation, not a bundled
  // proxy pool. The user supplies their own address (e.g. a corporate
  // proxy or a VPN's SOCKS endpoint they already have); this just wires
  // Electron's own session.setProxy() to that one address.
  ipcMain.handle('browser:setProxy', async (_, { partition, proxyRules }) => {
    try {
      const ses = session.fromPartition(partition)
      if (!proxyRules) {
        await ses.setProxy({ mode: 'direct' })
        return { ok: true }
      }
      await ses.setProxy({ proxyRules })
      return { ok: true }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('browser:pickExtensionFolder', async () => {
    const { filePaths, canceled } = await dialog.showOpenDialog({
      title: 'Select an unpacked extension folder (must contain manifest.json)',
      properties: ['openDirectory']
    })
    if (canceled || !filePaths[0]) return { ok: false, error: 'Canceled' }
    const dir = filePaths[0]
    if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
      return {
        ok: false,
        error:
          "That folder has no manifest.json — pick the extension's root folder (the one containing manifest.json), not a parent or subfolder."
      }
    }
    try {
      const ses = session.fromPartition(BROWSER_PARTITION)
      const ext = await ses.extensions.loadExtension(dir, { allowFileAccess: true })
      const paths = loadExtensionPaths()
      if (!paths.includes(dir)) {
        paths.push(dir)
        saveExtensionPaths(paths)
      }
      return {
        ok: true,
        extension: { id: ext.id, name: ext.name, version: ext.version, path: dir }
      }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('browser:listExtensions', () => {
    const ses = session.fromPartition(BROWSER_PARTITION)
    return ses.extensions
      .getAllExtensions()
      .map((e) => ({ id: e.id, name: e.name, version: e.version, path: e.path }))
  })

  ipcMain.handle('inspector:analyze', async (_, { html, headers = {}, domain }) => {
    try {
      const technologies = await analyzeHTML(html, headers, domain)
      return { ok: true, technologies }
    } catch (e) {
      return { ok: false, error: String(e.message || e), technologies: [] }
    }
  })

  ipcMain.handle('browser:getReadableContent', async (_, { html }) => {
    try {
      const { Readability } = require('@mozilla/readability')
      const { JSDOM } = require('jsdom')
      const dom = new JSDOM(html)
      const reader = new Readability(dom.window.document)
      const article = reader.parse()
      if (!article || !article.content)
        return { ok: false, error: 'Could not extract readable content' }
      return { ok: true, content: article.content }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('health:checkWebsite', async (_, { url }) => {
    try {
      const result = await checkWebsiteHealth(url)
      return { ok: true, ...result }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('health:checkMultipleLeads', async (_, { leads }) => {
    try {
      const results = await checkMultipleLeadsHealth(leads)
      return { ok: true, results }
    } catch (e) {
      return { ok: false, error: String(e.message || e), results: {} }
    }
  })

  ipcMain.handle('analyzeHTML', async (_, { html, domain }) => {
    try {
      const technologies = await analyzeHTML(html, {}, domain)
      return { ok: true, technologies }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('validation:validatePhone', (_, { phone, region = 'US' }) => {
    try {
      const result = validatePhone(phone, region)
      return { ok: true, result }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('validation:isPhoneValid', (_, { phone, region = 'US' }) => {
    try {
      const isValid = isPhoneValid(phone, region)
      return { ok: true, isValid }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('validation:isEmailValid', (_, { email }) => {
    try {
      const isValid = isEmailValid(email)
      return { ok: true, isValid }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('validation:parseAddress', (_, { address }) => {
    try {
      const result = parseAddressString(address)
      return { ok: true, result }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('validation:validateLead', (_, { lead }) => {
    try {
      const result = validateLead(lead)
      return { ok: true, result }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('leads:findDuplicates', async (_, { leadId, threshold = 0.7 }) => {
    try {
      const leads = await runtime.handleIpcRequest('leads:getAll')
      const targetLead = leads.find((l) => l.id === leadId)
      if (!targetLead) return { ok: false, error: 'Lead not found', duplicates: [] }
      const duplicates = findDuplicates(targetLead, leads, threshold)
      return { ok: true, duplicates }
    } catch (e) {
      return { ok: false, error: String(e.message || e), duplicates: [] }
    }
  })

  ipcMain.handle('leads:mergeDuplicates', async (_, { primaryId, secondaryId }) => {
    try {
      const leads = await runtime.handleIpcRequest('leads:getAll')
      const primary = leads.find((l) => l.id === primaryId)
      const secondary = leads.find((l) => l.id === secondaryId)
      if (!primary || !secondary) return { ok: false, error: 'One or both leads not found' }
      const merged = mergeLeads([primary, secondary])
      await runtime.handleIpcRequest('leads:update', { id: primaryId, fields: merged })
      await runtime.handleIpcRequest('leads:delete', secondaryId)
      return { ok: true, merged }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('leads:suggestMerges', async (_, { threshold } = {}) => {
    try {
      const leads = await runtime.handleIpcRequest('leads:getAll')
      const suggestions = suggestMerges(leads, threshold || 0.7)
      return { ok: true, suggestions }
    } catch (e) {
      return { ok: false, error: String(e.message || e), suggestions: [] }
    }
  })

  ipcMain.handle('crawl:planDomainCrawl', async (_, { domain }) => {
    try {
      const plan = await planDomainCrawl(domain)
      return { ok: true, plan, summary: summarizeCrawlPlan(plan) }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('leads:detectChanges', async (_, { previousLead, currentLead }) => {
    try {
      const result = detectLeadChanges(previousLead, currentLead)
      return { ok: true, changes: result }
    } catch (e) {
      return { ok: false, error: String(e.message || e), changes: {} }
    }
  })

  ipcMain.handle('web:detectChanges', async (_, { previousHtml, currentHtml }) => {
    try {
      const result = detectWebsiteChanges(previousHtml, currentHtml)
      return { ok: true, changes: result }
    } catch (e) {
      return { ok: false, error: String(e.message || e), changes: {} }
    }
  })

  ipcMain.handle('browser:showDownloadInFolder', (_, savePath) => {
    if (savePath && fs.existsSync(savePath)) shell.showItemInFolder(savePath)
    return { ok: true }
  })

  ipcMain.handle('browser:removeExtension', (_, extensionId) => {
    const ses = session.fromPartition(BROWSER_PARTITION)
    const ext = ses.extensions.getAllExtensions().find((e) => e.id === extensionId)
    try {
      ses.extensions.removeExtension(extensionId)
      if (ext) {
        const paths = loadExtensionPaths().filter((p) => p !== ext.path)
        saveExtensionPaths(paths)
      }
      return { ok: true }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })
  ipcMain.handle('queue:list', async () => runtime.handleIpcRequest('queue:list'))
  ipcMain.handle('queue:advance', async (_, p) => runtime.handleIpcRequest('queue:advance', p))
  ipcMain.handle('queue:generatePitch', async (_, p) =>
    runtime.handleIpcRequest('queue:generatePitch', p)
  )
  ipcMain.handle('queue:addManual', async (_, p) => runtime.handleIpcRequest('queue:addManual', p))
  ipcMain.handle('bulk:startDeepScan', async (_, p) =>
    runtime.handleIpcRequest('bulk:startDeepScan', p)
  )
  ipcMain.handle('bulk:status', async () => runtime.handleIpcRequest('bulk:status'))
  ipcMain.handle('bulk:cancel', async () => runtime.handleIpcRequest('bulk:cancel'))
  ipcMain.handle('bulk:delete', async (_, p) => runtime.handleIpcRequest('bulk:delete', p))
  ipcMain.handle('bulk:tag', async (_, p) => runtime.handleIpcRequest('bulk:tag', p))
  ipcMain.handle('system:openExternal', async (_, url) => {
    // One-click "Open Website" / "Google Maps" — only ever opens a URL the
    // user already had on file for a lead, never arbitrary renderer input.
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url))
      return { ok: false, error: 'Invalid URL' }
    try {
      await shell.openExternal(url)
      return { ok: true }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })
  ipcMain.on('window:minimize', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize())
  ipcMain.on('window:maximize', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
  ipcMain.on('window:close', (e) => BrowserWindow.fromWebContents(e.sender)?.close())
  ipcMain.handle(
    'window:isMaximized',
    (e) => BrowserWindow.fromWebContents(e.sender)?.isMaximized() ?? false
  )
  ipcMain.handle('window:toggleAlwaysOnTop', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return false
    const isAlwaysOnTop = !win.isAlwaysOnTop()
    win.setAlwaysOnTop(isAlwaysOnTop)
    return isAlwaysOnTop
  })
  ipcMain.handle(
    'window:isAlwaysOnTop',
    (e) => BrowserWindow.fromWebContents(e.sender)?.isAlwaysOnTop() ?? false
  )
  // A <webview> guest's compositor surface sometimes never repaints after
  // its container is resized by a collapsing/expanding layout panel (the
  // guest is a separate process — the renderer resizing its CSS box gives
  // Chromium no signal to recomposite). invalidate() forces a fresh frame;
  // this is called by BrowserModule after panel resize/collapse/expand.
  ipcMain.on('browser:invalidateView', (_, webContentsId) => {
    const wc = webContents.fromId(webContentsId)
    if (wc && !wc.isDestroyed()) wc.invalidate()
  })

  // Dev-only manual reload — renderer HMR is automatic, but main-process
  // changes need a full relaunch; this gives the UI a fallback button for
  // that instead of the user closing/reopening the app by hand.
  ipcMain.handle('dev:reload', () => {
    if (!process.env.VITE_DEV_SERVER_URL) return { ok: false, error: 'Not in dev mode' }
    app.relaunch()
    app.exit(0)
    return { ok: true }
  })
  ipcMain.handle('dev:isDevMode', () => !!process.env.VITE_DEV_SERVER_URL)

  ipcMain.handle('notification:show', (_, { title, body, icon }) => {
    try {
      const notif = new Notification({
        title: title || 'Agency OS',
        body: body || '',
        icon: icon,
        timeoutType: 'default'
      })
      notif.show()
      return { ok: true }
    } catch (e) {
      log.warn('[Notification]', e)
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('blacklist:add', async (_, p) => runtime.handleIpcRequest('blacklist:add', p))
  ipcMain.handle('blacklist:remove', async (_, p) =>
    runtime.handleIpcRequest('blacklist:remove', p)
  )
  ipcMain.handle('blacklist:list', async () => runtime.handleIpcRequest('blacklist:list'))
  ipcMain.handle('blacklist:check', async (_, p) => runtime.handleIpcRequest('blacklist:check', p))
  ipcMain.handle('theme:get', async (_, p) => runtime.handleIpcRequest('theme:get', p))
  ipcMain.handle('theme:save', async (_, p) => runtime.handleIpcRequest('theme:save', p))
  ipcMain.handle('settings:get', async (_, p) => runtime.handleIpcRequest('settings:get', p))
  ipcMain.handle('settings:save', async (_, p) => runtime.handleIpcRequest('settings:save', p))

  // Windows/macOS "run at login" toggle — a real OS-level setting, not
  // something we can fake by writing to settings.json, so it goes through
  // app.setLoginItemSettings directly rather than the runtime's JSON store.
  ipcMain.handle('app:getLaunchAtStartup', () => app.getLoginItemSettings().openAtLogin)
  ipcMain.handle('app:setLaunchAtStartup', (_, enabled) => {
    app.setLoginItemSettings({ openAtLogin: !!enabled, path: process.execPath })
    return app.getLoginItemSettings().openAtLogin
  })

  // App Lock
  ipcMain.handle('appLock:isEnabled', () => isAppLockEnabled())
  ipcMain.handle('appLock:validate', (_, pin) => verifyAppLock(pin))
  ipcMain.handle('appLock:setup', (_, pin) => setupAppLock(pin))
  ipcMain.handle('appLock:disable', (_, pin) => disableAppLock(pin))

  ipcMain.handle('diagnostics:get', async (_, p) => runtime.handleIpcRequest('diagnostics:get', p))
  ipcMain.handle('replies:check', async () => checkRepliesAndNotify())

  ipcMain.on('spoof:getSync', (e) => {
    e.returnValue = runtime.getState().spoofConfig
  })

  ipcMain.handle('files:exportCsv', async (_, leadIds) => {
    let leads = await runtime.handleIpcRequest('leads:getAll')
    if (Array.isArray(leadIds) && leadIds.length) {
      const idSet = new Set(leadIds)
      leads = leads.filter((l) => idSet.has(l.id))
    }
    if (!leads.length) return { ok: false, error: 'No leads to export' }
    const { filePath, canceled } = await dialog.showSaveDialog({
      defaultPath: `leads-export-${new Date().toISOString().slice(0, 10)}.csv`,
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    })
    if (canceled || !filePath) return { ok: false, error: 'Export canceled' }
    try {
      // closeProbability/revenueLow/revenueHigh aren't columns on the lead
      // row itself — they're computed on demand by the same deterministic
      // rule engine the UI uses, applied here at export time so the CSV
      // always reflects current rules rather than a stale snapshot.
      const ruledLeads = leads.map((lead) => applyRules(lead))
      fs.writeFileSync(filePath, stringifyCsv(ruledLeads, LEAD_CSV_HEADERS), 'utf-8')
      return { ok: true, filePath, count: leads.length }
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('files:importCsv', async () => {
    const { filePaths, canceled } = await dialog.showOpenDialog({
      filters: [{ name: 'CSV', extensions: ['csv'] }],
      properties: ['openFile']
    })
    if (canceled || !filePaths[0]) return { ok: false, error: 'Import canceled' }
    let rows
    try {
      rows = parseCsv(fs.readFileSync(filePaths[0], 'utf-8'))
    } catch (e) {
      return { ok: false, error: String(e.message || e) }
    }
    let inserted = 0
    for (const row of rows) {
      if (!row.businessName) continue
      const result = await runtime.handleIpcRequest('leads:capture', {
        ...row,
        leadSource: row.leadSource || 'csv-import'
      })
      if (result && result.inserted) inserted++
    }
    return { ok: true, count: rows.length, inserted }
  })
}

// Runs the inbox check and, if anything new came in, pushes it straight to
// the renderer — this is what makes reply detection "automatic" rather than
// something the user has to remember to click.
async function checkRepliesAndNotify() {
  const result = await runtime.handleIpcRequest('replies:check')
  const win = runtime.getState().mainWindow
  if (result && result.newReplies && result.newReplies.length && win && !win.isDestroyed()) {
    win.webContents.send('replies:new', result.newReplies)
  }
  return result
}

let replyPollTask = null
let dailyJobTask = null

function startReplyPolling() {
  if (replyPollTask) return
  // Run every 3 minutes: */3 * * * *
  replyPollTask = cron.schedule('*/3 * * * *', () => {
    checkRepliesAndNotify().catch(() => {
      /* errors are already recorded via runtime.recordError */
    })
  })
}

function stopReplyPolling() {
  if (replyPollTask) {
    replyPollTask.stop()
    replyPollTask.destroy()
    replyPollTask = null
  }
}

function startDailyJobScheduler() {
  if (dailyJobTask) return
  const run = () => runtime.handleIpcRequest('automation:runDailyJob').catch(() => {})
  run() // also check once on startup — covers "app wasn't open at the right hour"
  // Run every hour on the hour: 0 * * * *
  dailyJobTask = cron.schedule('0 * * * *', run)
}

function stopDailyJobScheduler() {
  if (dailyJobTask) {
    dailyJobTask.stop()
    dailyJobTask.destroy()
    dailyJobTask = null
  }
}

app.on('before-quit', () => {
  stopReplyPolling()
  stopDailyJobScheduler()
  if (runtime) runtime.shutdown()
  require('./browserEngine').destroy()
})

app.on('window-all-closed', () => {
  stopReplyPolling()
  stopDailyJobScheduler()
  if (runtime) runtime.shutdown()
  require('./browserEngine').destroy()
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
