import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { app, BrowserWindow } from 'electron'
import { createServer } from 'http'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import Store from 'electron-store'
import log from 'electron-log'
import { db } from '../db/client'
import { leads, emailAccounts, messages, threads, workspaces } from '../db/schema'
import { eq } from 'drizzle-orm'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface RestApiConfig {
  enabled: boolean
  port: number
  host: string
  corsOrigin: string
}

export class RestApiServer extends EventEmitter {
  private server: any
  private port: number
  private host: string
  private listening: boolean = false
  private mainWindow: BrowserWindow | null = null

  constructor(port = 3000, host = '127.0.0.1') {
    super()
    this.port = port
    this.host = host
  }

  setMainWindow(window: BrowserWindow) {
    this.mainWindow = window
  }

  start(): void {
    if (this.listening) return

    const config = this.getConfig()
    this.port = config.port
    this.host = config.host

    this.server = createServer(async (req, res) => {
      try {
        await this.handleRequest(req, res)
      } catch (err: any) {
        log.error('[RestApi] Request error:', err.message)
        this.sendResponse(res, 500, { error: err.message })
      }
    })

    this.server.listen(this.port, this.host, () => {
      this.listening = true
      log.log(`[RestApi] Listening on http://${this.host}:${this.port}`)
      this.emit('listening', { port: this.port, host: this.host })
      eventBus.publish('rest-api:listening', { port: this.port, host: this.host })
    })

    this.server.on('error', (err: any) => {
      log.error('[RestApi] Server error:', err.message)
      this.emit('error', err)
    })
  }

  stop(): void {
    if (this.server) {
      this.server.close()
      this.server = null
    }
    this.listening = false
    this.emit('stopped')
  }

  isListening(): boolean {
    return this.listening
  }

  getPort(): number {
    return this.port
  }

  private getConfig(): RestApiConfig {
    return {
      enabled: store.get('restApi-enabled', false) as boolean,
      port: (store.get('restApi-port', 3000) as number) || 3000,
      host: (store.get('restApi-host', '127.0.0.1') as string) || '127.0.0.1',
      corsOrigin: (store.get('restApi-corsOrigin', '*') as string) || '*'
    }
  }

  private sendResponse(res: any, status: number, data: any) {
    const body = JSON.stringify(data)
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': this.getConfig().corsOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    })
    res.end(body)
  }

