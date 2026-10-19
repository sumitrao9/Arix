import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { db } from '../db/client'
import { emailAccounts, threads, messages, leads, blacklist } from '../db/schema'
import { eq, and } from 'drizzle-orm'
import { EmailAccountManager } from './email-account-manager'
import { withRetry, RETRYABLE_CODES, CircuitBreaker } from './retry'
import {
  SEND_WARN_AT,
  SEND_HARD_STOP_AT,
  rampLimitFor,
  REPLY_UPGRADE_FROM,
  todayString
} from './providers/provider-base'

export { SEND_WARN_AT, SEND_HARD_STOP_AT, rampLimitFor, REPLY_UPGRADE_FROM }

export interface SendMailParams {
  to: string
  subject: string
  body: string
  leadId?: string
  inReplyTo?: string
  references?: string
  fromName?: string
  templateId?: string
}

export interface SendResult {
  ok: boolean
  messageId?: string
  error?: string
  blacklisted?: boolean
  limitReached?: boolean
  warning?: string
}

export class MailEngine extends EventEmitter {
  private accountManager: EmailAccountManager
  private onError: (message: string) => void
  private breakers: Map<string, CircuitBreaker>

  constructor({
    accountManager,
    onError
  }: { accountManager?: EmailAccountManager; onError?: (message: string) => void } = {}) {
    super()
    this.accountManager = accountManager || new EmailAccountManager()
    this.onError = onError || (() => {})
    this.breakers = new Map()
  }

  private _getBreaker(accountId: string): CircuitBreaker {
    if (!this.breakers.has(accountId)) {
      this.breakers.set(
        accountId,
        new CircuitBreaker({ failureThreshold: 5, resetTimeoutMs: 60000 })
      )
    }
    return this.breakers.get(accountId)!
  }

  private _dailyCount(account: any): number {
    return account.dailySendDate === todayString() ? account.dailySendCount || 0 : 0
  }

