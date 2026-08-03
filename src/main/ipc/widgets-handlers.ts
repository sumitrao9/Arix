import { ipcMain } from 'electron'
import { db } from '../db/client'
import {
  dashboardWidgets,
  credentialsVault,
  directoryWatcher,
  executionLogs,
  cronSchedules,
  attachments
} from '../db/schema'
import { eq as eqDrizzle, desc } from 'drizzle-orm'
import { EncryptionService } from '../services/encryption'
import { randomUUID } from 'crypto'
import { and } from 'drizzle-orm'

export function setupWidgetsHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'dashboard:widgets:list',
    'dashboard:widgets:save',
    'dashboard:widgets:delete',
    'vault:set',
    'vault:get',
    'vault:list',
    'directory:watcher:list',
    'directory:watcher:save',
    'directory:watcher:delete',
    'execution:logs:list',
    'execution:logs:save',
    'cron:schedules:list',
    'cron:schedules:save',
    'cron:schedules:delete',
    'attachments:list',
    'attachments:add'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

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
  ipcMain.handle('vault:set', async (_, input) => {
    const { label, secretType, plaintext } = input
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
    const rows = await db.select().from(credentialsVault)
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      secretType: row.secretType,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }))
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
    let query = db.select().from(attachments)
    if (messageId && threadId && accountId) {
      query = query.where(
        and(
          eqDrizzle(attachments.messageId, messageId),
          eqDrizzle(attachments.threadId, threadId),
          eqDrizzle(attachments.accountId, accountId)
        )
      )
    } else if (messageId && threadId) {
      query = query.where(
        and(eqDrizzle(attachments.messageId, messageId), eqDrizzle(attachments.threadId, threadId))
      )
    } else if (messageId && accountId) {
      query = query.where(
        and(
          eqDrizzle(attachments.messageId, messageId),
          eqDrizzle(attachments.accountId, accountId)
        )
      )
    } else if (threadId && accountId) {
      query = query.where(
        and(eqDrizzle(attachments.threadId, threadId), eqDrizzle(attachments.accountId, accountId))
      )
    } else if (messageId) {
      query = query.where(eqDrizzle(attachments.messageId, messageId))
    } else if (threadId) {
      query = query.where(eqDrizzle(attachments.threadId, threadId))
    } else if (accountId) {
      query = query.where(eqDrizzle(attachments.accountId, accountId))
    }
    return await query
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
