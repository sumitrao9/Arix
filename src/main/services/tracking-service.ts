import { db } from '../db/client'
import { emailTrackingEvents } from '../db/schema'
import { eq, desc } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface TrackingEvent {
  id: string
  messageId: string
  leadId?: string | null
  eventType: string
  trackingUrl?: string | null
  ipAddress?: string | null
  userAgent?: string | null
  createdAt: number
}

export class TrackingService {
  async createTrackingEvent(
    messageId: string,
    leadId?: string | null,
    eventType: string = 'open'
  ): Promise<string> {
    if (!db) throw new Error('Database not available')
    const id = `trk-${Date.now()}-${randomUUID().slice(0, 8)}`
    await db.insert(emailTrackingEvents).values({
      id,
      messageId,
      leadId,
      eventType,
      createdAt: Date.now()
    })
    return id
  }

  async getTrackingEvents(messageId: string): Promise<TrackingEvent[]> {
    if (!db) return []
    return await db
      .select()
      .from(emailTrackingEvents)
      .where(eq(emailTrackingEvents.messageId, messageId))
      .orderBy(desc(emailTrackingEvents.createdAt))
  }

  async getEventsByLead(leadId: string): Promise<TrackingEvent[]> {
    if (!db) return []
    return await db
      .select()
      .from(emailTrackingEvents)
      .where(eq(emailTrackingEvents.leadId, leadId))
      .orderBy(desc(emailTrackingEvents.createdAt))
  }

  async getEmailStats(messageId: string): Promise<{ opens: number; clicks: number }> {
    if (!db) return { opens: 0, clicks: 0 }
    const events = await this.getTrackingEvents(messageId)
    return {
      opens: events.filter((e) => e.eventType === 'open').length,
      clicks: events.filter((e) => e.eventType === 'click').length
    }
  }
}
