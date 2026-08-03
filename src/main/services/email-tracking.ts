import { db } from '../db/client'
import { emailTracking, emailTrackingEvents, leads } from '../db/schema'
import { eq, and, desc, gte } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface TrackingEvent {
  id: string
  messageId: string
  leadId?: string
  eventType: 'open' | 'click' | 'reply' | 'bounce' | 'unsubscribe' | 'forward'
  trackingUrl?: string
  ipAddress?: string
  userAgent?: string
  createdAt: number
}

export interface TrackingRecord {
  id: string
  messageId: string
  threadId: string
  accountId: string
  leadId?: string
  trackingPixelUrl: string
  clickRedirectBase: string
  opened: number
  openedAt?: number
  clicked: number
  clickedAt?: number
  clickUrls: string[]
  replyDetected: boolean
  replyAt?: number
  bounceDetected: boolean
  bounceType?: string
  unsubscribed: boolean
  forwarded: boolean
  deviceInfo?: Record<string, any>
  locationInfo?: Record<string, any>
  createdAt: number
  updatedAt: number
}

export interface TrackingStats {
  messageId: string
  totalSent: number
  totalOpened: number
  totalClicked: number
  totalReplied: number
  totalBounced: number
  totalUnsubscribed: number
  openRate: number
  clickRate: number
  replyRate: number
  bounceRate: number
  unsubscribeRate: number
  firstOpenAt?: number
  firstClickAt?: number
  firstReplyAt?: number
  avgOpenDelayMs?: number
  avgClickDelayMs?: number
  clicksByUrl: Record<string, number>
  opensByHour: Record<number, number>
  opensByDay: Record<string, number>
  devices: Record<string, number>
  browsers: Record<string, number>
  locations: Record<string, number>
}

export interface LeadEngagementProfile {
  leadId: string
  totalEmailsSent: number
  totalOpened: number
  totalClicked: number
  totalReplied: number
  engagementScore: number
  lastEngagementAt?: number
  engagementHistory: Array<{
    messageId: string
    eventType: string
    timestamp: number
  }>
  preferredSendTime?: number
  preferredDevice?: string
  preferredBrowser?: string
}

function getTrackingBaseUrl(): string {
  return (store.get('tracking.baseUrl') as string) || 'http://localhost:3725'
}

export function generateTrackingPixel(messageId: string, threadId: string): string {
  const baseUrl = getTrackingBaseUrl()
  return `${baseUrl}/api/email/track/open/${messageId}?t=${threadId}`
}

export function generateClickRedirect(messageId: string, originalUrl: string): string {
  const baseUrl = getTrackingBaseUrl()
  const encodedUrl = encodeURIComponent(originalUrl)
  return `${baseUrl}/api/email/track/click/${messageId}?url=${encodedUrl}`
}

export function injectTrackingIntoEmail(
  htmlBody: string,
  messageId: string,
  threadId: string,
  trackingLinks?: string[]
): { html: string; trackingPixel: string; clickRedirects: Map<string, string> } {
  const pixelUrl = generateTrackingPixel(messageId, threadId)
  const pixelHtml = `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none;" />`
  const trackingHtml = pixelHtml

  const clickRedirects = new Map<string, string>()
  let htmlWithTracking = htmlBody

  if (trackingLinks && trackingLinks.length > 0) {
    trackingLinks.forEach((originalUrl, index) => {
      const redirectUrl = generateClickRedirect(messageId, originalUrl)
      clickRedirects.set(originalUrl, redirectUrl)
      htmlWithTracking = htmlWithTracking.replace(`href="${originalUrl}"`, `href="${redirectUrl}"`)
    })
  }

  return {
    html: trackingHtml + htmlWithTracking,
    trackingPixel: pixelUrl,
    clickRedirects
  }
}