  async send(accountId: string, mail: SendMailParams): Promise<SendResult> {
    const account = this.accountManager.getAccountRaw(accountId)
    if (!account) return { ok: false, error: 'Email account not found' }

    if (db) {
      try {
        const blocked = db
          .select()
          .from(blacklist)
          .where(
            and(eq(blacklist.matchType, 'email'), eq(blacklist.value, mail.to.toLowerCase().trim()))
          )
          .get()
        if (blocked) {
          return {
            ok: false,
            error: `This address is on the do-not-contact list${blocked.reason ? ` (${blocked.reason})` : ''} — send refused.`,
            blacklisted: true
          }
        }
      } catch (e) {
        console.error('[MailEngine] Blacklist lookup failed:', e)
      }
    }

    // ─── Suppression list check (email / domain / phone) ─────────────────────
    try {
      const { checkSuppression } = await import('./suppression')
      const domain = mail.to.includes('@') ? mail.to.split('@')[1] : undefined
      const suppression = await checkSuppression(mail.to, undefined, domain)
      if (suppression.length > 0) {
        const reason = suppression[0].reason
        return {
          ok: false,
          error: `Send refused: recipient is on suppression list (${reason})`,
          blacklisted: true
        }
      }
    } catch (e) {
      console.error('[MailEngine] Suppression check failed:', e)
    }

    // ─── Spam score pre-check ──────────────────────────────────────────────────
    try {
      const { checkSpamScore } = await import('./spam-scorer')
      const spamResult = checkSpamScore(mail.to, mail.subject, mail.body)
      if (spamResult.score >= 80) {
        return {
          ok: false,
          error: `Send refused: spam score too high (${spamResult.score}/${spamResult.grade})`,
          warning: spamResult.flags.join(', ')
        }
      }
    } catch (e) {
      console.error('[MailEngine] Spam score check failed:', e)
    }

    const count = this._dailyCount(account)
    const limit = rampLimitFor(account)
    if (count >= limit) {
      return {
        ok: false,
        error: `Daily send limit reached (${count}/${limit}) for ${account.email}${limit < SEND_HARD_STOP_AT ? ' — still ramping up a new mailbox, increases daily' : ''} — resets at midnight.`,
        limitReached: true
      }
    }

    const provider = this.accountManager.getProvider(accountId)
    if (!provider)
      return { ok: false, error: 'Could not load provider/credentials for this account' }

    let result: SendResult
    try {
      const breaker = this._getBreaker(accountId)
      result = await breaker.run(() =>
        withRetry(
          async () => {
            try {
              return await provider.sendMail({
                to: mail.to,
                subject: mail.subject,
                body: mail.body,
                inReplyTo: mail.inReplyTo,
                references: mail.references,
                fromName: mail.fromName
              })
            } catch (e: any) {
              const error: any = new Error(e.message || String(e))
              if (e.code && RETRYABLE_CODES.has(e.code)) error.code = e.code
              if (e.status) error.status = e.status
              throw error
            }
          },
          {
            retries: 3,
            baseDelayMs: 500,
            maxDelayMs: 30000,
            onRetry: ({ attempt, delay, error }) => {
              this.emit('send:retry', { accountId, mail, attempt, delay, error: error.message })
              eventBus.publish('mail:send:retry', {
                accountId,
                mail,
                attempt,
                delay,
                error: error.message
              })
            }
          }
        )
      )
    } catch (e: any) {
      result = { ok: false, error: String(e.message || e) }
    }

    if (!result.ok) {
      if (db) {
        db.update(emailAccounts)
          .set({
            status: 'error',
            lastError: result.error || 'Send failed',
            updatedAt: Date.now()
          })
          .where(eq(emailAccounts.id, accountId))
          .run()
      }
      this.emit('send:failed', { accountId, mail, error: result.error })
      eventBus.publish('mail:send:failed', { accountId, mail, error: result.error })
      return result
    }

    if (db) {
      const today = todayString()
      db.update(emailAccounts)
        .set({
          dailySendCount: (today === account.dailySendDate ? account.dailySendCount || 0 : 0) + 1,
          dailySendDate: today,
          status: 'ok',
          updatedAt: Date.now()
        })
        .where(eq(emailAccounts.id, accountId))
        .run()

      const threadId = mail.inReplyTo
        ? `thread_${mail.inReplyTo}`
        : `thread_${result.messageId || Date.now()}`
      db.insert(threads)
        .values({
          id: threadId,
          accountId,
          leadId: mail.leadId || null,
          subject: mail.subject,
          lastMessageAt: Date.now()
        })
        .onConflictDoUpdate({ target: threads.id, set: { lastMessageAt: Date.now() } })
        .run()

      db.insert(messages)
        .values({
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          threadId,
          accountId,
          leadId: mail.leadId || null,
          direction: 'outbound',
          fromAddr: account.email,
          toAddr: mail.to,
          subject: mail.subject,
          bodyText: mail.body,
          bodyHtml: '',
          snippet: (mail.body || '').slice(0, 240),
          messageId: result.messageId || '',
          inReplyTo: mail.inReplyTo || '',
          references: mail.references || '',
          status: 'sent',
          at: Date.now()
        })
        .run()

      // ─── Post-send hooks: template analytics & read receipts ─────────────────
      try {
        const messageId = result.messageId || `msg-${Date.now()}`
        const threadIdLocal = mail.inReplyTo
          ? `thread_${mail.inReplyTo}`
          : `thread_${result.messageId || Date.now()}`

        if (mail.templateId) {
          const { recordTemplateSent } = await import('./template-analytics')
          await recordTemplateSent(mail.templateId)
        }

        if (mail.leadId) {
          const { requestReadReceipt } = await import('./read-receipts')
          await requestReadReceipt(messageId, threadIdLocal, accountId, mail.to, mail.leadId)
        }
      } catch (e) {
        console.error('[MailEngine] Post-send analytics hook failed:', e)
      }
    }

    const newCount =
      this._dailyCount({
        ...account,
        dailySendCount: account.dailySendDate === todayString() ? account.dailySendCount : 0
      }) + 1
    const warnAt = Math.round(limit * (SEND_WARN_AT / SEND_HARD_STOP_AT))
    if (newCount === warnAt) {
      result.warning = `You've sent ${newCount} emails today on ${account.email}. Approaching today's limit (${limit}${limit < SEND_HARD_STOP_AT ? ', still ramping up' : ''}).`
    }

    this.emit('send:success', { accountId, mail, result })
    eventBus.publish('mail:send:success', { accountId, mail, result })
    return result
  }

