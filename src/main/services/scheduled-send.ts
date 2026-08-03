import { db } from '../db/client'
import { scheduledSends, emailAccounts } from '../db/schema'
import { eq, and, lte } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface ScheduledSend {
  id: string
  accountId: string
  leadId: string | null
  to: string
  subject: string
  body: string
  bodyHtml: string | null
  sendAt: number
  timezone: string | null
  status: string | null
  sentAt: number | null
  error: string | null
  createdAt: number
  updatedAt: number
}

export async function scheduleSend(params: {
  accountId: string
  leadId?: string
  to: string
  subject: string
  body: string
  bodyHtml?: string
  sendAt: number
  timezone?: string
}): Promise<ScheduledSend | null> {
  const id = randomUUID()
  await db.insert(scheduledSends).values({
    id,
    accountId: params.accountId,
    leadId: params.leadId || null,
    to: params.to,
    subject: params.subject,
    body: params.body,
    bodyHtml: params.bodyHtml || null,
    sendAt: params.sendAt,
    timezone: params.timezone || 'UTC',
    status: 'scheduled',
    createdAt: Date.now(),
    updatedAt: Date.now()
  })
  return getScheduledSend(id)
}

export async function cancelScheduledSend(id: string): Promise<boolean> {
  const existing = db.select().from(scheduledSends).where(eq(scheduledSends.id, id)).get()
  if (!existing) return false
  await db
    .update(scheduledSends)
    .set({ status: 'cancelled', updatedAt: Date.now() })
    .where(eq(scheduledSends.id, id))
  return true
}

export async function getScheduledSend(id: string): Promise<ScheduledSend | null> {
  return db.select().from(scheduledSends).where(eq(scheduledSends.id, id)).get() || null
}

export async function getScheduledSends(status?: string): Promise<ScheduledSend[]> {
  if (status) {
    return db.select().from(scheduledSends).where(eq(scheduledSends.status, status)).all()
  }
  return db.select().from(scheduledSends).all()
}

export async function getPendingSends(): Promise<ScheduledSend[]> {
  const now = Date.now()
  return db
    .select()
    .from(scheduledSends)
    .where(and(eq(scheduledSends.status, 'scheduled'), lte(scheduledSends.sendAt, now)))
    .all()
}

export async function markSent(id: string, sentAt?: number): Promise<void> {
  await db
    .update(scheduledSends)
    .set({
      status: 'sent',
      sentAt: sentAt || Date.now(),
      updatedAt: Date.now()
    })
    .where(eq(scheduledSends.id, id))
}

export async function markFailed(id: string, error: string): Promise<void> {
  await db
    .update(scheduledSends)
    .set({
      status: 'failed',
      error,
      updatedAt: Date.now()
    })
    .where(eq(scheduledSends.id, id))
}

export function getTimeZones(): string[] {
  return [
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Anchorage',
    'Pacific/Honolulu',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Europe/Moscow',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Asia/Kolkata',
    'Asia/Dubai',
    'Australia/Sydney',
    'Pacific/Auckland'
  ]
}

export function getTimezoneOffset(timezone: string): number {
  try {
    const now = new Date()
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'shortOffset'
    })
    const parts = formatter.formatToParts(now)
    const tzPart = parts.find((p) => p.type === 'timeZoneName')
    if (tzPart) {
      const offsetStr = tzPart.value.replace('GMT', '').replace('UTC', '')
      const match = offsetStr.match(/([+-])(\d+):(\d+)/)
      if (match) {
        const sign = match[1] === '+' ? 1 : -1
        return sign * (parseInt(match[2]) * 60 + parseInt(match[3]))
      }
    }
  } catch (e) {
    console.error('[ScheduledSend] Failed to parse timezone offset:', e)
  }
  return 0
}