export async function recordOpenEvent(
  messageId: string,
  ipAddress?: string,
  userAgent?: string
): Promise<TrackingEvent | null> {
  const now = Date.now()
  const eventId = `evt-${now}-${randomUUID().substring(2, 9)}`

  let tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get() as any
  if (!tracking) {
    const newId = `trk-${now}-${randomUUID().substring(2, 9)}`
    tracking = {
      id: newId,
      messageId,
      threadId: '',
      accountId: '',
      leadId: null,
      trackingPixelUrl: generateTrackingPixel(messageId, ''),
      clickRedirectBase: generateClickRedirect(messageId, ''),
      opened: 1,
      openedAt: now,
      clicked: 0,
      clickedAt: null,
      clickUrls: null,
      replyDetected: false,
      replyAt: null,
      bounceDetected: false,
      bounceType: null,
      unsubscribed: false,
      forwarded: false,
      deviceInfo: parseUserAgent(userAgent),
      locationInfo: null,
      createdAt: now,
      updatedAt: now
    }
    db.insert(emailTracking).values(tracking).run()
  } else {
    db.update(emailTracking)
      .set({ opened: tracking.opened + 1, openedAt: now, updatedAt: now })
      .where(eq(emailTracking.id, tracking.id))
      .run()
  }

  db.insert(emailTrackingEvents)
    .values({
      id: eventId,
      messageId,
      leadId: tracking.leadId || null,
      eventType: 'open',
      trackingUrl: tracking.trackingPixelUrl,
      ipAddress,
      userAgent,
      createdAt: now
    })
    .run()

  return {
    id: eventId,
    messageId,
    leadId: tracking.leadId || undefined,
    eventType: 'open',
    trackingUrl: tracking.trackingPixelUrl,
    ipAddress,
    userAgent,
    createdAt: now
  }
}

export async function recordClickEvent(
  messageId: string,
  originalUrl: string,
  ipAddress?: string,
  userAgent?: string
): Promise<TrackingEvent | null> {
  const now = Date.now()
  const eventId = `evt-${now}-${randomUUID().substring(2, 9)}`

  let tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get() as any
  if (!tracking) {
    const newId = `trk-${now}-${randomUUID().substring(2, 9)}`
    tracking = {
      id: newId,
      messageId,
      threadId: '',
      accountId: '',
      leadId: null,
      trackingPixelUrl: generateTrackingPixel(messageId, ''),
      clickRedirectBase: generateClickRedirect(messageId, originalUrl),
      opened: 0,
      openedAt: null,
      clicked: 1,
      clickedAt: now,
      clickUrls: JSON.stringify([originalUrl]),
      replyDetected: false,
      replyAt: null,
      bounceDetected: false,
      bounceType: null,
      unsubscribed: false,
      forwarded: false,
      deviceInfo: parseUserAgent(userAgent),
      locationInfo: null,
      createdAt: now,
      updatedAt: now
    }
    db.insert(emailTracking).values(tracking).run()
  } else {
    const clickUrls = tracking.clickUrls ? JSON.parse(tracking.clickUrls) : []
    if (!clickUrls.includes(originalUrl)) clickUrls.push(originalUrl)
    db.update(emailTracking)
      .set({
        clicked: tracking.clicked + 1,
        clickedAt: now,
        clickUrls: JSON.stringify(clickUrls),
        updatedAt: now
      })
      .where(eq(emailTracking.id, tracking.id))
      .run()
  }

  db.insert(emailTrackingEvents)
    .values({
      id: eventId,
      messageId,
      leadId: tracking.leadId || null,
      eventType: 'click',
      trackingUrl: originalUrl,
      ipAddress,
      userAgent,
      createdAt: now
    })
    .run()

  return {
    id: eventId,
    messageId,
    leadId: tracking.leadId || undefined,
    eventType: 'click',
    trackingUrl: originalUrl,
    ipAddress,
    userAgent,
    createdAt: now
  }
}

export async function recordReplyEvent(
  messageId: string,
  replyText: string
): Promise<TrackingEvent | null> {
  const now = Date.now()
  const eventId = `evt-${now}-${randomUUID().substring(2, 9)}`

  const tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  if (tracking) {
    db.update(emailTracking)
      .set({ replyDetected: true, replyAt: now, updatedAt: now })
      .where(eq(emailTracking.id, tracking.id))
      .run()
  }

  db.insert(emailTrackingEvents)
    .values({
      id: eventId,
      messageId,
      leadId: tracking?.leadId || null,
      eventType: 'reply',
      trackingUrl: null,
      ipAddress: null,
      userAgent: null,
      createdAt: now
    })
    .run()

  return {
    id: eventId,
    messageId,
    leadId: tracking?.leadId || undefined,
    eventType: 'reply',
    createdAt: now
  }
}

