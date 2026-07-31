import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { CampaignService } from './campaign'

import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export class AutomationService {
  /**
   * Action when a new lead is added: schedule enrichment
   */
  static async handleNewLead(leadId: string, queue: any): Promise<void> {
    console.log(`[Automation] Triggered handleNewLead for lead: ${leadId}`)
    await queue.enqueue({
      type: 'lead:enrich',
      payload: { leadId }
    })
  }

  /**
   * Action when lead enrichment is completed: evaluate score and trigger outreach if qualified
   */
  static async handleLeadEnriched(leadId: string, queue: any): Promise<void> {
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return

    console.log(
      `[Automation] Evaluating lead: ${lead.businessName} (Score: ${lead.enrichmentScore})`
    )

    // Check if visual workflow exists in store
    const workflow: any = store.get('automations')
    if (workflow && workflow.nodes && workflow.nodes.length > 0) {
      console.log('[Automation Engine] Parsing visual workflow configuration...')
      
      const condition = workflow.nodes.find((n: any) => n.type === 'condition')
      const delayNode = workflow.nodes.find((n: any) => n.type === 'delay')
      const emailNode = workflow.nodes.find((n: any) => n.type === 'email')
      
      let scoreThreshold = 40
      if (condition) {
        const match = condition.subtitle.match(/(\d+)/)
        if (match) {
          scoreThreshold = parseInt(match[1], 10)
        }
      }
      
      if (lead.enrichmentScore && lead.enrichmentScore >= scoreThreshold) {
        let delayMs = 0
        if (delayNode) {
          const match = delayNode.subtitle.match(/(\d+)\s*(day|hour|min)/i)
          if (match) {
            const val = parseInt(match[1], 10)
            const unit = match[2].toLowerCase()
            if (unit.startsWith('day')) delayMs = val * 24 * 60 * 60 * 1000
            else if (unit.startsWith('hour')) delayMs = val * 60 * 60 * 1000
            else if (unit.startsWith('min')) delayMs = val * 60 * 1000
          }
        }
        
        const activeAccount = (
          await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))
        )[0]
        
        if (activeAccount && emailNode) {
          console.log(`[Automation Engine] Visual workflow matched! Queueing outreach job with delay of ${delayMs}ms.`)
          await queue.enqueue({
            type: 'lead:outreach',
            payload: {
              leadId,
              accountId: activeAccount.id,
              to: lead.email || (lead.decisionMaker ? JSON.parse(lead.decisionMaker).email : null)
            },
            runAt: Date.now() + delayMs
          })
          return
        }
      } else {
        console.log(`[Automation Engine] Lead score ${lead.enrichmentScore || 0} failed condition threshold >= ${scoreThreshold}`)
        return
      }
    }

    // Qualification Fallback Threshold (e.g. >= 40)
    if (lead.enrichmentScore && lead.enrichmentScore >= 40) {
      // Find an active email account to use for outreach
      const activeAccount = (
        await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))
      )[0]
      if (!activeAccount) {
        console.warn(
          `[Automation] Qualified lead found but no active email accounts configured for outreach.`
        )
        return
      }

      console.log(`[Automation] Lead qualified! Scheduling outreach via ${activeAccount.email}`)
      await queue.enqueue({
        type: 'lead:outreach',
        payload: {
          leadId,
          accountId: activeAccount.id,
          to: lead.email || (lead.decisionMaker ? JSON.parse(lead.decisionMaker).email : null)
        }
      })
    } else {
      console.log(
        `[Automation] Lead did not meet qualification threshold (Score: ${lead.enrichmentScore || 0} < 40). Skipping outreach.`
      )
    }
  }

  /**
   * Execute actual outreach sending task
   */
  static async executeOutreachTask(payload: {
    leadId: string
    accountId: string
    to: string
  }): Promise<void> {
    if (!payload.to) {
      console.warn(
        `[Automation] Outreach skipped: No email address found for lead ${payload.leadId}`
      )
      return
    }

    const lead = (await db.select().from(leads).where(eq(leads.id, payload.leadId)))[0]
    if (!lead) return

    const emailSubject = `Partnership Proposal for ${lead.businessName}`
    const emailBody = `Hi there,\n\nI noticed some interesting digital opportunities for ${lead.businessName} and wanted to reach out. Let me know if you are interested!\n\nBest,\nOutreach Team`

    console.log(`[Automation] Sending outreach email to ${payload.to}...`)
    const result = await CampaignService.sendOutreachEmail(payload.accountId, {
      to: payload.to,
      subject: emailSubject,
      body: emailBody,
      leadId: payload.leadId
    })

    if (result.ok) {
      console.log(`[Automation] Outreach email successfully sent for lead: ${lead.businessName}`)
    } else {
      console.error(`[Automation] Outreach email failed: ${result.error}`)
      throw new Error(result.error)
    }
  }
}
