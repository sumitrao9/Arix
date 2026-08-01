import { ipcMain, session, app } from 'electron'
import Store from 'electron-store'
import { TabManager } from './tab-manager'
import { WorkspaceManager } from './workspace-manager'
import { SessionManager } from './session-manager'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import {
  SCRAPE_PAGE_JS,
  AUTO_SCROLL_JS,
  HOVER_JS,
  DETECT_CAPTCHA_JS,
  UNIVERSAL_SCRAPE_JS,
  UNIVERSAL_AUTO_SCROLL_JS,
  UNIVERSAL_NEXT_PAGE_JS,
  UNIVERSAL_DISMISS_JS
} from './pageScraper'
import { db } from './db/client'
import {
  workspaces,
  history as historySchema,
  leads,
  blacklist,
  jobQueue,
  emailAccounts,
  threads,
  messages,
  scoringRules,
  browserProfiles,
  browserExtensions,
  proxyPool,
  dashboardWidgets,
  credentialsVault,
  directoryWatcher,
  executionLogs,
  cronSchedules,
  attachments
} from './db/schema'
import { GitService } from './services/git'
import { loadUnpackedExtension } from './extension-loader'
import { planDomainCrawl } from './services/crawler'
import { EncryptionService } from './services/encryption'
import { AutomationService } from './services/automation'
import { JobQueue } from './job-queue'
import { enrichLeadData } from './services/enricher'
import { mergeLeads, computeSimilarity, extractDomain, extractEmailDomain } from './services/dedupe'
import { DedupeWorkerPool } from './services/dedupe-pool'
import { EmailAccountManager } from './services/email-account-manager'
import { MailEngine } from './services/mail-engine'
import { verifyEmail } from './services/email-verification'
import { runGoogleOAuthFlow } from './services/oauth/google'
import { runOutlookOAuthFlow } from './services/oauth/outlook'
import { AppLockService } from './services/app-lock'
import { HealthService } from './services/health'
import { ScreenshotService } from './services/screenshot'
import { leadSchema } from '../shared/validation'
import { randomUUID } from 'crypto'
import { eq as eqDrizzle, count, sql, and, desc } from 'drizzle-orm'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface ActiveDownload {
  id: string
  filename: string
  progress: number
  state: 'progressing' | 'completed' | 'cancelled' | 'interrupted'
}
const activeDownloads = new Map<string, ActiveDownload>()

export function isSafePath(targetPath: string): boolean {
  if (!targetPath || targetPath.includes('\0')) return false

  const basePath = path.resolve(app.getPath('userData'))
  const resolved = path.resolve(targetPath)

  const relative = path.relative(basePath, resolved)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return false
  }

  return true
}