export async function recordBounceEvent(
  messageId: string,
  bounceType: 'hard' | 'soft' | 'spam'
): Promise<TrackingEvent | null> {
  const now = Date.now()
  const eventId = `evt-${now}-${randomUUID().substring(2, 9)}`

  const tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  if (tracking) {
    db.update(emailTracking)
      .set({ bounceDetected: true, bounceType, updatedAt: now })
      .where(eq(emailTracking.id, tracking.id))
      .run()
  }

  db.insert(emailTrackingEvents)
    .values({
      id: eventId,
      messageId,
      leadId: tracking?.leadId || null,
      eventType: 'bounce',
      trackingUrl: bounceType,
      ipAddress: null,
      userAgent: null,
      createdAt: now
    })
    .run()

  return {
    id: eventId,
    messageId,
    leadId: tracking?.leadId || undefined,
    eventType: 'bounce',
    createdAt: now
  }
}

export async function recordUnsubscribeEvent(messageId: string): Promise<TrackingEvent | null> {
  const now = Date.now()
  const eventId = `evt-${now}-${randomUUID().substring(2, 9)}`

  const tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  if (tracking) {
    db.update(emailTracking)
      .set({ unsubscribed: true, updatedAt: now })
      .where(eq(emailTracking.id, tracking.id))
      .run()
  }

  db.insert(emailTrackingEvents)
    .values({
      id: eventId,
      messageId,
      leadId: tracking?.leadId || null,
      eventType: 'unsubscribe',
      trackingUrl: null,
      ipAddress: null,
      userAgent: null,
      createdAt: now
    })
    .run()

  return {
    id: eventId,
    messageId,
    leadId: tracking?.leadId || undefined,
    eventType: 'unsubscribe',
    createdAt: now
  }
}

export async function getTrackingStats(messageId: string): Promise<TrackingStats> {
  const tracking = db
    .select()
    .from(emailTracking)
    .where(eq(emailTracking.messageId, messageId))
    .get()
  if (!tracking) {
    return {
      messageId,
      totalSent: 0,
      totalOpened: 0,
      totalClicked: 0,
      totalReplied: 0,
      totalBounced: 0,
      totalUnsubscribed: 0,
      openRate: 0,
      clickRate: 0,
      replyRate: 0,
      bounceRate: 0,
      unsubscribeRate: 0,
      clicksByUrl: {},
      opensByHour: {},
      opensByDay: {},
      devices: {},
      browsers: {},
      locations: {}
    }
  }

  const events = db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.messageId, messageId))
    .all()

  const opens = events.filter((e) => e.eventType === 'open')
  const clicks = events.filter((e) => e.eventType === 'click')
  const replies = events.filter((e) => e.eventType === 'reply')
  const bounces = events.filter((e) => e.eventType === 'bounce')
  const unsubscribes = events.filter((e) => e.eventType === 'unsubscribe')

  const openRate = tracking.opened > 0 ? Math.round((tracking.opened / 1) * 100) : 0
  const clickRate =
    tracking.clicked > 0 ? Math.round((tracking.clicked / tracking.opened) * 100) : 0
  const replyRate = opens.length > 0 ? Math.round((replies.length / opens.length) * 100) : 0
  const bounceRate = 0
  const unsubscribeRate = 0

  const clicksByUrl: Record<string, number> = {}
  clicks.forEach((c) => {
    const url = c.trackingUrl || 'unknown'
    clicksByUrl[url] = (clicksByUrl[url] || 0) + 1
  })

  const opensByHour: Record<number, number> = {}
  const opensByDay: Record<string, number> = {}
  const devices: Record<string, number> = {}
  const browsers: Record<string, number> = {}

  opens.forEach((o) => {
    const date = new Date(o.createdAt)
    const hour = date.getHours()
    const day = date.toISOString().split('T')[0]
    opensByHour[hour] = (opensByHour[hour] || 0) + 1
    opensByDay[day] = (opensByDay[day] || 0) + 1

    if (o.userAgent) {
      const deviceInfo = JSON.parse(parseUserAgent(o.userAgent))
      if (deviceInfo.device) devices[deviceInfo.device] = (devices[deviceInfo.device] || 0) + 1
      if (deviceInfo.browser) browsers[deviceInfo.browser] = (browsers[deviceInfo.browser] || 0) + 1
    }
  })

  const firstOpenAt = opens.length > 0 ? opens[0].createdAt : undefined
  const firstClickAt = clicks.length > 0 ? clicks[0].createdAt : undefined
  const firstReplyAt = replies.length > 0 ? replies[0].createdAt : undefined

  const avgOpenDelayMs = firstOpenAt ? Math.round((firstOpenAt - tracking.createdAt) / 2) : 0
  const avgClickDelayMs = firstClickAt ? Math.round((firstClickAt - tracking.createdAt) / 2) : 0

  return {
    messageId,
    totalSent: 1,
    totalOpened: tracking.opened,
    totalClicked: tracking.clicked,
    totalReplied: replies.length,
    totalBounced: bounces.length,
    totalUnsubscribed: unsubscribes.length,
    openRate,
    clickRate,
    replyRate,
    bounceRate,
    unsubscribeRate,
    firstOpenAt,
    firstClickAt,
    firstReplyAt,
    avgOpenDelayMs,
    avgClickDelayMs,
    clicksByUrl,
    opensByHour,
    opensByDay,
    devices,
    browsers,
    locations: {}
  }
}

