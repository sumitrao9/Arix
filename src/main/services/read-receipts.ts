import { db } from '../db/client'
import { readReceipts, messages } from '../db/schema'
import { eq, and } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function requestReadReceipt(
  messageId: string,
  threadId: string,
  accountId: string,
  recipient: string,
  leadId?: string
): Promise<void> {
  db.insert(readReceipts)
    .values({
      id: randomUUID(),
      messageId,
      threadId,
      accountId,
      leadId: leadId || null,
      recipient: recipient.toLowerCase().trim(),
      read: 0,
      createdAt: Date.now()
    })
    .run()
}

export async function recordReadReceipt(
  messageId: string,
  recipient: string,
  userAgent?: string
): Promise<void> {
  const existing = db
    .select()
    .from(readReceipts)
    .where(
      and(
        eq(readReceipts.messageId, messageId),
        eq(readReceipts.recipient, recipient.toLowerCase().trim())
      )
    )
    .get()

  if (existing && existing.read) return

  if (existing) {
    db.update(readReceipts)
      .set({ read: 1, readAt: Date.now(), userAgent: userAgent || null })
      .where(eq(readReceipts.id, existing.id))
      .run()
  } else {
    db.insert(readReceipts)
      .values({
        id: randomUUID(),
        messageId,
        threadId: '',
        accountId: '',
        recipient: recipient.toLowerCase().trim(),
        read: 1,
        readAt: Date.now(),
        userAgent: userAgent || null,
        createdAt: Date.now()
      })
      .run()
  }
}

export async function getReadReceipts(messageId: string): Promise<any[]> {
  return db.select().from(readReceipts).where(eq(readReceipts.messageId, messageId)).all()
}

export async function getReadStatus(
  messageId: string
): Promise<{ read: boolean; readAt: number | null; recipients: any[] }> {
  const receipts = db.select().from(readReceipts).where(eq(readReceipts.messageId, messageId)).all()
  const readCount = receipts.filter((r) => r.read).length
  const readAt = receipts.find((r) => r.read)?.readAt || null
  return {
    read: readCount > 0,
    readAt,
    recipients: receipts.map((r) => ({
      recipient: r.recipient,
      read: r.read,
      readAt: r.readAt,
      userAgent: r.userAgent
    }))
  }
}
