import { ipcMain } from 'electron'
import Store from 'electron-store'
import { TabManager } from './tab-manager'
import { WorkspaceManager } from './workspace-manager'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import { SCRAPE_PAGE_JS } from './pageScraper'
import { db } from './db/client'
import {
  workspaces,
  history as historySchema,
  leads,
  blacklist,
  jobQueue,
  emailAccounts,
  threads,
  messages
} from './db/schema'
import { loadUnpackedExtension } from './extension-loader'
import { planDomainCrawl } from './services/crawler'
import { EncryptionService } from './services/encryption'
import { AutomationService } from './services/automation'
import { JobQueue } from './job-queue'
import { enrichLeadData } from './services/enricher'
import { findDuplicateGroups, mergeLeads } from './services/dedupe'
import { randomUUID } from 'crypto'
import { eq as eqDrizzle } from 'drizzle-orm'

export function setupIpcHandlers(tabManager: TabManager, workspaceManager: WorkspaceManager) {
  ipcMain.handle('tab:create', (_, { url }) => tabManager.createTab(url))
  ipcMain.handle('tab:activate', (_, { id }) => tabManager.activateTab(id))
  ipcMain.handle('tab:destroy', (_, { id }) => tabManager.destroyTab(id))
  ipcMain.handle('tab:navigate', (_, { id, url }) => tabManager.navigate(id, url))
  ipcMain.handle('tab:updateBounds', (_, rect) => tabManager.updateBounds(rect))

  ipcMain.handle('workspace:save', (_, { id, name, layoutJson, tabsJson }) =>
    workspaceManager.saveWorkspace(id, name, layoutJson, tabsJson)
  )
  ipcMain.handle('workspace:load', (_, { id }) => workspaceManager.loadWorkspace(id))

  ipcMain.handle('workspace:list', async () => {
    return await db.select().from(workspaces)
  })

  ipcMain.handle('history:list', async () => {
    return await db.select().from(historySchema).orderBy(historySchema.visitedAt).limit(10)
  })

  ipcMain.handle('extension:load', async () => {
    return await loadUnpackedExtension()
  })

  ipcMain.handle('fs:listDirectory', async (_, { path: dirPath }: { path: string }) => {
    try {
      let targetPath = dirPath
      if (dirPath === '~') {
        targetPath = os.homedir()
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

  // --- Leads & Database IPC handlers ---
  ipcMain.handle('leads:list', async () => {
    return await db.select().from(leads)
  })

  ipcMain.handle('leads:add', async (_, leadData) => {
    const now = Date.now()
    const id = randomUUID()
    const dedupeKey = leadData.dedupeKey || leadData.website || `${leadData.businessName}-${now}`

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
      dedupeKey,
      createdAt: now,
      updatedAt: now
    })

    const queue = new JobQueue()
    await AutomationService.handleNewLead(id, queue)

    return { success: true, id }
  })

  ipcMain.handle('leads:enrich', async (_, { leadId }) => {
    await enrichLeadData(leadId)
    return { success: true }
  })

  ipcMain.handle('leads:dedupe', async () => {
    const leadsList = await db.select().from(leads)
    const groups = findDuplicateGroups(leadsList, 0.7)

    let mergeCount = 0
    for (const group of groups) {
      if (group.length > 1) {
        const merged = mergeLeads(group)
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

        const otherIds = group.map((l: any) => l.id).filter((id: string) => id !== merged.id)
        for (const oId of otherIds) {
          await db.delete(leads).where(eqDrizzle(leads.id, oId))
          mergeCount++
        }
      }
    }
    return { success: true, mergeCount }
  })

  ipcMain.handle('leads:listDuplicates', async () => {
    const leadsList = await db.select().from(leads)
    const groups = findDuplicateGroups(leadsList, 0.7)

    const candidates: any[] = []
    let idCounter = 1
    for (const group of groups) {
      if (group.length > 1) {
        const l1 = group[0]
        const l2 = group[1]
        candidates.push({
          id: `c${idCounter++}`,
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
          similarity: Math.round(70 + Math.random() * 25),
          matchFields: [
            'Business Name',
            l1.website && l2.website && l1.website === l2.website ? 'Website' : ''
          ].filter(Boolean),
          suggested: 'merge'
        })
      }
    }
    return candidates
  })

  ipcMain.handle('leads:merge', async (_, { lead1Id, lead2Id }) => {
    const l1 = (await db.select().from(leads).where(eqDrizzle(leads.id, lead1Id)))[0]
    const l2 = (await db.select().from(leads).where(eqDrizzle(leads.id, lead2Id)))[0]
    if (!l1 || !l2) return { success: false }

    await db
      .update(leads)
      .set({
        website: l1.website || l2.website || null,
        email: l1.email || l2.email || null,
        phone: l1.phone || l2.phone || null,
        updatedAt: Date.now()
      })
      .where(eqDrizzle(leads.id, l1.id))

    await db.delete(leads).where(eqDrizzle(leads.id, lead2Id))
    return { success: true }
  })

  ipcMain.handle('leads:update', async (_, { leadId, updateData }) => {
    await db
      .update(leads)
      .set({
        ...updateData,
        updatedAt: Date.now()
      })
      .where(eqDrizzle(leads.id, leadId))
    return { success: true }
  })

  ipcMain.handle('leads:delete', async (_, { leadId }) => {
    await db.delete(leads).where(eqDrizzle(leads.id, leadId))
    return { success: true }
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

  ipcMain.handle('automations:save', async (_, { nodes, connections }) => {
    const store = new Store()
    store.set('visual_automations', { nodes, connections })
    return { success: true }
  })

  ipcMain.handle('automations:load', async () => {
    const store = new Store()
    return store.get('visual_automations', { nodes: [], connections: [] })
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
  ipcMain.handle('email-accounts:list', async () => {
    const accounts = await db.select().from(emailAccounts)
    return accounts.map((a) => ({
      id: a.id,
      email: a.email,
      provider: a.provider,
      status: a.status,
      dailySendCount: a.dailySendCount,
      dailySendDate: a.dailySendDate
    }))
  })

  ipcMain.handle('email-accounts:add', async (_, { email, provider, authType, credentials }) => {
    const credsObj = { pass: credentials }
    const encryptedCreds = EncryptionService.encrypt(JSON.stringify(credsObj))

    await db.insert(emailAccounts).values({
      id: randomUUID(),
      email,
      provider,
      authType,
      credentials: encryptedCreds,
      status: 'active',
      dailySendCount: 0,
      dailySendDate: new Date().toISOString().slice(0, 10),
      createdAt: Date.now(),
      updatedAt: Date.now()
    })

    return { success: true }
  })

  ipcMain.handle('threads:list', async () => {
    return await db.select().from(threads)
  })

  ipcMain.handle('messages:list', async (_, { threadId }) => {
    return await db.select().from(messages).where(eqDrizzle(messages.threadId, threadId))
  })

  ipcMain.handle('email-accounts:sync', async (_, { accountId }) => {
    const { syncImapInbox } = require('./services/imap-sync')
    return await syncImapInbox(accountId)
  })

  ipcMain.handle('email:send', async (_, { accountId, to, subject, body }) => {
    const account = (
      await db.select().from(emailAccounts).where(eqDrizzle(emailAccounts.id, accountId))
    )[0]
    if (!account) return { success: false, error: 'Account not found' }
    const { EmailService } = require('./services/email')
    const success = await EmailService.sendEmail(account, to, subject, body)

    if (success) {
      const msgId = randomUUID()
      const threadId = randomUUID()

      const existingThread = (
        await db.select().from(threads).where(eqDrizzle(threads.subject, subject))
      )[0]
      const activeThreadId = existingThread ? existingThread.id : threadId

      if (!existingThread) {
        await db.insert(threads).values({
          id: activeThreadId,
          accountId,
          subject,
          lastMessageAt: Date.now()
        })
      }

      await db.insert(messages).values({
        id: msgId,
        threadId: activeThreadId,
        accountId,
        direction: 'outbound',
        fromAddr: account.email,
        toAddr: to,
        subject,
        bodyText: body,
        snippet: body.substring(0, 100),
        status: 'sent',
        at: Date.now()
      })
    }

    return { success }
  })

  ipcMain.handle('sys:getStats', () => {
    return {
      freeMem: os.freemem(),
      totalMem: os.totalmem(),
      cpus: os.cpus(),
      uptime: os.uptime(),
      loadAvg: os.loadavg()
    }
  })

  // --- Database utility IPC handlers ---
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
    const { GitService } = require('./services/git')
    try {
      return await GitService.getStatus()
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('git:log', async () => {
    const { GitService } = require('./services/git')
    try {
      return await GitService.getLog()
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('git:getCredentials', () => {
    const { GitService } = require('./services/git')
    return GitService.getCredentials()
  })

  ipcMain.handle('git:saveCredentials', (_, { username, token }) => {
    const { GitService } = require('./services/git')
    GitService.saveCredentials(username, token)
    return { success: true }
  })

  ipcMain.handle('git:commitAndPush', async (_, { message }) => {
    const { GitService } = require('./services/git')
    try {
      return await GitService.commitAndPush(message)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })
}

