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

    // 1. Fetch API keys from electron-store to determine LLM access
    const openRouterKey = (store.get('arix-openrouter-api-key') as string) || process.env.OPENROUTER_API_KEY
    const openAiKey = (store.get('arix-openai-api-key') as string) || process.env.OPENAI_API_KEY

    // Multi-Niche Premium Fallback Templates Library
    const fallbackTemplates = [
      {
        // Category matches automation, tech, operations, systems
        keywords: ['tech', 'automation', 'software', 'agency', 'consulting', 'digital'],
        subject: `Automating operational bottlenecks at ${lead.businessName}`,
        body: `Hi,\n\nI was looking at ${lead.businessName} and noticed several workflows that could be automated to save your team hours of manual effort daily.\n\nI'm a software engineer specializing in custom automation pipelines, custom tools, and AI infrastructure that helps businesses scale operations and increase profit margins.\n\nAre you open to a quick 5-minute chat this week to see how we can streamline your tech stack?\n\nBest regards,\nAutomation Architect`
      },
      {
        // Category matches web, retail, store, design, food, local service
        keywords: ['web', 'design', 'store', 'restaurant', 'local', 'service', 'retail'],
        subject: `Quick optimization ideas for ${lead.businessName}`,
        body: `Hi,\n\nI was reviewing the web presence for ${lead.businessName} and saw some quick optimizations we can deploy to boost your conversions and online bookings/leads.\n\nI'm a web developer and ads specialist. I build high-performance web applications and set up targeted ad campaigns designed to increase revenue for businesses in the ${lead.category || 'local services'} space.\n\nWould you be open to reviewing a couple of design suggestions on a brief call?\n\nBest regards,\nWeb & Ads Developer`
      },
      {
        // General default template if category matches nothing specific
        keywords: [],
        subject: `Improving revenue and automation systems at ${lead.businessName}`,
        body: `Hi,\n\nI wanted to reach out because I specialize in helping businesses like ${lead.businessName} leverage automation, custom software, and AI infrastructure to drive new revenue and scale operations without adding headcount.\n\nWhether it's custom web development, ad setup, or workflow automation, I build clean systems that work around the clock.\n\nLet me know if you'd be interested in a brief chat to explore opportunities.\n\nBest regards,\nSystems & Automation Developer`
      }
    ]

    // Determine target template based on category matching
    const categoryLower = (lead.category || '').toLowerCase()
    let selectedTemplate = fallbackTemplates[fallbackTemplates.length - 1] // General default

    for (const temp of fallbackTemplates) {
      if (temp.keywords.length > 0 && temp.keywords.some(kw => categoryLower.includes(kw))) {
        selectedTemplate = temp
        break
      }
    }

    let emailSubject = selectedTemplate.subject
    let emailBody = selectedTemplate.body

    if (openRouterKey || openAiKey) {
      try {
        console.log(`[Automation] Generating customized AI outreach pitch via LLM for: ${lead.businessName}`)
        
        let customObservationText = ''
        try {
          const cf = lead.customFields ? JSON.parse(lead.customFields) : {}
          if (cf.aiEnrichment && cf.aiEnrichment.personalizedObservation) {
            customObservationText = `Specific website observation for this business: "${cf.aiEnrichment.personalizedObservation}". Current Tech Stack: "${cf.aiEnrichment.techStack || 'Unknown'}".`
          }
        } catch {}

        const prompt = `Write a high-converting, personalized cold outreach B2B email to a business named "${lead.businessName}". 
Their category/niche is "${lead.category || 'local business'}". 
${customObservationText ? `${customObservationText}\nUse this specific observation naturally in the email opening/pitch to show we actually researched their website.` : ''}
I am offering software engineering and tech automation services (specializing in custom automation tools, modern web dev, ad dev, OS dev, and AI infrastructure to help businesses scale operations and grow revenue).
Keep the email concise, professional, and value-driven. Under 150 words.
Return a JSON object containing exactly two keys: "subject" and "body". Return raw JSON string only without markdown codeblocks.`

        let url = 'https://api.openai.com/v1/chat/completions'
        let headers: Record<string, string> = {
          'Content-Type': 'application/json'
        }
        let requestBody: any = {
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7
        }

        if (openRouterKey) {
          url = 'https://openrouter.ai/api/v1/chat/completions'
          headers['Authorization'] = `Bearer ${openRouterKey}`
          headers['HTTP-Referer'] = 'https://arix.local'
          headers['X-Title'] = 'Arix Personal OS'
          requestBody.model = 'meta-llama/llama-3-8b-instruct:free'
        } else {
          headers['Authorization'] = `Bearer ${openAiKey}`
          requestBody.model = 'gpt-4o-mini'
          requestBody.response_format = { type: 'json_object' }
        }

        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(requestBody)
        })

        const data: any = await response.json()
        const contentText = data.choices?.[0]?.message?.content || '{}'
        const cleanJsonStr = contentText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim()
        const content = JSON.parse(cleanJsonStr)

        if (content.subject && content.body) {
          emailSubject = content.subject
          emailBody = content.body
        }
      } catch (err: any) {
        console.warn('[Automation AI Pitch] AI generation failed, falling back to dynamic niche-specific template:', err.message)
      }
    }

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
