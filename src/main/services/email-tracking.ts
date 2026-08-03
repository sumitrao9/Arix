import { db } from '../db/client'
import { emailTracking, messages, threads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export function generateTrackingPixel(messageId: string, threadId: string): string {
  const pixelUrl = `/api/email/track/open/${messageId}`
  return pixelUrl
}

export function generateClickRedirectBase(messageId: string): string {
  return `/api/email/track/click/${messageId}`
}

export async function recordEmailOpen(
  messageId: string,
  threadId: string,
  accountId: string,
  leadId?: string
): Promise<void> {
  const existing = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  if (existing) {
    db.update(emailTracking)
      .set({ opened: existing.opened + 1, openedAt: Date.now(), updatedAt: Date.now() })
      .where(eq(emailTracking.id, existing.id))
      .run()
    return
  }
  db.insert(emailTracking)
    .values({
      id: randomUUID(),
      messageId,
      threadId,
      accountId,
      leadId: leadId || null,
      trackingPixelUrl: generateTrackingPixel(messageId, threadId),
      clickRedirectBase: generateClickRedirectBase(messageId),
      opened: 1,
      openedAt: Date.now(),
      clicked: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
    .run()
}

export async function recordClick(
  messageId: string,
  threadId: string,
  accountId: string,
  clickedUrl: string,
  leadId?: string
): Promise<void> {
  const existing = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  const urlList = existing?.clickUrls ? JSON.parse(existing.clickUrls) : []
  if (!urlList.includes(clickedUrl)) {
    urlList.push(clickedUrl)
  }
  if (existing) {
    db.update(emailTracking)
      .set({
        clicked: existing.clicked + 1,
        clickedAt: Date.now(),
        clickUrls: JSON.stringify(urlList),
        updatedAt: Date.now()
      })
      .where(eq(emailTracking.id, existing.id))
      .run()
  } else {
    db.insert(emailTracking)
      .values({
        id: randomUUID(),
        messageId,
        threadId,
        accountId,
        leadId: leadId || null,
        trackingPixelUrl: generateTrackingPixel(messageId, threadId),
        clickRedirectBase: generateClickRedirectBase(messageId),
        opened: 0,
        clicked: 1,
        clickedAt: Date.now(),
        clickUrls: JSON.stringify(urlList),
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
      .run()
  }
}

export async function getTrackingStats(messageId: string): Promise<any> {
  const tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  if (!tracking) {
    return { opened: 0, clicked: 0, openRate: 0, clickRate: 0 }
  }
  return {
    opened: tracking.opened,
    clicked: tracking.clicked,
    openRate: tracking.opened,
    clickRate: tracking.clicked,
    clickedUrls: tracking.clickUrls ? JSON.parse(tracking.clickUrls) : [],
    openedAt: tracking.openedAt,
    clickedAt: tracking.clickedAt
  }
}

export async function getTrackingByThread(threadId: string): Promise<any[]> {
  return db.select().from(emailTracking).where(eq(emailTracking.threadId, threadId)).all()
}
