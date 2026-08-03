import { db } from '../db/client'
import { templateAnalytics, emailTemplates } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function recordTemplateSent(templateId: string): Promise<void> {
  const existing = db
    .select()
    .from(templateAnalytics)
    .where(eq(templateAnalytics.templateId, templateId))
    .get()

  if (existing) {
    await db
      .update(templateAnalytics)
      .set({
        sentCount: existing.sentCount + 1,
        openRate: computeOpenRate(existing),
        clickRate: computeClickRate(existing),
        replyRate: computeReplyRate(existing),
        bounceRate: computeBounceRate(existing)
      })
      .where(eq(templateAnalytics.id, existing.id))
  } else {
    await db
      .insert(templateAnalytics)
      .values({
        id: randomUUID(),
        templateId,
        sentCount: 1,
        openedCount: 0,
        clickedCount: 0,
        repliedCount: 0,
        bouncedCount: 0,
        unsubscribedCount: 0,
        openRate: 0,
        clickRate: 0,
        replyRate: 0,
        bounceRate: 0,
        periodStart: Date.now(),
        periodEnd: Date.now(),
        createdAt: Date.now()
      })
      .run()
  }
}

export async function recordTemplateOpened(templateId: string): Promise<void> {
  const existing = db
    .select()
    .from(templateAnalytics)
    .where(eq(templateAnalytics.templateId, templateId))
    .get()

  if (existing) {
    db.update(templateAnalytics)
      .set({
        openedCount: existing.openedCount + 1,
        openRate: computeOpenRate({ ...existing, openedCount: existing.openedCount + 1 })
      })
      .where(eq(templateAnalytics.id, existing.id))
      .run()
  }
}

export async function recordTemplateClicked(templateId: string): Promise<void> {
  const existing = db
    .select()
    .from(templateAnalytics)
    .where(eq(templateAnalytics.templateId, templateId))
    .get()

  if (existing) {
    db.update(templateAnalytics)
      .set({
        clickedCount: existing.clickedCount + 1,
        clickRate: computeClickRate({ ...existing, clickedCount: existing.clickedCount + 1 })
      })
      .where(eq(templateAnalytics.id, existing.id))
      .run()
  }
}

export async function recordTemplateReplied(templateId: string): Promise<void> {
  const existing = db
    .select()
    .from(templateAnalytics)
    .where(eq(templateAnalytics.templateId, templateId))
    .get()

  if (existing) {
    db.update(templateAnalytics)
      .set({
        repliedCount: existing.repliedCount + 1,
        replyRate: computeReplyRate({ ...existing, repliedCount: existing.repliedCount + 1 })
      })
      .where(eq(templateAnalytics.id, existing.id))
      .run()
  }
}

export async function recordTemplateBounced(templateId: string): Promise<void> {
  const existing = db
    .select()
    .from(templateAnalytics)
    .where(eq(templateAnalytics.templateId, templateId))
    .get()

  if (existing) {
    db.update(templateAnalytics)
      .set({
        bouncedCount: existing.bouncedCount + 1,
        bounceRate: computeBounceRate({ ...existing, bouncedCount: existing.bouncedCount + 1 })
      })
      .where(eq(templateAnalytics.id, existing.id))
      .run()
  }
}

export async function getTemplateAnalytics(templateId: string): Promise<any | null> {
  return db
    .select()
    .from(templateAnalytics)
    .where(eq(templateAnalytics.templateId, templateId))
    .get()
}

export async function getAllTemplateAnalytics(): Promise<any[]> {
  return db.select().from(templateAnalytics).all()
}

function computeOpenRate(record: { sentCount: number; openedCount: number }): number {
  if (record.sentCount === 0) return 0
  return Math.round((record.openedCount / record.sentCount) * 100 * 100) / 100
}

function computeClickRate(record: { sentCount: number; clickedCount: number }): number {
  if (record.sentCount === 0) return 0
  return Math.round((record.clickedCount / record.sentCount) * 100 * 100) / 100
}

function computeReplyRate(record: { sentCount: number; repliedCount: number }): number {
  if (record.sentCount === 0) return 0
  return Math.round((record.repliedCount / record.sentCount) * 100 * 100) / 100
}

function computeBounceRate(record: { sentCount: number; bouncedCount: number }): number {
  if (record.sentCount === 0) return 0
  return Math.round((record.bouncedCount / record.sentCount) * 100 * 100) / 100
}