export async function getTrackingByThread(threadId: string): Promise<TrackingRecord[]> {
  const rows = db.select().from(emailTracking).where(eq(emailTracking.threadId, threadId)).all()
  return rows.map((row) => ({
    ...row,
    clickUrls: row.clickUrls ? JSON.parse(row.clickUrls) : [],
    deviceInfo: row.deviceInfo ? JSON.parse(row.deviceInfo) : undefined,
    locationInfo: row.locationInfo ? JSON.parse(row.locationInfo) : undefined
  })) as TrackingRecord[]
}

export async function getTrackingByLead(leadId: string): Promise<TrackingRecord[]> {
  const rows = db.select().from(emailTracking).where(eq(emailTracking.leadId, leadId)).all()
  return rows.map((row) => ({
    ...row,
    clickUrls: row.clickUrls ? JSON.parse(row.clickUrls) : [],
    deviceInfo: row.deviceInfo ? JSON.parse(row.deviceInfo) : undefined,
    locationInfo: row.locationInfo ? JSON.parse(row.locationInfo) : undefined
  })) as TrackingRecord[]
}

export async function getEngagementProfile(leadId: string): Promise<LeadEngagementProfile | null> {
  const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
  if (!lead) return null

  const trackingRows = db.select().from(emailTracking).where(eq(emailTracking.leadId, leadId)).all()
  const totalSent = trackingRows.length
  const totalOpened = trackingRows.reduce((sum, t) => sum + t.opened, 0)
  const totalClicked = trackingRows.reduce((sum, t) => sum + t.clicked, 0)

  const replyEvents = db
    .select()
    .from(emailTrackingEvents)
    .where(and(eq(emailTrackingEvents.leadId, leadId), eq(emailTrackingEvents.eventType, 'reply')))
    .all()
  const totalReplied = replyEvents.length

  const engagementScore = Math.min(
    100,
    Math.round(totalOpened * 10 + totalClicked * 20 + totalReplied * 50)
  )

  const allEvents = db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.leadId, leadId))
    .orderBy(desc(emailTrackingEvents.createdAt))
    .all()
  const lastEngagementAt = allEvents.length > 0 ? allEvents[0].createdAt : undefined

  const engagementHistory = allEvents.slice(0, 50).map((e) => ({
    messageId: e.messageId,
    eventType: e.eventType,
    timestamp: e.createdAt
  }))

  const openEvents = allEvents.filter((e) => e.eventType === 'open')
  const hourCounts: Record<number, number> = {}
  openEvents.forEach((e) => {
    const hour = new Date(e.createdAt).getHours()
    hourCounts[hour] = (hourCounts[hour] || 0) + 1
  })
  const preferredSendTime = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0]?.[0]

  const deviceCounts: Record<string, number> = {}
  openEvents.forEach((e) => {
    if (e.userAgent) {
      const info = JSON.parse(parseUserAgent(e.userAgent))
      if (info.device) deviceCounts[info.device] = (deviceCounts[info.device] || 0) + 1
    }
  })
  const preferredDevice = Object.entries(deviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0]

  return {
    leadId,
    totalEmailsSent: totalSent,
    totalOpened,
    totalClicked,
    totalReplied,
    engagementScore,
    lastEngagementAt,
    engagementHistory,
    preferredSendTime: preferredSendTime ? parseInt(preferredSendTime) : undefined,
    preferredDevice
  }
}

