import { ipcMain } from 'electron'
import Store from 'electron-store'
import { leads, emailAccounts, jobQueue, emailSequences, workflows } from '../../db/schema'
import { eq } from 'drizzle-orm'
import { AutomationService } from '../../services/automation'
import { ScraperService } from '../../services/scraper'
import { executeDomainCrawl } from '../../services/crawler'
import { JobQueue } from '../../job-queue'
import { getSequences, createSequence, advanceSequence } from '../../services/email-sequences'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupAutomationHandlers(container: any, db: any) {
  const queue = (global as any).jobQueue || new JobQueue()

  ipcMain.handle('automation:save', async (_, { nodes, connections, active }) => {
    try {
      const workflowData = { nodes, connections, active }
      store.set('automations', workflowData)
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

  ipcMain.handle('automation:load', async () => {
    try {
      const stored = store.get('automations') as any
      if (stored && stored.nodes && stored.nodes.length > 0) return stored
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

  ipcMain.handle('automation:scrape', async (_, { url }) => {
    try {
      const result = await ScraperService.scrapeWebsite(url)
      return result
    } catch (err: any) {
      return { success: false, contacts: [], error: err.message }
    }
  })

  ipcMain.handle('automation:crawl', async (_, { domain }) => {
    try {
      const result = await executeDomainCrawl(domain)
      return result
    } catch (err: any) {
      return {
        domain,
        urlsCrawled: 0,
        leadsFound: 0,
        status: 'failed',
        error: err.message,
        leads: []
      }
    }
  })

  ipcMain.handle('automation:enrich', async (_, { leadId }) => {
    try {
      const result = await ScraperService.enrichLead(leadId)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:start', async (_, { workflowId, leadId }) => {
    try {
      const workflow = await db
        .select()
        .from(workflows)
        .where(eq(workflows.id, workflowId))
        .limit(1)
      if (!workflow.length) return { success: false, error: 'Workflow not found' }
      const wf = workflow[0]
      const nodes = JSON.parse(wf.nodesJson)
      const connections = JSON.parse(wf.connectionsJson)
      const { WorkflowEngine } = await import('../../services/workflow-engine')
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

  ipcMain.handle('automation:sendEmail', async (_, { leadId, template }) => {
    try {
      const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
      if (!lead) return { success: false, error: 'Lead not found' }
      const activeAccount = await db
        .select()
        .from(emailAccounts)
        .where(eq(emailAccounts.status, 'active'))
        .limit(1)
      if (!activeAccount.length) return { success: false, error: 'No active email account' }
      const account = activeAccount[0]
      const { MailEngine } = await import('../../services/mail-engine')
      const engine = new MailEngine()
      const result = await engine.send(account.id, {
        to: lead.email || '',
        subject: template.subject,
        body: template.body,
        leadId
      })
      if (result.ok) {
        await db
          .update(leads)
          .set({ status: 'Contacted', updatedAt: Date.now() })
          .where(eq(leads.id, leadId))
      }
      return {
        success: result.ok,
        error: result.ok ? undefined : result.error || 'Email send failed'
      }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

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

  ipcMain.handle('automation:createSequence', async (_, { leadId, accountId, name, steps }) => {
    try {
      const seq = await createSequence({ leadId, accountId, name, steps })
      return { success: true, sequence: seq }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:advanceSequence', async (_, { sequenceId }) => {
    try {
      const seq = await advanceSequence(sequenceId)
      return { success: true, sequence: seq }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:getSequences', async (_, { leadId }) => {
    try {
      const sequences = await getSequences(leadId)
      return { success: true, sequences }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:stats', async () => {
    try {
      const allLeads = await db.select().from(leads)
      const allSequences = await db.select().from(emailSequences)
      const allJobs = await db.select().from(jobQueue)
      const contacted = allLeads.filter((l) => l.status === 'Contacted').length
      const replied = allLeads.filter((l) => l.status === 'Replied').length
      const won = allLeads.filter((l) => l.status === 'Won').length
      const lost = allLeads.filter((l) => l.status === 'Lost').length
      return {
        success: true,
        stats: {
          totalLeads: allLeads.length,
          contacted,
          replied,
          won,
          lost,
          sequences: allSequences.length,
          queuedJobs: allJobs.length
        }
      }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:analytics', async (_, { campaignId } = {}) => {
    try {
      const { generateCampaignAnalytics } = await import('../../services/automation-extension')
      const analytics = await generateCampaignAnalytics(campaignId)
      return { success: true, analytics }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:bulkDeliverability', async (_, { emails }) => {
    try {
      const { bulkCheckDeliverability } = await import('../../services/deliverability')
      const results = await bulkCheckDeliverability(emails || [])
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:checkDeliverability', async (_, { email }) => {
    try {
      const { checkEmailDeliverability } = await import('../../services/deliverability')
      const result = await checkEmailDeliverability(email)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:checkReplies', async () => {
    try {
      const { checkReplySentiments } = await import('../../services/automation-extension')
      const result = await checkReplySentiments()
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:checkReputation', async (_, { domain }) => {
    try {
      const { checkDomainReputation } = await import('../../services/automation-extension')
      const result = await checkDomainReputation(domain)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:detectLanguage', async (_, { text }) => {
    try {
      const { detectLanguage } = await import('../../services/automation-extension')
      const result = await detectLanguage(text)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:processReply', async (_, { leadId, message }) => {
    try {
      const { processAutoReply } = await import('../../services/automation-extension')
      const result = await processAutoReply(leadId, message)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:rotateAccount', async (_, { leadId }) => {
    try {
      const { rotateEmailAccount } = await import('../../services/automation-extension')
      const result = await rotateEmailAccount(leadId)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // ─── Run Automation Pipeline (Scrape → Enrich → Email → Follow-up) ──
  ipcMain.handle('automation:runPipeline', async (_, { domain, leadId }) => {
    try {
      const results: any = { scrape: null, enrich: null, email: null, sequence: null }

      if (domain) {
        const scrapeResult = await ScraperService.scrapeWebsite(domain)
        results.scrape = scrapeResult
        if (scrapeResult.success && leadId) {
          results.enrich = await ScraperService.enrichLead(leadId)
        }
      }

      let activeAccount: any = null
      if (leadId) {
        const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
        if (lead && lead.email) {
          const accounts = await db
            .select()
            .from(emailAccounts)
            .where(eq(emailAccounts.status, 'active'))
            .limit(1)
          if (accounts.length) {
            activeAccount = accounts[0]
            const { MailEngine } = await import('../../services/mail-engine')
            const engine = new MailEngine()
            const result = await engine.send(activeAccount.id, {
              to: lead.email,
              subject: 'Following up on our connection',
              body: `Hi,\n\nI wanted to reach out regarding ${lead.businessName}. I believe there's a strong opportunity to work together.\n\nWould you be open to a brief conversation?\n\nBest regards`,
              leadId
            })
            if (result.ok) {
              await db
                .update(leads)
                .set({ status: 'Contacted', updatedAt: Date.now() })
                .where(eq(leads.id, leadId))
              results.email = { success: true }
            } else {
              results.email = { success: false, error: result.error || 'Send failed' }
            }
          }
        }
      }

      if (leadId && activeAccount) {
        results.sequence = await createSequence({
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
      }

      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:scheduleMeeting', async (_, { leadId, durationMinutes }) => {
    try {
      const { scheduleMeeting } = await import('../../services/automation-extension')
      const result = await scheduleMeeting(leadId, durationMinutes)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:startWarmUp', async (_, { accountId, config }) => {
    try {
      const { startWarmUpSequence } = await import('../../services/automation-extension')
      await startWarmUpSequence(accountId, config)
      return { success: true, message: 'Warm-up sequence started' }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:syncCRM', async (_, { leadId, crmType }) => {
    try {
      const { syncLeadToCRM } = await import('../../services/automation-extension')
      const result = await syncLeadToCRM(leadId, crmType || 'hubspot')
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('automation:linkedin', async (_, { leadId, profileUrl }) => {
    try {
      const { enrichLeadLinkedIn } = await import('../../services/automation-extension')
      const result = await enrichLeadLinkedIn(leadId, profileUrl)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