export function setupIpcHandlers(
  tabManager: TabManager,
  workspaceManager: WorkspaceManager,
  sessionManager: SessionManager
) {
  // Remove all previously registered handlers to prevent double-registration on hot-reload
  const ALL_CHANNELS = [
    'downloads:list',
    'automations:load',
    'automations:save',
    'tab:create',
    'tab:activate',
    'tab:destroy',
    'tab:navigate',
    'tab:updateBounds',
    'session:configure',
    'email-accounts:list',
    'email-accounts:add',
    'email-accounts:sync',
    'email-accounts:delete',
    'email-accounts:verify',
    'email:oauth:google',
    'email:oauth:outlook',
    'email:verify',
    'leads:deep-enrich',
    'leads:generate-proposal',
    'leads:auto-note',
    'threads:list',
    'messages:list',
    'email:send',
    'leads:listDuplicates',
    'leads:merge',
    'leads:list',
    'leads:add',
    'leads:update',
    'leads:delete',
    'leads:importCSV',
    'leads:enrich',
    'leads:dedupe',
    'leads:validateEmails',
    'leads:clear',
    'sys:getStats',
    'workspace:save',
    'workspace:load',
    'workspace:list',
    'history:list',
    'history:add',
    'history:clear',
    'extension:load',
    'fs:listDirectory',
    'fs:readFile',
    'fs:writeFile',
    'browser:scrape',
    'browser:readerMode',
    'browser:screenshot',
    'browser:autoScrape',
    'browser:stopAutoScrape',
    'messages:listSent',
    'scoring:getRules',
    'scoring:saveRules',
    'blacklist:list',
    'blacklist:add',
    'blacklist:importFile',
    'blacklist:delete',
    'jobs:list',
    'jobs:retry',
    'crawler:plan',
    'templates:list',
    'templates:save',
    'notes:list',
    'notes:save',
    'notes:read',
    'notes:delete',
    'assets:list',
    'assets:upload',
    'assets:delete',
    'db:backup',
    'db:restore',
    'db:migrate',
    'git:status',
    'git:log',
    'git:getCredentials',
    'git:saveCredentials',
    'git:commitAndPush',
    'loadExtension',
    'terminal:create',
    'terminal:input',
    'terminal:resize',
    'terminal:kill',
    'plugin:install',
    'plugin:list',
    'plugin:uninstall',
    'reports:emailStats',
    'settings:saveKeys',
    'settings:getKeys',
    'settings:testConnection',
    'settings:import',
    'settings:reset',
    'appLock:isEnabled',
    'appLock:setup',
    'appLock:validate',
    'appLock:disable',
    'health:checkWebsite',
    'health:checkMultipleLeads',
    'leads:captureScreenshot',
    'tab:toggleDevTools'
  ]
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  // Bind download monitoring event listener
  session.defaultSession.on('will-download', (event, item) => {
    const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const filename = item.getFilename()

    activeDownloads.set(id, {
      id,
      filename,
      progress: 0,
      state: 'progressing'
    })

    item.on('updated', (event, state) => {
      if (state === 'interrupted') {
        activeDownloads.set(id, { id, filename, progress: 0, state: 'interrupted' })
      } else if (state === 'progressing') {
        const received = item.getReceivedBytes()
        const total = item.getTotalBytes()
        const progress = total > 0 ? Math.round((received / total) * 100) : 0
        activeDownloads.set(id, { id, filename, progress, state: 'progressing' })
      }
    })

    item.once('done', (event, state) => {
      activeDownloads.set(id, {
        id,
        filename,
        progress: state === 'completed' ? 100 : 0,
        state: state === 'completed' ? 'completed' : 'cancelled'
      })
    })
  })

  ipcMain.handle('downloads:list', () => {
    return Array.from(activeDownloads.values())
  })

  ipcMain.handle('automations:load', () => {
    return store.get('automations') || { nodes: [], connections: [] }
  })

  ipcMain.handle('automations:save', (_, data) => {
    store.set('automations', data)
    return { success: true }
  })

  ipcMain.handle('tab:create', (_, { url, profileId, isIncognito }) => {
    // If incognito is requested, generate a transient profileId if not already defined as transient
    const actualProfileId = isIncognito
      ? `incognito-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      : profileId || 'default'
    return tabManager.createTab(url, actualProfileId)
  })
  ipcMain.handle('tab:activate', (_, { id }) => tabManager.activateTab(id))
  ipcMain.handle('tab:destroy', (_, { id }) => tabManager.destroyTab(id))
  ipcMain.handle('tab:navigate', (_, { id, url }) => tabManager.navigate(id, url))
  ipcMain.handle('tab:updateBounds', (_, rect) => tabManager.updateBounds(rect))
  ipcMain.handle('tab:toggleDevTools', (_, { id }) => {
    // Retrieve view contents and toggle Developer Tools
    // @ts-ignore
    const view = tabManager.views.get(id)
    if (view) {
      if (view.webContents.isDevToolsOpened()) {
        view.webContents.closeDevTools()
      } else {
        view.webContents.openDevTools({ mode: 'bottom' })
      }
      return { success: true, opened: view.webContents.isDevToolsOpened() }
    }
    return { success: false, error: 'Tab view not found' }
  })

  ipcMain.handle('session:configure', async (_, { profileId, config }) => {
    try {
      await sessionManager.configureSession(profileId, config)
      return { success: true }
    } catch (e: any) {
      console.error('session:configure error', e)
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('leads:listDuplicates', async () => {
    try {
      const leadsList = await db.select().from(leads)
      const pool = new DedupeWorkerPool()
      const groups = await pool.findDuplicateGroups(leadsList)

      const leadMap = new Map(leadsList.map((l) => [l.id, l]))
      const candidates: any[] = []
      groups.forEach((group, idx) => {
        if (group.leadIds.length >= 2) {
          const l1 = leadMap.get(group.leadIds[0])
          const l2 = leadMap.get(group.leadIds[1])
          if (!l1 || !l2) return
          const matchFields: string[] = []
          if (
            l1.businessName &&
            l2.businessName &&
            computeSimilarity(l1.businessName, l2.businessName) >= 0.7
          ) {
            matchFields.push('Business Name')
          }
          if (l1.website && l2.website && extractDomain(l1.website) === extractDomain(l2.website)) {
            matchFields.push('Website')
          }
          if (
            l1.email &&
            l2.email &&
            extractEmailDomain(l1.email) === extractEmailDomain(l2.email)
          ) {
            matchFields.push('Email')
          }

          candidates.push({
            id: `dup-${idx}-${Date.now()}`,
            lead1: {
              id: l1.id,
              name: l1.businessName,
              website: l1.website || '',
              email: l1.email || ''
            },
            lead2: {
              id: l2.id,
              name: l2.businessName,
              website: l2.website || '',
              email: l2.email || ''
            },
            similarity: Math.round(group.similarity * 100),
            matchFields: matchFields.length > 0 ? matchFields : ['Business Name'],
            suggested: 'merge'
          })
        }
      })

      return candidates
    } catch (e: any) {
      console.error('leads:listDuplicates error', e)
      return []
    }
  })

  ipcMain.handle('leads:merge', async (_, { lead1Id, lead2Id }) => {
    try {
      const lead1 = (await db.select().from(leads).where(eqDrizzle(leads.id, lead1Id)))[0]
      const lead2 = (await db.select().from(leads).where(eqDrizzle(leads.id, lead2Id)))[0]
      if (!lead1 || !lead2) throw new Error('Leads not found')

      const mergedLead = mergeLeads([lead1, lead2])

      // Parse and format for Zod validation (tags and history logs are raw arrays)
      const parsedTags = mergedLead.tags
        ? typeof mergedLead.tags === 'string'
          ? JSON.parse(mergedLead.tags)
          : mergedLead.tags
        : []
      const validationPayload = {
        ...mergedLead,
        tags: parsedTags,
        companySize: mergedLead.companySize || 'unknown',
        priority: mergedLead.priority || 'B',
        status: mergedLead.status || 'New'
      }

      // Execute Zod Schema Validation
      leadSchema.parse(validationPayload)

      await db
        .update(leads)
        .set({
          website: mergedLead.website,
          phone: mergedLead.phone,
          email: mergedLead.email,
          address: mergedLead.address,
          category: mergedLead.category,
          tags:
            typeof mergedLead.tags === 'string' ? mergedLead.tags : JSON.stringify(mergedLead.tags),
          history:
            typeof mergedLead.history === 'string'
              ? mergedLead.history
              : JSON.stringify(mergedLead.history),
          notes: mergedLead.notes,
          updatedAt: Date.now()
        })
        .where(eqDrizzle(leads.id, lead1Id))

      await db.delete(leads).where(eqDrizzle(leads.id, lead2Id))

      return { success: true }
    } catch (e: any) {
      console.error('leads:merge error', e)
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('sys:getStats', async () => {
    try {
      return {
        totalMem: os.totalmem(),
        freeMem: os.freemem(),
        cpus: os.cpus(),
        loadAvg: os.loadavg(),
        uptime: os.uptime()
      }
    } catch (e) {
      console.error('sys:getStats error', e)
      return null
    }
  })

  ipcMain.handle('workspace:save', (_, { id, name, layoutJson, tabsJson }) =>
    workspaceManager.saveWorkspace(id, name, layoutJson, tabsJson)
  )
  ipcMain.handle('workspace:load', (_, { id }) => workspaceManager.loadWorkspace(id))

  ipcMain.handle('workspace:list', async () => {
    return await db.select().from(workspaces)
  })

  ipcMain.handle('history:list', async () => {
    const { desc } = require('drizzle-orm')
    return await db.select().from(historySchema).orderBy(desc(historySchema.visitedAt)).limit(100)
  })

  ipcMain.handle('history:add', async (_, { url, title }) => {
    try {
      const id = `h-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
      await db.insert(historySchema).values({
        id,
        url,
        title,
        visitedAt: Date.now()
      })
      try {
        ;(db as any).$client
          .prepare(
            'INSERT INTO history_index(rowid, url, title, visited_at) VALUES ((SELECT rowid FROM history WHERE id = ?), ?, ?, ?)'
          )
          .run(id, url, title, Date.now())
      } catch {}
      return { success: true }
    } catch (e: any) {
      console.error('history:add error', e)
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('history:search', async (_, { query, limit = 50 }) => {
    try {
      const rows = (db as any).$client
        .prepare(
          `SELECT rowid, url, title, visited_at FROM history_index WHERE history_index MATCH ? ORDER BY rank LIMIT ?`
        )
        .all(query, limit)
      return rows
    } catch (e: any) {
      console.error('history:search error', e)
      return []
    }
  })

  ipcMain.handle('history:clear', async () => {
    try {
      await db.delete(historySchema)
      try {
        ;(db as any).$client.exec('DELETE FROM history_index')
      } catch {}
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle(
    'db:get-aggregates',
    async (_, { table, groupBy, aggregate = 'count', whereClause }) => {
      try {
        const allowedTables = ['leads', 'messages', 'email_accounts', 'execution_logs']
        const allowedAggregates = ['count', 'sum', 'avg']
        if (!allowedTables.includes(table) || !allowedAggregates.includes(aggregate)) {
          return { success: false, error: 'Invalid table or aggregate function' }
        }

        let sqlText = `SELECT ${groupBy || '1'} as group_value, ${aggregate}(*) as value FROM ${table}`
        if (whereClause) {
          sqlText += ` WHERE ${whereClause}`
        }
        if (groupBy) {
          sqlText += ` GROUP BY ${groupBy} ORDER BY value DESC`
        }
        sqlText += ' LIMIT 100'

        const rows = (db as any).$client.prepare(sqlText).all()
        return { success: true, rows }
      } catch (e: any) {
        console.error('db:get-aggregates error', e)
        return { success: false, error: e.message }
      }
    }
  )

  ipcMain.handle('extension:load', async () => {
    return await loadUnpackedExtension()
  })

  ipcMain.handle('fs:listDirectory', async (_, { path: dirPath }: { path: string }) => {
    try {
      let targetPath = dirPath
      if (dirPath === '~') {
        targetPath = os.homedir()
      }
      if (!isSafePath(targetPath)) {
        return { success: false, error: 'Access Denied: Path escapes security boundaries.' }
      }

      if (!fs.existsSync(targetPath)) return []
      const entries = fs.readdirSync(targetPath, { withFileTypes: true })
      return entries
        .map((e) => ({
          name: e.name,
          isDirectory: e.isDirectory(),
          path: path.join(targetPath, e.name)
        }))
        .sort((a, b) => {
          if (a.isDirectory && !b.isDirectory) return -1
          if (!a.isDirectory && b.isDirectory) return 1
          return a.name.localeCompare(b.name)
        })
    } catch (err) {
      console.error(err)
      return []
    }
  })

  ipcMain.handle('fs:readFile', async (_, { path: filePath }: { path: string }) => {
    try {
      if (!isSafePath(filePath)) {
        return { success: false, error: 'Access Denied: Path escapes security boundaries.' }
      }
      return await fs.promises.readFile(filePath, 'utf-8')
    } catch (err: any) {
      console.error(err)
      return { error: err.message }
    }
  })

  ipcMain.handle(
    'fs:writeFile',
    async (_, { path: filePath, content }: { path: string; content: string }) => {
      try {
        if (!isSafePath(filePath)) {
          return { success: false, error: 'Access Denied: Path escapes security boundaries.' }
        }
        await fs.promises.writeFile(filePath, content, 'utf-8')
        return { success: true }
      } catch (err: any) {
        console.error(err)
        return { error: err.message }
      }
    }
  )

  ipcMain.handle('browser:scrape', async () => {
    return tabManager.executeScriptInActiveTab(SCRAPE_PAGE_JS)
  })

  // ─── Google Maps / Universal Auto-Scraper ───────────────────────────
  // Runs an N-round loop: dismiss-cookies → hover → scroll → extract → save leads.
  // After each round it emits 'browser:scrapeProgress' with live counts so the
  // renderer can update a live counter without polling.
  let autoScrapeActive = false

  ipcMain.handle('browser:stopAutoScrape', async () => {
    autoScrapeActive = false
    return { stopped: true }
  })

  ipcMain.handle(
    'browser:autoScrape',
    async (event, { maxRounds = 20, delayMs = 2500, useUniversal = false } = {}) => {
      autoScrapeActive = true
      const win = tabManager['win'] // access private win ref for renderer messaging
      const seenNames = new Set<string>()
      let totalSaved = 0
      let round = 0

      const emit = (data: object) => {
        try {
          win?.webContents?.send('browser:scrapeProgress', data)
        } catch {}
      }

      emit({ status: 'started', totalSaved: 0, round: 0 })

      try {
        // Dismiss cookie banners first
        await tabManager.executeScriptInActiveTab(UNIVERSAL_DISMISS_JS).catch(() => {})
        await new Promise((r) => setTimeout(r, 800))
      } catch {}

      while (autoScrapeActive && round < maxRounds) {
        round++
        emit({ status: 'running', round, totalSaved })

        // Check for CAPTCHA
        try {
          const hasCaptcha = await tabManager
            .executeScriptInActiveTab(DETECT_CAPTCHA_JS)
            .catch(() => false)
          if (hasCaptcha) {
            emit({
              status: 'captcha',
              round,
              totalSaved,
              message: 'CAPTCHA detected — please solve it manually and the scraper will resume.'
            })
            await new Promise((r) => setTimeout(r, 8000))
            continue
          }
        } catch {}

        // Hover over cards to trigger lazy-load
        try {
          await tabManager.executeScriptInActiveTab(HOVER_JS)
        } catch {}

        // Scroll the results panel
        try {
          if (useUniversal) {
            await tabManager.executeScriptInActiveTab(UNIVERSAL_AUTO_SCROLL_JS)
          } else {
            await tabManager.executeScriptInActiveTab(AUTO_SCROLL_JS)
          }
        } catch {}

        // Extract data from current page state
        let rows: any[] = []
        try {
          const raw = await tabManager.executeScriptInActiveTab(
            useUniversal ? UNIVERSAL_SCRAPE_JS : SCRAPE_PAGE_JS
          )
          rows = Array.isArray(raw) ? raw : raw?.rows || []
        } catch (e: any) {
          emit({ status: 'error', round, totalSaved, message: e.message })
        }

        // Save only new leads (dedup by businessName)
        let roundSaved = 0
        for (const item of rows) {
          if (!item.businessName || seenNames.has(item.businessName)) continue
          seenNames.add(item.businessName)
          try {
            const leadId = randomUUID()
            const dedupeKey = item.email || item.website || `${item.businessName}-${Date.now()}`
            await db.insert(leads).values({
              id: leadId,
              businessName: item.businessName || 'Scraped Business',
              website: item.website || null,
              email: item.email || null,
              phone: item.phone || null,
              address: item.address || null,
              category: item.category || null,
              leadSource: 'auto-scrape',
              status: 'new',
              dedupeKey,
              createdAt: Date.now(),
              updatedAt: Date.now()
            })
            const q = (global as any).jobQueue || new JobQueue()
            await AutomationService.handleNewLead(leadId, q)

            roundSaved++
            totalSaved++
          } catch {}
        }

        emit({ status: 'running', round, totalSaved, roundSaved, rowsFound: rows.length })

        // For universal mode, try to navigate to next page if scroll is exhausted
        if (useUniversal && round > 2) {
          try {
            const nextUrl = await tabManager.executeScriptInActiveTab(UNIVERSAL_NEXT_PAGE_JS)
            if (nextUrl) {
              emit({ status: 'nextPage', round, totalSaved, url: nextUrl })
              await tabManager.navigate(tabManager['activeId']!, nextUrl)
              await new Promise((r) => setTimeout(r, delayMs + 1500))
              await tabManager.executeScriptInActiveTab(UNIVERSAL_DISMISS_JS).catch(() => {})
            }
          } catch {}
        }

        // Randomised delay between rounds
        const jitter = Math.random() * 800
        await new Promise((r) => setTimeout(r, delayMs + jitter))
      }

      autoScrapeActive = false
      emit({ status: 'completed', round, totalSaved })
      return { success: true, totalSaved, rounds: round }
    }
  )

  ipcMain.handle('browser:readerMode', async () => {
    const READER_JS = `
      (() => {
        const main = document.querySelector('main, article, [role="main"]') || document.body;
        const mainHTML = main.innerHTML;
        document.body.innerHTML = \`<div style="max-width:680px;margin:0 auto;padding:40px;font-size:18px;line-height:1.7;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">\${mainHTML}</div>\`;
        document.querySelectorAll('nav, header, footer, aside, script, style, img, iframe, ad-component').forEach(el => el.remove());
        document.body.style.background = '#0d0a1b';
      })();
    `
    return tabManager.executeScriptInActiveTab(READER_JS)
  })

  ipcMain.handle('browser:screenshot', async () => {
    const { app } = require('electron')
    // @ts-ignore
    const view = tabManager.views.get(tabManager.activeId)
    if (!view) return { success: false, error: 'No active view' }
    const image = await view.webContents.capturePage()
    const buffer = image.toPNG()
    const filename = `screenshot-${Date.now()}.png`
    const assetsDir = path.join(app.getPath('userData'), 'assets')
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true })
    }
    const savePath = path.join(assetsDir, filename)
    fs.writeFileSync(savePath, buffer)
    return { success: true, filename, url: `file://${savePath}` }
  })

  // --- Leads & Database IPC handlers ---
  ipcMain.handle('leads:list', async () => {
    return await db.select().from(leads)
  })

  ipcMain.handle('leads:importCSV', async (_, { content }) => {
    const lines = content.split(/\r?\n/)
    if (lines.length <= 1) return { success: false, error: 'Empty or invalid CSV file' }

    // Parse header row
    const headers = lines[0].split(',').map((h: string) =>
      h
        .replace(/^["']|["']$/g, '')
        .trim()
        .toLowerCase()
    )

    // Find column indexes
    const businessNameIdx = headers.findIndex(
      (h: string) => h.includes('name') || h.includes('business')
    )
    const websiteIdx = headers.findIndex((h: string) => h.includes('site') || h.includes('web'))
    const emailIdx = headers.findIndex((h: string) => h.includes('mail'))
    const phoneIdx = headers.findIndex((h: string) => h.includes('phone') || h.includes('tel'))
    const addressIdx = headers.findIndex(
      (h: string) => h.includes('address') || h.includes('location') || h.includes('addr')
    )
    const categoryIdx = headers.findIndex(
      (h: string) => h.includes('category') || h.includes('niche')
    )

    if (businessNameIdx === -1) {
      return { success: false, error: 'Could not find Business Name column' }
    }

    let imported = 0
    let skipped = 0

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue

      // Handle simple comma separation (ignoring quoted commas for lightweight helper)
      const cells = line
        .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
        .map((c) => c.replace(/^["']|["']$/g, '').trim())
      if (cells.length <= businessNameIdx) continue

      const businessName = cells[businessNameIdx]
      if (!businessName) continue

      const website = websiteIdx !== -1 ? cells[websiteIdx] : null
      const email = emailIdx !== -1 ? cells[emailIdx] : null
      const phone = phoneIdx !== -1 ? cells[phoneIdx] : null
      const address = addressIdx !== -1 ? cells[addressIdx] : null
      const category = categoryIdx !== -1 ? cells[categoryIdx] : null

      const now = Date.now()
      const dedupeKey = email || website || `${businessName}-${now}`

      try {
        const id = randomUUID()
        await db.insert(leads).values({
          id,
          businessName,
          category,
          website,
          phone,
          email,
          address,
          leadSource: 'csv-import',
          dedupeKey,
          createdAt: now,
          updatedAt: now
        })
        imported++
      } catch (err) {
        skipped++
      }
    }

    return { success: true, imported, skipped }
  })

  ipcMain.handle('leads:add', async (_, leadData) => {
    const now = Date.now()

    // Check if duplicate exists by email or website
    let existingLead: any = null
    if (leadData.email) {
      const match = await db
        .select()
        .from(leads)
        .where(eqDrizzle(leads.email, leadData.email))
        .limit(1)
      if (match.length > 0) existingLead = match[0]
    }
    if (!existingLead && leadData.website) {
      const match = await db
        .select()
        .from(leads)
        .where(eqDrizzle(leads.website, leadData.website))
        .limit(1)
      if (match.length > 0) existingLead = match[0]
    }
    if (!existingLead && leadData.businessName) {
      const match = await db
        .select()
        .from(leads)
        .where(eqDrizzle(leads.businessName, leadData.businessName))
        .limit(1)
      if (match.length > 0) existingLead = match[0]
    }

    if (existingLead) {
      // Merge values into the existing lead record
      const updateData: any = {
        updatedAt: now
      }
      if (leadData.phone && !existingLead.phone) updateData.phone = leadData.phone
      if (leadData.email && !existingLead.email) updateData.email = leadData.email
      if (leadData.address && !existingLead.address) updateData.address = leadData.address
      if (leadData.category && !existingLead.category) updateData.category = leadData.category
      if (leadData.notes)
        updateData.notes = (existingLead.notes ? existingLead.notes + '\n' : '') + leadData.notes

      await db.update(leads).set(updateData).where(eqDrizzle(leads.id, existingLead.id))
      return { success: true, id: existingLead.id, merged: true }
    }

    const id = randomUUID()
    const dedupeKey =
      leadData.dedupeKey || leadData.website || leadData.email || `${leadData.businessName}-${now}`

    await db.insert(leads).values({
      id,
      businessName: leadData.businessName,
      category: leadData.category || null,
      website: leadData.website || null,
      phone: leadData.phone || null,
      email: leadData.email || null,
      address: leadData.address || null,
      googleMapsUrl: leadData.googleMapsUrl || null,
      rating: leadData.rating || null,
      reviewCount: leadData.reviewCount || 0,
      leadSource: leadData.leadSource || 'manual',
      dedupeKey,
      createdAt: now,
      updatedAt: now
    })

    const queue = (global as any).jobQueue || new JobQueue()
    await AutomationService.handleNewLead(id, queue)

    return { success: true, id }
  })

  ipcMain.handle('leads:enrich', async (_, { leadId }) => {
    await enrichLeadData(leadId)
    return { success: true }
  })

  ipcMain.handle('leads:deep-enrich', async (_, { leadId }) => {
    const result = await enrichLeadData(leadId)
    return result
  })

  ipcMain.handle('leads:generate-proposal', async (_, { leadId }) => {
    try {
      const leadArr = await db.select().from(leads).where(eqDrizzle(leads.id, leadId))
      const lead = leadArr[0]
      if (!lead) return { ok: false, error: 'Lead not found' }

      const customFields = lead.customFields ? JSON.parse(lead.customFields) : {}

      const { findOpportunities } = await import('./services/opportunity-analyzer')
      const { buildProposal } = await import('./services/recommendation-engine')

      const opportunities = findOpportunities(
        lead,
        customFields.techStack
          ? {
              detectedAt: customFields.techStack.detectedAt || '',
              categories: customFields.techStack.categories,
              flat: customFields.techStack.flat
            }
          : null,
        customFields.websiteAnalysis ? customFields.websiteAnalysis : null,
        customFields.businessProfile ? customFields.businessProfile : null
      )
      const proposal = buildProposal(opportunities)
      return { ok: true, proposal, opportunities }
    } catch (e: any) {
      console.error('leads:generate-proposal error:', e)
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('leads:auto-note', async (_, { leadId }) => {
    try {
      const leadArr = await db.select().from(leads).where(eqDrizzle(leads.id, leadId))
      const lead = leadArr[0]
      if (!lead) return { ok: false, error: 'Lead not found' }

      const customFields = lead.customFields ? JSON.parse(lead.customFields) : {}
      const { generateAutoNote } = await import('./services/auto-notes')

      const note = generateAutoNote(
        lead,
        customFields.scoreResult || { categories: {}, total: 0, hits: [] },
        customFields.opportunities || []
      )
      return { ok: true, note }
    } catch (e: any) {
      console.error('leads:auto-note error:', e)
      return { ok: false, error: String(e.message || e) }
    }
  })

  ipcMain.handle('scoring:getRules', async () => {
    let list = await db.select().from(scoringRules)

    // Seed default rules if empty
    if (list.length === 0) {
      const defaults = [
        {
          id: 'rule-1',
          conditionType: 'has_website',
          value: '',
          tag: 'Has Website',
          priority: 'B',
          points: 15
        },
        {
          id: 'rule-2',
          conditionType: 'phone_missing',
          value: '',
          tag: 'No Phone',
          priority: 'B',
          points: 10
        },
        {
          id: 'rule-3',
          conditionType: 'reviews_less',
          value: '20',
          tag: 'Low Reviews',
          priority: 'A',
          points: 15
        },
        {
          id: 'rule-4',
          conditionType: 'reviews_high',
          value: '150',
          tag: 'High Reviews',
          priority: 'B',
          points: 10
        },
        {
          id: 'rule-5',
          conditionType: 'no_email',
          value: '',
          tag: 'No Email Found',
          priority: 'C',
          points: 20
        },
        {
          id: 'rule-6',
          conditionType: 'no_ssl',
          value: '',
          tag: 'No SSL',
          priority: 'A',
          points: 12
        }
      ]
      for (const d of defaults) {
        await db.insert(scoringRules).values(d)
      }
      list = await db.select().from(scoringRules)
    }
    return list
  })

  ipcMain.handle('scoring:saveRules', async (_, { rules }) => {
    await db.delete(scoringRules)
    for (const rule of rules) {
      await db.insert(scoringRules).values({
        id: rule.id || `rule-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        conditionType: rule.conditionType,
        value: rule.value || '',
        tag: rule.tag,
        priority: rule.priority || 'B',
        points: Number(rule.points) || 10
      })
    }
    return { success: true }
  })

  ipcMain.handle('leads:validateEmails', async (_, { leadIds }) => {
    const dns = require('dns')
    const results: any[] = []
    let updated = 0

    for (const leadId of leadIds) {
      const leadArr = await db.select().from(leads).where(eqDrizzle(leads.id, leadId))
      const lead = leadArr[0]
      if (!lead || !lead.email) {
        results.push({ id: leadId, valid: false, reason: 'No email address' })
        continue
      }

      const domain = lead.email.split('@')[1]
      if (!domain) {
        results.push({ id: leadId, valid: false, reason: 'Invalid email domain format' })
        continue
      }

      try {
        const mxRecords = await dns.promises.resolveMx(domain)
        if (mxRecords && mxRecords.length > 0) {
          results.push({ id: leadId, valid: true })
        } else {
          // Add 'Bad Email' tag if no MX records
          let tagsArr: string[] = []
          try {
            tagsArr = JSON.parse(lead.tags || '[]')
          } catch {
            tagsArr = []
          }
          if (!tagsArr.includes('Bad Email')) {
            tagsArr.push('Bad Email')
            await db
              .update(leads)
              .set({
                tags: JSON.stringify(tagsArr),
                updatedAt: Date.now()
              })
              .where(eqDrizzle(leads.id, leadId))
            updated++
          }
          results.push({ id: leadId, valid: false, reason: 'No MX records' })
        }
      } catch (err: any) {
        let tagsArr: string[] = []
        try {
          tagsArr = JSON.parse(lead.tags || '[]')
        } catch {
          tagsArr = []
        }
        if (!tagsArr.includes('Bad Email')) {
          tagsArr.push('Bad Email')
          await db
            .update(leads)
            .set({
              tags: JSON.stringify(tagsArr),
              updatedAt: Date.now()
            })
            .where(eqDrizzle(leads.id, leadId))
          updated++
        }
        results.push({ id: leadId, valid: false, reason: 'MX check lookup failed' })
      }
    }
    return { success: true, results, updated }
  })

  ipcMain.handle('reports:emailStats', async () => {
    try {
      const totalRes = await db
        .select({ count: count() })
        .from(messages)
        .where(eqDrizzle(messages.direction, 'outbound'))
      const sent = totalRes[0]?.count || 0

      const repliedRes = await db
        .select({ count: count() })
        .from(messages)
        .where(eqDrizzle(messages.direction, 'inbound'))
      const replied = repliedRes[0]?.count || 0

      const failedRes = await db
        .select({ count: count() })
        .from(messages)
        .where(eqDrizzle(messages.status, 'failed'))
      const failed = failedRes[0]?.count || 0

      const delivered = sent - failed
      const replyRate = delivered > 0 ? Math.round((replied / delivered) * 100) : 0
      const failRate = sent > 0 ? Math.round((failed / sent) * 100) : 0

      return {
        sent,
        delivered,
        replied,
        failed,
        replyRate,
        failRate,
        opened: 0,
        clicked: 0,
        bounced: failed
      }
    } catch (e: any) {
      console.error('Failed to get reports emailStats:', e)
      return {
        sent: 0,
        delivered: 0,
        replied: 0,
        failed: 0,
        replyRate: 0,
        failRate: 0,
        opened: 0,
        clicked: 0,
        bounced: 0
      }
    }
  })

  ipcMain.handle('leads:dedupe', async () => {
    const leadsList = await db.select().from(leads)
    const pool = new DedupeWorkerPool()
    const groups = await pool.findDuplicateGroups(leadsList)
    const leadMap = new Map(leadsList.map((l) => [l.id, l]))

    let mergeCount = 0
    for (const group of groups) {
      if (group.leadIds.length > 1) {
        const groupLeads = group.leadIds.map((id) => leadMap.get(id)).filter(Boolean)
        if (groupLeads.length < 2) continue
        const merged = mergeLeads(groupLeads)
        await db
          .update(leads)
          .set({
            tags: JSON.stringify(merged.tags),
            history: JSON.stringify(merged.history),
            notes: merged.notes,
            website: merged.website,
            phone: merged.phone,
            email: merged.email,
            updatedAt: Date.now()
          })
          .where(eqDrizzle(leads.id, merged.id))

        const otherIds = group.leadIds.filter((id: string) => id !== merged.id)
        for (const oId of otherIds) {
          await db.delete(leads).where(eqDrizzle(leads.id, oId))
          mergeCount++
        }
      }
    }
    return { success: true, mergeCount }
  })

  // --- Blacklist IPC handlers ---
  ipcMain.handle('blacklist:list', async () => {
    return await db.select().from(blacklist)
  })

  ipcMain.handle('blacklist:add', async (_, { type, value, reason }) => {
    const now = Date.now()
    await db.insert(blacklist).values({
      id: randomUUID(),
      matchType: type,
      value,
      reason: reason || null,
      createdAt: now
    })
    return { success: true }
  })

  ipcMain.handle('blacklist:importFile', async (_, { content }) => {
    const lines = content
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter(Boolean)
    let imported = 0
    let skipped = 0
    const now = Date.now()

    for (const val of lines) {
      try {
        await db.insert(blacklist).values({
          id: randomUUID(),
          matchType: 'domain',
          value: val,
          reason: 'Bulk import from text file',
          createdAt: now
        })
        imported++
      } catch (err) {
        skipped++
      }
    }
    return { success: true, imported, skipped }
  })

  ipcMain.handle('blacklist:delete', async (_, { id }) => {
    await db.delete(blacklist).where(eqDrizzle(blacklist.id, id))
    return { success: true }
  })

  // --- Background Jobs & Logs ---
  ipcMain.handle('jobs:list', async () => {
    return await db.select().from(jobQueue)
  })

  ipcMain.handle('jobs:retry', async (_, { jobId }) => {
    await db
      .update(jobQueue)
      .set({
        status: 'queued',
        attempts: 0,
        runAt: Date.now()
      })
      .where(eqDrizzle(jobQueue.id, jobId))
    return { success: true }
  })

  // --- Crawl & Sitemap Discovery ---
  ipcMain.handle('crawler:plan', async (_, { domain }) => {
    return await planDomainCrawl(domain)
  })

  // --- Email Campaigns & Templates (Stored via ElectronStore) ---
  ipcMain.handle('templates:list', async () => {
    const store = new Store()
    return store.get('outreach_templates', [
      {
        id: 't1',
        name: 'Standard Proposal',
        subject: 'Partnership proposal for {{businessName}}',
        body: 'Hi,\n\nI noticed some web opportunities for {{businessName}} and would love to help.'
      }
    ])
  })

  ipcMain.handle('templates:save', async (_, { templates }) => {
    const store = new Store()
    store.set('outreach_templates', templates)
    return { success: true }
  })

  ipcMain.handle(
    'settings:saveKeys',
    async (
      _,
      {
        openRouterKey,
        openAiKey,
        openRouterModel,
        temperature,
        maxTokens,
        systemPrompt,
        googleOAuthClientId,
        googleOAuthClientSecret,
        outlookOAuthClientId,
        outlookOAuthClientSecret,
        outlookOAuthTenantId
      }
    ) => {
      const store = new Store()

      if (openRouterKey !== undefined) {
        const encrypted = openRouterKey ? EncryptionService.encrypt(openRouterKey) : ''
        store.set('arix-openrouter-api-key', encrypted)
      }
      if (openAiKey !== undefined) {
        const encrypted = openAiKey ? EncryptionService.encrypt(openAiKey) : ''
        store.set('arix-openai-api-key', encrypted)
      }
      if (openRouterModel !== undefined) store.set('arix-openrouter-model', openRouterModel)
      if (temperature !== undefined) store.set('arix-temperature', temperature)
      if (maxTokens !== undefined) store.set('arix-max-tokens', maxTokens)
      if (systemPrompt !== undefined) store.set('arix-system-prompt', systemPrompt)
      if (googleOAuthClientId !== undefined)
        store.set('arix-google-oauth-client-id', googleOAuthClientId)
      if (googleOAuthClientSecret !== undefined) {
        const encrypted = googleOAuthClientSecret
          ? EncryptionService.encrypt(googleOAuthClientSecret)
          : ''
        store.set('arix-google-oauth-client-secret', encrypted)
      }
      if (outlookOAuthClientId !== undefined)
        store.set('arix-outlook-oauth-client-id', outlookOAuthClientId)
      if (outlookOAuthClientSecret !== undefined) {
        const encrypted = outlookOAuthClientSecret
          ? EncryptionService.encrypt(outlookOAuthClientSecret)
          : ''
        store.set('arix-outlook-oauth-client-secret', encrypted)
      }
      if (outlookOAuthTenantId !== undefined)
        store.set('arix-outlook-oauth-tenant-id', outlookOAuthTenantId)

      return { success: true }
    }
  )

  ipcMain.handle('settings:getKeys', async () => {
    const store = new Store()

    const rawOrKey = (store.get('arix-openrouter-api-key') as string) || ''
    const rawOaiKey = (store.get('arix-openai-api-key') as string) || ''

    const rawGoogleSecret = (store.get('arix-google-oauth-client-secret') as string) || ''
    const rawOutlookSecret = (store.get('arix-outlook-oauth-client-secret') as string) || ''

    return {
      openRouterKey: rawOrKey ? EncryptionService.decrypt(rawOrKey) : '',
      openAiKey: rawOaiKey ? EncryptionService.decrypt(rawOaiKey) : '',
      openRouterModel: store.get('arix-openrouter-model') || 'meta-llama/llama-3-8b-instruct:free',
      temperature: store.get('arix-temperature') ?? 0.7,
      maxTokens: store.get('arix-max-tokens') ?? 1000,
      systemPrompt:
        store.get('arix-system-prompt') ||
        'You are an advanced cold outreach sales engineer. Write clear, personalized emails.',
      googleOAuthClientId: (store.get('arix-google-oauth-client-id') as string) || '',
      googleOAuthClientSecret: rawGoogleSecret ? EncryptionService.decrypt(rawGoogleSecret) : '',
      outlookOAuthClientId: (store.get('arix-outlook-oauth-client-id') as string) || '',
      outlookOAuthClientSecret: rawOutlookSecret ? EncryptionService.decrypt(rawOutlookSecret) : '',
      outlookOAuthTenantId: (store.get('arix-outlook-oauth-tenant-id') as string) || 'common'
    }
  })

  ipcMain.handle('settings:testConnection', async (_, { provider, key }) => {
    try {
      let url = ''
      let headers: Record<string, string> = { 'Content-Type': 'application/json' }
      let body: any = {}

      if (provider === 'openrouter') {
        url = 'https://openrouter.ai/api/v1/auth/key'
        headers['Authorization'] = `Bearer ${key}`
      } else {
        url = 'https://api.openai.com/v1/models'
        headers['Authorization'] = `Bearer ${key}`
      }

      const response = await fetch(url, { method: 'GET', headers })
      if (response.ok) {
        return { success: true }
      } else {
        const errText = await response.text()
        return {
          success: false,
          error: `API status: ${response.status} - ${errText || 'Unauthorized'}`
        }
      }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('settings:import', async (_, { config }) => {
    try {
      const store = new Store()
      const data = typeof config === 'string' ? JSON.parse(config) : config

      if (data.openRouterModel) store.set('arix-openrouter-model', data.openRouterModel)
      if (data.temperature !== undefined) store.set('arix-temperature', data.temperature)
      if (data.maxTokens !== undefined) store.set('arix-max-tokens', data.maxTokens)
      if (data.systemPrompt) store.set('arix-system-prompt', data.systemPrompt)

      if (data.openRouterKey) {
        store.set('arix-openrouter-api-key', EncryptionService.encrypt(data.openRouterKey))
      }
      if (data.openAiKey) {
        store.set('arix-openai-api-key', EncryptionService.encrypt(data.openAiKey))
      }

      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('settings:reset', async () => {
    const store = new Store()
    store.delete('arix-openrouter-api-key')
    store.delete('arix-openai-api-key')
    store.delete('arix-openrouter-model')
    store.delete('arix-temperature')
    store.delete('arix-max-tokens')
    store.delete('arix-system-prompt')
    return { success: true }
  })

  ipcMain.handle('openai:generateTemplate', async (_, { niche, targetAudience }) => {
    // 1. Prioritize OpenRouter API Key for free model generation
    const store = new Store()
    const openRouterKey =
      (store.get('arix-openrouter-api-key') as string) || process.env.OPENROUTER_API_KEY
    const openAiKey = (store.get('arix-openai-api-key') as string) || process.env.OPENAI_API_KEY

    if (!openRouterKey && !openAiKey) {
      // Premium copy fallback if no API keys are specified
      return {
        subject: `Quick question regarding website optimization for {{businessName}}`,
        body: `Hi there,\n\nI was looking at some local businesses in the ${niche || 'services'} space and noticed that {{businessName}} could double its conversions by improving mobile loading speed and adding an SSL certificate.\n\nWe specialize in setting this up in under 48 hours for ${targetAudience || 'local service providers'}.\n\nWould you be open to a quick 5-minute call this Thursday to review this?\n\nBest regards,\n[Your Name]`
      }
    }

    try {
      const prompt = `Write a high-converting cold email template for a B2B sales sequence targeting: "${targetAudience || 'prospects'}". The service niche is: "${niche || 'web development'}". Make sure to use the personalization tag "{{businessName}}" exactly as written. Return a JSON object containing exactly two keys: "subject" and "body". Do not wrap it in markdown formatting, return raw JSON string only.`

      let url = 'https://api.openai.com/v1/chat/completions'
      let headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      let requestBody: any = {
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7
      }

      if (openRouterKey) {
        // Use OpenRouter endpoint with free Llama-3 model
        url = 'https://openrouter.ai/api/v1/chat/completions'
        headers['Authorization'] = `Bearer ${openRouterKey}`
        headers['HTTP-Referer'] = 'https://arix.local'
        headers['X-Title'] = 'Arix Personal OS'
        requestBody.model = 'meta-llama/llama-3-8b-instruct:free'
      } else {
        // Use standard OpenAI endpoint
        headers['Authorization'] = `Bearer ${openAiKey}`
        requestBody.model = 'gpt-4o-mini'
        requestBody.response_format = { type: 'json_object' }
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
      })

      const data: any = await response.json()
      const contentText = data.choices?.[0]?.message?.content || '{}'

      // Clean up markdown codeblocks if AI output was wrapped in ```json
      const cleanJsonStr = contentText
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/, '')
        .trim()
      const content = JSON.parse(cleanJsonStr)

      return {
        subject: content.subject || `Collaboration query for {{businessName}}`,
        body:
          content.body ||
          `Hi,\n\nI noticed some digital optimization opportunities for {{businessName}}.\n\nBest regards.`
      }
    } catch (e: any) {
      console.error('LLM template generation failed, falling back:', e)
      return {
        subject: `Quick question regarding website optimization for {{businessName}}`,
        body: `Hi there,\n\nI was looking at some local businesses in the ${niche || 'services'} space and noticed that {{businessName}} could double its conversions.\n\nBest regards.`
      }
    }
  })

  // --- Notes Panel persistent files handlers ---
  ipcMain.handle('notes:list', async () => {
    const { app } = require('electron')
    const notesDir = path.join(app.getPath('userData'), 'notes')
    if (!fs.existsSync(notesDir)) {
      fs.mkdirSync(notesDir, { recursive: true })
      // Create a default welcome note
      fs.writeFileSync(
        path.join(notesDir, 'Welcome.md'),
        '# Welcome to Notes\n\nWrite your markdown here!',
        'utf-8'
      )
    }
    const files = fs.readdirSync(notesDir)
    return files
      .filter((f) => f.endsWith('.md'))
      .map((file) => {
        const filePath = path.join(notesDir, file)
        const stats = fs.statSync(filePath)
        const content = fs.readFileSync(filePath, 'utf-8')
        const lines = content.split('\n')
        const preview = lines.slice(1).join(' ').trim().substring(0, 60) || 'No additional content'
        return {
          id: file,
          filename: file,
          title: file.replace(/\.md$/, ''),
          preview,
          updatedAt: stats.mtimeMs
        }
      })
  })

  ipcMain.handle('notes:save', async (_, { filename, content }) => {
    const { app } = require('electron')
    const notesDir = path.join(app.getPath('userData'), 'notes')
    if (!fs.existsSync(notesDir)) {
      fs.mkdirSync(notesDir, { recursive: true })
    }
    const cleanFilename = filename.endsWith('.md') ? filename : `${filename}.md`
    fs.writeFileSync(path.join(notesDir, cleanFilename), content, 'utf-8')
    return { success: true }
  })

  ipcMain.handle('notes:read', async (_, { filename }) => {
    const { app } = require('electron')
    const notesDir = path.join(app.getPath('userData'), 'notes')
    const cleanFilename = filename.endsWith('.md') ? filename : `${filename}.md`
    const filePath = path.join(notesDir, cleanFilename)
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf-8')
    }
    return ''
  })

  ipcMain.handle('notes:delete', async (_, { filename }) => {
    const { app } = require('electron')
    const notesDir = path.join(app.getPath('userData'), 'notes')
    const cleanFilename = filename.endsWith('.md') ? filename : `${filename}.md`
    const filePath = path.join(notesDir, cleanFilename)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return { success: true }
  })

  ipcMain.handle('assets:list', async () => {
    const { app } = require('electron')
    const assetsDir = path.join(app.getPath('userData'), 'assets')
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true })
    }

    const files = fs.readdirSync(assetsDir)
    return files.map((file) => {
      const filePath = path.join(assetsDir, file)
      const stats = fs.statSync(filePath)
      const ext = path.extname(file).toLowerCase()
      let type: 'image' | 'document' | 'video' | 'script' | 'other' = 'other'
      if (['.png', '.jpg', '.jpeg', '.gif', '.svg'].includes(ext)) type = 'image'
      else if (['.pdf', '.doc', '.docx', '.txt'].includes(ext)) type = 'document'
      else if (['.mp4', '.mov', '.avi'].includes(ext)) type = 'video'
      else if (['.js', '.ts', '.py'].includes(ext)) type = 'script'

      return {
        id: file,
        name: file,
        type,
        size: `${Math.round(stats.size / 1024)} KB`,
        category: type.charAt(0).toUpperCase() + type.slice(1),
        tags: [ext.slice(1)],
        uploadedAt: stats.mtime.toISOString().slice(0, 10),
        url: `file://${filePath}`
      }
    })
  })

  ipcMain.handle('assets:upload', async (_, { name, contentBase64 }) => {
    const { app } = require('electron')
    const assetsDir = path.join(app.getPath('userData'), 'assets')
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true })
    }
    const buffer = Buffer.from(contentBase64, 'base64')
    const filePath = path.join(assetsDir, name)
    fs.writeFileSync(filePath, buffer)
    return { success: true }
  })

  ipcMain.handle('assets:delete', async (_, { name }) => {
    const { app } = require('electron')
    const filePath = path.join(app.getPath('userData'), 'assets', name)
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return { success: true }
  })

  // --- Email accounts IPC handlers ---
  const accountManager = new EmailAccountManager()

  ipcMain.handle('email-accounts:list', async () => {
    return accountManager.listAccounts()
  })

  ipcMain.handle('email-accounts:add', async (_, config) => {
    return accountManager.addAccount(config)
  })

  ipcMain.handle('email-accounts:delete', async (_, { id }) => {
    return accountManager.removeAccount(id)
  })

  ipcMain.handle('email-accounts:verify', async (_, { id }) => {
    return await accountManager.verifyAccount(id)
  })

  ipcMain.handle('email:oauth:google', async (_, { clientId, clientSecret }) => {
    const store = new Store()
    const resolvedClientId = clientId || (store.get('arix-google-oauth-client-id') as string) || ''
    let resolvedClientSecret = clientSecret || ''
    if (!resolvedClientSecret) {
      const rawSecret = (store.get('arix-google-oauth-client-secret') as string) || ''
      resolvedClientSecret = rawSecret ? EncryptionService.decrypt(rawSecret) : ''
    }

    if (!resolvedClientId || !resolvedClientSecret) {
      return {
        ok: false,
        error:
          'Google OAuth client not configured — set your client ID and secret in Settings > Integrations'
      }
    }

    const { BrowserWindow } = require('electron')
    return await runGoogleOAuthFlow({
      clientId: resolvedClientId,
      clientSecret: resolvedClientSecret,
      openConsentWindow: (url: string) => {
        const win = new BrowserWindow({
          width: 500,
          height: 650,
          show: false,
          webPreferences: {
            sandbox: true,
            nodeIntegration: false,
            contextIsolation: true
          }
        })
        win.loadURL(url)
        win.once('ready-to-show', () => win.show())
        return win
      }
    })
  })

  ipcMain.handle('email:oauth:outlook', async (_, { clientId, clientSecret, tenantId }) => {
    const store = new Store()
    const resolvedClientId = clientId || (store.get('arix-outlook-oauth-client-id') as string) || ''
    let resolvedClientSecret = clientSecret || ''
    if (!resolvedClientSecret) {
      const rawSecret = (store.get('arix-outlook-oauth-client-secret') as string) || ''
      resolvedClientSecret = rawSecret ? EncryptionService.decrypt(rawSecret) : ''
    }
    const resolvedTenantId =
      tenantId || (store.get('arix-outlook-oauth-tenant-id') as string) || 'common'

    if (!resolvedClientId || !resolvedClientSecret) {
      return {
        ok: false,
        error:
          'Microsoft OAuth client not configured — set your client ID and secret in Settings > Integrations'
      }
    }

    const { BrowserWindow } = require('electron')
    return await runOutlookOAuthFlow({
      clientId: resolvedClientId,
      clientSecret: resolvedClientSecret,
      tenantId: resolvedTenantId,
      openConsentWindow: (url: string) => {
        const win = new BrowserWindow({
          width: 500,
          height: 650,
          show: false,
          webPreferences: {
            sandbox: true,
            nodeIntegration: false,
            contextIsolation: true
          }
        })
        win.loadURL(url)
        win.once('ready-to-show', () => win.show())
        return win
      }
    })
  })

  ipcMain.handle('email:verify', async (_, { email }) => {
    if (!email) return { ok: false, error: 'No email provided' }
    const result = await verifyEmail(email)
    return result
  })

  ipcMain.handle('threads:list', async () => {
    return await db.select().from(threads)
  })

  ipcMain.handle('messages:list', async (_, { threadId }) => {
    return await db.select().from(messages).where(eqDrizzle(messages.threadId, threadId))
  })

  ipcMain.handle('messages:listSent', async () => {
    return await db.select().from(messages).where(eqDrizzle(messages.direction, 'outbound'))
  })

  ipcMain.handle('email-accounts:sync', async (_, { accountId }) => {
    const mailEngine = (global as any).mailEngine || new MailEngine({ accountManager })
    return await mailEngine.syncAccount(accountId)
  })

  ipcMain.handle(
    'email:send',
    async (_, { accountId, to, subject, body, leadId, inReplyTo, references }) => {
      const mailEngine = (global as any).mailEngine || new MailEngine({ accountManager })
      const result = await mailEngine.send(accountId, {
        to,
        subject,
        body,
        leadId,
        inReplyTo,
        references
      })

      if (result.ok) {
        return { success: true, messageId: result.messageId, warning: result.warning }
      }

      return {
        success: false,
        error: result.error,
        blacklisted: result.blacklisted,
        limitReached: result.limitReached
      }
    }
  )

  // --- Database utility IPC handlers ---
  ipcMain.handle('db:vacuum', async () => {
    try {
      await db.run(sql`VACUUM`)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('db:backup', async () => {
    const { app } = require('electron')
    try {
      const dbPath = path.join(app.getPath('userData'), 'arix.db')
      const backupPath = path.join(app.getPath('userData'), 'arix.db.backup')
      if (fs.existsSync(dbPath)) {
        fs.copyFileSync(dbPath, backupPath)
        return { success: true, path: backupPath }
      }
      return { success: false, error: 'Database file not found.' }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('db:restore', async () => {
    const { app } = require('electron')
    try {
      const dbPath = path.join(app.getPath('userData'), 'arix.db')
      const backupPath = path.join(app.getPath('userData'), 'arix.db.backup')
      if (fs.existsSync(backupPath)) {
        fs.copyFileSync(backupPath, dbPath)
        return { success: true }
      }
      return { success: false, error: 'Backup file not found.' }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- Git IPC Handlers ---
  ipcMain.handle('git:status', async () => {
    try {
      return await GitService.getStatus()
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('git:log', async () => {
    try {
      return await GitService.getLog()
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('git:getCredentials', () => {
    return GitService.getCredentials()
  })

  ipcMain.handle('git:saveCredentials', (_, { username, token }) => {
    GitService.saveCredentials(username, token)
    return { success: true }
  })

  ipcMain.handle('git:commitAndPush', async (_, { message }) => {
    try {
      return await GitService.commitAndPush(message)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- App Lock Handlers ---
  ipcMain.handle('appLock:isEnabled', () => {
    return AppLockService.isEnabled()
  })

  ipcMain.handle('appLock:setup', (_, { pin }) => {
    return AppLockService.setup(pin)
  })

  ipcMain.handle('appLock:validate', (_, { pin }) => {
    return AppLockService.validate(pin)
  })

  ipcMain.handle('appLock:disable', (_, { pin }) => {
    return AppLockService.disable(pin)
  })

  // --- Health Check Handlers ---
  ipcMain.handle('health:checkWebsite', async (_, { url }) => {
    return await HealthService.checkWebsiteHealth(url)
  })

  ipcMain.handle('health:checkMultipleLeads', async (_, { leads }) => {
    return await HealthService.checkMultipleLeadsHealth(leads)
  })

  // --- Screenshot Handlers ---
  ipcMain.handle('leads:captureScreenshot', async (_, { leadId, website }) => {
    const res = await ScreenshotService.captureLeadScreenshot(website, leadId)
    if (res.success && res.filePath) {
      await db
        .update(leads)
        .set({ screenshotPath: res.filePath, updatedAt: Date.now() })
        .where(eqDrizzle(leads.id, leadId))
    }
    return res
  })

  // --- Browser Profiles ---
  ipcMain.handle('browser:profiles:list', async () => {
    return await db.select().from(browserProfiles)
  })

  ipcMain.handle('browser:profiles:save', async (_, profile: any) => {
    const id = profile.id || `bp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (profile.id) {
      await db
        .update(browserProfiles)
        .set({ ...profile, updatedAt: now })
        .where(eqDrizzle(browserProfiles.id, profile.id))
    } else {
      await db.insert(browserProfiles).values({
        id,
        ...profile,
        createdAt: now,
        updatedAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('browser:profiles:delete', async (_, { id }) => {
    await db.delete(browserProfiles).where(eqDrizzle(browserProfiles.id, id))
    return { success: true }
  })

  // --- Browser Extensions ---
  ipcMain.handle('browser:extensions:list', async () => {
    return await db.select().from(browserExtensions)
  })

  ipcMain.handle('browser:extensions:save', async (_, ext: any) => {
    const id = ext.id || `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (ext.id) {
      await db
        .update(browserExtensions)
        .set({ ...ext })
        .where(eqDrizzle(browserExtensions.id, ext.id))
    } else {
      await db.insert(browserExtensions).values({
        id,
        ...ext,
        createdAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('browser:extensions:delete', async (_, { id }) => {
    await db.delete(browserExtensions).where(eqDrizzle(browserExtensions.id, id))
    return { success: true }
  })

  // --- Proxy Pool ---
  ipcMain.handle('proxy:pool:list', async () => {
    return await db.select().from(proxyPool)
  })

  ipcMain.handle('proxy:pool:save', async (_, proxy: any) => {
    const id = proxy.id || `px-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (proxy.id) {
      await db
        .update(proxyPool)
        .set({ ...proxy, lastCheckedAt: now })
        .where(eqDrizzle(proxyPool.id, proxy.id))
    } else {
      await db.insert(proxyPool).values({
        id,
        ...proxy,
        lastCheckedAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('proxy:pool:delete', async (_, { id }) => {
    await db.delete(proxyPool).where(eqDrizzle(proxyPool.id, id))
    return { success: true }
  })

  // --- Dashboard Widgets ---
  ipcMain.handle('dashboard:widgets:list', async () => {
    return await db.select().from(dashboardWidgets)
  })

  ipcMain.handle('dashboard:widgets:save', async (_, widget: any) => {
    const id = widget.id || `dw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (widget.id) {
      await db
        .update(dashboardWidgets)
        .set({ ...widget })
        .where(eqDrizzle(dashboardWidgets.id, widget.id))
    } else {
      await db.insert(dashboardWidgets).values({
        id,
        ...widget,
        createdAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('dashboard:widgets:delete', async (_, { id }) => {
    await db.delete(dashboardWidgets).where(eqDrizzle(dashboardWidgets.id, id))
    return { success: true }
  })

  // --- Credentials Vault ---
  ipcMain.handle('vault:set', async (_, { label, secretType, plaintext }) => {
    try {
      const encrypted = EncryptionService.encrypt(plaintext)
      const id = `cv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const now = Date.now()
      await db.insert(credentialsVault).values({
        id,
        label,
        secretType,
        encryptedPayload: encrypted,
        createdAt: now,
        updatedAt: now
      })
      return { success: true, id }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('vault:get', async (_, { label, secretType }) => {
    try {
      const row = db
        .select()
        .from(credentialsVault)
        .where(
          and(
            eqDrizzle(credentialsVault.label, label),
            eqDrizzle(credentialsVault.secretType, secretType)
          )
        )
        .get()
      if (!row) return { success: false, error: 'Not found' }
      return { success: true, payload: EncryptionService.decrypt(row.encryptedPayload) }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('vault:list', async () => {
    return await db.select().from(credentialsVault)
  })

  // --- Directory Watcher ---
  ipcMain.handle('directory:watcher:list', async () => {
    return await db.select().from(directoryWatcher)
  })

  ipcMain.handle('directory:watcher:save', async (_, watcher: any) => {
    const id = watcher.id || `dw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (watcher.id) {
      await db
        .update(directoryWatcher)
        .set({ ...watcher })
        .where(eqDrizzle(directoryWatcher.id, watcher.id))
    } else {
      await db.insert(directoryWatcher).values({
        id,
        ...watcher,
        createdAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('directory:watcher:delete', async (_, { id }) => {
    await db.delete(directoryWatcher).where(eqDrizzle(directoryWatcher.id, id))
    return { success: true }
  })

  // --- Execution Logs ---
  ipcMain.handle('execution:logs:list', async (_, { limit = 100 }) => {
    return await db.select().from(executionLogs).orderBy(desc(executionLogs.createdAt)).limit(limit)
  })

  ipcMain.handle('execution:logs:save', async (_, log: any) => {
    const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(executionLogs).values({
      id,
      ...log,
      createdAt: Date.now()
    })
    return { success: true, id }
  })

  // --- Cron Schedules ---
  ipcMain.handle('cron:schedules:list', async () => {
    return await db.select().from(cronSchedules)
  })

  ipcMain.handle('cron:schedules:save', async (_, schedule: any) => {
    const id = schedule.id || `cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (schedule.id) {
      await db
        .update(cronSchedules)
        .set({ ...schedule })
        .where(eqDrizzle(cronSchedules.id, schedule.id))
    } else {
      await db.insert(cronSchedules).values({
        id,
        ...schedule
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('cron:schedules:delete', async (_, { id }) => {
    await db.delete(cronSchedules).where(eqDrizzle(cronSchedules.id, id))
    return { success: true }
  })

  // --- Attachments ---
  ipcMain.handle('attachments:list', async (_, { messageId, threadId, accountId }) => {
    const hasMessage = !!messageId
    const hasThread = !!threadId
    const hasAccount = !!accountId
    if (hasMessage && hasThread && hasAccount) {
      return await db
        .select()
        .from(attachments)
        .where(
          and(
            eqDrizzle(attachments.messageId, messageId),
            eqDrizzle(attachments.threadId, threadId),
            eqDrizzle(attachments.accountId, accountId)
          )
        )
    }
    if (hasMessage && hasThread) {
      return await db
        .select()
        .from(attachments)
        .where(
          and(
            eqDrizzle(attachments.messageId, messageId),
            eqDrizzle(attachments.threadId, threadId)
          )
        )
    }
    if (hasMessage && hasAccount) {
      return await db
        .select()
        .from(attachments)
        .where(
          and(
            eqDrizzle(attachments.messageId, messageId),
            eqDrizzle(attachments.accountId, accountId)
          )
        )
    }
    if (hasThread && hasAccount) {
      return await db
        .select()
        .from(attachments)
        .where(
          and(
            eqDrizzle(attachments.threadId, threadId),
            eqDrizzle(attachments.accountId, accountId)
          )
        )
    }
    if (hasMessage) {
      return await db.select().from(attachments).where(eqDrizzle(attachments.messageId, messageId))
    }
    if (hasThread) {
      return await db.select().from(attachments).where(eqDrizzle(attachments.threadId, threadId))
    }
    if (hasAccount) {
      return await db.select().from(attachments).where(eqDrizzle(attachments.accountId, accountId))
    }
    return await db.select().from(attachments)
  })

  ipcMain.handle('attachments:add', async (_, attachment: any) => {
    const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(attachments).values({
      id,
      ...attachment,
      createdAt: Date.now()
    })
    return { success: true, id }
  })
}
