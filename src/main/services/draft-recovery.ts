import { db } from '../db/client'
import { drafts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function saveDraft(params: {
  accountId: string
  leadId?: string
  to?: string
  subject?: string
  body: string
  bodyHtml?: string
  draftId?: string
}): Promise<any> {
  if (params.draftId) {
    const existing = db.select().from(drafts).where(eq(drafts.id, params.draftId)).get()
    if (existing) {
      return db
        .update(drafts)
        .set({
          to: params.to || existing.to,
          subject: params.subject || existing.subject,
          body: params.body,
          bodyHtml: params.bodyHtml || existing.bodyHtml,
          saveCount: existing.saveCount + 1,
          lastSavedAt: Date.now(),
          updatedAt: Date.now()
        })
        .where(eq(drafts.id, params.draftId))
        .run()
    }
  }

  return db
    .insert(drafts)
    .values({
      id: randomUUID(),
      accountId: params.accountId,
      leadId: params.leadId || null,
      to: params.to || '',
      subject: params.subject || '',
      body: params.body,
      bodyHtml: params.bodyHtml || '',
      saveCount: 1,
      lastSavedAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
    .run()
}

export async function getDrafts(accountId: string): Promise<any[]> {
  return db.select().from(drafts).where(eq(drafts.accountId, accountId)).all()
}

export async function getDraft(id: string): Promise<any | null> {
  return db.select().from(drafts).where(eq(drafts.id, id)).get()
}

export async function deleteDraft(id: string): Promise<void> {
  db.delete(drafts).where(eq(drafts.id, id)).run()
}

export async function recoverDrafts(): Promise<any[]> {
  return db.select().from(drafts).all()
}

export async function getDraftsOlderThan(hours: number): Promise<any[]> {
  const cutoff = Date.now() - hours * 60 * 60 * 1000
  return db.select().from(drafts).where(eq(drafts.updatedAt, cutoff)).all()
}