  private async handleRequest(req: any, res: any) {
    const url = new URL(req.url || '/', `http://${req.headers.host}`)
    const method = req.method || 'GET'
    const pathname = url.pathname

    if (method === 'OPTIONS') {
      this.sendResponse(res, 200, {})
      return
    }

    log.log(`[RestApi] ${method} ${pathname}`)

    try {
      if (pathname === '/api/health') {
        this.sendResponse(res, 200, { status: 'ok', timestamp: Date.now() })
      } else if (pathname === '/api/leads' && method === 'GET') {
        const rows = await db.select().from(leads).limit(100)
        this.sendResponse(res, 200, { data: rows, total: rows.length })
      } else if (pathname === '/api/leads' && method === 'POST') {
        const body = await this.readBody(req)
        const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        await db.insert(leads).values({
          id,
          businessName: body.businessName || 'Unknown',
          email: body.email || null,
          phone: body.phone || null,
          website: body.website || null,
          category: body.category || null,
          leadSource: body.leadSource || 'api',
          status: body.status || 'new',
          priority: body.priority || 'B',
          dedupeKey: body.email || body.website || `${body.businessName}-${Date.now()}`,
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
        this.sendResponse(res, 201, { success: true, id })
      } else if (pathname.startsWith('/api/leads/') && method === 'GET') {
        const id = pathname.split('/')[3]
        const row = db.select().from(leads).where(eq(leads.id, id)).get()
        if (!row) {
          this.sendResponse(res, 404, { error: 'Lead not found' })
          return
        }
        this.sendResponse(res, 200, { data: row })
      } else if (pathname.startsWith('/api/leads/') && method === 'PUT') {
        const id = pathname.split('/')[3]
        const body = await this.readBody(req)
        await db.update(leads).set(body).where(eq(leads.id, id))
        this.sendResponse(res, 200, { success: true })
      } else if (pathname.startsWith('/api/leads/') && method === 'DELETE') {
        const id = pathname.split('/')[3]
        await db.delete(leads).where(eq(leads.id, id))
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/email-accounts' && method === 'GET') {
        const rows = await db.select().from(emailAccounts)
        this.sendResponse(res, 200, { data: rows })
      } else if (pathname === '/api/messages' && method === 'GET') {
        const rows = await db.select().from(messages).orderBy(messages.at).limit(50)
        this.sendResponse(res, 200, { data: rows, total: rows.length })
      } else if (pathname === '/api/threads' && method === 'GET') {
        const rows = await db.select().from(threads).limit(50)
        this.sendResponse(res, 200, { data: rows, total: rows.length })
      } else if (pathname === '/api/settings' && method === 'GET') {
        const settings = {
          restApiEnabled: store.get('restApi-enabled', false),
          restApiPort: store.get('restApi-port', 3000),
          restApiHost: store.get('restApi-host', '127.0.0.1'),
          restApiCorsOrigin: store.get('restApi-corsOrigin', '*')
        }
        this.sendResponse(res, 200, { data: settings })
      } else if (pathname === '/api/settings' && method === 'PUT') {
        const body = await this.readBody(req)
        if (body.restApiEnabled !== undefined) store.set('restApi-enabled', body.restApiEnabled)
        if (body.restApiPort !== undefined) store.set('restApi-port', body.restApiPort)
        if (body.restApiHost !== undefined) store.set('restApi-host', body.restApiHost)
        if (body.restApiCorsOrigin !== undefined) store.set('restApi-corsOrigin', body.restApiCorsOrigin)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/exec' && method === 'POST') {
        const body = await this.readBody(req)
        const { command, args } = body
        if (!command) {
          this.sendResponse(res, 400, { error: 'command is required' })
          return
        }
        const { exec } = require('child_process')
        exec(`${command} ${(args || []).join(' ')}`, (error: any, stdout: string, stderr: string) => {
          if (error) {
            this.sendResponse(res, 500, { error: error.message, stderr })
            return
          }
          this.sendResponse(res, 200, { stdout, stderr })
        })
      } else if (pathname === '/api/workspace/save' && method === 'POST') {
        const body = await this.readBody(req)
        const id = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        await db.insert(workspaces).values({
          id,
          name: body.name || 'Workspace',
          layoutJson: JSON.stringify(body.layout || {}),
          tabsJson: JSON.stringify(body.tabs || [])
        })
        this.sendResponse(res, 201, { success: true, id })
      } else if (pathname.startsWith('/api/tracking/open/') && method === 'GET') {
        const messageId = pathname.split('/')[4]
        const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress
        const userAgent = req.headers['user-agent']
        const { recordOpenEvent } = await import('./email-tracking')
        await recordOpenEvent(messageId, ipAddress as string, userAgent)
        const pixel = Buffer.from('GIF89a01\x00\x01\x00\x80\x00\x00\x00\x00\x00\x00\x00\x00!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;')
        res.writeHead(200, { 'Content-Type': 'image/gif', 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' })
        res.end(pixel)
      } else if (pathname.startsWith('/api/tracking/click/') && method === 'GET') {
        const messageId = pathname.split('/')[4]
        const targetUrl = url.searchParams.get('url') || '/'
        const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress
        const userAgent = req.headers['user-agent']
        const { recordClickEvent } = await import('./email-tracking')
        await recordClickEvent(messageId, targetUrl, ipAddress as string, userAgent)
        res.writeHead(302, { Location: targetUrl, 'Cache-Control': 'no-cache, no-store, must-revalidate' })
        res.end()
      } else if (pathname === '/api/tracking/stats' && method === 'GET') {
        const messageId = url.searchParams.get('messageId')
        const { getTrackingStats } = await import('./email-tracking')
        const stats = await getTrackingStats(messageId || '')
        this.sendResponse(res, 200, stats)
      } else if (pathname.startsWith('/api/tracking/lead/') && method === 'GET') {
        const leadId = pathname.split('/')[4]
        const { getLeadTrackingHistory } = await import('./email-tracking')
        const history = await getLeadTrackingHistory(leadId)
        this.sendResponse(res, 200, history)
      } else if (pathname === '/api/tracking/campaign' && method === 'GET') {
        const accountId = url.searchParams.get('accountId')
        const { getCampaignTrackingStats } = await import('./email-tracking')
        const stats = await getCampaignTrackingStats(accountId || undefined)
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/tracking/heatmap' && method === 'GET') {
        const days = parseInt(url.searchParams.get('days') || '30')
        const { getTrackingHeatmap } = await import('./email-tracking')
        const heatmap = await getTrackingHeatmap(days)
        this.sendResponse(res, 200, heatmap)
      } else if (pathname === '/api/tracking/top-links' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '20')
        const { getTopClickedLinks } = await import('./email-tracking')
        const links = await getTopClickedLinks(limit)
        this.sendResponse(res, 200, { links })
      } else if (pathname === '/api/booking/pages' && method === 'GET') {
        const { listBookingPages } = await import('./booking')
        const pages = await listBookingPages()
        this.sendResponse(res, 200, { pages })
      } else if (pathname.startsWith('/api/booking/pages/') && method === 'GET') {
        const pageId = pathname.split('/')[4]
        const { loadBookingPage } = await import('./booking')
        const page = await loadBookingPage(pageId)
        if (!page) {
          this.sendResponse(res, 404, { error: 'Booking page not found' })
          return
        }
        this.sendResponse(res, 200, { page })
      } else if (pathname === '/api/booking/pages' && method === 'POST') {
        const body = await this.readBody(req)
        const { createBookingPage, saveBookingPage } = await import('./booking')
        const page = createBookingPage(body)
        await saveBookingPage(page)
        this.sendResponse(res, 201, { success: true, page })
      } else if (pathname.startsWith('/api/booking/pages/') && method === 'DELETE') {
        const pageId = pathname.split('/')[4]
        const { deleteBookingPage } = await import('./booking')
        const success = await deleteBookingPage(pageId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/booking/') && pathname.endsWith('/slots') && method === 'GET') {
        const pageId = pathname.split('/')[4]
        const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0]
        const { loadBookingPage, getAvailableSlots, getBookingsForDate } = await import('./booking')
        const page = await loadBookingPage(pageId)
        if (!page) {
          this.sendResponse(res, 404, { error: 'Page not found' })
          return
        }
        const existingBookings = await getBookingsForDate(pageId, date)
        const slots = getAvailableSlots(page, date, existingBookings)
        this.sendResponse(res, 200, { slots, page })
      } else if (pathname === '/api/booking/book' && method === 'POST') {
        const body = await this.readBody(req)
        const { createBooking, sendBookingConfirmationEmail, loadBookingPage } = await import('./booking')
        const booking = await createBooking(body.pageId, body.attendeeName, body.attendeeEmail, body.startTime, body.timezone, body.notes, body.leadId)
        if (booking) {
          const page = await loadBookingPage(body.pageId)
          if (page) sendBookingConfirmationEmail(booking, page).catch(console.error)
        }
        if (!booking) {
          this.sendResponse(res, 400, { success: false, error: 'Slot no longer available' })
          return
        }
        this.sendResponse(res, 201, { success: true, booking })
      } else if (pathname.startsWith('/api/booking/') && method === 'GET' && pathname.split('/').length === 4) {
        const bookingId = pathname.split('/')[3]
        const { getBooking } = await import('./booking')
        const booking = await getBooking(bookingId)
        if (!booking) {
          this.sendResponse(res, 404, { error: 'Booking not found' })
          return
        }
        this.sendResponse(res, 200, { booking })
      } else if (pathname.startsWith('/api/booking/') && method === 'DELETE') {
        const bookingId = pathname.split('/')[3]
        const { cancelBooking } = await import('./booking')
        const success = await cancelBooking(bookingId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/booking/stats' && method === 'GET') {
        const pageId = url.searchParams.get('pageId')
        const { getBookingStats } = await import('./booking')
        const stats = await getBookingStats(pageId || undefined)
        this.sendResponse(res, 200, stats)
      } else if (pathname.startsWith('/api/booking/page/') && method === 'GET' && pathname.endsWith('/html')) {
        const pageId = pathname.split('/')[4]
        const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0]
        const { loadBookingPage, getAvailableSlots, getBookingsForDate, generateBookingPageHtml } = await import('./booking')
        const page = await loadBookingPage(pageId)
        if (!page) {
          this.sendResponse(res, 404, { error: 'Page not found' })
          return
        }
        const existingBookings = await getBookingsForDate(pageId, date)
        const slots = getAvailableSlots(page, date, existingBookings)
        const html = generateBookingPageHtml(page, slots)
        res.writeHead(200, { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' })
        res.end(html)
      } else if (pathname === '/api/inbox/check' && method === 'POST') {
        const body = await this.readBody(req)
        const { checkInboxPlacement } = await import('./inbox-placement')
        const result = await checkInboxPlacement(body)
        this.sendResponse(res, 200, result)
      } else if (pathname === '/api/inbox/bulk-check' && method === 'POST') {
        const body = await this.readBody(req)
        const { bulkCheckInboxPlacement } = await import('./inbox-placement')
        const results = await bulkCheckInboxPlacement(body.emails || [])
        const avgScore = results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.overallScore, 0) / results.length) : 0
        this.sendResponse(res, 200, { results, summary: { total: results.length, avgScore, grade: avgScore >= 80 ? 'A' : avgScore >= 60 ? 'B' : avgScore >= 40 ? 'C' : 'D' } })
      } else if (pathname === '/api/inbox/blacklists' && method === 'GET') {
        const domain = url.searchParams.get('domain') || ''
        const ip = url.searchParams.get('ip') || undefined
        const { checkBlacklists } = await import('./inbox-placement')
        const results = await checkBlacklists(domain, ip)
        const listed = results.filter(r => r.listed)
        this.sendResponse(res, 200, { results, listed: listed.length > 0, listedCount: listed.length })
      } else if (pathname === '/api/inbox/history' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '50')
        const { getInboxPlacementHistory } = await import('./inbox-placement')
        const history = await getInboxPlacementHistory(limit)
        this.sendResponse(res, 200, { history })
      } else if (pathname === '/api/inbox/average-score' && method === 'GET') {
        const { getAverageInboxScore } = await import('./inbox-placement')
        const score = await getAverageInboxScore()
        this.sendResponse(res, 200, { score })
      } else if (pathname === '/api/assignment/owners' && method === 'GET') {
        const { getOwners } = await import('./lead-assignment')
        const owners = getOwners()
        this.sendResponse(res, 200, { owners })
      } else if (pathname === '/api/assignment/owners' && method === 'POST') {
        const body = await this.readBody(req)
        const { createOwner, saveOwner } = await import('./lead-assignment')
        const owner = createOwner(body)
        await saveOwner(owner)
        this.sendResponse(res, 201, { success: true, owner })
      } else if (pathname.startsWith('/api/assignment/owners/') && method === 'DELETE') {
        const ownerId = pathname.split('/')[4]
        const { deleteOwner } = await import('./lead-assignment')
        const success = await deleteOwner(ownerId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/assignment/rules' && method === 'GET') {
        const { getRules } = await import('./lead-assignment')
        const rules = getRules()
        this.sendResponse(res, 200, { rules })
      } else if (pathname === '/api/assignment/rules' && method === 'POST') {
        const body = await this.readBody(req)
        const { createRule, saveRule } = await import('./lead-assignment')
        const rule = createRule(body)
        await saveRule(rule)
        this.sendResponse(res, 201, { success: true, rule })
      } else if (pathname.startsWith('/api/assignment/rules/') && method === 'DELETE') {
        const ruleId = pathname.split('/')[4]
        const { deleteRule } = await import('./lead-assignment')
        const success = await deleteRule(ruleId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/assignment/assign' && method === 'POST') {
        const body = await this.readBody(req)
        const { assignLead } = await import('./lead-assignment')
        const result = await assignLead(body.leadId, body.strategy)
        this.sendResponse(res, 200, result)
      } else if (pathname === '/api/assignment/auto-assign' && method === 'POST') {
        const body = await this.readBody(req)
        const { autoAssignUnassignedLeads } = await import('./lead-assignment')
        const results = await autoAssignUnassignedLeads(body.strategy)
        const assignedCount = results.filter(r => r.success).length
        this.sendResponse(res, 200, { success: true, results, assignedCount })
      } else if (pathname === '/api/assignment/stats' && method === 'GET') {
        const { getAssignmentStats } = await import('./lead-assignment')
        const stats = await getAssignmentStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/messaging/sms/send' && method === 'POST') {
        const body = await this.readBody(req)
        const { sendSms } = await import('./messaging')
        const message = await sendSms(body.to, body.body, { from: body.from, templateId: body.templateId, leadId: body.leadId })
        this.sendResponse(res, message.status === 'failed' ? 400 : 200, message)
      } else if (pathname === '/api/messaging/whatsapp/send' && method === 'POST') {
        const body = await this.readBody(req)
        const { sendWhatsApp } = await import('./messaging')
        const message = await sendWhatsApp(body.to, body.body, { from: body.from, templateId: body.templateId, leadId: body.leadId })
        this.sendResponse(res, message.status === 'failed' ? 400 : 200, message)
      } else if (pathname === '/api/messaging/templates' && method === 'GET') {
        const channel = url.searchParams.get('channel') as MessageChannel | null
        const { getTemplatesByChannel, getTemplates } = await import('./messaging')
        const templates = channel ? getTemplatesByChannel(channel) : getTemplates()
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/messaging/templates' && method === 'POST') {
        const body = await this.readBody(req)
        const { createTemplate, saveTemplate } = await import('./messaging')
        const template = createTemplate(body)
        await saveTemplate(template)
        this.sendResponse(res, 201, { success: true, template })
      } else if (pathname.startsWith('/api/messaging/templates/') && method === 'DELETE') {
        const templateId = pathname.split('/')[4]
        const { deleteTemplate } = await import('./messaging')
        const success = await deleteTemplate(templateId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/messaging/opt-in' && method === 'POST') {
        const body = await this.readBody(req)
        const { optIn } = await import('./messaging')
        const status = await optIn(body.phone, body.channel, body.source, body.ipAddress)
        this.sendResponse(res, 200, { success: true, status })
      } else if (pathname === '/api/messaging/opt-out' && method === 'POST') {
        const body = await this.readBody(req)
        const { optOut } = await import('./messaging')
        const status = await optOut(body.phone, body.channel, body.reason)
        this.sendResponse(res, 200, { success: true, status })
      } else if (pathname === '/api/messaging/opted-out' && method === 'GET') {
        const channel = url.searchParams.get('channel') as MessageChannel | null
        const { getOptedOutPhones } = await import('./messaging')
        const phones = await getOptedOutPhones(channel || undefined)
        this.sendResponse(res, 200, { phones })
      } else if (pathname === '/api/messaging/stats' && method === 'GET') {
        const { getMessagingStats } = await import('./messaging')
        const stats = await getMessagingStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/social/linkedin' && method === 'POST') {
        const body = await this.readBody(req)
        const { scrapeLinkedInCompany } = await import('./social-scraper')
        const data = await scrapeLinkedInCompany(body.linkedinUrl)
        this.sendResponse(res, data ? 200 : 404, { success: !!data, data })
      } else if (pathname === '/api/social/twitter' && method === 'POST') {
        const body = await this.readBody(req)
        const { scrapeTwitterProfile } = await import('./social-scraper')
        const data = await scrapeTwitterProfile(body.username)
        this.sendResponse(res, data ? 200 : 404, { success: !!data, data })
      } else if (pathname === '/api/social/crunchbase' && method === 'POST') {
        const body = await this.readBody(req)
        const { scrapeCrunchbase } = await import('./social-scraper')
        const data = await scrapeCrunchbase(body.crunchbaseUrl)
        this.sendResponse(res, data ? 200 : 404, { success: !!data, data })
      } else if (pathname === '/api/social/enrich' && method === 'POST') {
        const body = await this.readBody(req)
        const { enrichLeadFromSocial } = await import('./social-scraper')
        const result = await enrichLeadFromSocial(body.leadId, body)
        this.sendResponse(res, result ? 200 : 404, { success: !!result, result })
      } else if (pathname === '/api/social/stats' && method === 'GET') {
        const { getSocialEnrichmentStats } = await import('./social-scraper')
        const stats = await getSocialEnrichmentStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/personalization/merge-tags' && method === 'GET') {
        const { getMergeTags, getMergeTagCategories } = await import('./personalization')
        this.sendResponse(res, 200, { tags: getMergeTags(), categories: getMergeTagCategories() })
      } else if (pathname === '/api/personalization/validate' && method === 'POST') {
        const body = await this.readBody(req)
        const { validateTemplate } = await import('./personalization')
        const result = validateTemplate(body.template || '')
        this.sendResponse(res, 200, result)
      } else if (pathname === '/api/personalization/personalize' && method === 'POST') {
        const body = await this.readBody(req)
        const { personalizeEmail } = await import('./personalization')
        const result = personalizeEmail(body.subject || '', body.body || '', body.leadData || {}, body.senderData || {}, body.customFields || {})
        this.sendResponse(res, 200, result)
      } else if (pathname === '/api/personalization/preview' && method === 'POST') {
        const body = await this.readBody(req)
        const { generatePersonalizationPreview } = await import('./personalization')
        const preview = generatePersonalizationPreview(body.template || '', body.sampleData || {})
        this.sendResponse(res, 200, { preview })
      } else if (pathname === '/api/personalization/custom-fields' && method === 'GET') {
        const { getCustomFields } = await import('./personalization')
        const fields = getCustomFields()
        this.sendResponse(res, 200, { fields })
      } else if (pathname === '/api/personalization/custom-fields' && method === 'POST') {
        const body = await this.readBody(req)
        const { saveCustomField } = await import('./personalization')
        saveCustomField(body)
        this.sendResponse(res, 201, { success: true })
      } else if (pathname.startsWith('/api/personalization/custom-fields/') && method === 'DELETE') {
        const key = pathname.split('/')[4]
        const { deleteCustomField } = await import('./personalization')
        deleteCustomField(key)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/compliance/consent' && method === 'POST') {
        const body = await this.readBody(req)
        const { recordConsent } = await import('./compliance')
        const record = recordConsent(body)
        this.sendResponse(res, 201, { success: true, record })
      } else if (pathname === '/api/compliance/consent/check' && method === 'GET') {
        const email = url.searchParams.get('email') || ''
        const phone = url.searchParams.get('phone') || undefined
        const consentTypes = (url.searchParams.get('types') || 'email_marketing').split(',')
        const { checkConsent } = await import('./compliance')
        const records = await checkConsent(email, phone || undefined, consentTypes as any)
        const hasConsent = records.some(r => r.status === 'granted' && (!r.expiresAt || r.expiresAt > Date.now()))
        this.sendResponse(res, 200, { hasConsent, records })
      } else if (pathname === '/api/compliance/consent/withdraw' && method === 'POST') {
        const body = await this.readBody(req)
        const { withdrawConsent } = await import('./compliance')
        const record = await withdrawConsent(body.leadId, body.consentType)
        this.sendResponse(res, record ? 200 : 404, { success: !!record, record })
      } else if (pathname === '/api/compliance/dsr' && method === 'POST') {
        const body = await this.readBody(req)
        const { createDataSubjectRequest } = await import('./compliance')
        const request = await createDataSubjectRequest(body)
        this.sendResponse(res, 201, { success: true, request })
      } else if (pathname.startsWith('/api/compliance/dsr/') && method === 'POST' && pathname.endsWith('/process')) {
        const requestId = pathname.split('/')[4]
        const { processDataSubjectRequest } = await import('./compliance')
        const request = await processDataSubjectRequest(requestId)
        this.sendResponse(res, request ? 200 : 404, { success: !!request, request })
      } else if (pathname === '/api/compliance/dsr' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getDataSubjectRequests } = await import('./compliance')
        const requests = await getDataSubjectRequests(leadId)
        this.sendResponse(res, 200, { requests })
      } else if (pathname === '/api/compliance/check' && method === 'GET') {
        const framework = (url.searchParams.get('framework') || 'GDPR') as any
        const { runComplianceCheck } = await import('./compliance')
        const report = await runComplianceCheck(framework)
        this.sendResponse(res, 200, report)
      } else if (pathname === '/api/compliance/consent-text' && method === 'GET') {
        const consentType = (url.searchParams.get('type') || 'email_marketing') as any
        const framework = (url.searchParams.get('framework') || 'GDPR') as any
        const { generateConsentText } = await import('./compliance')
        const text = generateConsentText(consentType, framework)
        this.sendResponse(res, 200, { text })
      } else if (pathname === '/api/compliance/consent-records' && method === 'GET') {
        const { getConsentRecords } = await import('./compliance')
        const records = await getConsentRecords()
        this.sendResponse(res, 200, { records })
      } else if (pathname === '/api/webhooks' && method === 'GET') {
        const { getWebhookEndpoints } = await import('./webhooks')
        const endpoints = getWebhookEndpoints()
        this.sendResponse(res, 200, { endpoints })
      } else if (pathname === '/api/webhooks' && method === 'POST') {
        const body = await this.readBody(req)
        const { createWebhookEndpoint, saveWebhookEndpoint } = await import('./webhooks')
        const endpoint = createWebhookEndpoint(body)
        await saveWebhookEndpoint(endpoint)
        this.sendResponse(res, 201, { success: true, endpoint })
      } else if (pathname.startsWith('/api/webhooks/') && method === 'DELETE') {
        const endpointId = pathname.split('/')[3]
        const { deleteWebhookEndpoint } = await import('./webhooks')
        const success = await deleteWebhookEndpoint(endpointId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/webhooks/') && pathname.endsWith('/test') && method === 'POST') {
        const endpointId = pathname.split('/')[3]
        const { testWebhook } = await import('./webhooks')
        const log = await testWebhook(endpointId)
        this.sendResponse(res, log.success ? 200 : 400, { success: log.success, log })
      } else if (pathname === '/api/webhooks/logs' && method === 'GET') {
        const endpointId = url.searchParams.get('endpointId') || undefined
        const limit = parseInt(url.searchParams.get('limit') || '100')
        const { getWebhookLogs } = await import('./webhooks')
        const logs = await getWebhookLogs(endpointId, limit)
        this.sendResponse(res, 200, { logs })
      } else if (pathname === '/api/webhooks/stats' && method === 'GET') {
        const { getWebhookStats } = await import('./webhooks')
        const stats = await getWebhookStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/webhooks/zapier-templates' && method === 'GET') {
        const { getZapierTemplates } = await import('./webhooks')
        const templates = getZapierTemplates()
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/webhooks/zapier' && method === 'POST') {
        const body = await this.readBody(req)
        const { createZapierWebhook } = await import('./webhooks')
        const endpoint = await createZapierWebhook(body.zapierHookId, body.events)
        this.sendResponse(res, 201, { success: true, endpoint })
      } else if (pathname === '/api/webhooks/events' && method === 'GET') {
        const { getWebhookEventCategories } = await import('./webhooks')
        const categories = getWebhookEventCategories()
        this.sendResponse(res, 200, { categories })
      } else if (pathname === '/api/predictive/score' && method === 'GET') {
        const leadId = url.searchParams.get('leadId')
        if (!leadId) {
          this.sendResponse(res, 400, { error: 'leadId is required' })
          return
        }
        const { calculatePredictiveScore } = await import('./predictive-scoring')
        const score = calculatePredictiveScore(leadId)
        this.sendResponse(res, score ? 200 : 404, { success: !!score, score })
      } else if (pathname === '/api/predictive/batch-score' && method === 'POST') {
        const body = await this.readBody(req)
        const { batchCalculatePredictiveScores } = await import('./predictive-scoring')
        const scores = await batchCalculatePredictiveScores(body.leadIds || [])
        this.sendResponse(res, 200, { success: true, scores })
      } else if (pathname === '/api/predictive/hot-leads' && method === 'GET') {
        const threshold = parseInt(url.searchParams.get('threshold') || '70')
        const { getHotLeads } = await import('./predictive-scoring')
        const leads = await getHotLeads(threshold)
        this.sendResponse(res, 200, { leads })
      } else if (pathname === '/api/predictive/nurture-leads' && method === 'GET') {
        const { getLeadsToNurture } = await import('./predictive-scoring')
        const leads = await getLeadsToNurture()
        this.sendResponse(res, 200, { leads })
      } else if (pathname === '/api/predictive/patterns' && method === 'GET') {
        const { getConversionPatterns } = await import('./predictive-scoring')
        const patterns = getConversionPatterns()
        this.sendResponse(res, 200, { patterns })
      } else if (pathname === '/api/predictive/accuracy' && method === 'GET') {
        const { getPredictionAccuracy } = await import('./predictive-scoring')
        const accuracy = await getPredictionAccuracy()
        this.sendResponse(res, 200, { accuracy })
      } else if (pathname === '/api/predictive/record-accuracy' && method === 'POST') {
        const body = await this.readBody(req)
        const { recordPredictionAccuracy } = await import('./predictive-scoring')
        await recordPredictionAccuracy(body.leadId, body.predictedScore, body.actualStatus)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/predictive/trend' && method === 'GET') {
        const days = parseInt(url.searchParams.get('days') || '30')
        const { getLeadScoringTrend } = await import('./predictive-scoring')
        const trend = await getLeadScoringTrend(days)
        this.sendResponse(res, 200, { trend })
      } else if (pathname === '/api/predictive/top-sources' && method === 'GET') {
        const { getTopConversionSources } = await import('./predictive-scoring')
        const sources = await getTopConversionSources()
        this.sendResponse(res, 200, { sources })
      } else if (pathname === '/api/predictive/worst-sources' && method === 'GET') {
        const { getWorstConversionSources } = await import('./predictive-scoring')
        const sources = await getWorstConversionSources()
        this.sendResponse(res, 200, { sources })
      } else if (pathname === '/api/followup/suggestions' && method === 'GET') {
        const leadId = url.searchParams.get('leadId')
        if (!leadId) {
          this.sendResponse(res, 400, { error: 'leadId is required' })
          return
        }
        const { getFollowUpSuggestionsForLead } = await import('./follow-up-suggestions')
        const suggestions = await getFollowUpSuggestionsForLead(leadId)
        this.sendResponse(res, 200, { suggestions })
      } else if (pathname === '/api/followup/top-actions' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '20')
        const { getTopSuggestedActions } = await import('./follow-up-suggestions')
        const actions = await getTopSuggestedActions(limit)
        this.sendResponse(res, 200, { actions })
      } else if (pathname.startsWith('/api/followup/suggestions/') && method === 'POST' && pathname.endsWith('/complete')) {
        const suggestionId = pathname.split('/')[3]
        const { markSuggestionCompleted } = await import('./follow-up-suggestions')
        const success = await markSuggestionCompleted(suggestionId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/followup/stats' && method === 'GET') {
        const { getFollowUpStats } = await import('./follow-up-suggestions')
        const stats = await getFollowUpStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/followup/rules' && method === 'GET') {
        const { getFollowUpRules } = await import('./follow-up-suggestions')
        const rules = getFollowUpRules()
        this.sendResponse(res, 200, { rules })
      } else if (pathname === '/api/abtests' && method === 'GET') {
        const { getABTests } = await import('./ab-testing')
        const tests = getABTests()
        this.sendResponse(res, 200, { tests })
      } else if (pathname === '/api/abtests' && method === 'POST') {
        const body = await this.readBody(req)
        const { createABTest, saveABTest } = await import('./ab-testing')
        const test = createABTest(body)
        await saveABTest(test)
        this.sendResponse(res, 201, { success: true, test })
      } else if (pathname.startsWith('/api/abtests/') && method === 'DELETE') {
        const testId = pathname.split('/')[3]
        const { deleteABTest } = await import('./ab-testing')
        const success = await deleteABTest(testId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/start') && method === 'POST') {
        const testId = pathname.split('/')[3]
        const { startABTest } = await import('./ab-testing')
        const success = await startABTest(testId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/pause') && method === 'POST') {
        const testId = pathname.split('/')[3]
        const { pauseABTest } = await import('./ab-testing')
        const success = await pauseABTest(testId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/complete') && method === 'POST') {
        const testId = pathname.split('/')[3]
        const { completeABTest } = await import('./ab-testing')
        const success = await completeABTest(testId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/results') && method === 'GET') {
        const testId = pathname.split('/')[3]
        const { getABTestResults } = await import('./ab-testing')
        const results = getABTestResults(testId)
        this.sendResponse(res, 200, { results })
      } else if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/event') && method === 'POST') {
        const testId = pathname.split('/')[3]
        const body = await this.readBody(req)
        const { recordABTestEvent } = await import('./ab-testing')
        recordABTestEvent(testId, body.variantId, body.event)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/next-variant') && method === 'GET') {
        const testId = pathname.split('/')[3]
        const { getABTest, getNextVariant } = await import('./ab-testing')
        const test = getABTest(testId)
        const variant = test ? getNextVariant(test) : undefined
        this.sendResponse(res, !!variant ? 200 : 404, { variant })
      } else if (pathname === '/api/abtests/stats' && method === 'GET') {
        const { getABTestStats } = await import('./ab-testing')
        const stats = await getABTestStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/abtests/history' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '50')
        const { getABTestHistory } = await import('./ab-testing')
        const history = await getABTestHistory(limit)
        this.sendResponse(res, 200, { history })
      } else if (pathname === '/api/nurture/workflows' && method === 'GET') {
        const { getNurtureWorkflows } = await import('./nurture-workflows')
        const workflows = getNurtureWorkflows()
        this.sendResponse(res, 200, { workflows })
      } else if (pathname === '/api/nurture/workflows' && method === 'POST') {
        const body = await this.readBody(req)
        const { createNurtureWorkflow, saveNurtureWorkflow } = await import('./nurture-workflows')
        const workflow = createNurtureWorkflow(body)
        await saveNurtureWorkflow(workflow)
        this.sendResponse(res, 201, { success: true, workflow })
      } else if (pathname.startsWith('/api/nurture/workflows/') && method === 'DELETE') {
        const workflowId = pathname.split('/')[4]
        const { deleteNurtureWorkflow } = await import('./nurture-workflows')
        const success = await deleteNurtureWorkflow(workflowId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/nurture/workflows/') && pathname.endsWith('/start') && method === 'POST') {
        const workflowId = pathname.split('/')[4]
        const { updateNurtureWorkflowStatus } = await import('./nurture-workflows')
        const success = await updateNurtureWorkflowStatus(workflowId, 'active')
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/nurture/workflows/') && pathname.endsWith('/pause') && method === 'POST') {
        const workflowId = pathname.split('/')[4]
        const { updateNurtureWorkflowStatus } = await import('./nurture-workflows')
        const success = await updateNurtureWorkflowStatus(workflowId, 'paused')
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/nurture/enroll' && method === 'POST') {
        const body = await this.readBody(req)
        const { enrollLeadInWorkflow } = await import('./nurture-workflows')
        const enrollment = await enrollLeadInWorkflow(body.leadId, body.workflowId)
        this.sendResponse(res, enrollment ? 201 : 400, { success: !!enrollment, enrollment })
      } else if (pathname === '/api/nurture/check-triggers' && method === 'POST') {
        const body = await this.readBody(req)
        const { checkNurtureTriggers } = await import('./nurture-workflows')
        await checkNurtureTriggers(body.leadId, body.triggerType, body.data)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/nurture/process-queue' && method === 'POST') {
        const { processNurtureQueue } = await import('./nurture-workflows')
        await processNurtureQueue()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/nurture/enrollments' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const workflowId = url.searchParams.get('workflowId') || undefined
        const { getEnrollmentsForLead, getEnrollmentsForWorkflow } = await import('./nurture-workflows')
        let enrollments: any[] = []
        if (leadId) enrollments = getEnrollmentsForLead(leadId)
        else if (workflowId) enrollments = getEnrollmentsForWorkflow(workflowId)
        this.sendResponse(res, 200, { enrollments })
      } else if (pathname === '/api/nurture/stats' && method === 'GET') {
        const { getNurtureStats } = await import('./nurture-workflows')
        const stats = await getNurtureStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/nurture/defaults' && method === 'GET') {
        const { getDefaultWorkflows } = await import('./nurture-workflows')
        const workflows = await getDefaultWorkflows()
        this.sendResponse(res, 200, { workflows })
      } else if (pathname === '/api/revenue/forecast' && method === 'GET') {
        const period = (url.searchParams.get('period') || 'month') as any
        const { calculateRevenueForecast } = await import('./revenue-forecasting')
        const forecast = calculateRevenueForecast({ period })
        this.sendResponse(res, 200, forecast)
      } else if (pathname === '/api/revenue/historical' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '12')
        const { getHistoricalForecasts } = await import('./revenue-forecasting')
        const forecasts = await getHistoricalForecasts(limit)
        this.sendResponse(res, 200, { forecasts })
      } else if (pathname === '/api/revenue/save' && method === 'POST') {
        const forecast = await this.readBody(req)
        const { saveForecast } = await import('./revenue-forecasting')
        await saveForecast(forecast)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/revenue/record-actual' && method === 'POST') {
        const body = await this.readBody(req)
        const { recordActualRevenue } = await import('./revenue-forecasting')
        await recordActualRevenue(body.leadId, body.amount)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/revenue/targets' && method === 'GET') {
        const { getRevenueTargets } = await import('./revenue-forecasting')
        const targets = await getRevenueTargets()
        this.sendResponse(res, 200, targets)
      } else if (pathname === '/api/revenue/targets' && method === 'POST') {
        const body = await this.readBody(req)
        const { setRevenueTargets } = await import('./revenue-forecasting')
        setRevenueTargets(body)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/revenue/win-rates' && method === 'GET') {
        const { getWinRateBySource, getAverageDealValue } = await import('./revenue-forecasting')
        const { select } = await import('drizzle-orm')
        const allLeads = await select().from(await import('../db/schema').then(m => m.leads)).all()
        const sources = [...new Set(allLeads.map(l => l.leadSource).filter(Boolean))]
        const winRates = sources.map(source => ({ source, winRate: Math.round(getWinRateBySource(source, allLeads) * 100) }))
        this.sendResponse(res, 200, { winRates, avgDealValue: getAverageDealValue(allLeads) })
      } else if (pathname === '/api/revenue/velocity' && method === 'GET') {
        const { getPipelineVelocity } = await import('./revenue-forecasting')
        const { select } = await import('drizzle-orm')
        const allLeads = await select().from(await import('../db/schema').then(m => m.leads)).all()
        const velocity = getPipelineVelocity(allLeads)
        this.sendResponse(res, 200, velocity)
      } else if (pathname === '/api/revenue/by-month' && method === 'GET') {
        const months = parseInt(url.searchParams.get('months') || '6')
        const { getRevenueByMonth } = await import('./revenue-forecasting')
        const { select } = await import('drizzle-orm')
        const allLeads = await select().from(await import('../db/schema').then(m => m.leads)).all()
        const byMonth = getRevenueByMonth(allLeads, months)
        this.sendResponse(res, 200, { byMonth })
      } else if (pathname === '/api/competitors' && method === 'GET') {
        const { getCompetitors } = await import('./competitor-intelligence')
        const competitors = getCompetitors()
        this.sendResponse(res, 200, { competitors })
      } else if (pathname === '/api/competitors' && method === 'POST') {
        const body = await this.readBody(req)
        const { createCompetitor, saveCompetitor } = await import('./competitor-intelligence')
        const competitor = createCompetitor(body)
        await saveCompetitor(competitor)
        this.sendResponse(res, 201, { success: true, competitor })
      } else if (pathname.startsWith('/api/competitors/') && method === 'DELETE') {
        const competitorId = pathname.split('/')[3]
        const { deleteCompetitor } = await import('./competitor-intelligence')
        const success = await deleteCompetitor(competitorId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/competitors/scan' && method === 'POST') {
        const { scanEmailsForCompetitors } = await import('./competitor-intelligence')
        const mentions = await scanEmailsForCompetitors()
        this.sendResponse(res, 200, { success: true, mentions })
      } else if (pathname === '/api/competitors/detect' && method === 'POST') {
        const body = await this.readBody(req)
        const { detectCompetitorMentions } = await import('./competitor-intelligence')
        const matches = detectCompetitorMentions(body.content, body.competitorId)
        this.sendResponse(res, 200, { matches })
      } else if (pathname === '/api/competitors/mentions' && method === 'GET') {
        const competitorId = url.searchParams.get('competitorId') || undefined
        const leadId = url.searchParams.get('leadId') || undefined
        const { getCompetitorMentions, getMentionsForLead } = await import('./competitor-intelligence')
        let mentions: any[] = []
        if (competitorId) mentions = getCompetitorMentions(competitorId)
        else if (leadId) mentions = getMentionsForLead(leadId)
        this.sendResponse(res, 200, { mentions })
      } else if (pathname.startsWith('/api/competitors/') && pathname.endsWith('/insight') && method === 'GET') {
        const competitorId = pathname.split('/')[3]
        const { getCompetitorInsight } = await import('./competitor-intelligence')
        const insight = getCompetitorInsight(competitorId)
        this.sendResponse(res, !!insight ? 200 : 404, { insight })
      } else if (pathname === '/api/competitors/insights' && method === 'GET') {
        const { getAllCompetitorInsights } = await import('./competitor-intelligence')
        const insights = getAllCompetitorInsights()
        this.sendResponse(res, 200, { insights })
      } else if (pathname === '/api/competitors/stats' && method === 'GET') {
        const { getCompetitorStats } = await import('./competitor-intelligence')
        const stats = await getCompetitorStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/competitors/defaults' && method === 'POST') {
        const { addDefaultCompetitors } = await import('./competitor-intelligence')
        await addDefaultCompetitors()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/meetings' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getMeetingNotes } = await import('./meeting-notes')
        const notes = getMeetingNotes(leadId)
        this.sendResponse(res, 200, { notes })
      } else if (pathname === '/api/meetings' && method === 'POST') {
        const body = await this.readBody(req)
        const { createMeetingNote, saveMeetingNote } = await import('./meeting-notes')
        const note = createMeetingNote(body)
        await saveMeetingNote(note)
        this.sendResponse(res, 201, { success: true, note })
      } else if (pathname.startsWith('/api/meetings/') && method === 'DELETE') {
        const meetingId = pathname.split('/')[3]
        const { deleteMeetingNote } = await import('./meeting-notes')
        const success = await deleteMeetingNote(meetingId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/meetings/') && pathname.endsWith('/summary') && method === 'POST') {
        const meetingId = pathname.split('/')[3]
        const { generateMeetingSummary } = await import('./meeting-notes')
        const summary = generateMeetingSummary(meetingId)
        this.sendResponse(res, !!summary ? 200 : 404, { summary })
      } else if (pathname === '/api/meetings/actions' && method === 'GET') {
        const meetingId = url.searchParams.get('meetingId') || undefined
        const leadId = url.searchParams.get('leadId') || undefined
        const { getActionItems } = await import('./meeting-notes')
        const items = getActionItems(meetingId, leadId)
        this.sendResponse(res, 200, { items })
      } else if (pathname === '/api/meetings/actions' && method === 'POST') {
        const body = await this.readBody(req)
        const { createActionItem, saveActionItem } = await import('./meeting-notes')
        const item = createActionItem(body)
        await saveActionItem(item)
        this.sendResponse(res, 201, { success: true, item })
      } else if (pathname.startsWith('/api/meetings/actions/') && method === 'PATCH') {
        const actionId = pathname.split('/')[4]
        const body = await this.readBody(req)
        const { updateActionItemStatus } = await import('./meeting-notes')
        const success = await updateActionItemStatus(actionId, body.status)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/meetings/actions/') && method === 'DELETE') {
        const actionId = pathname.split('/')[4]
        const { deleteActionItem } = await import('./meeting-notes')
        const success = await deleteActionItem(actionId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/meetings/stats' && method === 'GET') {
        const { getMeetingStats } = await import('./meeting-notes')
        const stats = await getMeetingStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/meetings/upcoming' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '20')
        const { getUpcomingActions } = await import('./meeting-notes')
        const actions = await getUpcomingActions(limit)
        this.sendResponse(res, 200, { actions })
      } else if (pathname === '/api/meetings/overdue' && method === 'GET') {
        const { getOverdueActions } = await import('./meeting-notes')
        const actions = await getOverdueActions()
        this.sendResponse(res, 200, { actions })
      } else if (pathname === '/api/meetings/recent' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '20')
        const { getRecentMeetings } = await import('./meeting-notes')
        const meetings = await getRecentMeetings(limit)
        this.sendResponse(res, 200, { meetings })
      } else if (pathname === '/api/proposals/templates' && method === 'GET') {
        const { getProposalTemplates } = await import('./proposal-builder')
        const templates = getProposalTemplates()
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/proposals/templates' && method === 'POST') {
        const body = await this.readBody(req)
        const { createProposalTemplate, saveProposalTemplate } = await import('./proposal-builder')
        const template = createProposalTemplate(body)
        await saveProposalTemplate(template)
        this.sendResponse(res, 201, { success: true, template })
      } else if (pathname.startsWith('/api/proposals/templates/') && method === 'DELETE') {
        const templateId = pathname.split('/')[4]
        const { deleteProposalTemplate } = await import('./proposal-builder')
        const success = await deleteProposalTemplate(templateId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/proposals' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getProposals } = await import('./proposal-builder')
        const proposals = getProposals(leadId)
        this.sendResponse(res, 200, { proposals })
      } else if (pathname === '/api/proposals' && method === 'POST') {
        const body = await this.readBody(req)
        const { createProposal, saveProposal } = await import('./proposal-builder')
        const proposal = createProposal(body)
        await saveProposal(proposal)
        this.sendResponse(res, 201, { success: true, proposal })
      } else if (pathname.startsWith('/api/proposals/') && method === 'DELETE') {
        const proposalId = pathname.split('/')[3]
        const { deleteProposal } = await import('./proposal-builder')
        const success = await deleteProposal(proposalId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/proposals/') && pathname.endsWith('/status') && method === 'PATCH') {
        const proposalId = pathname.split('/')[3]
        const body = await this.readBody(req)
        const { updateProposalStatus } = await import('./proposal-builder')
        const success = await updateProposalStatus(proposalId, body.status)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/proposals/stats' && method === 'GET') {
        const { getProposalStats } = await import('./proposal-builder')
        const stats = await getProposalStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/proposals/defaults' && method === 'GET') {
        const { getDefaultTemplates } = await import('./proposal-builder')
        const templates = await getDefaultTemplates()
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/proposals/calculate' && method === 'POST') {
        const body = await this.readBody(req)
        const { calculateProposalPricing } = await import('./proposal-builder')
        const total = calculateProposalPricing(body.basePrice, body.rules || [], body.quantity)
        this.sendResponse(res, 200, { total })
      } else if (pathname === '/api/referrals/programs' && method === 'GET') {
        const { getReferralPrograms } = await import('./referral-tracker')
        const programs = getReferralPrograms()
        this.sendResponse(res, 200, { programs })
      } else if (pathname === '/api/referrals/programs' && method === 'POST') {
        const body = await this.readBody(req)
        const { createReferralProgram, saveReferralProgram } = await import('./referral-tracker')
        const program = createReferralProgram(body)
        await saveReferralProgram(program)
        this.sendResponse(res, 201, { success: true, program })
      } else if (pathname.startsWith('/api/referrals/programs/') && method === 'DELETE') {
        const programId = pathname.split('/')[4]
        const { deleteReferralProgram } = await import('./referral-tracker')
        const success = await deleteReferralProgram(programId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/referrals' && method === 'GET') {
        const programId = url.searchParams.get('programId') || undefined
        const referrerId = url.searchParams.get('referrerId') || undefined
        const { getReferrals } = await import('./referral-tracker')
        const referrals = getReferrals(programId, referrerId)
        this.sendResponse(res, 200, { referrals })
      } else if (pathname === '/api/referrals' && method === 'POST') {
        const body = await this.readBody(req)
        const { createReferral, saveReferral } = await import('./referral-tracker')
        const referral = createReferral(body)
        await saveReferral(referral)
        this.sendResponse(res, 201, { success: true, referral })
      } else if (pathname.startsWith('/api/referrals/') && method === 'DELETE') {
        const referralId = pathname.split('/')[3]
        const { deleteReferral } = await import('./referral-tracker')
        const success = await deleteReferral(referralId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/referrals/') && pathname.endsWith('/status') && method === 'PATCH') {
        const referralId = pathname.split('/')[3]
        const body = await this.readBody(req)
        const { updateReferralStatus } = await import('./referral-tracker')
        const success = await updateReferralStatus(referralId, body.status, body.convertedAt)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/referrals/') && pathname.endsWith('/reward') && method === 'POST') {
        const referralId = pathname.split('/')[3]
        const { issueReferralReward } = await import('./referral-tracker')
        const success = await issueReferralReward(referralId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/referrals/stats' && method === 'GET') {
        const { getReferralStats } = await import('./referral-tracker')
        const stats = await getReferralStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/referrals/defaults' && method === 'GET') {
        const { getDefaultPrograms } = await import('./referral-tracker')
        const programs = await getDefaultPrograms()
        this.sendResponse(res, 200, { programs })
      } else if (pathname.startsWith('/api/referrals/lead/') && method === 'GET') {
        const leadId = pathname.split('/')[4]
        const { getReferralsForLead } = await import('./referral-tracker')
        const data = await getReferralsForLead(leadId)
        this.sendResponse(res, 200, data)
      } else if (pathname === '/api/referrals/check-expired' && method === 'POST') {
        const { checkExpiredReferrals } = await import('./referral-tracker')
        const count = await checkExpiredReferrals()
        this.sendResponse(res, 200, { success: true, count })
      } else if (pathname === '/api/segments' && method === 'GET') {
        const { getSegments } = await import('./segmentation-engine')
        const segments = getSegments()
        this.sendResponse(res, 200, { segments })
      } else if (pathname === '/api/segments' && method === 'POST') {
        const body = await this.readBody(req)
        const { createSegment, saveSegment } = await import('./segmentation-engine')
        const segment = createSegment(body)
        await saveSegment(segment)
        this.sendResponse(res, 201, { success: true, segment })
      } else if (pathname.startsWith('/api/segments/') && method === 'DELETE') {
        const segmentId = pathname.split('/')[3]
        const { deleteSegment } = await import('./segmentation-engine')
        const success = await deleteSegment(segmentId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/segments/') && pathname.endsWith('/members') && method === 'GET') {
        const segmentId = pathname.split('/')[3]
        const { getSegmentMembers } = await import('./segmentation-engine')
        const members = await getSegmentMembers(segmentId)
        this.sendResponse(res, 200, { members })
      } else if (pathname === '/api/segments/refresh' && method === 'POST') {
        const { refreshAllSegments } = await import('./segmentation-engine')
        const results = await refreshAllSegments()
        this.sendResponse(res, 200, { results: Object.fromEntries(results) })
      } else if (pathname === '/api/segments/stats' && method === 'GET') {
        const { getSegmentStats } = await import('./segmentation-engine')
        const stats = await getSegmentStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/segments/defaults' && method === 'GET') {
        const { getDefaultSegments } = await import('./segmentation-engine')
        const segments = await getDefaultSegments()
        this.sendResponse(res, 200, { segments })
      } else if (pathname === '/api/segments/evaluate' && method === 'POST') {
        const body = await this.readBody(req)
        const { evaluateRule } = await import('./segmentation-engine')
        const lead = await db.select().from(leads).where(eq(leads.id, body.leadId)).get()
        const result = lead ? evaluateRule(lead, body.rule) : false
        this.sendResponse(res, 200, { result })
      } else if (pathname === '/api/smartlists' && method === 'GET') {
        const { getSmartLists } = await import('./segmentation-engine')
        const lists = getSmartLists()
        this.sendResponse(res, 200, { lists })
      } else if (pathname === '/api/smartlists' && method === 'POST') {
        const body = await this.readBody(req)
        const { createSmartList, saveSmartList } = await import('./segmentation-engine')
        const list = createSmartList(body)
        await saveSmartList(list)
        this.sendResponse(res, 201, { success: true, list })
      } else if (pathname.startsWith('/api/smartlists/') && pathname.endsWith('/members') && method === 'GET') {
        const listId = pathname.split('/')[3]
        const { getSmartListMembers } = await import('./segmentation-engine')
        const members = await getSmartListMembers(listId)
        this.sendResponse(res, 200, { members })
      } else if (pathname === '/api/bulk/preview' && method === 'POST') {
        const body = await this.readBody(req)
        const { previewImport } = await import('./bulk-operations')
        const preview = previewImport(body.content, body.format || 'csv')
        this.sendResponse(res, 200, { success: true, preview })
      } else if (pathname === '/api/bulk/import' && method === 'POST') {
        const body = await this.readBody(req)
        const { runImport } = await import('./bulk-operations')
        const job = await runImport(body.job, body.content)
        this.sendResponse(res, 200, { success: true, job })
      } else if (pathname.startsWith('/api/bulk/import/') && pathname.endsWith('/pause') && method === 'POST') {
        const jobId = pathname.split('/')[4]
        const { pauseImport } = await import('./bulk-operations')
        const success = await pauseImport(jobId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/bulk/import/') && pathname.endsWith('/resume') && method === 'POST') {
        const jobId = pathname.split('/')[4]
        const { resumeImport } = await import('./bulk-operations')
        const success = await resumeImport(jobId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/bulk/import/') && pathname.endsWith('/cancel') && method === 'POST') {
        const jobId = pathname.split('/')[4]
        const { cancelImport } = await import('./bulk-operations')
        const success = await cancelImport(jobId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/bulk/import/') && pathname.endsWith('/rollback') && method === 'POST') {
        const jobId = pathname.split('/')[4]
        const { rollbackImport } = await import('./bulk-operations')
        const success = await rollbackImport(jobId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/bulk/export' && method === 'POST') {
        const body = await this.readBody(req)
        const { runExport } = await import('./bulk-operations')
        const job = await runExport(body.job)
        this.sendResponse(res, 200, { success: true, job })
      } else if (pathname === '/api/bulk/jobs' && method === 'GET') {
        const { getAllJobs } = await import('./bulk-operations')
        const jobs = getAllJobs()
        this.sendResponse(res, 200, { jobs })
      } else if (pathname.startsWith('/api/bulk/jobs/') && method === 'GET') {
        const jobId = pathname.split('/')[3]
        const { getJob } = await import('./bulk-operations')
        const job = getJob(jobId)
        this.sendResponse(res, !!job ? 200 : 404, { job })
      } else if (pathname === '/api/bulk/history' && method === 'GET') {
        const type = url.searchParams.get('type') as 'import' | 'export' | undefined
        const limit = parseInt(url.searchParams.get('limit') || '50')
        const { getImportHistory, getExportHistory } = await import('./bulk-operations')
        const imports = type === 'export' ? [] : getImportHistory(limit)
        const exports = type === 'import' ? [] : getExportHistory(limit)
        this.sendResponse(res, 200, { imports, exports })
      } else if (pathname === '/api/bulk/export-content' && method === 'GET') {
        const jobId = url.searchParams.get('jobId')
        if (!jobId) {
          this.sendResponse(res, 400, { error: 'jobId is required' })
          return
        }
        const { getExportContent } = await import('./bulk-operations')
        const content = getExportContent(jobId)
        this.sendResponse(res, content ? 200 : 404, { content })
      } else if (pathname === '/api/bulk/fields' && method === 'GET') {
        const { getLeadExportFields, getSupportedFormats } = await import('./bulk-operations')
        const fields = getLeadExportFields()
        const formats = getSupportedFormats()
        this.sendResponse(res, 200, { fields, formats })
      } else if (pathname === '/api/bulk/stats' && method === 'GET') {
        const { getBulkStats } = await import('./bulk-operations')
        const stats = getBulkStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/bulk/validate-mappings' && method === 'POST') {
        const body = await this.readBody(req)
        const { validateFieldMappings, getFieldMappingsForHeaders } = await import('./bulk-operations')
        const validation = validateFieldMappings(body.mappings, body.headers)
        const autoMappings = getFieldMappingsForHeaders(body.headers)
        this.sendResponse(res, 200, { success: validation.valid, ...validation, autoMappings })
      } else if (pathname === '/api/bulk/clear-history' && method === 'DELETE') {
        const { clearJobHistory } = await import('./bulk-operations')
        clearJobHistory()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/team/members' && method === 'GET') {
        const { getTeamMembers } = await import('./team-assignment')
        const members = getTeamMembers()
        this.sendResponse(res, 200, { members })
      } else if (pathname === '/api/team/members' && method === 'POST') {
        const body = await this.readBody(req)
        const { createTeamMember, saveTeamMember } = await import('./team-assignment')
        const member = createTeamMember(body)
        await saveTeamMember(member)
        this.sendResponse(res, 201, { success: true, member })
      } else if (pathname.startsWith('/api/team/members/') && method === 'PUT') {
        const memberId = pathname.split('/')[3]
        const body = await this.readBody(req)
        const { getTeamMember, saveTeamMember } = await import('./team-assignment')
        const existing = getTeamMember(memberId)
        if (!existing) {
          this.sendResponse(res, 404, { error: 'Member not found' })
          return
        }
        const updated = { ...existing, ...body }
        await saveTeamMember(updated)
        this.sendResponse(res, 200, { success: true, member: updated })
      } else if (pathname.startsWith('/api/team/members/') && method === 'DELETE') {
        const memberId = pathname.split('/')[3]
        const { deleteTeamMember } = await import('./team-assignment')
        const success = await deleteTeamMember(memberId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/team/rules' && method === 'GET') {
        const { getAssignmentRules } = await import('./team-assignment')
        const rules = getAssignmentRules()
        this.sendResponse(res, 200, { rules })
      } else if (pathname === '/api/team/rules' && method === 'POST') {
        const body = await this.readBody(req)
        const { createAssignmentRule, saveAssignmentRule } = await import('./team-assignment')
        const rule = createAssignmentRule(body)
        await saveAssignmentRule(rule)
        this.sendResponse(res, 201, { success: true, rule })
      } else if (pathname.startsWith('/api/team/rules/') && method === 'DELETE') {
        const ruleId = pathname.split('/')[3]
        const { deleteAssignmentRule } = await import('./team-assignment')
        const success = await deleteAssignmentRule(ruleId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/team/assign' && method === 'POST') {
        const body = await this.readBody(req)
        const { assignLead } = await import('./team-assignment')
        const success = await assignLead(body.leadId, body.assignee, body.assignedBy, body.ruleId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/team/auto-assign' && method === 'POST') {
        const body = await this.readBody(req)
        const { autoAssignLead } = await import('./team-assignment')
        const assignee = await autoAssignLead(body.leadId, body.strategy)
        this.sendResponse(res, 200, { success: !!assignee, assignee })
      } else if (pathname === '/api/team/reassign' && method === 'POST') {
        const body = await this.readBody(req)
        const { reassignLead } = await import('./team-assignment')
        const success = await reassignLead(body.leadId, body.newAssignee, body.reassignedBy, body.reason)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/team/handoffs' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getHandoffRequests } = await import('./team-assignment')
        const handoffs = getHandoffRequests(leadId)
        this.sendResponse(res, 200, { handoffs })
      } else if (pathname === '/api/team/handoffs' && method === 'POST') {
        const body = await this.readBody(req)
        const { requestHandoff } = await import('./team-assignment')
        const request = await requestHandoff(body)
        this.sendResponse(res, 201, { success: true, request })
      } else if (pathname.startsWith('/api/team/handoffs/') && pathname.endsWith('/respond') && method === 'POST') {
        const handoffId = pathname.split('/')[3]
        const body = await this.readBody(req)
        const { respondToHandoff } = await import('./team-assignment')
        const success = await respondToHandoff(handoffId, body.accepted, body.respondedBy)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/team/notes' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getInternalNotes } = await import('./team-assignment')
        const notes = getInternalNotes(leadId)
        this.sendResponse(res, 200, { notes })
      } else if (pathname === '/api/team/notes' && method === 'POST') {
        const body = await this.readBody(req)
        const { addInternalNote } = await import('./team-assignment')
        const note = await addInternalNote(body)
        this.sendResponse(res, 201, { success: true, note })
      } else if (pathname.startsWith('/api/team/notes/') && pathname.endsWith('/pin') && method === 'POST') {
        const noteId = pathname.split('/')[3]
        const { pinNote } = await import('./team-assignment')
        const success = await pinNote(noteId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/team/activity' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const limit = parseInt(url.searchParams.get('limit') || '50')
        const { getActivityFeed } = await import('./team-assignment')
        const activity = getActivityFeed(leadId, limit)
        this.sendResponse(res, 200, { activity })
      } else if (pathname === '/api/team/stats' && method === 'GET') {
        const { getAssignmentStats } = await import('./team-assignment')
        const stats = await getAssignmentStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/team/update-loads' && method === 'POST') {
        const { updateMemberLoads } = await import('./team-assignment')
        await updateMemberLoads()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/team/assignment-history' && method === 'GET') {
        const leadId = url.searchParams.get('leadId')
        if (!leadId) {
          this.sendResponse(res, 400, { error: 'leadId is required' })
          return
        }
        const { getLeadAssignmentHistory } = await import('./team-assignment')
        const history = await getLeadAssignmentHistory(leadId)
        this.sendResponse(res, 200, { history })
      } else if (pathname.startsWith('/api/team/members/') && pathname.endsWith('/workload') && method === 'GET') {
        const memberId = pathname.split('/')[3]
        const { getMemberWorkload } = await import('./team-assignment')
        const workload = await getMemberWorkload(memberId)
        this.sendResponse(res, 200, workload)
      } else if (pathname === '/api/custom-fields' && method === 'GET') {
        const entityType = url.searchParams.get('entityType') as any || undefined
        const { getCustomFields } = await import('./custom-fields')
        const fields = getCustomFields(entityType)
        this.sendResponse(res, 200, { fields })
      } else if (pathname === '/api/custom-fields' && method === 'POST') {
        const body = await this.readBody(req)
        const { createCustomField, saveCustomField } = await import('./custom-fields')
        const field = createCustomField(body)
        await saveCustomField(field)
        this.sendResponse(res, 201, { success: true, field })
      } else if (pathname.startsWith('/api/custom-fields/') && method === 'DELETE') {
        const fieldId = pathname.split('/')[3]
        const { deleteCustomField } = await import('./custom-fields')
        const success = await deleteCustomField(fieldId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/custom-fields/schema' && method === 'GET') {
        const entityType = url.searchParams.get('entityType') as any || 'lead'
        const { getFieldSchema } = await import('./custom-fields')
        const schema = await getFieldSchema(entityType)
        this.sendResponse(res, 200, { schema })
      } else if (pathname === '/api/custom-fields/validate' && method === 'POST') {
        const body = await this.readBody(req)
        const { validateEntityFields } = await import('./custom-fields')
        const result = await validateEntityFields(body.entityType, body.data)
        this.sendResponse(res, result.valid ? 200 : 400, result)
      } else if (pathname === '/api/custom-fields/set-value' && method === 'POST') {
        const body = await this.readBody(req)
        const { setCustomFieldValue } = await import('./custom-fields')
        const result = await setCustomFieldValue(body.entityType, body.entityId, body.fieldId, body.value)
        this.sendResponse(res, result.valid ? 200 : 400, result)
      } else if (pathname === '/api/custom-fields/values' && method === 'GET') {
        const entityType = url.searchParams.get('entityType') as any || 'lead'
        const entityId = url.searchParams.get('entityId')
        if (!entityId) {
          this.sendResponse(res, 400, { error: 'entityId is required' })
          return
        }
        const { getCustomFieldValues } = await import('./custom-fields')
        const values = getCustomFieldValues(entityType, entityId)
        this.sendResponse(res, 200, { values })
      } else if (pathname === '/api/custom-fields/reorder' && method === 'POST') {
        const body = await this.readBody(req)
        const { reorderFields } = await import('./custom-fields')
        const success = await reorderFields(body.entityType, body.fieldIds)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/custom-fields/') && pathname.endsWith('/duplicate') && method === 'POST') {
        const fieldId = pathname.split('/')[3]
        const { duplicateField } = await import('./custom-fields')
        const field = await duplicateField(fieldId)
        this.sendResponse(res, !!field ? 201 : 404, { field })
      } else if (pathname === '/api/custom-fields/export' && method === 'GET') {
        const entityType = url.searchParams.get('entityType') as any || undefined
        const { exportFieldSchema } = await import('./custom-fields')
        const schema = await exportFieldSchema(entityType)
        this.sendResponse(res, 200, { schema })
      } else if (pathname === '/api/custom-fields/import' && method === 'POST') {
        const body = await this.readBody(req)
        const { importFieldSchema } = await import('./custom-fields')
        const result = await importFieldSchema(body.schema)
        this.sendResponse(res, 200, { success: true, ...result })
      } else if (pathname === '/api/custom-fields/groups' && method === 'GET') {
        const entityType = url.searchParams.get('entityType') as any || 'lead'
        const { getFieldGroups } = await import('./custom-fields')
        const groups = getFieldGroups(entityType)
        this.sendResponse(res, 200, { groups })
      } else if (pathname === '/api/custom-fields/stats' && method === 'GET') {
        const { getCustomFieldsStats } = await import('./custom-fields')
        const stats = await getCustomFieldsStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/custom-fields/init-defaults' && method === 'POST') {
        const { initDefaultFields } = await import('./custom-fields')
        await initDefaultFields()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/integrations' && method === 'GET') {
        const { getIntegrations } = await import('./integration-marketplace')
        const integrations = getIntegrations()
        this.sendResponse(res, 200, { integrations })
      } else if (pathname === '/api/integrations' && method === 'POST') {
        const body = await this.readBody(req)
        const { createIntegration, saveIntegration } = await import('./integration-marketplace')
        const integration = createIntegration(body)
        await saveIntegration(integration)
        this.sendResponse(res, 201, { success: true, integration })
      } else if (pathname.startsWith('/api/integrations/') && method === 'DELETE') {
        const integrationId = pathname.split('/')[3]
        const { deleteIntegration } = await import('./integration-marketplace')
        const success = await deleteIntegration(integrationId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/integrations/builtins' && method === 'GET') {
        const { BUILT_IN_INTEGRATIONS } = await import('./integration-marketplace')
        this.sendResponse(res, 200, { integrations: BUILT_IN_INTEGRATIONS })
      } else if (pathname.startsWith('/api/integrations/') && pathname.endsWith('/test') && method === 'POST') {
        const integrationId = pathname.split('/')[3]
        const { testIntegration } = await import('./integration-marketplace')
        const result = await testIntegration(integrationId)
        this.sendResponse(res, result.success ? 200 : 400, result)
      } else if (pathname === '/api/integrations/stats' && method === 'GET') {
        const { getIntegrationStats } = await import('./integration-marketplace')
        const stats = await getIntegrationStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/integrations/sync-configs' && method === 'GET') {
        const integrationId = url.searchParams.get('integrationId') || undefined
        const { getSyncConfigs } = await import('./integration-marketplace')
        const configs = getSyncConfigs(integrationId)
        this.sendResponse(res, 200, { configs })
      } else if (pathname === '/api/integrations/sync-configs' && method === 'POST') {
        const body = await this.readBody(req)
        const { createSyncConfig, saveSyncConfig } = await import('./integration-marketplace')
        const config = createSyncConfig(body)
        await saveSyncConfig(config)
        this.sendResponse(res, 201, { success: true, config })
      } else if (pathname.startsWith('/api/integrations/sync-configs/') && method === 'DELETE') {
        const configId = pathname.split('/')[4]
        const { deleteSyncConfig } = await import('./integration-marketplace')
        const success = await deleteSyncConfig(configId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/integrations/') && pathname.endsWith('/sync') && method === 'POST') {
        const integrationId = pathname.split('/')[3]
        const { runFullSync } = await import('./integration-marketplace')
        const logResult = await runFullSync(integrationId)
        this.sendResponse(res, 200, { success: true, log: logResult })
      } else if (pathname === '/api/integrations/sync-queue' && method === 'GET') {
        const { getSyncQueue } = await import('./integration-marketplace')
        const queue = getSyncQueue()
        this.sendResponse(res, 200, { queue })
      } else if (pathname === '/api/integrations/sync-queue/process' && method === 'POST') {
        const { processSyncQueue } = await import('./integration-marketplace')
        const result = await processSyncQueue()
        this.sendResponse(res, 200, result)
      } else if (pathname === '/api/integrations/logs' && method === 'GET') {
        const integrationId = url.searchParams.get('integrationId') || undefined
        const configId = url.searchParams.get('configId') || undefined
        const { getSyncLogs } = await import('./integration-marketplace')
        const logs = getSyncLogs(integrationId, configId)
        this.sendResponse(res, 200, { logs })
      } else if (pathname === '/api/search/advanced' && method === 'POST') {
        const body = await this.readBody(req)
        const { advancedSearch } = await import('./search-engine')
        const results = advancedSearch(body)
        this.sendResponse(res, 200, { success: true, results })
      } else if (pathname === '/api/search/fulltext' && method === 'GET') {
        const query = url.searchParams.get('q') || ''
        const options = { entityTypes: (url.searchParams.get('entityTypes') || 'lead').split(','), limit: parseInt(url.searchParams.get('limit') || '50') }
        const { fullTextSearch } = await import('./search-engine')
        const results = fullTextSearch(query, options)
        this.sendResponse(res, 200, { success: true, results })
      } else if (pathname === '/api/search/saved-filters' && method === 'GET') {
        const entityType = url.searchParams.get('entityType') || undefined
        const { getSavedFilters } = await import('./search-engine')
        const filters = getSavedFilters(entityType)
        this.sendResponse(res, 200, { filters })
      } else if (pathname === '/api/search/save-filter' && method === 'POST') {
        const body = await this.readBody(req)
        const { saveFilter } = await import('./search-engine')
        const filter = saveFilter(body)
        this.sendResponse(res, 201, { success: true, filter })
      } else if (pathname.startsWith('/api/search/filters/') && method === 'DELETE') {
        const filterId = pathname.split('/')[4]
        const { deleteFilter } = await import('./search-engine')
        const success = await deleteFilter(filterId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/search/build-query' && method === 'POST') {
        const body = await this.readBody(req)
        const { buildQuery } = await import('./search-engine')
        const query = buildQuery(body.filters)
        this.sendResponse(res, 200, { success: true, query })
      } else if (pathname === '/api/search/stats' && method === 'GET') {
        const { getSearchStats } = await import('./search-engine')
        const stats = await getSearchStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/drip/campaigns' && method === 'GET') {
        const { getDripCampaigns } = await import('./drip-campaigns')
        const campaigns = getDripCampaigns()
        this.sendResponse(res, 200, { campaigns })
      } else if (pathname === '/api/drip/campaigns' && method === 'POST') {
        const body = await this.readBody(req)
        const { createDripCampaign, saveDripCampaign } = await import('./drip-campaigns')
        const campaign = createDripCampaign(body)
        await saveDripCampaign(campaign)
        this.sendResponse(res, 201, { success: true, campaign })
      } else if (pathname.startsWith('/api/drip/campaigns/') && pathname.endsWith('/start') && method === 'POST') {
        const campaignId = pathname.split('/')[4]
        const { startCampaign } = await import('./drip-campaigns')
        const success = await startCampaign(campaignId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/drip/campaigns/') && pathname.endsWith('/pause') && method === 'POST') {
        const campaignId = pathname.split('/')[4]
        const { pauseCampaign } = await import('./drip-campaigns')
        const success = await pauseCampaign(campaignId)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/drip/campaigns/') && pathname.endsWith('/enroll') && method === 'POST') {
        const campaignId = pathname.split('/')[4]
        const body = await this.readBody(req)
        const { enrollLead } = await import('./drip-campaigns')
        const results = []
        for (const leadId of body.leadIds || []) {
          const enrollment = await enrollLead(campaignId, leadId)
          results.push({ leadId, enrollment })
        }
        this.sendResponse(res, 200, { success: true, results })
      } else if (pathname.startsWith('/api/drip/campaigns/') && pathname.endsWith('/unenroll') && method === 'POST') {
        const campaignId = pathname.split('/')[4]
        const body = await this.readBody(req)
        const { unenrollLead } = await import('./drip-campaigns')
        const success = await unenrollLead(campaignId, body.leadId, body.reason)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/drip/campaigns/') && pathname.endsWith('/enrollments') && method === 'GET') {
        const campaignId = pathname.split('/')[4]
        const { getCampaignEnrollments } = await import('./drip-campaigns')
        const enrollments = getCampaignEnrollments(campaignId)
        this.sendResponse(res, 200, { enrollments })
      } else if (pathname === '/api/drip/stats' && method === 'GET') {
        const { getDripStats } = await import('./drip-campaigns')
        const stats = await getDripStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/drip/process-queue' && method === 'POST') {
        const { processPendingEnrollments } = await import('./drip-campaigns')
        await processPendingEnrollments()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/drip/templates' && method === 'GET') {
        const { getDripTemplates } = await import('./drip-campaigns')
        const templates = getDripTemplates()
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/drip/trigger' && method === 'POST') {
        const body = await this.readBody(req)
        const { triggerOnLeadEvent } = await import('./drip-campaigns')
        await triggerOnLeadEvent(body.event, body.leadId)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/drip/clone' && method === 'POST') {
        const body = await this.readBody(req)
        const { cloneCampaign } = await import('./drip-campaigns')
        const campaign = await cloneCampaign(body.campaignId)
        this.sendResponse(res, campaign ? 201 : 404, { success: !!campaign, campaign })
      } else if (pathname === '/api/documents/templates' && method === 'GET') {
        const category = url.searchParams.get('category') || undefined
        const { getDocumentTemplates } = await import('./document-generation')
        const templates = getDocumentTemplates(category)
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/documents/templates' && method === 'POST') {
        const body = await this.readBody(req)
        const { createDocumentTemplate, saveDocumentTemplate } = await import('./document-generation')
        const template = createDocumentTemplate(body)
        await saveDocumentTemplate(template)
        this.sendResponse(res, 201, { success: true, template })
      } else if (pathname.startsWith('/api/documents/templates/') && method === 'DELETE') {
        const templateId = pathname.split('/')[4]
        const { deleteDocumentTemplate } = await import('./document-generation')
        const success = await deleteDocumentTemplate(templateId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/documents' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getDocuments } = await import('./document-generation')
        const docs = getDocuments(leadId)
        this.sendResponse(res, 200, { documents: docs })
      } else if (pathname === '/api/documents/generate' && method === 'POST') {
        const body = await this.readBody(req)
        const { generateDocument } = await import('./document-generation')
        const doc = await generateDocument(body.templateId, body.leadId, body.options)
        this.sendResponse(res, 201, { success: true, document: doc })
      } else if (pathname.startsWith('/api/documents/') && pathname.endsWith('/status') && method === 'PATCH') {
        const docId = pathname.split('/')[3]
        const body = await this.readBody(req)
        const { updateDocumentStatus } = await import('./document-generation')
        const success = await updateDocumentStatus(docId, body.status)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/documents/') && method === 'DELETE') {
        const docId = pathname.split('/')[3]
        const { deleteDocument } = await import('./document-generation')
        const success = await deleteDocument(docId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/documents/send-signature' && method === 'POST') {
        const body = await this.readBody(req)
        const { createSignatureRequest } = await import('./document-generation')
        const request = await createSignatureRequest(body.documentId, body.signerEmail, body.signerName, body.options)
        this.sendResponse(res, 201, { success: true, request })
      } else if (pathname === '/api/documents/signature' && method === 'POST') {
        const body = await this.readBody(req)
        const { recordSignature } = await import('./document-generation')
        const success = await recordSignature(body.documentId, body.signerName)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/documents/signatures' && method === 'GET') {
        const documentId = url.searchParams.get('documentId') || undefined
        const { getSignatureRequests } = await import('./document-generation')
        const requests = getSignatureRequests(documentId)
        this.sendResponse(res, 200, { requests })
      } else if (pathname === '/api/documents/stats' && method === 'GET') {
        const { getDocStats } = await import('./document-generation')
        const stats = await getDocStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/health/scores' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '50')
        const { calculateAllHealthScores } = await import('./customer-health')
        await calculateAllHealthScores()
        const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
        const s = new StoreClass()
        const scores = (s.get('health.scores') as any[] || []).slice(0, limit)
        this.sendResponse(res, 200, { scores })
      } else if (pathname === '/api/health/churn-risks' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '50')
        const { getChurnRisks } = await import('./customer-health')
        const risks = getChurnRisks(limit)
        this.sendResponse(res, 200, { risks })
      } else if (pathname === '/api/health/survey' && method === 'POST') {
        const body = await this.readBody(req)
        const { sendNPSSurvey } = await import('./customer-health')
        const survey = await sendNPSSurvey(body.leadId, body.template)
        this.sendResponse(res, 201, { success: true, survey })
      } else if (pathname === '/api/health/record-score' && method === 'POST') {
        const body = await this.readBody(req)
        const { recordNPSScore } = await import('./customer-health')
        const success = await recordNPSScore(body.surveyId, body.score, body.feedback)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/health/stats' && method === 'GET') {
        const { getHealthStats } = await import('./customer-health')
        const stats = await getHealthStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/sla/templates' && method === 'GET') {
        const { getSLATemplates } = await import('./sla-manager')
        const templates = getSLATemplates()
        this.sendResponse(res, 200, { templates })
      } else if (pathname === '/api/sla/templates' && method === 'POST') {
        const body = await this.readBody(req)
        const { createSLATemplate, saveSLATemplate } = await import('./sla-manager')
        const template = createSLATemplate(body)
        await saveSLATemplate(template)
        this.sendResponse(res, 201, { success: true, template })
      } else if (pathname.startsWith('/api/sla/templates/') && method === 'DELETE') {
        const templateId = pathname.split('/')[4]
        const { deleteSLATemplate } = await import('./sla-manager')
        const success = await deleteSLATemplate(templateId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/sla/timers' && method === 'GET') {
        const { getActiveTimers } = await import('./sla-manager')
        const timers = getActiveTimers()
        this.sendResponse(res, 200, { timers })
      } else if (pathname === '/api/sla/check' && method === 'POST') {
        const { checkSLAs } = await import('./sla-manager')
        const result = await checkSLAs()
        this.sendResponse(res, 200, result)
      } else if (pathname === '/api/sla/escalate' && method === 'POST') {
        const body = await this.readBody(req)
        const { escalateTimer } = await import('./sla-manager')
        const success = await escalateTimer(body.timerId, body.action, body.target)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/sla/stats' && method === 'GET') {
        const { getSLAStats } = await import('./sla-manager')
        const stats = await getSLAStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/sla/init-defaults' && method === 'POST') {
        const { initializeDefaultTemplates } = await import('./sla-manager')
        await initializeDefaultTemplates()
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/pipeline/deals' && method === 'GET') {
        const leadId = url.searchParams.get('leadId') || undefined
        const { getDeals } = await import('./pipeline-tracker')
        const deals = getDeals(leadId)
        this.sendResponse(res, 200, { deals })
      } else if (pathname === '/api/pipeline/deals' && method === 'POST') {
        const body = await this.readBody(req)
        const { createDeal, saveDeal } = await import('./pipeline-tracker')
        const deal = createDeal(body)
        await saveDeal(deal)
        this.sendResponse(res, 201, { success: true, deal })
      } else if (pathname.startsWith('/api/pipeline/deals/') && pathname.endsWith('/stage') && method === 'PATCH') {
        const dealId = pathname.split('/')[4]
        const body = await this.readBody(req)
        const { updateDealStage } = await import('./pipeline-tracker')
        const success = await updateDealStage(dealId, body.stage, body.probability)
        this.sendResponse(res, 200, { success })
      } else if (pathname.startsWith('/api/pipeline/deals/') && method === 'DELETE') {
        const dealId = pathname.split('/')[4]
        const { deleteDeal } = await import('./pipeline-tracker')
        const success = await deleteDeal(dealId)
        this.sendResponse(res, 200, { success })
      } else if (pathname === '/api/pipeline/view' && method === 'GET') {
        const owner = url.searchParams.get('owner') || undefined
        const { getPipelineView } = await import('./pipeline-tracker')
        const view = getPipelineView(owner)
        this.sendResponse(res, 200, view)
      } else if (pathname === '/api/pipeline/forecast' && method === 'GET') {
        const period = url.searchParams.get('period') || 'month'
        const { getForecast } = await import('./pipeline-tracker')
        const forecast = await getForecast({ period })
        this.sendResponse(res, 200, { forecast })
      } else if (pathname === '/api/pipeline/win-loss' && method === 'GET') {
        const { getWinLossRecords } = await import('./pipeline-tracker')
        const records = await getWinLossRecords()
        this.sendResponse(res, 200, { records })
      } else if (pathname === '/api/pipeline/stats' && method === 'GET') {
        const { getPipelineStats } = await import('./pipeline-tracker')
        const stats = await getPipelineStats()
        this.sendResponse(res, 200, stats)
      } else if (pathname === '/api/pipeline/stages' && method === 'GET') {
        const { getDefaultStages } = await import('./pipeline-tracker')
        const stages = getDefaultStages()
        this.sendResponse(res, 200, { stages })
      } else if (pathname === '/api/pipeline/record-win-loss' && method === 'POST') {
        const body = await this.readBody(req)
        const { recordWinLoss } = await import('./pipeline-tracker')
        const entry = await recordWinLoss(body.dealId, body.outcome, body.reason, body.dealValue)
        this.sendResponse(res, 201, { success: true, entry })
      } else {
        this.sendResponse(res, 404, { error: `Not found: ${method} ${pathname}` })
      }
    } catch (err: any) {
      log.error('[RestApi] Handler error:', err.message)
      this.sendResponse(res, 500, { error: err.message })
    }
  }

  private readBody(req: any): Promise<any> {
    return new Promise((resolve, reject) => {
      let body = ''
      req.on('data', (chunk: string) => { body += chunk })
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {})
        } catch (e) {
          reject(new Error('Invalid JSON body'))
        }
      })
      req.on('error', reject)
    })
  }
}