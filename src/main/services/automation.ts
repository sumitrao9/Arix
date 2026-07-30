import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { CampaignService } from './campaign'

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

    // Qualification Threshold (e.g. >= 40)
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
