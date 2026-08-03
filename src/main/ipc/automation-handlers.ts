import { ipcMain } from 'electron'
import Store from 'electron-store'
import { leads, emailAccounts, jobQueue, emailSequences, workflows } from '../db/schema'
import { eq } from 'drizzle-orm'
import { AutomationService } from '../services/automation'
import { ScraperService } from '../services/scraper'
import { executeDomainCrawl } from '../services/crawler'
import { JobQueue } from '../job-queue'
import { getSequences, createSequence, advanceSequence } from '../services/email-sequences'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupAutomationHandlers(container: any, db: any) {
  const queue = (global as any).jobQueue || new JobQueue()

  // ─── Save Workflow ────────────────────────────────────────────
  ipcMain.handle('automation:save', async (_, { nodes, connections, active }) => {
    try {
      const workflowData = { nodes, connections, active }
      store.set('automations', workflowData)

      // Also persist to database if workflows table exists
      try {
        const existing = await db.select().from(workflows).limit(1)
        const now = Date.now()
        const nodesJson = JSON.stringify(nodes)
        const connectionsJson = JSON.stringify(connections)

        if (existing.length > 0) {
          await db
            .update(workflows)
            .set({
              name: 'Main Workflow',
              nodesJson,
              connectionsJson,
              active: active ?? false,
              updatedAt: now
            })
            .where(eq(workflows.id, existing[0].id))
        } else {
          await db.insert(workflows).values({
            id: `wf-${Date.now()}`,
            name: 'Main Workflow',
            nodesJson,
            connectionsJson,
            active: active ?? false,
            createdAt: now,
            updatedAt: now
          })
        }
      } catch (dbErr: any) {
        console.warn('[Automation] DB save failed (non-critical):', dbErr.message)
      }

      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Load Workflow ────────────────────────────────────────────
  ipcMain.handle('automation:load', async () => {
    try {
      // Try loading from store first
      const stored = store.get('automations') as any
      if (stored && stored.nodes && stored.nodes.length > 0) {
        return stored
      }

      // Fallback to database
      const rows = await db.select().from(workflows)
      if (rows.length > 0) {
        const wf = rows[0]
        return {
          nodes: JSON.parse(wf.nodesJson),
          connections: JSON.parse(wf.connectionsJson),
          active: wf.active
        }
      }

      return null
    } catch (err: any) {
      return { error: err.message }
    }
  })

  // ─── Scrape Website ──────────────────────────────────────────
  ipcMain.handle('automation:scrape', async (_, { url }) => {
    try {
      const result = await ScraperService.scrapeWebsite(url)
      return result
    } catch (err: any) {
      return { success: false, contacts: [], error: err.message }
    }
  })

  // ─── Crawl Domain ────────────────────────────────────────────
  ipcMain.handle('automation:crawl', async (_, { domain }) => {
    try {
      const result = await executeDomainCrawl(domain)
      return result
    } catch (err: any) {
      return { domain, urlsCrawled: 0, leadsFound: 0, status: 'failed', error: err.message, leads: [] }
    }
  })

  // ─── Enrich Lead ─────────────────────────────────────────────
  ipcMain.handle('automation:enrich', async (_, { leadId }) => {
    try {
      const result = await ScraperService.enrichLead(leadId)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Start Automation Workflow ───────────────────────────────
  ipcMain.handle('automation:start', async (_, { workflowId, leadId }) => {
    try {
      const workflow = await db.select().from(workflows).where(eq(workflows.id, workflowId)).limit(1)
      if (!workflow.length) return { success: false, error: 'Workflow not found' }

      const wf = workflow[0]
      const nodes = JSON.parse(wf.nodesJson)
      const connections = JSON.parse(wf.connectionsJson)

      // Execute the workflow
      const { WorkflowEngine } = await import('../services/workflow-engine')
      const engine = (global as any).workflowEngine || new WorkflowEngine()

      const executionId = await engine.runWorkflowNow(workflowId, {
        leadId,
        triggerData: { trigger: 'manual', triggeredAt: Date.now() }
      })

      return { success: true, executionId }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Send Outreach Email ─────────────────────────────────────
  ipcMain.handle('automation:sendEmail', async (_, { leadId, template }) => {
    try {
      const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
      if (!lead) return { success: false, error: 'Lead not found' }

      const activeAccount = await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active')).limit(1)
      if (!activeAccount.length) return { success: false, error: 'No active email account' }

      const account = activeAccount[0]
      const { EmailService } = await import('../services/email')

      const sent = await EmailService.sendEmail(
        {
          email: account.email,
          provider: account.provider,
          authType: account.authType,
          credentials: account.credentials
        },
        lead.email || '',
        template.subject,
        template.body
      )

      if (sent) {
        await db.update(leads).set({ status: 'Contacted', updatedAt: Date.now() }).where(eq(leads.id, leadId))
      }

      return { success: sent, error: sent ? undefined : 'Email send failed' }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Start Drip Sequence ─────────────────────────────────────
  ipcMain.handle('automation:startDrip', async (_, { leadId, accountId, toEmail }) => {
    try {
      const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
      if (!lead) return { success: false, error: 'Lead not found' }

      await AutomationService.enqueueDripSequence(leadId, accountId, toEmail, queue)

      return { success: true, message: 'Drip sequence started' }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Create Email Sequence ───────────────────────────────────
  ipcMain.handle('automation:createSequence', async (_, { leadId, accountId, name, steps }) => {
    try {
      const seq = await createSequence({ leadId, accountId, name, steps })
      return { success: true, sequence: seq }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Advance Sequence ────────────────────────────────────────
  ipcMain.handle('automation:advanceSequence', async (_, { sequenceId }) => {
    try {
      const seq = await advanceSequence(sequenceId)
      return { success: true, sequence: seq }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Get Sequences ───────────────────────────────────────────
  ipcMain.handle('automation:getSequences', async (_, { leadId }) => {
    try {
      const sequences = await getSequences(leadId)
      return { success: true, sequences }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Get Automation Stats ────────────────────────────────────
  ipcMain.handle('automation:stats', async () => {
    try {
      const allLeads = await db.select().from(leads)
      const allSequences = await db.select().from(emailSequences)
      const allJobs = await db.select().from(jobQueue)

      const contacted = allLeads.filter((l) => l.status === 'Contacted').length
      const replied = allLeads.filter((l) => l.status === 'Replied').length
      const won = allLeads.filter((l) => l.status === 'Won').length
      const lost = allLeads.filter((l) => l.status === 'Lost').length

      const activeSequences = allSequences.filter((s) => s.status === 'active').length
      const completedSequences = allSequences.filter((s) => s.status === 'completed').length

      const queuedJobs = allJobs.filter((j) => j.status === 'queued').length
      const runningJobs = allJobs.filter((j) => j.status === 'running').length
      const failedJobs = allJobs.filter((j) => j.status === 'failed').length

      return {
        success: true,
        stats: {
          totalLeads: allLeads.length,
          contacted,
          replied,
          won,
          lost,
          activeSequences,
          completedSequences,
          queuedJobs,
          runningJobs,
          failedJobs
        }
      }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Run Automation Pipeline (Scrape → Enrich → Email → Follow-up) ──
  ipcMain.handle('automation:runPipeline', async (_, { domain, leadId }) => {
    try {
      const results: any = { scrape: null, enrich: null, email: null, sequence: null }

      // Step 1: Scrape
      if (domain) {
        const scrapeResult = await ScraperService.scrapeWebsite(domain)
        results.scrape = scrapeResult

        // Step 2: Enrich
        if (scrapeResult.success && leadId) {
          const enrichResult = await ScraperService.enrichLead(leadId)
          results.enrich = enrichResult
        }
      }

      // Step 3: Send initial email
      let activeAccount: any = null
      if (leadId) {
        const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
        if (lead && lead.email) {
          const accounts = await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active')).limit(1)
          if (accounts.length) {
            activeAccount = accounts[0]
            const { EmailService } = await import('../services/email')

            const sent = await EmailService.sendEmail(
              {
                email: activeAccount.email,
                provider: activeAccount.provider,
                authType: activeAccount.authType,
                credentials: activeAccount.credentials
              },
              lead.email,
              `Following up on our connection`,
              `Hi,\n\nI wanted to reach out regarding ${lead.businessName}. I believe there's a strong opportunity to work together.\n\nWould you be open to a brief conversation?\n\nBest regards`
            )

            if (sent) {
              await db.update(leads).set({ status: 'Contacted', updatedAt: Date.now() }).where(eq(leads.id, leadId))
              results.email = { success: true }
            } else {
              results.email = { success: false, error: 'Send failed' }
            }
          }
        }
      }

      // Step 4: Create follow-up sequence
      if (leadId && activeAccount) {
        const sequence = await createSequence({
          leadId,
          accountId: activeAccount.id,
          name: 'Follow-up Sequence',
          steps: [
            { type: 'email', delay: 0, subject: 'Following up', body: 'Just checking in...' },
            { type: 'wait', delay: 3, delayUnit: 'days' },
            { type: 'email', delay: 0, subject: 'Second follow-up', body: 'Still interested?' },
            { type: 'wait', delay: 7, delayUnit: 'days' },
            { type: 'email', delay: 0, subject: 'Final check-in', body: 'Last note...' }
          ]
        })
        results.sequence = sequence
      }

      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── LinkedIn Scraping ─────────────────────────────────────────────────
  ipcMain.handle('automation:linkedin', async (_, { leadId, linkedinUrl }) => {
    try {
      const { enrichLeadLinkedIn } = await import('../services/automation-extension')
      const result = await enrichLeadLinkedIn(leadId, linkedinUrl)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Rotate Email Account ────────────────────────────────────────────────
  ipcMain.handle('automation:rotateAccount', async (_, { preferredAccountId }) => {
    try {
      const { rotateEmailAccount } = await import('../services/automation-extension')
      const accountId = await rotateEmailAccount(preferredAccountId)
      return { success: true, accountId }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Check Reply Sentiment ───────────────────────────────────────────────
  ipcMain.handle('automation:checkReplies', async () => {
    try {
      const { checkReplySentiments } = await import('../services/automation-extension')
      const results = await checkReplySentiments()
      return { success: true, replies: results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Schedule Meeting ────────────────────────────────────────────────────
  ipcMain.handle('automation:scheduleMeeting', async (_, { leadId, durationMinutes }) => {
    try {
      const { scheduleMeeting } = await import('../services/automation-extension')
      const result = await scheduleMeeting(leadId, durationMinutes)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── CRM Sync ────────────────────────────────────────────────────────────
  ipcMain.handle('automation:syncCRM', async (_, { leadId, crmType }) => {
    try {
      const { syncLeadToCRM } = await import('../services/automation-extension')
      const result = await syncLeadToCRM(leadId, crmType || 'hubspot')
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Start Email Warm-Up ─────────────────────────────────────────────────
  ipcMain.handle('automation:startWarmUp', async (_, { accountId, config }) => {
    try {
      const { startWarmUpSequence } = await import('../services/automation-extension')
      await startWarmUpSequence(accountId, config)
      return { success: true, message: 'Warm-up sequence started' }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Check Domain Reputation ─────────────────────────────────────────────
  ipcMain.handle('automation:checkReputation', async (_, { domain }) => {
    try {
      const { checkDomainReputation } = await import('../services/automation-extension')
      const result = await checkDomainReputation(domain)
      return { success: true, reputation: result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Process Auto Reply ──────────────────────────────────────────────────
  ipcMain.handle('automation:processReply', async (_, { leadId, replyText }) => {
    try {
      const { processAutoReply } = await import('../services/automation-extension')
      const action = await processAutoReply(leadId, replyText)
      return { success: true, action }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Detect Language ─────────────────────────────────────────────────────
  ipcMain.handle('automation:detectLanguage', async (_, { text }) => {
    try {
      const { detectLanguage, getLocalizedTemplate } = await import('../services/automation-extension')
      const langCode = detectLanguage(text)
      return { success: true, language: langCode }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Campaign Analytics ──────────────────────────────────────────────────
  ipcMain.handle('automation:analytics', async (_, { campaignId }) => {
    try {
      const { generateCampaignAnalytics } = await import('../services/automation-extension')
      const analytics = await generateCampaignAnalytics(campaignId)
      return { success: true, analytics }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Email Deliverability Check ──────────────────────────────────────────
  ipcMain.handle('automation:checkDeliverability', async (_, { email }) => {
    try {
      const { checkEmailDeliverability } = await import('../services/deliverability')
      const result = await checkEmailDeliverability(email)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Bulk Deliverability Check ───────────────────────────────────────────
  ipcMain.handle('automation:bulkDeliverability', async (_, { emails }) => {
    try {
      const { bulkCheckDeliverability } = await import('../services/deliverability')
      const results = await bulkCheckDeliverability(emails)
      const validCount = results.filter((r) => r.valid).length
      const blockedCount = results.filter((r) => r.recommendation === 'block').length
      const cautionCount = results.filter((r) => r.recommendation === 'caution').length
      return {
        success: true,
        results,
        summary: { total: results.length, valid: validCount, blocked: blockedCount, caution: cautionCount }
      }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Email Tracking ─────────────────────────────────────────────────────
  ipcMain.handle('tracking:stats', async (_, { messageId }) => {
    try {
      const { getTrackingStats } = await import('../services/email-tracking')
      const stats = await getTrackingStats(messageId)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:byThread', async (_, { threadId }) => {
    try {
      const { getTrackingByThread } = await import('../services/email-tracking')
      const records = await getTrackingByThread(threadId)
      return { success: true, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:byLead', async (_, { leadId }) => {
    try {
      const { getTrackingByLead } = await import('../services/email-tracking')
      const records = await getTrackingByLead(leadId)
      return { success: true, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:engagementProfile', async (_, { leadId }) => {
    try {
      const { getEngagementProfile } = await import('../services/email-tracking')
      const profile = await getEngagementProfile(leadId)
      return { success: true, profile }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:campaignStats', async (_, { accountId }) => {
    try {
      const { getCampaignTrackingStats } = await import('../services/email-tracking')
      const stats = await getCampaignTrackingStats(accountId)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:leadHistory', async (_, { leadId }) => {
    try {
      const { getLeadTrackingHistory } = await import('../services/email-tracking')
      const history = await getLeadTrackingHistory(leadId)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:heatmap', async (_, { days }) => {
    try {
      const { getTrackingHeatmap } = await import('../services/email-tracking')
      const heatmap = await getTrackingHeatmap(days || 30)
      return { success: true, heatmap }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:topLinks', async (_, { limit }) => {
    try {
      const { getTopClickedLinks } = await import('../services/email-tracking')
      const links = await getTopClickedLinks(limit || 20)
      return { success: true, links }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:cleanup', async (_, { retentionDays }) => {
    try {
      const { cleanupOldTrackingEvents } = await import('../services/email-tracking')
      const deleted = await cleanupOldTrackingEvents(retentionDays || 90)
      return { success: true, deleted }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Calendar Booking ───────────────────────────────────────────────────
  ipcMain.handle('booking:createPage', async (_, options) => {
    try {
      const { createBookingPage, saveBookingPage } = await import('../services/booking')
      const page = createBookingPage(options)
      await saveBookingPage(page)
      return { success: true, page }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:getPage', async (_, { pageId }) => {
    try {
      const { loadBookingPage } = await import('../services/booking')
      const page = await loadBookingPage(pageId)
      return { success: true, page }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:listPages', async () => {
    try {
      const { listBookingPages } = await import('../services/booking')
      const pages = await listBookingPages()
      return { success: true, pages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:deletePage', async (_, { pageId }) => {
    try {
      const { deleteBookingPage } = await import('../services/booking')
      const success = await deleteBookingPage(pageId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:getSlots', async (_, { pageId, date }) => {
    try {
      const { loadBookingPage, getAvailableSlots, getBookingsForDate } = await import('../services/booking')
      const page = await loadBookingPage(pageId)
      if (!page) return { success: false, error: 'Page not found' }
      const existingBookings = await getBookingsForDate(pageId, date)
      const slots = getAvailableSlots(page, date, existingBookings)
      return { success: true, slots, page }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:create', async (_, { pageId, attendeeName, attendeeEmail, startTime, timezone, notes, leadId }) => {
    try {
      const { createBooking, sendBookingConfirmationEmail } = await import('../services/booking')
      const booking = await createBooking(pageId, attendeeName, attendeeEmail, startTime, timezone, notes, leadId)
      if (booking) {
        const page = await (await import('../services/booking')).loadBookingPage(pageId)
        if (page) await sendBookingConfirmationEmail(booking, page)
      }
      return { success: !!booking, booking }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:cancel', async (_, { bookingId, reason }) => {
    try {
      const { cancelBooking } = await import('../services/booking')
      const success = await cancelBooking(bookingId, reason)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:complete', async (_, { bookingId }) => {
    try {
      const { completeBooking } = await import('../services/booking')
      const success = await completeBooking(bookingId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:get', async (_, { bookingId }) => {
    try {
      const { getBooking } = await import('../services/booking')
      const booking = await getBooking(bookingId)
      return { success: true, booking }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:list', async (_, { pageId }) => {
    try {
      const { getBookingsForPage, getAllBookings } = await import('../services/booking')
      const bookings = pageId ? await getBookingsForPage(pageId) : await getAllBookings()
      return { success: true, bookings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:upcoming', async (_, { pageId }) => {
    try {
      const { getUpcomingBookings } = await import('../services/booking')
      const bookings = await getUpcomingBookings(pageId)
      return { success: true, bookings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:stats', async (_, { pageId }) => {
    try {
      const { getBookingStats } = await import('../services/booking')
      const stats = await getBookingStats(pageId)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:pageHtml', async (_, { pageId, date }) => {
    try {
      const { loadBookingPage, getAvailableSlots, getBookingsForDate, generateBookingPageHtml } = await import('../services/booking')
      const page = await loadBookingPage(pageId)
      if (!page) return { success: false, error: 'Page not found' }
      const existingBookings = await getBookingsForDate(pageId, date)
      const slots = getAvailableSlots(page, date, existingBookings)
      const html = generateBookingPageHtml(page, slots)
      return { success: true, html }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Reporting Dashboard ────────────────────────────────────────────────
  ipcMain.handle('reporting:dashboard', async (_, { dateRange }) => {
    try {
      const { generateDashboardReport, parseDateRange } = await import('../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      return { success: true, report }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:cohort', async (_, { cohortSize }) => {
    try {
      const { generateCohortAnalysis } = await import('../services/reporting')
      const cohorts = await generateCohortAnalysis(cohortSize || 'week')
      return { success: true, cohorts }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:revenue', async (_, { dateRange }) => {
    try {
      const { getRevenueAttribution, parseDateRange } = await import('../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const revenue = await getRevenueAttribution(range)
      return { success: true, revenue }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:exportCSV', async (_, { dateRange }) => {
    try {
      const { generateDashboardReport, parseDateRange, exportReportCSV } = await import('../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      const csv = await exportReportCSV(report)
      return { success: true, csv }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:exportPDF', async (_, { dateRange }) => {
    try {
      const { generateDashboardReport, parseDateRange, exportReportPDF } = await import('../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const report = await generateDashboardReport(range)
      const pdf = await exportReportPDF(report)
      return { success: true, pdf: pdf.toString('base64') }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reporting:kpis', async (_, { dateRange }) => {
    try {
      const { getKPIcards, parseDateRange } = await import('../services/reporting')
      const range = parseDateRange(dateRange || 'month')
      const kpis = await getKPIcards(range)
      return { success: true, kpis }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Inbox Placement / Spam Testing ────────────────────────────────────
  ipcMain.handle('inbox:check', async (_, { subject, body, sendingDomain, sendingIp }) => {
    try {
      const { checkInboxPlacement } = await import('../services/inbox-placement')
      const result = await checkInboxPlacement({ subject, body, sendingDomain, sendingIp })
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:bulkCheck', async (_, { emails }) => {
    try {
      const { bulkCheckInboxPlacement } = await import('../services/inbox-placement')
      const results = await bulkCheckInboxPlacement(emails)
      const avgScore = results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.overallScore, 0) / results.length) : 0
      return { success: true, results, summary: { total: results.length, avgScore, grade: avgScore >= 80 ? 'A' : avgScore >= 60 ? 'B' : avgScore >= 40 ? 'C' : 'D' } }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:blacklists', async (_, { domain, ip }) => {
    try {
      const { checkBlacklists } = await import('../services/inbox-placement')
      const results = await checkBlacklists(domain, ip)
      const listed = results.filter(r => r.listed)
      return { success: true, results, listed: listed.length > 0, listedCount: listed.length }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:history', async (_, { limit }) => {
    try {
      const { getInboxPlacementHistory } = await import('../services/inbox-placement')
      const history = await getInboxPlacementHistory(limit || 50)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('inbox:averageScore', async () => {
    try {
      const { getAverageInboxScore } = await import('../services/inbox-placement')
      const score = await getAverageInboxScore()
      return { success: true, score }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Lead Assignment Rules ──────────────────────────────────────────────
  ipcMain.handle('assignment:createOwner', async (_, owner) => {
    try {
      const { createOwner, saveOwner } = await import('../services/lead-assignment')
      const newOwner = createOwner(owner)
      await saveOwner(newOwner)
      return { success: true, owner: newOwner }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:listOwners', async () => {
    try {
      const { getOwners } = await import('../services/lead-assignment')
      const owners = getOwners()
      return { success: true, owners }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:updateOwner', async (_, owner) => {
    try {
      const { saveOwner } = await import('../services/lead-assignment')
      const success = await saveOwner(owner)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:deleteOwner', async (_, { ownerId }) => {
    try {
      const { deleteOwner } = await import('../services/lead-assignment')
      const success = await deleteOwner(ownerId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:createRule', async (_, rule) => {
    try {
      const { createRule, saveRule } = await import('../services/lead-assignment')
      const newRule = createRule(rule)
      await saveRule(newRule)
      return { success: true, rule: newRule }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:listRules', async () => {
    try {
      const { getRules } = await import('../services/lead-assignment')
      const rules = getRules()
      return { success: true, rules }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:updateRule', async (_, rule) => {
    try {
      const { saveRule } = await import('../services/lead-assignment')
      const success = await saveRule(rule)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:deleteRule', async (_, { ruleId }) => {
    try {
      const { deleteRule } = await import('../services/lead-assignment')
      const success = await deleteRule(ruleId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:assignLead', async (_, { leadId, strategy }) => {
    try {
      const { assignLead } = await import('../services/lead-assignment')
      const result = await assignLead(leadId, strategy)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:reassignLead', async (_, { leadId, newOwnerId }) => {
    try {
      const { reassignLead } = await import('../services/lead-assignment')
      const result = await reassignLead(leadId, newOwnerId)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:autoAssign', async (_, { strategy }) => {
    try {
      const { autoAssignUnassignedLeads } = await import('../services/lead-assignment')
      const results = await autoAssignUnassignedLeads(strategy)
      return { success: true, results, assignedCount: results.filter(r => r.success).length }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:stats', async () => {
    try {
      const { getAssignmentStats } = await import('../services/lead-assignment')
      const stats = await getAssignmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('assignment:bulkAssign', async (_, { leadIds, strategy }) => {
    try {
      const { assignLeadsBulk } = await import('../services/lead-assignment')
      const results = await assignLeadsBulk(leadIds, strategy)
      return { success: true, results, assignedCount: results.filter(r => r.success).length }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── SMS/WhatsApp Messaging ─────────────────────────────────────────────
  ipcMain.handle('messaging:sendSms', async (_, { to, body, templateId, leadId }) => {
    try {
      const { sendSms } = await import('../services/messaging')
      const message = await sendSms(to, body, { templateId, leadId })
      return { success: message.status !== 'failed', message }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:sendWhatsApp', async (_, { to, body, templateId, leadId }) => {
    try {
      const { sendWhatsApp } = await import('../services/messaging')
      const message = await sendWhatsApp(to, body, { templateId, leadId })
      return { success: message.status !== 'failed', message }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:createTemplate', async (_, template) => {
    try {
      const { createTemplate, saveTemplate } = await import('../services/messaging')
      const tpl = createTemplate(template)
      await saveTemplate(tpl)
      return { success: true, template: tpl }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:listTemplates', async (_, { channel }) => {
    try {
      const { getTemplatesByChannel } = await import('../services/messaging')
      const templates = channel ? getTemplatesByChannel(channel) : getTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:deleteTemplate', async (_, { templateId }) => {
    try {
      const { deleteTemplate } = await import('../services/messaging')
      const success = await deleteTemplate(templateId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:optIn', async (_, { phone, channel, source, ipAddress }) => {
    try {
      const { optIn } = await import('../services/messaging')
      const status = await optIn(phone, channel, source, ipAddress)
      return { success: true, status }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:optOut', async (_, { phone, channel, reason }) => {
    try {
      const { optOut } = await import('../services/messaging')
      const status = await optOut(phone, channel, reason)
      return { success: true, status }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:checkOptIn', async (_, { phone, channel }) => {
    try {
      const { checkOptIn } = await import('../services/messaging')
      const optedIn = await checkOptIn(phone, channel)
      return { success: true, optedIn }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getOptedOut', async (_, { channel }) => {
    try {
      const { getOptedOutPhones } = await import('../services/messaging')
      const phones = await getOptedOutPhones(channel)
      return { success: true, phones }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getMessage', async (_, { messageId }) => {
    try {
      const { getMessage } = await import('../services/messaging')
      const message = await getMessage(messageId)
      return { success: true, message }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getMessagesByLead', async (_, { leadId }) => {
    try {
      const { getMessagesByLead } = await import('../services/messaging')
      const messages = await getMessagesByLead(leadId)
      return { success: true, messages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getMessagesByPhone', async (_, { phone }) => {
    try {
      const { getMessagesByPhone } = await import('../services/messaging')
      const messages = await getMessagesByPhone(phone)
      return { success: true, messages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:stats', async () => {
    try {
      const { getMessagingStats } = await import('../services/messaging')
      const stats = await getMessagingStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:saveSmsConfig', async (_, config) => {
    try {
      const { saveSmsConfig } = await import('../services/messaging')
      saveSmsConfig(config)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:saveWhatsAppConfig', async (_, config) => {
    try {
      const { saveWhatsAppConfig } = await import('../services/messaging')
      saveWhatsAppConfig(config)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Social Media Scraping ──────────────────────────────────────────────
  ipcMain.handle('social:scrapeLinkedIn', async (_, { linkedinUrl }) => {
    try {
      const { scrapeLinkedInCompany } = await import('../services/social-scraper')
      const data = await scrapeLinkedInCompany(linkedinUrl)
      return { success: !!data, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:scrapeTwitter', async (_, { username }) => {
    try {
      const { scrapeTwitterProfile } = await import('../services/social-scraper')
      const data = await scrapeTwitterProfile(username)
      return { success: !!data, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:scrapeCrunchbase', async (_, { crunchbaseUrl }) => {
    try {
      const { scrapeCrunchbase } = await import('../services/social-scraper')
      const data = await scrapeCrunchbase(crunchbaseUrl)
      return { success: !!data, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:enrichLead', async (_, { leadId, linkedinUrl, twitterUsername, crunchbaseUrl }) => {
    try {
      const { enrichLeadFromSocial } = await import('../services/social-scraper')
      const result = await enrichLeadFromSocial(leadId, { linkedinUrl, twitterUsername, crunchbaseUrl })
      return { success: !!result, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:scrapeAndEnrich', async (_, { leadId, companyName, website }) => {
    try {
      const { scrapeSocialProfiles } = await import('../services/social-scraper')
      const result = await scrapeSocialProfiles(leadId, companyName, website)
      return { success: !!result, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:history', async (_, { leadId }) => {
    try {
      const { getSocialEnrichmentHistory } = await import('../services/social-scraper')
      const history = await getSocialEnrichmentHistory(leadId)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('social:stats', async () => {
    try {
      const { getSocialEnrichmentStats } = await import('../services/social-scraper')
      const stats = await getSocialEnrichmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Dynamic Email Personalization ─────────────────────────────────────
  ipcMain.handle('personalization:getMergeTags', async () => {
    try {
      const { getMergeTags, getMergeTagCategories } = await import('../services/personalization')
      return { success: true, tags: getMergeTags(), categories: getMergeTagCategories() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:validateTemplate', async (_, { template }) => {
    try {
      const { validateTemplate } = await import('../services/personalization')
      const result = validateTemplate(template)
      return { success: true, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:personalize', async (_, { template, leadData, senderData, customFields }) => {
    try {
      const { personalizeEmail } = await import('../services/personalization')
      const result = personalizeEmail(template.subject || '', template.body || '', leadData, senderData, customFields)
      return { success: true, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:preview', async (_, { template, sampleData }) => {
    try {
      const { generatePersonalizationPreview } = await import('../services/personalization')
      const preview = generatePersonalizationPreview(template, sampleData)
      return { success: true, preview }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:getProfile', async (_, { leadData, customFields }) => {
    try {
      const { getPersonalizationProfile, buildPersonalizationData } = await import('../services/personalization')
      const profile = getPersonalizationProfile(leadData, customFields)
      const data = buildPersonalizationData(profile)
      return { success: true, profile, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:saveCustomField', async (_, field) => {
    try {
      const { saveCustomField } = await import('../services/personalization')
      saveCustomField(field)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:getCustomFields', async () => {
    try {
      const { getCustomFields } = await import('../services/personalization')
      const fields = getCustomFields()
      return { success: true, fields }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:deleteCustomField', async (_, { key }) => {
    try {
      const { deleteCustomField } = await import('../services/personalization')
      deleteCustomField(key)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Compliance & Consent Management ───────────────────────────────────
  ipcMain.handle('compliance:recordConsent', async (_, consent) => {
    try {
      const { recordConsent } = await import('../services/compliance')
      const record = recordConsent(consent)
      return { success: true, record }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:checkConsent', async (_, { email, phone, consentTypes }) => {
    try {
      const { checkConsent } = await import('../services/compliance')
      const records = await checkConsent(email, phone, consentTypes || ['email_marketing'])
      const hasConsent = records.some(r => r.status === 'granted' && (!r.expiresAt || r.expiresAt > Date.now()))
      return { success: true, hasConsent, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:withdrawConsent', async (_, { leadId, consentType }) => {
    try {
      const { withdrawConsent } = await import('../services/compliance')
      const record = await withdrawConsent(leadId, consentType)
      return { success: !!record, record }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:createDSR', async (_, { leadId, requestType, notes }) => {
    try {
      const { createDataSubjectRequest } = await import('../services/compliance')
      const request = await createDataSubjectRequest({ leadId, requestType, notes })
      return { success: true, request }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:processDSR', async (_, { requestId }) => {
    try {
      const { processDataSubjectRequest } = await import('../services/compliance')
      const request = await processDataSubjectRequest(requestId)
      return { success: !!request, request }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:getDSRs', async (_, { leadId }) => {
    try {
      const { getDataSubjectRequests } = await import('../services/compliance')
      const requests = await getDataSubjectRequests(leadId)
      return { success: true, requests }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:runCheck', async (_, { framework }) => {
    try {
      const { runComplianceCheck } = await import('../services/compliance')
      const report = await runComplianceCheck(framework || 'GDPR')
      return { success: true, report }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:getConsentRecords', async (_, { consentTypes }) => {
    try {
      const { getConsentRecords } = await import('../services/compliance')
      const records = await getConsentRecords(consentTypes)
      return { success: true, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:generateConsentText', async (_, { consentType, framework }) => {
    try {
      const { generateConsentText } = await import('../services/compliance')
      const text = generateConsentText(consentType, framework)
      return { success: true, text }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Webhooks & Zapier Integrations ────────────────────────────────────
  ipcMain.handle('webhooks:create', async (_, endpoint) => {
    try {
      const { createWebhookEndpoint, saveWebhookEndpoint } = await import('../services/webhooks')
      const newEndpoint = createWebhookEndpoint(endpoint)
      await saveWebhookEndpoint(newEndpoint)
      return { success: true, endpoint: newEndpoint }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:list', async () => {
    try {
      const { getWebhookEndpoints } = await import('../services/webhooks')
      const endpoints = getWebhookEndpoints()
      return { success: true, endpoints }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:get', async (_, { endpointId }) => {
    try {
      const { getWebhookEndpoint } = await import('../services/webhooks')
      const endpoint = getWebhookEndpoint(endpointId)
      return { success: !!endpoint, endpoint }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:update', async (_, endpoint) => {
    try {
      const { saveWebhookEndpoint } = await import('../services/webhooks')
      const success = await saveWebhookEndpoint(endpoint)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:delete', async (_, { endpointId }) => {
    try {
      const { deleteWebhookEndpoint } = await import('../services/webhooks')
      const success = await deleteWebhookEndpoint(endpointId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:trigger', async (_, { event, data }) => {
    try {
      const { triggerWebhook } = await import('../services/webhooks')
      await triggerWebhook(event, data)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:test', async (_, { endpointId }) => {
    try {
      const { testWebhook } = await import('../services/webhooks')
      const log = await testWebhook(endpointId)
      return { success: log.success, log }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:logs', async (_, { endpointId, limit }) => {
    try {
      const { getWebhookLogs } = await import('../services/webhooks')
      const logs = await getWebhookLogs(endpointId, limit || 100)
      return { success: true, logs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:stats', async () => {
    try {
      const { getWebhookStats } = await import('../services/webhooks')
      const stats = await getWebhookStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:zapierTemplates', async () => {
    try {
      const { getZapierTemplates } = await import('../services/webhooks')
      const templates = getZapierTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:createZapier', async (_, { zapierHookId, events }) => {
    try {
      const { createZapierWebhook } = await import('../services/webhooks')
      const endpoint = await createZapierWebhook(zapierHookId, events || ['lead.created', 'email.replied'])
      return { success: true, endpoint }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:getEventCategories', async () => {
    try {
      const { getWebhookEventCategories } = await import('../services/webhooks')
      const categories = getWebhookEventCategories()
      return { success: true, categories }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Predictive Lead Scoring ───────────────────────────────────────────
  ipcMain.handle('predictive:scoreLead', async (_, { leadId }) => {
    try {
      const { calculatePredictiveScore } = await import('../services/predictive-scoring')
      const score = calculatePredictiveScore(leadId)
      return { success: !!score, score }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:batchScore', async (_, { leadIds }) => {
    try {
      const { batchCalculatePredictiveScores } = await import('../services/predictive-scoring')
      const scores = await batchCalculatePredictiveScores(leadIds)
      return { success: true, scores }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:hotLeads', async (_, { threshold }) => {
    try {
      const { getHotLeads } = await import('../services/predictive-scoring')
      const leads = await getHotLeads(threshold || 70)
      return { success: true, leads }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:nurtureLeads', async () => {
    try {
      const { getLeadsToNurture } = await import('../services/predictive-scoring')
      const leads = await getLeadsToNurture()
      return { success: true, leads }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:patterns', async () => {
    try {
      const { getConversionPatterns } = await import('../services/predictive-scoring')
      const patterns = getConversionPatterns()
      return { success: true, patterns }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:accuracy', async () => {
    try {
      const { getPredictionAccuracy } = await import('../services/predictive-scoring')
      const accuracy = await getPredictionAccuracy()
      return { success: true, accuracy }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:recordAccuracy', async (_, { leadId, predictedScore, actualStatus }) => {
    try {
      const { recordPredictionAccuracy } = await import('../services/predictive-scoring')
      await recordPredictionAccuracy(leadId, predictedScore, actualStatus)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:trend', async (_, { days }) => {
    try {
      const { getLeadScoringTrend } = await import('../services/predictive-scoring')
      const trend = await getLeadScoringTrend(days || 30)
      return { success: true, trend }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:topSources', async () => {
    try {
      const { getTopConversionSources } = await import('../services/predictive-scoring')
      const sources = await getTopConversionSources()
      return { success: true, sources }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:worstSources', async () => {
    try {
      const { getWorstConversionSources } = await import('../services/predictive-scoring')
      const sources = await getWorstConversionSources()
      return { success: true, sources }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Smart Follow-Up Suggestions ──────────────────────────────────────
  ipcMain.handle('followup:getSuggestions', async (_, { leadId }) => {
    try {
      const { getFollowUpSuggestionsForLead } = await import('../services/follow-up-suggestions')
      const suggestions = await getFollowUpSuggestionsForLead(leadId)
      return { success: true, suggestions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:getTopActions', async (_, { limit }) => {
    try {
      const { getTopSuggestedActions } = await import('../services/follow-up-suggestions')
      const actions = await getTopSuggestedActions(limit || 20)
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:markCompleted', async (_, { suggestionId }) => {
    try {
      const { markSuggestionCompleted } = await import('../services/follow-up-suggestions')
      const success = await markSuggestionCompleted(suggestionId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:getStats', async () => {
    try {
      const { getFollowUpStats } = await import('../services/follow-up-suggestions')
      const stats = await getFollowUpStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('followup:getRules', async () => {
    try {
      const { getFollowUpRules } = await import('../services/follow-up-suggestions')
      const rules = getFollowUpRules()
      return { success: true, rules }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Advanced A/B Testing ─────────────────────────────────────────────
  ipcMain.handle('abtest:create', async (_, test) => {
    try {
      const { createABTest, saveABTest } = await import('../services/ab-testing')
      const newTest = createABTest(test)
      await saveABTest(newTest)
      return { success: true, test: newTest }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:list', async () => {
    try {
      const { getABTests } = await import('../services/ab-testing')
      const tests = getABTests()
      return { success: true, tests }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:get', async (_, { testId }) => {
    try {
      const { getABTest } = await import('../services/ab-testing')
      const test = getABTest(testId)
      return { success: !!test, test }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:start', async (_, { testId }) => {
    try {
      const { startABTest } = await import('../services/ab-testing')
      const success = await startABTest(testId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:pause', async (_, { testId }) => {
    try {
      const { pauseABTest } = await import('../services/ab-testing')
      const success = await pauseABTest(testId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:complete', async (_, { testId }) => {
    try {
      const { completeABTest } = await import('../services/ab-testing')
      const success = await completeABTest(testId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:recordEvent', async (_, { testId, variantId, event }) => {
    try {
      const { recordABTestEvent } = await import('../services/ab-testing')
      recordABTestEvent(testId, variantId, event)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:getResults', async (_, { testId }) => {
    try {
      const { getABTestResults } = await import('../services/ab-testing')
      const results = getABTestResults(testId)
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:getNextVariant', async (_, { testId }) => {
    try {
      const { getNextVariant } = await import('../services/ab-testing')
      const variant = getNextVariant(getABTest(testId)!)
      return { success: !!variant, variant }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:stats', async () => {
    try {
      const { getABTestStats } = await import('../services/ab-testing')
      const stats = await getABTestStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:history', async (_, { limit }) => {
    try {
      const { getABTestHistory } = await import('../services/ab-testing')
      const history = await getABTestHistory(limit || 50)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Lead Nurturing Workflows ─────────────────────────────────────────
  ipcMain.handle('nurture:createWorkflow', async (_, workflow) => {
    try {
      const { createNurtureWorkflow, saveNurtureWorkflow } = await import('../services/nurture-workflows')
      const newWorkflow = createNurtureWorkflow(workflow)
      await saveNurtureWorkflow(newWorkflow)
      return { success: true, workflow: newWorkflow }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:listWorkflows', async () => {
    try {
      const { getNurtureWorkflows } = await import('../services/nurture-workflows')
      const workflows = getNurtureWorkflows()
      return { success: true, workflows }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getWorkflow', async (_, { workflowId }) => {
    try {
      const { getNurtureWorkflow } = await import('../services/nurture-workflows')
      const workflow = getNurtureWorkflow(workflowId)
      return { success: !!workflow, workflow }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:updateWorkflow', async (_, workflow) => {
    try {
      const { saveNurtureWorkflow } = await import('../services/nurture-workflows')
      const success = await saveNurtureWorkflow(workflow)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:deleteWorkflow', async (_, { workflowId }) => {
    try {
      const { deleteNurtureWorkflow } = await import('../services/nurture-workflows')
      const success = await deleteNurtureWorkflow(workflowId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:startWorkflow', async (_, { workflowId }) => {
    try {
      const { updateNurtureWorkflowStatus } = await import('../services/nurture-workflows')
      const success = await updateNurtureWorkflowStatus(workflowId, 'active')
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:pauseWorkflow', async (_, { workflowId }) => {
    try {
      const { updateNurtureWorkflowStatus } = await import('../services/nurture-workflows')
      const success = await updateNurtureWorkflowStatus(workflowId, 'paused')
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:enrollLead', async (_, { leadId, workflowId }) => {
    try {
      const { enrollLeadInWorkflow } = await import('../services/nurture-workflows')
      const enrollment = await enrollLeadInWorkflow(leadId, workflowId)
      return { success: !!enrollment, enrollment }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:checkTriggers', async (_, { leadId, triggerType, data }) => {
    try {
      const { checkNurtureTriggers } = await import('../services/nurture-workflows')
      await checkNurtureTriggers(leadId, triggerType, data)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:processQueue', async () => {
    try {
      const { processNurtureQueue } = await import('../services/nurture-workflows')
      await processNurtureQueue()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getEnrollments', async (_, { leadId, workflowId }) => {
    try {
      const { getEnrollmentsForLead, getEnrollmentsForWorkflow } = await import('../services/nurture-workflows')
      let enrollments: any[] = []
      if (leadId) enrollments = getEnrollmentsForLead(leadId)
      else if (workflowId) enrollments = getEnrollmentsForWorkflow(workflowId)
      else enrollments = getEnrollmentsForLead('')
      return { success: true, enrollments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getStats', async () => {
    try {
      const { getNurtureStats } = await import('../services/nurture-workflows')
      const stats = await getNurtureStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('nurture:getDefaults', async () => {
    try {
      const { getDefaultWorkflows } = await import('../services/nurture-workflows')
      const workflows = await getDefaultWorkflows()
      return { success: true, workflows }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Revenue Forecasting ──────────────────────────────────────────────
  ipcMain.handle('revenue:forecast', async (_, options) => {
    try {
      const { calculateRevenueForecast } = await import('../services/revenue-forecasting')
      const forecast = calculateRevenueForecast(options)
      return { success: true, forecast }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:historical', async (_, { limit }) => {
    try {
      const { getHistoricalForecasts } = await import('../services/revenue-forecasting')
      const forecasts = await getHistoricalForecasts(limit || 12)
      return { success: true, forecasts }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:saveForecast', async (_, forecast) => {
    try {
      const { saveForecast } = await import('../services/revenue-forecasting')
      await saveForecast(forecast)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:recordActual', async (_, { leadId, amount }) => {
    try {
      const { recordActualRevenue } = await import('../services/revenue-forecasting')
      await recordActualRevenue(leadId, amount)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:targets', async () => {
    try {
      const { getRevenueTargets } = await import('../services/revenue-forecasting')
      const targets = await getRevenueTargets()
      return { success: true, targets }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:setTargets', async (_, targets) => {
    try {
      const { setRevenueTargets } = await import('../services/revenue-forecasting')
      setRevenueTargets(targets)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:winRates', async () => {
    try {
      const { getWinRateBySource, getAverageDealValue } = await import('../services/revenue-forecasting')
      const db_leads = await import('../db/schema').then(m => m.leads)
      const { select } = await import('drizzle-orm')
      const allLeads = await select().from(db_leads).all()
      const sources = [...new Set(allLeads.map(l => l.leadSource).filter(Boolean))]
      const winRates = sources.map(source => ({ source, winRate: Math.round(getWinRateBySource(source, allLeads) * 100) }))
      return { success: true, winRates, avgDealValue: getAverageDealValue(allLeads) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:velocity', async () => {
    try {
      const { getPipelineVelocity } = await import('../services/revenue-forecasting')
      const db_leads = await import('../db/schema').then(m => m.leads)
      const { select } = await import('drizzle-orm')
      const allLeads = await select().from(db_leads).all()
      const velocity = getPipelineVelocity(allLeads)
      return { success: true, velocity }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:byMonth', async (_, { months }) => {
    try {
      const { getRevenueByMonth } = await import('../services/revenue-forecasting')
      const db_leads = await import('../db/schema').then(m => m.leads)
      const { select } = await import('drizzle-orm')
      const allLeads = await select().from(db_leads).all()
      const byMonth = getRevenueByMonth(allLeads, months || 6)
      return { success: true, byMonth }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Competitor Intelligence ─────────────────────────────────────────
  ipcMain.handle('competitor:create', async (_, competitor) => {
    try {
      const { createCompetitor, saveCompetitor } = await import('../services/competitor-intelligence')
      const newCompetitor = createCompetitor(competitor)
      await saveCompetitor(newCompetitor)
      return { success: true, competitor: newCompetitor }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:list', async () => {
    try {
      const { getCompetitors } = await import('../services/competitor-intelligence')
      const competitors = getCompetitors()
      return { success: true, competitors }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:get', async (_, { competitorId }) => {
    try {
      const { getCompetitor } = await import('../services/competitor-intelligence')
      const competitor = getCompetitor(competitorId)
      return { success: !!competitor, competitor }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:update', async (_, competitor) => {
    try {
      const { saveCompetitor } = await import('../services/competitor-intelligence')
      const success = await saveCompetitor(competitor)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:delete', async (_, { competitorId }) => {
    try {
      const { deleteCompetitor } = await import('../services/competitor-intelligence')
      const success = await deleteCompetitor(competitorId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:scanEmails', async () => {
    try {
      const { scanEmailsForCompetitors } = await import('../services/competitor-intelligence')
      const mentions = await scanEmailsForCompetitors()
      return { success: true, mentions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:detectMentions', async (_, { content, competitorId }) => {
    try {
      const { detectCompetitorMentions } = await import('../services/competitor-intelligence')
      const matches = detectCompetitorMentions(content, competitorId)
      return { success: true, matches }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getMentions', async (_, { competitorId, leadId }) => {
    try {
      const { getCompetitorMentions, getMentionsForLead } = await import('../services/competitor-intelligence')
      let mentions: any[] = []
      if (competitorId) mentions = getCompetitorMentions(competitorId)
      else if (leadId) mentions = getMentionsForLead(leadId)
      return { success: true, mentions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getInsight', async (_, { competitorId }) => {
    try {
      const { getCompetitorInsight } = await import('../services/competitor-intelligence')
      const insight = getCompetitorInsight(competitorId)
      return { success: !!insight, insight }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getAllInsights', async () => {
    try {
      const { getAllCompetitorInsights } = await import('../services/competitor-intelligence')
      const insights = getAllCompetitorInsights()
      return { success: true, insights }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:getStats', async () => {
    try {
      const { getCompetitorStats } = await import('../services/competitor-intelligence')
      const stats = await getCompetitorStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('competitor:addDefaults', async () => {
    try {
      const { addDefaultCompetitors } = await import('../services/competitor-intelligence')
      await addDefaultCompetitors()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Meeting Notes & Action Items ────────────────────────────────────
  ipcMain.handle('meeting:create', async (_, note) => {
    try {
      const { createMeetingNote, saveMeetingNote } = await import('../services/meeting-notes')
      const newNote = createMeetingNote(note)
      await saveMeetingNote(newNote)
      return { success: true, note: newNote }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:list', async (_, { leadId }) => {
    try {
      const { getMeetingNotes } = await import('../services/meeting-notes')
      const notes = getMeetingNotes(leadId)
      return { success: true, notes }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:get', async (_, { meetingId }) => {
    try {
      const { getMeetingNote } = await import('../services/meeting-notes')
      const note = getMeetingNote(meetingId)
      return { success: !!note, note }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:update', async (_, note) => {
    try {
      const { saveMeetingNote } = await import('../services/meeting-notes')
      const success = await saveMeetingNote(note)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:delete', async (_, { meetingId }) => {
    try {
      const { deleteMeetingNote } = await import('../services/meeting-notes')
      const success = await deleteMeetingNote(meetingId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:generateSummary', async (_, { meetingId }) => {
    try {
      const { generateMeetingSummary } = await import('../services/meeting-notes')
      const summary = generateMeetingSummary(meetingId)
      return { success: !!summary, summary }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:createAction', async (_, item) => {
    try {
      const { createActionItem, saveActionItem } = await import('../services/meeting-notes')
      const newItem = createActionItem(item)
      await saveActionItem(newItem)
      return { success: true, item: newItem }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:getActions', async (_, { meetingId, leadId }) => {
    try {
      const { getActionItems } = await import('../services/meeting-notes')
      const items = getActionItems(meetingId, leadId)
      return { success: true, items }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:updateActionStatus', async (_, { actionId, status }) => {
    try {
      const { updateActionItemStatus } = await import('../services/meeting-notes')
      const success = await updateActionItemStatus(actionId, status)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:deleteAction', async (_, { actionId }) => {
    try {
      const { deleteActionItem } = await import('../services/meeting-notes')
      const success = await deleteActionItem(actionId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:getStats', async () => {
    try {
      const { getMeetingStats } = await import('../services/meeting-notes')
      const stats = await getMeetingStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:upcomingActions', async (_, { limit }) => {
    try {
      const { getUpcomingActions } = await import('../services/meeting-notes')
      const actions = await getUpcomingActions(limit || 20)
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:overdueActions', async () => {
    try {
      const { getOverdueActions } = await import('../services/meeting-notes')
      const actions = await getOverdueActions()
      return { success: true, actions }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('meeting:recent', async (_, { limit }) => {
    try {
      const { getRecentMeetings } = await import('../services/meeting-notes')
      const meetings = await getRecentMeetings(limit || 20)
      return { success: true, meetings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Proposal Builder ────────────────────────────────────────────────
  ipcMain.handle('proposal:createTemplate', async (_, template) => {
    try {
      const { createProposalTemplate, saveProposalTemplate } = await import('../services/proposal-builder')
      const newTemplate = createProposalTemplate(template)
      await saveProposalTemplate(newTemplate)
      return { success: true, template: newTemplate }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:listTemplates', async () => {
    try {
      const { getProposalTemplates } = await import('../services/proposal-builder')
      const templates = getProposalTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:getTemplate', async (_, { templateId }) => {
    try {
      const { getProposalTemplate } = await import('../services/proposal-builder')
      const template = getProposalTemplate(templateId)
      return { success: !!template, template }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:deleteTemplate', async (_, { templateId }) => {
    try {
      const { deleteProposalTemplate } = await import('../services/proposal-builder')
      const success = await deleteProposalTemplate(templateId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:create', async (_, proposal) => {
    try {
      const { createProposal, saveProposal } = await import('../services/proposal-builder')
      const newProposal = createProposal(proposal)
      await saveProposal(newProposal)
      return { success: true, proposal: newProposal }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:list', async (_, { leadId }) => {
    try {
      const { getProposals } = await import('../services/proposal-builder')
      const proposals = getProposals(leadId)
      return { success: true, proposals }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:get', async (_, { proposalId }) => {
    try {
      const { getProposal } = await import('../services/proposal-builder')
      const proposal = getProposal(proposalId)
      return { success: !!proposal, proposal }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:updateStatus', async (_, { proposalId, status }) => {
    try {
      const { updateProposalStatus } = await import('../services/proposal-builder')
      const success = await updateProposalStatus(proposalId, status)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:delete', async (_, { proposalId }) => {
    try {
      const { deleteProposal } = await import('../services/proposal-builder')
      const success = await deleteProposal(proposalId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:getStats', async () => {
    try {
      const { getProposalStats } = await import('../services/proposal-builder')
      const stats = await getProposalStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:getDefaults', async () => {
    try {
      const { getDefaultTemplates } = await import('../services/proposal-builder')
      const templates = await getDefaultTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('proposal:calculatePricing', async (_, options) => {
    try {
      const { calculateProposalPricing } = await import('../services/proposal-builder')
      const total = calculateProposalPricing(options.basePrice, options.rules || [], options.quantity)
      return { success: true, total }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Referral Program Tracker ────────────────────────────────────────
  ipcMain.handle('referral:createProgram', async (_, program) => {
    try {
      const { createReferralProgram, saveReferralProgram } = await import('../services/referral-tracker')
      const newProgram = createReferralProgram(program)
      await saveReferralProgram(newProgram)
      return { success: true, program: newProgram }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:listPrograms', async () => {
    try {
      const { getReferralPrograms } = await import('../services/referral-tracker')
      const programs = getReferralPrograms()
      return { success: true, programs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:getProgram', async (_, { programId }) => {
    try {
      const { getReferralProgram } = await import('../services/referral-tracker')
      const program = getReferralProgram(programId)
      return { success: !!program, program }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:deleteProgram', async (_, { programId }) => {
    try {
      const { deleteReferralProgram } = await import('../services/referral-tracker')
      const success = await deleteReferralProgram(programId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:create', async (_, referral) => {
    try {
      const { createReferral, saveReferral } = await import('../services/referral-tracker')
      const newReferral = createReferral(referral)
      await saveReferral(newReferral)
      return { success: true, referral: newReferral }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:list', async (_, { programId, referrerId }) => {
    try {
      const { getReferrals } = await import('../services/referral-tracker')
      const referrals = getReferrals(programId, referrerId)
      return { success: true, referrals }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:updateStatus', async (_, { referralId, status, convertedAt }) => {
    try {
      const { updateReferralStatus } = await import('../services/referral-tracker')
      const success = await updateReferralStatus(referralId, status, convertedAt)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:issueReward', async (_, { referralId }) => {
    try {
      const { issueReferralReward } = await import('../services/referral-tracker')
      const success = await issueReferralReward(referralId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:delete', async (_, { referralId }) => {
    try {
      const { deleteReferral } = await import('../services/referral-tracker')
      const success = await deleteReferral(referralId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:getStats', async () => {
    try {
      const { getReferralStats } = await import('../services/referral-tracker')
      const stats = await getReferralStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:getDefaults', async () => {
    try {
      const { getDefaultPrograms } = await import('../services/referral-tracker')
      const programs = await getDefaultPrograms()
      return { success: true, programs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:getForLead', async (_, { leadId }) => {
    try {
      const { getReferralsForLead } = await import('../services/referral-tracker')
      const data = await getReferralsForLead(leadId)
      return { success: true, ...data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('referral:checkExpired', async () => {
    try {
      const { checkExpiredReferrals } = await import('../services/referral-tracker')
      const count = await checkExpiredReferrals()
      return { success: true, count }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Advanced Segmentation Engine ───────────────────────────────────
  ipcMain.handle('segment:create', async (_, segment) => {
    try {
      const { createSegment, saveSegment } = await import('../services/segmentation-engine')
      const newSegment = createSegment(segment)
      await saveSegment(newSegment)
      return { success: true, segment: newSegment }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:list', async () => {
    try {
      const { getSegments } = await import('../services/segmentation-engine')
      const segments = getSegments()
      return { success: true, segments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:get', async (_, { segmentId }) => {
    try {
      const { getSegment } = await import('../services/segmentation-engine')
      const segment = getSegment(segmentId)
      return { success: !!segment, segment }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:update', async (_, segment) => {
    try {
      const { saveSegment } = await import('../services/segmentation-engine')
      const success = await saveSegment(segment)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:delete', async (_, { segmentId }) => {
    try {
      const { deleteSegment } = await import('../services/segmentation-engine')
      const success = await deleteSegment(segmentId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getMembers', async (_, { segmentId }) => {
    try {
      const { getSegmentMembers } = await import('../services/segmentation-engine')
      const members = await getSegmentMembers(segmentId)
      return { success: true, members }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:refresh', async () => {
    try {
      const { refreshAllSegments } = await import('../services/segmentation-engine')
      const results = await refreshAllSegments()
      return { success: true, results: Object.fromEntries(results) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getStats', async () => {
    try {
      const { getSegmentStats } = await import('../services/segmentation-engine')
      const stats = await getSegmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getDefaults', async () => {
    try {
      const { getDefaultSegments } = await import('../services/segmentation-engine')
      const segments = await getDefaultSegments()
      return { success: true, segments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:evaluate', async (_, { leadId, rule }) => {
    try {
      const { evaluateRule } = await import('../services/segmentation-engine')
      const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
      const result = lead ? evaluateRule(lead, rule) : false
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:createSmartList', async (_, list) => {
    try {
      const { createSmartList, saveSmartList } = await import('../services/segmentation-engine')
      const newList = createSmartList(list)
      await saveSmartList(newList)
      return { success: true, list: newList }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getSmartLists', async () => {
    try {
      const { getSmartLists } = await import('../services/segmentation-engine')
      const lists = getSmartLists()
      return { success: true, lists }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getSmartListMembers', async (_, { listId }) => {
    try {
      const { getSmartListMembers } = await import('../services/segmentation-engine')
      const members = await getSmartListMembers(listId)
      return { success: true, members }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}