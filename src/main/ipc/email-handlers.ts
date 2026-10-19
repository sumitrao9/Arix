import { ipcMain } from 'electron'
import Store from 'electron-store'
import { db } from '../db/client'
import { threads, messages, emailAccounts, replies } from '../db/schema'
import { eq as eqDrizzle, desc as descDrizzle } from 'drizzle-orm'
import { EmailAccountManager } from '../services/email-account-manager'
import { MailEngine } from '../services/mail-engine'
import { verifyEmail } from '../services/email-verification'
import { runGoogleOAuthFlow } from '../services/oauth/google'
import { runOutlookOAuthFlow } from '../services/oauth/outlook'
import { EncryptionService } from '../services/encryption'
import { z } from 'zod'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const emailAccountSchema = z.object({
  email: z.string().email(),
  provider: z.string(),
  authType: z.string(),
  credentials: z.string(),
  smtpHost: z.string().optional(),
  smtpPort: z.number().optional(),
  imapHost: z.string().optional(),
  imapPort: z.number().optional()
})

const sendEmailSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  leadId: z.string().optional()
})

export function setupEmailHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'email-accounts:list',
    'email-accounts:add',
    'email-accounts:sync',
    'email-accounts:delete',
    'email-accounts:verify',
    'email:oauth:google',
    'email:oauth:outlook',
    'email:verify',
    'email:send',
    'imap:syncAll',
    'email:tracking:stats',
    'email:tracking:byThread',
    'email:tracking:recordOpen',
    'email:tracking:recordClick',
    'email:getTrackingEvents',
    'email:configureTracking',
    'email:bounces:list',
    'email:bounces:summary',
    'email:unsubscribes:list',
    'email:unsubscribes:stats',
    'email:unsubscribes:check',
    'email:unsubscribes:record',
    'email:folders:list',
    'email:folders:updateStats',
    'email:signatures:list',
    'email:signatures:create',
    'email:signatures:update',
    'email:signatures:delete',
    'email:signatures:default',
    'email:signatures:variables',
    'email:scheduled:list',
    'email:scheduled:save',
    'email:scheduled:cancel',
    'email:scheduled:pending',
    'email:timezones',
    'email:templates:list',
    'email:templates:save',
    'email:templates:delete',
    'email:templates:categories',
    'email:templates:variables',
    'email:templates:interpolate',
    'email:autoResponder:list',
    'email:autoResponder:save',
    'email:autoResponder:toggle',
    'email:autoResponder:delete',
    'email:autoResponder:check',
    'email:reputation:check',
    'email:reputation:list',
    'email:reputation:summary',
    'email:sequences:list',
    'email:sequences:create',
    'email:sequences:advance',
    'email:sequences:timeline',
    'email:readReceipts:request',
    'email:readReceipts:record',
    'email:readReceipts:status',
    'email:drafts:save',
    'email:drafts:list',
    'email:drafts:get',
    'email:drafts:delete',
    'email:drafts:recover',
    'email:templateAnalytics:list',
    'email:templateAnalytics:get',
    'email:templateAnalytics:recordSent',
    'email:templateAnalytics:recordOpened',
    'email:templateAnalytics:recordClicked',
    'email:templateAnalytics:recordReplied',
    'email:templateAnalytics:recordBounced',
    'email:spam:check',
    'email:spam:scores',
    'email:spam:summary',
    'email:tone:analyze',
    'email:forward:leadNote',
    'email:threading:messageId',
    'threads:list',
    'messages:list',
    'messages:listSent'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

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
          'Google OAuth client not configured â set your client ID and secret in Settings > Integrations'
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
          'Microsoft OAuth client not configured â set your client ID and secret in Settings > Integrations'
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

  // IMAP sync
  ipcMain.handle('imap:syncAll', async () => {
    const mailEngine = (global as any).mailEngine
    if (!mailEngine) return { success: false, error: 'Mail engine not initialized' }
    try {
      const result = await mailEngine.syncAll()
      return { success: true, ...result }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('email:getReplies', async (_, { leadId, limit = 50 }) => {
    try {
      let query = db.select().from(replies).orderBy(descDrizzle(replies.createdAt)).limit(limit)
      if (leadId) {
        query = query.where(eqDrizzle(replies.leadId, leadId))
      }
      const results = query.all()
      return results.map((r: any) => ({
        id: r.id,
        leadId: r.leadId,
        leadName: r.from || 'Unknown',
        subject: r.subject || '',
        replyText: r.body || '',
        sentiment: r.sentiment || 'neutral',
        detectedAt: r.createdAt,
        action:
          r.sentiment === 'interested'
            ? 'Book meeting'
            : r.sentiment === 'not_interested'
              ? 'Stop sequence'
              : 'Review manually'
      }))
    } catch (e: any) {
      console.error('Failed to get replies:', e)
      return []
    }
  })

  // Global default for open/click tracking, applied when a send does not
  // specify trackOpens/trackClicks explicitly.
  ipcMain.handle('email:configureTracking', async (_, { enabled } = {}) => {
    try {
      store.set('tracking.enabled', enabled !== false)
      return { success: true, enabled: enabled !== false }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('email:getTrackingEvents', async (_, { leadId, limit = 100 } = {}) => {
    try {
      const { searchTrackingEvents } = await import('../services/email-tracking')
      const events = await searchTrackingEvents({ leadId, limit })
      return { success: true, events }
    } catch (e: any) {
      console.error('Failed to get tracking events:', e)
      return { success: false, error: e.message, events: [] }
    }
  })
}
