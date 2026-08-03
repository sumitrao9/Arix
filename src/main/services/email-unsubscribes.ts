import { db } from '../db/client'
import { emailUnsubscribes, leads, blacklist } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function recordUnsubscribe(
  email: string,
  leadId?: string,
  source?: string,
  reason?: string
): Promise<void> {
  const existing = db
    .select()
    .from(emailUnsubscribes)
    .where(eq(emailUnsubscribes.email, email.toLowerCase().trim()))
    .get()

  if (existing) return

  db.insert(emailUnsubscribes)
    .values({
      id: randomUUID(),
      email: email.toLowerCase().trim(),
      leadId: leadId || null,
      source: source || 'manual',
      reason: reason || 'User unsubscribed',
      unsubscribedAt: Date.now(),
      createdAt: Date.now()
    })
    .run()

  try {
    db.insert(blacklist)
      .values({
        id: randomUUID(),
        matchType: 'email',
        value: email.toLowerCase().trim(),
        reason: 'Unsubscribe request',
        createdAt: Date.now()
      })
      .run()
  } catch {}

  if (leadId) {
    db.update(leads)
      .set({ status: 'blacklisted', updatedAt: Date.now() })
      .where(eq(leads.id, leadId))
      .run()
  }
}

export async function isUnsubscribed(email: string): Promise<boolean> {
  const record = db
    .select()
    .from(emailUnsubscribes)
    .where(eq(emailUnsubscribes.email, email.toLowerCase().trim()))
    .get()
  return !!record
}

export async function getUnsubscribeStats(): Promise<any> {
  const all = db.select().from(emailUnsubscribes).all()
  return {
    total: all.length,
    bySource: all.reduce(
      (acc, u) => {
        acc[u.source || 'unknown'] = (acc[u.source || 'unknown'] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )
  }
}

export async function listUnsubscribes(limit?: number): Promise<any[]> {
  const query = db.select().from(emailUnsubscribes).orderBy(emailUnsubscribes.unsubscribedAt)
  if (limit) {
    return query.limit(limit).all()
  }
  return query.all()
}
