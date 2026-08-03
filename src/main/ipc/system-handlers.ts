import { ipcMain, app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import { z } from 'zod'
import { db } from '../db/client'
import {
  workspaces,
  history as historySchema,
  blacklist,
  jobQueue,
  scoringRules,
  leads,
  messages,
  emailAccounts,
  executionLogs
} from '../db/schema'
import { eq as eqDrizzle, count, sql, desc } from 'drizzle-orm'
import { loadUnpackedExtension } from '../extension-loader'
import { planDomainCrawl } from '../services/crawler'
import { ScreenshotService } from '../services/screenshot'
import { downloadManager } from '../services/download-manager'
import { randomUUID } from 'crypto'
import { isSafePath } from '../security'
import {
  fsPathSchema,
  dbAggregatesSchema,
  tabCreateSchema,
  tabNavigateSchema,
  workspaceSaveSchema
} from '../../shared/validation'

function validateInput<T>(
  schema: z.ZodSchema<T>,
  input: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(input)
  if (result.success) {
    return { success: true, data: result.data }
  }
  const msg = result.error.issues.map((i) => i.message).join('; ')
  return { success: false, error: msg }
}

export function setupSystemHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'downloads:list',
    'downloads:pause',
    'downloads:resume',
    'downloads:retry',
    'downloads:cancel',
    'automations:load',
    'automations:save',
    'tab:create',
    'tab:activate',
    'tab:destroy',
    'tab:navigate',
    'tab:updateBounds',
    'tab:toggleDevTools',
    'session:configure',
    'sys:getStats',
    'workspace:save',
    'workspace:load',
    'workspace:list',
    'history:list',
    'history:add',
    'history:search',
    'history:clear',
    'db:get-aggregates',
    'db:vacuum',
    'db:backup',
    'db:restore',
    'db:migrate',
    'extension:load',
    'fs:listDirectory',
    'fs:readFile',
    'fs:writeFile',
    'fs:openFolder',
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
    'reports:emailStats',
    'leads:captureScreenshot'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  const tabManager = container.tabManager
  const workspaceManager = container.workspaceManager
  const sessionManager = container.sessionManager

  // --- Downloads ---
  ipcMain.handle('downloads:list', () => {
    return downloadManager.list()
  })

  ipcMain.handle('downloads:pause', async (_, { id }) => {
    await downloadManager.pause(id)
    return { success: true }
  })

  ipcMain.handle('downloads:resume', async (_, { id }) => {
    await downloadManager.resume(id)
    return { success: true }
  })

  ipcMain.handle('downloads:retry', async (_, { id }) => {
    await downloadManager.retry(id)
    return { success: true }
  })

  ipcMain.handle('downloads:cancel', async (_, { id }) => {
    await downloadManager.cancel(id)
    return { success: true }
  })

  // --- Automations ---
  ipcMain.handle('automations:load', () => {
    return store.get('automations') || { nodes: [], connections: [] }
  })

  ipcMain.handle('automations:save', (_, data) => {
    store.set('automations', data)
    return { success: true }
  })

  // --- Tabs ---
  ipcMain.handle('tab:create', (_, input) => {
    const validation = validateInput(tabCreateSchema, input)
    if (!validation.success) return { success: false, error: validation.error }
    const { url, profileId, isIncognito } = validation.data
    const actualProfileId = isIncognito
      ? `incognito-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      : profileId || 'default'
    return tabManager.createTab(url, actualProfileId)
  })

  ipcMain.handle('tab:activate', (_, { id }) => tabManager.activateTab(id))
  ipcMain.handle('tab:destroy', (_, { id }) => tabManager.destroyTab(id))

  ipcMain.handle('tab:navigate', (_, input) => {
    const validation = validateInput(tabNavigateSchema, input)
    if (!validation.success) return { success: false, error: validation.error }
    const { id, url } = validation.data
    return tabManager.navigate(id, url)
  })

  ipcMain.handle('tab:updateBounds', (_, rect) => tabManager.updateBounds(rect))

  ipcMain.handle('tab:toggleDevTools', (_, { id }) => {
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

  // --- Session ---
  ipcMain.handle('session:configure', async (_, { profileId, config }) => {
    try {
      await sessionManager.configureSession(profileId, config)
      return { success: true }
    } catch (e: any) {
      console.error('session:configure error', e)
      return { success: false, error: e.message }
    }
  })

  // --- System Stats ---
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

  // --- Workspace ---
  ipcMain.handle('workspace:save', (_, input) => {
    const validation = validateInput(workspaceSaveSchema, input)
    if (!validation.success) return { success: false, error: validation.error }
    const { name, layout, tabs } = validation.data
    const id = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    return workspaceManager.saveWorkspace(
      id,
      name,
      JSON.stringify(layout),
      JSON.stringify(tabs ?? [])
    )
  })

  ipcMain.handle('workspace:load', (_, { id }) => workspaceManager.loadWorkspace(id))

  ipcMain.handle('workspace:list', async () => {
    return await db.select().from(workspaces)
  })

  // --- History ---
  ipcMain.handle('history:list', async () => {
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
      } catch (e) {
        console.warn('history:add index error', e)
      }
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

  // --- Database ---
  ipcMain.handle('db:get-aggregates', async (_, input) => {
    const validation = validateInput(dbAggregatesSchema, input)
    if (!validation.success) return { success: false, error: validation.error }
    const { table, groupBy, aggregate } = validation.data
    try {
      const allowedTables: Record<string, any> = {
        leads: leads,
        messages: messages,
        email_accounts: emailAccounts,
        execution_logs: executionLogs
      }

      const schema = allowedTables[table]
      if (!schema) {
        return { success: false, error: 'Invalid table' }
      }

      const groupCol = groupBy ? (schema as any)[groupBy] : null
      if (groupBy && !groupCol) {
        return { success: false, error: 'Invalid group by column' }
      }

      let selectObj: any
      if (aggregate === 'count') {
        selectObj = { group_value: groupCol ? groupCol : sql`1`, value: count() }
      } else {
        const allowedAggregates: Record<string, () => any> = {
          count: () => count(),
          sum: () => sql<number>`SUM(${groupCol || '*'})`,
          avg: () => sql<number>`AVG(${groupCol || '*'})`,
          min: () => sql<number>`MIN(${groupCol || '*'})`,
          max: () => sql<number>`MAX(${groupCol || '*'})`
        }
        const aggregateFn = allowedAggregates[aggregate]
        if (!aggregateFn) {
          return {
            success: false,
            error: 'Invalid aggregate function. Allowed: count, sum, avg, min, max'
          }
        }
        selectObj = { group_value: groupCol ? groupCol : sql`1`, value: aggregateFn() }
      }

      const query = db.select(selectObj).from(schema as any)

      if (groupBy) {
        query.groupBy(groupCol as any)
      }

      const rows = await query.limit(100).all()
      return { success: true, rows }
    } catch (e: any) {
      console.error('db:get-aggregates error', e)
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('db:vacuum', async () => {
    try {
      await db.run(sql`VACUUM`)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('db:backup', async () => {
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

  ipcMain.handle('db:migrate', async () => {
    try {
      const { migrate } = await import('drizzle-orm/better-sqlite3/migrator')
      let migrationsFolder = path.join(__dirname, '../../../drizzle')
      if (!fs.existsSync(migrationsFolder)) {
        migrationsFolder = path.join(app.getAppPath(), 'drizzle')
      }
      if (fs.existsSync(migrationsFolder)) {
        await migrate(db, { migrationsFolder })
        return { success: true, message: 'Migrations applied successfully.' }
      }
      return { success: false, error: 'Migrations folder not found.' }
    } catch (e: any) {
      console.error('db:migrate error:', e)
      return { success: false, error: e.message }
    }
  })

  // --- Extensions ---
  ipcMain.handle('extension:load', async () => {
    return await loadUnpackedExtension()
  })

  // --- Filesystem ---
  ipcMain.handle('fs:listDirectory', async (_, input) => {
    const validation = validateInput(fsPathSchema, input)
    if (!validation.success) return { success: false, error: validation.error }
    const { path: dirPath } = validation.data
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

  ipcMain.handle('fs:readFile', async (_, input) => {
    const validation = validateInput(fsPathSchema, input)
    if (!validation.success) return { success: false, error: validation.error }
    const { path: filePath } = validation.data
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

  ipcMain.handle('fs:writeFile', async (_, input) => {
    const validation = validateInput(
      z.object({ path: z.string().min(1), content: z.string() }),
      input
    )
    if (!validation.success) return { success: false, error: validation.error }
    const { path: filePath, content } = validation.data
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
  })

  ipcMain.handle('fs:openFolder', async (_, { path: folderPath }) => {
    try {
      if (!isSafePath(folderPath)) {
        return { success: false, error: 'Access Denied: Path escapes security boundaries.' }
      }
      const { shell } = await import('electron')
      await shell.openPath(folderPath)
      return { success: true }
    } catch (err: any) {
      console.error('fs:openFolder error:', err)
      return { success: false, error: err.message }
    }
  })

  // --- Scoring ---
  ipcMain.handle('scoring:getRules', async () => {
    let list = await db.select().from(scoringRules)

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

  // --- Blacklist ---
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

  // --- Jobs ---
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

  ipcMain.handle('jobs:run', async (_, { type, payload = {} }: { type: string; payload?: any }) => {
    const queue = (global as any).jobQueue
    if (!queue || typeof queue.enqueue !== 'function') {
      return { success: false, error: 'Job queue unavailable' }
    }
    try {
      const id = await queue.enqueue({ type, payload })
      return { success: true, id }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // --- Crawler ---
  ipcMain.handle('crawler:plan', async (_, { domain }) => {
    return await planDomainCrawl(domain)
  })

  // --- Templates ---
  ipcMain.handle('templates:list', async () => {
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
    store.set('outreach_templates', templates)
    return { success: true }
  })

  // --- Notes ---
  ipcMain.handle('notes:list', async () => {
    const notesDir = path.join(app.getPath('userData'), 'notes')
    if (!fs.existsSync(notesDir)) {
      fs.mkdirSync(notesDir, { recursive: true })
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
    const notesDir = path.join(app.getPath('userData'), 'notes')
    if (!fs.existsSync(notesDir)) {
      fs.mkdirSync(notesDir, { recursive: true })
    }
    const cleanFilename = filename.endsWith('.md') ? filename : `${filename}.md`
    const filePath = path.join(notesDir, cleanFilename)
    if (!isSafePath(filePath)) return { success: false, error: 'Invalid filename' }
    fs.writeFileSync(filePath, content, 'utf-8')
    return { success: true }
  })

  ipcMain.handle('notes:read', async (_, { filename }) => {
    const notesDir = path.join(app.getPath('userData'), 'notes')
    const cleanFilename = filename.endsWith('.md') ? filename : `${filename}.md`
    const filePath = path.join(notesDir, cleanFilename)
    if (!isSafePath(filePath)) return ''
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf-8')
    }
    return ''
  })

  ipcMain.handle('notes:delete', async (_, { filename }) => {
    const notesDir = path.join(app.getPath('userData'), 'notes')
    const cleanFilename = filename.endsWith('.md') ? filename : `${filename}.md`
    const filePath = path.join(notesDir, cleanFilename)
    if (!isSafePath(filePath)) return { success: false, error: 'Invalid filename' }
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return { success: true }
  })

  // --- Assets ---
  ipcMain.handle('assets:list', async () => {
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
    const assetsDir = path.join(app.getPath('userData'), 'assets')
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true })
    }
    const buffer = Buffer.from(contentBase64, 'base64')
    const filePath = path.join(assetsDir, name)
    if (!isSafePath(filePath)) return { success: false, error: 'Invalid filename' }
    fs.writeFileSync(filePath, buffer)
    return { success: true }
  })

  ipcMain.handle('assets:delete', async (_, { name }) => {
    const filePath = path.join(app.getPath('userData'), 'assets', name)
    if (!isSafePath(filePath)) return { success: false, error: 'Invalid filename' }
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    return { success: true }
  })

  // --- Reports ---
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

  // --- Screenshot ---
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
}