  getSendCount(accountId: string): { count: number; warnAt: number; hardStopAt: number } {
    const account = this.accountManager.getAccountRaw(accountId)
    if (!account) return { count: 0, warnAt: SEND_WARN_AT, hardStopAt: SEND_HARD_STOP_AT }
    const hardStopAt = rampLimitFor(account)
    return {
      count: this._dailyCount(account),
      warnAt: Math.round(hardStopAt * (SEND_WARN_AT / SEND_HARD_STOP_AT)),
      hardStopAt
    }
  }

  _checkThrottle(account: any): boolean {
    const os = require('os')
    try {
      const cpus = os.cpus()
      const load = os.loadavg()
      const cores = cpus.length || 1
      const normalizedLoad = load[0] / cores

      if (normalizedLoad > 0.85) {
        this.log(
          'warn',
          `Throttling sync for ${account.email}: CPU load is high (${Math.round(normalizedLoad * 100)}%)`
        )
        return true
      }

      const { powerMonitor } = require('electron')
      if (powerMonitor && powerMonitor.onBatteryPower) {
        this.log('warn', `Throttling sync for ${account.email}: running on battery power`)
        return true
      }
    } catch (e) {
      console.error('[MailEngine] Battery check failed:', e)
    }
    return false
  }

  private log(level: string, message: string): void {
    this.emit('log', { level, message, at: new Date().toISOString() })
    eventBus.publish('mail:log', { level, message, at: new Date().toISOString() })
  }