export async function getCampaignTrackingStats(accountId?: string): Promise<{
  totalSent: number
  totalOpened: number
  totalClicked: number
  totalReplied: number
  openRate: number
  clickRate: number
  replyRate: number
  topPerformingMessages: Array<{ messageId: string; openRate: number; clickRate: number }>
  recentEvents: TrackingEvent[]
}> {
  let query: any = db.select().from(emailTracking)
  if (accountId) {
    query = query.where(eq(emailTracking.accountId, accountId))
  }
  const allTracking = query.all()

  const totalSent = allTracking.length
  const totalOpened = allTracking.reduce((sum, t) => sum + t.opened, 0)
  const totalClicked = allTracking.reduce((sum, t) => sum + t.clicked, 0)

  const allEvents = db
    .select()
    .from(emailTrackingEvents)
    .orderBy(desc(emailTrackingEvents.createdAt))
    .limit(100)
    .all()
  const replyEvents = allEvents.filter((e) => e.eventType === 'reply')
  const totalReplied = replyEvents.length

  const openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0
  const clickRate = totalOpened > 0 ? Math.round((totalClicked / totalOpened) * 100) : 0
  const replyRate = totalSent > 0 ? Math.round((totalReplied / totalSent) * 100) : 0

  const topPerformingMessages = allTracking
    .map((t) => ({
      messageId: t.messageId,
      openRate: t.opened > 0 ? Math.round((t.opened / 1) * 100) : 0,
      clickRate: t.clicked > 0 ? Math.round((t.clicked / t.opened) * 100) : 0
    }))
    .sort((a, b) => b.openRate - a.openRate)
    .slice(0, 10)

  const recentEvents: TrackingEvent[] = allEvents.slice(0, 50).map((e) => ({
    id: e.id,
    messageId: e.messageId,
    leadId: e.leadId || undefined,
    eventType: e.eventType as any,
    trackingUrl: e.trackingUrl || undefined,
    ipAddress: e.ipAddress || undefined,
    userAgent: e.userAgent || undefined,
    createdAt: e.createdAt
  }))

  return {
    totalSent,
    totalOpened,
    totalClicked,
    totalReplied,
    openRate,
    clickRate,
    replyRate,
    topPerformingMessages,
    recentEvents
  }
}

export async function getLeadTrackingHistory(leadId: string): Promise<{
  events: TrackingEvent[]
  stats: TrackingStats | null
  engagementProfile: LeadEngagementProfile | null
}> {
  const events = db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.leadId, leadId))
    .orderBy(desc(emailTrackingEvents.createdAt))
    .all()

  const trackingEvents: TrackingEvent[] = events.map((e) => ({
    id: e.id,
    messageId: e.messageId,
    leadId: e.leadId || undefined,
    eventType: e.eventType as any,
    trackingUrl: e.trackingUrl || undefined,
    ipAddress: e.ipAddress || undefined,
    userAgent: e.userAgent || undefined,
    createdAt: e.createdAt
  }))

  const trackingRows = db.select().from(emailTracking).where(eq(emailTracking.leadId, leadId)).all()
  const messageIds = trackingRows.map((t) => t.messageId)
  const statsPromises = messageIds.map((mid) => getTrackingStats(mid))
  const statsList = await Promise.all(statsPromises)
  const combinedStats = statsList.length > 0 ? statsList[0] : null

  const engagementProfile = await getEngagementProfile(leadId)

  return { events: trackingEvents, stats: combinedStats, engagementProfile }
}

