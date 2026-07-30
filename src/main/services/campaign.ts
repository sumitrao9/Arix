import { db } from '../db/client'
import { emailAccounts, threads, messages, leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EmailService } from './email'
import { isBlacklisted } from './blacklist'

const SEND_HARD_STOP_AT = 500
const RAMP_START_LIMIT = 20
const RAMP_DAYS = 14

export function rampLimitFor(account: { createdAt: number }): number {
  const daysSinceCreated = Math.floor((Date.now() - account.createdAt) / (24 * 60 * 60 * 1000))
  const dayIndex = Math.max(0, Math.min(daysSinceCreated, RAMP_DAYS))
  const ramped = Math.round(
    RAMP_START_LIMIT + (SEND_HARD_STOP_AT - RAMP_START_LIMIT) * (dayIndex / RAMP_DAYS)
  )
  return Math.min(SEND_HARD_STOP_AT, ramped)
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

export interface SendMailParams {
  to: string
  subject: string
  body: string
  leadId?: string
  inReplyTo?: string
}

export class CampaignService {
  /**
   * Safe email outreach sender with warm-up logic, blacklists, and daily rate limits.
   */
  static async sendOutreachEmail(accountId: string, params: SendMailParams) {
    const account = (
      await db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId))
    )[0]
    if (!account) return { ok: false, error: 'Email account not found' }

    // 1. Blacklist Check
    const blocked = await isBlacklisted('email', params.to)
    if (blocked) {
      return { ok: false, error: 'Recipient is blacklisted — send blocked.', blacklisted: true }
    }

    // 2. Daily Rate Limits & Warm-up checks
    const today = todayString()
    const currentDailyCount = account.dailySendDate === today ? account.dailySendCount || 0 : 0
    const currentLimit = rampLimitFor(account)

    if (currentDailyCount >= currentLimit) {
      return {
        ok: false,
        error: `Daily limit reached (${currentDailyCount}/${currentLimit}) for ${account.email}`,
        limitReached: true
      }
    }

    // 3. Connect & Send via SMTP
    const transporter = EmailService.createTransporter(account)
    try {
      const info = await transporter.sendMail({
        from: account.email,
        to: params.to,
        subject: params.subject,
        text: params.body
      })

      const messageId = info.messageId || `msg-${Date.now()}`
      const now = Date.now()

      // 4. Update Database: Increment daily counter, upsert thread, insert message history
      await db
        .update(emailAccounts)
        .set({
          dailySendCount: currentDailyCount + 1,
          dailySendDate: today,
          status: 'active'
        })
        .where(eq(emailAccounts.id, accountId))

      const threadId = params.inReplyTo ? `thread_${params.inReplyTo}` : `thread_${messageId}`

      await db
        .insert(threads)
        .values({
          id: threadId,
          accountId,
          leadId: params.leadId || null,
          subject: params.subject,
          lastMessageAt: now
        })
        .onConflictDoUpdate({
          target: threads.id,
          set: { lastMessageAt: now }
        })

      await db.insert(messages).values({
        id: `msg-${randomId()}`,
        threadId,
        accountId,
        leadId: params.leadId || null,
        direction: 'outbound',
        fromAddr: account.email,
        toAddr: params.to,
        subject: params.subject,
        bodyText: params.body,
        snippet: params.body.slice(0, 240),
        status: 'sent',
        at: now
      })

      // Update lead outreach timeline
      if (params.leadId) {
        const lead = (await db.select().from(leads).where(eq(leads.id, params.leadId)))[0]
        if (lead) {
          const currentHistory = lead.history ? JSON.parse(lead.history) : []
          currentHistory.push({ at: now, event: `Email sent: "${params.subject}"` })

          await db
            .update(leads)
            .set({
              status: 'Sent',
              history: JSON.stringify(currentHistory),
              updatedAt: now
            })
            .where(eq(leads.id, params.leadId))
        }
      }

      return { ok: true, messageId }
    } catch (err: any) {
      await db
        .update(emailAccounts)
        .set({
          status: 'error',
          lastError: err.message || String(err)
        })
        .where(eq(emailAccounts.id, accountId))

      return { ok: false, error: err.message || String(err) }
    }
  }
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 8)
}