  async syncAccount(
    accountId: string
  ): Promise<{ ok: boolean; error?: string; newMessages?: any[]; skipped?: boolean }> {
    const account = this.accountManager.getAccountRaw(accountId)
    if (!account) return { ok: false, error: 'Account not found' }

    if (this._checkThrottle(account)) {
      return { ok: true, error: 'Suspended by resource throttle', skipped: true }
    }

    const provider = this.accountManager.getProvider(accountId)
    if (!provider) return { ok: false, error: 'Could not load provider/credentials' }

    let fetchResult
    try {
      const breaker = this._getBreaker(accountId)
      fetchResult = await breaker.run(() =>
        withRetry(async () => provider.fetchNew(account.lastSyncUid || 0), {
          retries: 2,
          baseDelayMs: 1000,
          maxDelayMs: 15000,
          onRetry: ({ attempt, delay, error }) => {
            this.emit('sync:retry', { accountId, attempt, delay, error: error.message })
            eventBus.publish('mail:sync:retry', { accountId, attempt, delay, error: error.message })
          }
        })
      )
    } catch (e: any) {
      const error = String(e.message || e)
      this.onError(`Sync failed for ${account.email}: ${error}`)
      return { ok: false, error }
    }

    const { messages: newMessages, highestUid } = fetchResult
    const inboundMessages: any[] = []

    if (db && newMessages.length > 0) {
      const allLeads = db.select().from(leads).all()
      const addressToLead = new Map<string, any>()
      for (const lead of allLeads) {
        if (!lead.email) continue
        const key = lead.email.toLowerCase().trim()
        if (REPLY_UPGRADE_FROM.has(lead.status || '') || lead.status === 'Replied') {
          if (!addressToLead.has(key)) addressToLead.set(key, lead)
        }
      }

      for (const message of newMessages) {
        const lead = addressToLead.get(message.fromAddr)
        const threadId = message.inReplyTo
          ? `thread_${message.inReplyTo}`
          : `thread_inbound_${accountId}_${message.uid}`

        db.insert(threads)
          .values({
            id: threadId,
            accountId,
            leadId: lead ? lead.id : null,
            subject: message.subject,
            lastMessageAt: new Date(message.at).getTime()
          })
          .onConflictDoUpdate({
            target: threads.id,
            set: { lastMessageAt: new Date(message.at).getTime() }
          })
          .run()

        db.insert(messages)
          .values({
            id: `msg-in-${message.uid}-${Math.random().toString(36).slice(2, 6)}`,
            threadId,
            accountId,
            leadId: lead ? lead.id : null,
            direction: 'inbound',
            fromAddr: message.fromAddr,
            toAddr: message.toAddr,
            subject: message.subject,
            bodyText: message.bodyText,
            bodyHtml: message.bodyHtml || '',
            snippet: message.snippet,
            messageId: message.messageId,
            inReplyTo: message.inReplyTo,
            references: message.references || '',
            uid: message.uid,
            status: 'received',
            at: new Date(message.at).getTime()
          })
          .run()

        if (lead) {
          const lowerSubject = (message.subject || '').toLowerCase()
          const isOptOut =
            lowerSubject.includes('unsubscribe') ||
            lowerSubject.includes('opt-out') ||
            lowerSubject.includes('stop')

          const fields: any = {
            customFields: JSON.stringify({
              ...(lead.customFields ? JSON.parse(lead.customFields) : {}),
              lastReply: {
                snippet: message.snippet,
                receivedAt: message.at,
                subject: message.subject
              }
            }),
            history: JSON.stringify([
              ...(lead.history ? JSON.parse(lead.history) : []),
              {
                at: new Date(message.at).getTime(),
                event: isOptOut
                  ? 'Opt-out request received. Lead unsubscribed.'
                  : `Reply received: "${message.snippet.slice(0, 80)}"`
              }
            ])
          }
          if (isOptOut) {
            fields.status = 'blacklisted'
            try {
              if (db) {
                db.insert(blacklist)
                  .values({
                    id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    matchType: 'email',
                    value: message.fromAddr.toLowerCase().trim(),
                    reason: 'Automatic unsubscribe opt-out via email reply keyword',
                    createdAt: Date.now()
                  })
                  .run()
              }
            } catch (e) {
              console.error('[MailEngine] Failed to insert blacklist entry:', e)
            }
          } else if (REPLY_UPGRADE_FROM.has(lead.status)) {
            fields.status = 'Replied'
          }
          db.update(leads).set(fields).where(eq(leads.id, lead.id)).run()

          try {
            const { BrowserWindow } = require('electron')
            const win = BrowserWindow.getAllWindows()[0]
            if (win) {
              win.webContents.send('lead:replied', {
                leadId: lead.id,
                businessName: lead.businessName,
                email: message.fromAddr,
                isOptOut,
                subject: message.subject,
                snippet: message.snippet
              })
            }
          } catch (e) {
            console.error('[MailEngine] Failed to emit lead:replied event:', e)
          }

          addressToLead.delete(message.fromAddr)
        }

        inboundMessages.push({
          accountId,
          leadId: lead ? lead.id : null,
          businessName: lead ? lead.businessName : null,
          fromAddr: message.fromAddr,
          subject: message.subject,
          snippet: message.snippet,
          at: message.at
        })
        this.emit('message:received', inboundMessages[inboundMessages.length - 1])
        eventBus.publish('mail:message:received', inboundMessages[inboundMessages.length - 1])
      }
    }

    if (db && highestUid > (account.lastSyncUid || 0)) {
      db.update(emailAccounts)
        .set({ lastSyncUid: highestUid, updatedAt: Date.now() })
        .where(eq(emailAccounts.id, accountId))
        .run()
    }

    this.emit('account:status', { accountId, status: 'ok' })
    eventBus.publish('mail:account:status', { accountId, status: 'ok' })
    return { ok: true, newMessages: inboundMessages }
  }

  async syncAll(): Promise<{ newMessages: any[] }> {
    const accounts = this.accountManager.listAccounts()
    const allNew: any[] = []
    for (const account of accounts) {
      try {
        const result = await this.syncAccount(account.id)
        if (result.ok && result.newMessages) allNew.push(...result.newMessages)
      } catch (e: any) {
        this.onError(`syncAll: account ${account.email} failed: ${e.message || e}`)
      }
    }
    return { newMessages: allNew }
  }
}