export async function searchTrackingEvents(filters: {
  leadId?: string
  accountId?: string
  eventType?: string
  startDate?: number
  endDate?: number
  limit?: number
}): Promise<TrackingEvent[]> {
  let conditions: any[] = []

  if (filters.leadId) conditions.push(eq(emailTrackingEvents.leadId, filters.leadId))
  if (filters.eventType) conditions.push(eq(emailTrackingEvents.eventType, filters.eventType))
  if (filters.startDate) conditions.push(gte(emailTrackingEvents.createdAt, filters.startDate))
  if (filters.endDate) conditions.push(eq(emailTrackingEvents.createdAt, filters.endDate))

  let query: any = db.select().from(emailTrackingEvents)
  if (conditions.length > 0) {
    query = query.where(and(...conditions))
  }

  const events = query
    .orderBy(desc(emailTrackingEvents.createdAt))
    .limit(filters.limit || 100)
    .all()

  return events.map((e) => ({
    id: e.id,
    messageId: e.messageId,
    leadId: e.leadId || undefined,
    eventType: e.eventType as any,
    trackingUrl: e.trackingUrl || undefined,
    ipAddress: e.ipAddress || undefined,
    userAgent: e.userAgent || undefined,
    createdAt: e.createdAt
  }))
}

export async function getTrackingHeatmap(days: number = 30): Promise<{
  hourly: Record<number, number>
  daily: Record<string, number>
  dayOfWeek: Record<number, number>
}> {
  const startDate = Date.now() - days * 24 * 60 * 60 * 1000
  const events = db
    .select()
    .from(emailTrackingEvents)
    .where(gte(emailTrackingEvents.createdAt, startDate))
    .all()

  const hourly: Record<number, number> = {}
  const daily: Record<string, number> = {}
  const dayOfWeek: Record<number, number> = {}

  events.forEach((e) => {
    if (e.eventType !== 'open') return
    const date = new Date(e.createdAt)
    const hour = date.getHours()
    const day = date.toISOString().split('T')[0]
    const dow = date.getDay()

    hourly[hour] = (hourly[hour] || 0) + 1
    daily[day] = (daily[day] || 0) + 1
    dayOfWeek[dow] = (dayOfWeek[dow] || 0) + 1
  })

  return { hourly, daily, dayOfWeek }
}

export async function getTopClickedLinks(
  limit: number = 20
): Promise<{ url: string; clicks: number }[]> {
  const allTracking = db.select().from(emailTracking).all()
  const urlCounts: Record<string, number> = {}

  allTracking.forEach((t) => {
    if (t.clickUrls) {
      try {
        const urls = JSON.parse(t.clickUrls)
        urls.forEach((url: string) => {
          urlCounts[url] = (urlCounts[url] || 0) + 1
        })
      } catch (e) {
        console.error('[EmailTracking] Failed to parse clickUrls:', e)
      }
    }
  })

  return Object.entries(urlCounts)
    .map(([url, clicks]) => ({ url, clicks }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, limit)
}

function parseUserAgent(userAgent?: string): string {
  if (!userAgent) return '{}'

  const info: Record<string, string> = {}
  const lower = userAgent.toLowerCase()

  if (lower.includes('mobile') || lower.includes('android') || lower.includes('iphone')) {
    info.device = 'mobile'
  } else if (lower.includes('tablet') || lower.includes('ipad')) {
    info.device = 'tablet'
  } else {
    info.device = 'desktop'
  }

  if (lower.includes('chrome') && !lower.includes('edg')) info.browser = 'Chrome'
  else if (lower.includes('safari') && !lower.includes('chrome')) info.browser = 'Safari'
  else if (lower.includes('firefox')) info.browser = 'Firefox'
  else if (lower.includes('edg')) info.browser = 'Edge'
  else if (lower.includes('opera')) info.browser = 'Opera'
  else info.browser = 'unknown'

  if (lower.includes('windows')) info.os = 'Windows'
  else if (lower.includes('mac os') || lower.includes('macos')) info.os = 'macOS'
  else if (lower.includes('linux')) info.os = 'Linux'
  else if (lower.includes('android')) info.os = 'Android'
  else if (lower.includes('iphone') || lower.includes('ipad')) info.os = 'iOS'
  else info.os = 'unknown'

  return JSON.stringify(info)
}

export async function cleanupOldTrackingEvents(retentionDays: number = 90): Promise<number> {
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000
  const oldEvents = db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.createdAt, cutoff))
    .all()
  for (const event of oldEvents) {
    db.delete(emailTrackingEvents).where(eq(emailTrackingEvents.id, event.id)).run()
  }
  return oldEvents.length
}
