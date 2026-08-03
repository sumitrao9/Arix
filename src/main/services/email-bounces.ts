import { db } from '../db/client'
import { emailBounces, emailAccounts, blacklist, leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface BounceRecord {
  id: string
  messageId: string
  threadId: string
  accountId: string
  leadId: string | null
  bounceType: 'hard' | 'soft'
  bounceCode: string | null
  bounceReason: string | null
  recipient: string
  diagnostic: string | null
  suppressed: boolean
  createdAt: number
}

export function categorizeBounce(
  diagnostic: string,
  smtpCode?: string
): { bounceType: 'hard' | 'soft'; reason: string } {
  const diag = (diagnostic || '').toLowerCase()
  const code = (smtpCode || '').toLowerCase()

  const hardPatterns = [
    '550',
    '551',
    '552',
    '553',
    '554',
    'user unknown',
    'no such user',
    'invalid recipient',
    'mailbox not found',
    'account does not exist',
    'permanent failure',
    'unrouteable',
    'host unknown',
    'domain not found',
    'connection refused'
  ]

  const softPatterns = [
    '450',
    '451',
    '452',
    'mailbox full',
    'quota exceeded',
    'storage full',
    'temporary failure',
    'try again later',
    'rate limit',
    'greylisted',
    'deferred',
    'temporarily unavailable'
  ]

  for (const pattern of hardPatterns) {
    if (diag.includes(pattern) || code.includes(pattern)) {
      return { bounceType: 'hard', reason: `Hard bounce: ${pattern}` }
    }
  }

  for (const pattern of softPatterns) {
    if (diag.includes(pattern) || code.includes(pattern)) {
      return { bounceType: 'soft', reason: `Soft bounce: ${pattern}` }
    }
  }

  if (code.startsWith('5')) {
    return { bounceType: 'hard', reason: `SMTP 5xx error: ${code}` }
  }
  if (code.startsWith('4')) {
    return { bounceType: 'soft', reason: `SMTP 4xx error: ${code}` }
  }

  return { bounceType: 'soft', reason: 'Unclassified bounce — defaulting to soft' }
}

export async function recordBounce(
  messageId: string,
  threadId: string,
  accountId: string,
  recipient: string,
  diagnostic: string,
  bounceCode?: string,
  leadId?: string
): Promise<BounceRecord> {
  const { bounceType, reason } = categorizeBounce(diagnostic, bounceCode)

  const id = randomUUID()
  const bounceId = id
  db.insert(emailBounces).values({
    id,
    messageId,
    threadId,
    accountId,
    leadId: leadId || null,
    bounceType,
    bounceCode: bounceCode || null,
    bounceReason: reason,
    recipient: recipient.toLowerCase().trim(),
    diagnostic,
    suppressed: bounceType === 'hard' ? 1 : 0,
    createdAt: Date.now()
  })

  if (bounceType === 'hard') {
    try {
      await db.insert(blacklist).values({
        id: randomUUID(),
        matchType: 'email',
        value: recipient.toLowerCase().trim(),
        reason: `Auto-suppressed due to hard bounce: ${reason}`,
        createdAt: Date.now()
      })

      if (leadId) {
        await db
          .update(leads)
          .set({
            status: 'blacklisted',
            updatedAt: Date.now()
          })
          .where(eq(leads.id, leadId))
      }
    } catch {}
  }

  return {
    id: bounceId,
    messageId,
    threadId,
    accountId,
    leadId: leadId || null,
    bounceType,
    bounceCode: bounceCode || null,
    bounceReason: reason,
    recipient,
    diagnostic,
    suppressed: bounceType === 'hard',
    createdAt: Date.now()
  }
}

export async function getBounceStats(accountId?: string): Promise<any> {
  const query = db.select().from(emailBounces)
  if (accountId) {
    return query.where(eq(emailBounces.accountId, accountId)).all()
  }
  return query.all()
}

export async function getBounceSummary(): Promise<any> {
  const all = db.select().from(emailBounces).all()
  const hard = all.filter((b) => b.bounceType === 'hard')
  const soft = all.filter((b) => b.bounceType === 'soft')
  const suppressed = all.filter((b) => b.suppressed)
  return {
    total: all.length,
    hard: hard.length,
    soft: soft.length,
    suppressed: suppressed.length,
    hardRate: all.length > 0 ? Math.round((hard.length / all.length) * 100) : 0,
    softRate: all.length > 0 ? Math.round((soft.length / all.length) * 100) : 0
  }
}
