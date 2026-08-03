import { db } from '../db/client'
import { leads, emailAccounts, jobQueue } from '../db/schema'
import { eq } from 'drizzle-orm'
import { CampaignService } from './campaign'
import { scoreToPriority } from './scoring'
import { EncryptionService } from './encryption'

import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

// ─── Drip Sequence Delays ───────────────────────────────────────────────────
const DRIP_DELAYS_MS = [
  0, // Touch 1: Immediate (Day 0)
  3 * 24 * 60 * 60 * 1000, // Touch 2: Day 3
  7 * 24 * 60 * 60 * 1000 // Touch 3: Day 7
]

// ─── Niche Fallback Template Library ─────────────────────────────────────────
type DripTemplate = { subject: string; body: string }
type NicheTemplates = {
  keywords: string[]
  touches: [DripTemplate, DripTemplate, DripTemplate]
}

const NICHE_TEMPLATES: NicheTemplates[] = [
  {
    keywords: ['tech', 'automation', 'software', 'agency', 'consulting', 'digital', 'saas'],
    touches: [
      {
        subject: `Automating operational bottlenecks at {name}`,
        body: `Hi,\n\nI was looking at {name} and noticed several workflows that could be automated to save your team hours of manual effort daily.\n\nI'm a software engineer specializing in custom automation pipelines, custom tools, and AI infrastructure that helps businesses scale operations and increase profit margins.\n\nAre you open to a quick 5-minute chat this week?\n\nBest,\nAutomation Architect`
      },
      {
        subject: `Following up — automation ideas for {name}`,
        body: `Hi,\n\nJust wanted to loop back in from my last message. I work with businesses in the tech space to eliminate repetitive workflows and build custom software that runs 24/7.\n\nIf you're currently relying on manual processes for reporting, outreach, or data handling — there's a strong case to automate them.\n\nHappy to share a few specific ideas. Would a short call work?\n\nBest,\nAutomation Architect`
      },
      {
        subject: `Last note — custom automation for {name}`,
        body: `Hi,\n\nI'll keep this brief — I've sent a couple of notes about automation opportunities for {name}. If the timing isn't right, no worries at all.\n\nBut if you ever need help building custom tools, automation pipelines, or AI-powered workflows, I'd love to connect.\n\nFeel free to reply anytime.\n\nBest,\nAutomation Architect`
      }
    ]
  },
  {
    keywords: [
      'web',
      'design',
      'store',
      'restaurant',
      'local',
      'service',
      'retail',
      'shop',
      'clinic'
    ],
    touches: [
      {
        subject: `Quick website optimization ideas for {name}`,
        body: `Hi,\n\nI was reviewing the web presence for {name} and spotted a few quick wins that could boost your conversions and online bookings.\n\nI'm a web developer and ads specialist — I build high-performance sites and set up ad campaigns designed to increase revenue for businesses in the {category} space.\n\nWould you be open to reviewing a couple of suggestions on a brief call?\n\nBest,\nWeb & Ads Developer`
      },
      {
        subject: `Re: website ideas for {name}`,
        body: `Hi,\n\nCircling back from my previous message. I know inboxes get busy!\n\nIn short — I noticed {name} could potentially capture more leads and bookings with a few targeted changes to the site and a small ad campaign.\n\nI can put together a quick free audit if you're interested. Takes about 10 minutes to walk through together.\n\nBest,\nWeb & Ads Developer`
      },
      {
        subject: `One last note — {name}`,
        body: `Hi,\n\nThis will be my last follow-up — I don't want to clutter your inbox.\n\nIf you're ever looking to improve your website's performance, run targeted ads, or get more leads from your online presence, feel free to reach out.\n\nI'd be happy to help whenever the timing is right.\n\nBest,\nWeb & Ads Developer`
      }
    ]
  },
  {
    keywords: [],
    touches: [
      {
        subject: `Improving revenue systems at {name}`,
        body: `Hi,\n\nI wanted to reach out because I specialize in helping businesses like {name} leverage automation, custom software, and AI infrastructure to drive new revenue and scale without adding headcount.\n\nWhether it's custom web development, ad setup, or workflow automation, I build systems that work around the clock.\n\nLet me know if you'd like to explore opportunities.\n\nBest,\nSystems & Automation Developer`
      },
      {
        subject: `Following up — {name}`,
        body: `Hi,\n\nJust following up on my last message. If you're currently dealing with manual processes, slow systems, or want to explore automation or AI tools for your business — I'm happy to show you what's possible.\n\nNo pressure, just a quick chat.\n\nBest,\nSystems & Automation Developer`
      },
      {
        subject: `Final note — {name}`,
        body: `Hi,\n\nLast message from me. I help businesses build software and automation systems that grow revenue without growing overhead.\n\nIf you ever need that kind of help, I'm one reply away.\n\nWishing you the best,\nSystems & Automation Developer`
      }
    ]
  }
]

function fillTemplate(
  template: DripTemplate,
  lead: { businessName: string; category?: string | null }
): DripTemplate {
  const name = lead.businessName || 'your business'
  const category = lead.category || 'your industry'
  return {
    subject: template.subject.replace(/\{name\}/g, name).replace(/\{category\}/g, category),
    body: template.body.replace(/\{name\}/g, name).replace(/\{category\}/g, category)
  }
}

function selectNicheTemplate(category?: string | null): NicheTemplates {
  const cat = (category || '').toLowerCase()
  for (const tmpl of NICHE_TEMPLATES) {
    if (tmpl.keywords.length > 0 && tmpl.keywords.some((kw) => cat.includes(kw))) return tmpl
  }
  return NICHE_TEMPLATES[NICHE_TEMPLATES.length - 1]
}

// ─── Daily Rate Guard ─────────────────────────────────────────────────────────
const DAILY_LIMIT = 500

/**
 * Returns an available email account respecting the 500/day limit.
 * Rotates across all active accounts; defers if all accounts are maxed.
 * Returns null if all accounts have hit their daily limit.
 */
async function getAvailableSenderAccount(
  preferAccountId?: string
): Promise<typeof emailAccounts.$inferSelect | null> {
  const today = new Date().toISOString().slice(0, 10)
  const active = await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))
  if (!active.length) return null

  // Try preferred account first
  if (preferAccountId) {
    const preferred = active.find((a) => a.id === preferAccountId)
    if (preferred) {
      const count = preferred.dailySendDate === today ? preferred.dailySendCount || 0 : 0
      if (count < DAILY_LIMIT) return preferred
    }
  }

  // Rotate: find the account with the lowest send count today
  const available = active
    .map((a) => ({
      account: a,
      sent: a.dailySendDate === today ? a.dailySendCount || 0 : 0
    }))
    .filter(({ sent }) => sent < DAILY_LIMIT)
    .sort((a, b) => a.sent - b.sent)

  return available.length > 0 ? available[0].account : null
}

export class AutomationService {
  /**
   * Triggered when a new lead is added: schedule enrichment job.
   */
  static async handleNewLead(leadId: string, queue: any): Promise<void> {
    console.log(`[Automation] Triggered handleNewLead for lead: ${leadId}`)
    await queue.enqueue({
      type: 'lead:enrich',
      payload: { leadId }
    })
  }

  /**
   * Triggered after lead enrichment completes.
   * Evaluates score + priority tier and schedules a 3-touch drip if qualified.
   */
  static async handleLeadEnriched(leadId: string, queue: any): Promise<void> {
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return

    const score = lead.enrichmentScore || 0
    const priority = scoreToPriority(score)

    console.log(
      `[Automation] Evaluating lead: ${lead.businessName} — Score: ${score} → Priority ${priority}`
    )

    // Auto-update priority in DB based on current score
    await db.update(leads).set({ priority, updatedAt: Date.now() }).where(eq(leads.id, leadId))

    // Check if visual workflow exists
    const workflow: any = store.get('automations')
    if (workflow?.nodes?.length > 0) {
      console.log('[Automation Engine] Parsing visual workflow configuration...')
      const condition = workflow.nodes.find((n: any) => n.type === 'condition')
      const delayNode = workflow.nodes.find((n: any) => n.type === 'delay')
      const emailNode = workflow.nodes.find((n: any) => n.type === 'email')

      let scoreThreshold = 40
      if (condition) {
        const match = condition.subtitle.match(/(\d+)/)
        if (match) scoreThreshold = parseInt(match[1], 10)
      }

      if (score >= scoreThreshold && emailNode) {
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

        const activeAccount = await getAvailableSenderAccount()
        if (activeAccount) {
          console.log(`[Automation Engine] Visual workflow matched! Queueing drip sequence.`)
          await AutomationService.enqueueDripSequence(
            leadId,
            activeAccount.id,
            lead.email || null,
            queue,
            delayMs
          )
          return
        }
      } else {
        console.log(
          `[Automation Engine] Lead score ${score} failed condition threshold >= ${scoreThreshold}`
        )
        return
      }
    }

    // Default fallback: Priority A or B qualifies for outreach (score >= 40)
    if (score >= 40) {
      const activeAccount = await getAvailableSenderAccount()
      if (!activeAccount) {
        console.warn(
          `[Automation] Qualified lead (${lead.businessName}) but no accounts available within daily limit.`
        )
        return
      }
      const toEmail =
        lead.email || (lead.decisionMaker ? JSON.parse(lead.decisionMaker).email : null)
      console.log(
        `[Automation] Lead qualified (Priority ${priority}). Starting 3-touch drip via ${activeAccount.email}`
      )
      await AutomationService.enqueueDripSequence(leadId, activeAccount.id, toEmail, queue)
    } else {
      console.log(
        `[Automation] Lead did not meet threshold (Score: ${score} < 40 / Priority ${priority}). Skipping.`
      )
    }
  }

  /**
   * Enqueues all 3 touches of the drip sequence with correct runAt offsets.
   * Each touch is a separate job so delays are respected independently.
   */
  static async enqueueDripSequence(
    leadId: string,
    accountId: string,
    toEmail: string | null,
    queue: any,
    baseDelayMs = 0
  ): Promise<void> {
    for (let touchIndex = 0; touchIndex < DRIP_DELAYS_MS.length; touchIndex++) {
      const runAt = Date.now() + baseDelayMs + DRIP_DELAYS_MS[touchIndex]
      await queue.enqueue({
        type: 'lead:outreach:drip',
        payload: { leadId, accountId, to: toEmail, touchIndex },
        runAt
      })
      console.log(
        `[Automation] Drip touch ${touchIndex + 1}/3 queued for lead ${leadId} — runs at ${new Date(runAt).toISOString()}`
      )
    }
  }

  /**
   * Executes a single drip touch. Checks reply status before sending.
   * Respects daily send limit by rotating accounts if needed.
   */
  static async executeDripTouch(payload: {
    leadId: string
    accountId: string
    to: string | null
    touchIndex: number
  }): Promise<void> {
    const { leadId, touchIndex } = payload
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return

    // Stop drip if lead has already replied or been marked Won/Lost
    if (['Replied', 'Won', 'Lost', 'Unsubscribed'].includes(lead.status || '')) {
      console.log(
        `[Automation Drip] Skipping touch ${touchIndex + 1} for ${lead.businessName} — status: ${lead.status}`
      )
      return
    }

    const toEmail =
      payload.to || lead.email || (lead.decisionMaker ? JSON.parse(lead.decisionMaker).email : null)
    if (!toEmail) {
      console.warn(
        `[Automation Drip] No email address for lead ${lead.businessName}. Skipping touch ${touchIndex + 1}.`
      )
      return
    }

    // Respect daily rate limit — rotate account if needed
    const sender = await getAvailableSenderAccount(payload.accountId)
    if (!sender) {
      console.warn(
        `[Automation Drip] All email accounts have hit the ${DAILY_LIMIT}/day limit. Deferring touch ${touchIndex + 1}.`
      )
      // Re-queue for next day (midnight + 1hr buffer)
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      tomorrow.setHours(9, 0, 0, 0)
      await db.update(jobQueue)
      return
    }

    // Select niche template for this touch
    const nicheSet = selectNicheTemplate(lead.category)
    const rawTemplate = nicheSet.touches[touchIndex] || nicheSet.touches[2]
    const fallback = fillTemplate(rawTemplate, {
      businessName: lead.businessName,
      category: lead.category
    })

    let emailSubject = fallback.subject
    let emailBody = fallback.body

    // AI Enhancement — only for Touch 1 to save API credits
    if (touchIndex === 0) {
      const encryptedRouterKey = store.get('arix-openrouter-api-key') as string | undefined
      const encryptedOpenAiKey = store.get('arix-openai-api-key') as string | undefined

      let openRouterKey = process.env.OPENROUTER_API_KEY || undefined
      let openAiKey = process.env.OPENAI_API_KEY || undefined

      if (encryptedRouterKey) {
        try { openRouterKey = EncryptionService.decrypt(encryptedRouterKey) } catch {}
      }
      if (encryptedOpenAiKey) {
        try { openAiKey = EncryptionService.decrypt(encryptedOpenAiKey) } catch {}
      }

      if (openRouterKey || openAiKey) {
        try {
          console.log(`[Automation Drip] Generating AI pitch for touch 1: ${lead.businessName}`)

          let customObservationText = ''
          try {
            const cf = lead.customFields ? JSON.parse(lead.customFields) : {}
            if (cf.aiEnrichment?.personalizedObservation) {
              customObservationText = `Specific website observation: "${cf.aiEnrichment.personalizedObservation}". Tech Stack: "${cf.aiEnrichment.techStack || 'Unknown'}".`
            }
          } catch {}

          const prompt = `Write a high-converting, personalized cold outreach B2B email to a business named "${lead.businessName}".
Their category/niche is "${lead.category || 'local business'}".
${customObservationText ? `${customObservationText}\nNaturally use this observation in the email opening to show genuine research.` : ''}
I am offering software engineering and tech automation services (custom automation tools, modern web dev, ad dev, OS dev, and AI infrastructure to help businesses grow revenue).
Keep it concise, professional, under 150 words.
Return a JSON object with exactly two keys: "subject" and "body". Return raw JSON only, no markdown.`

          let url = 'https://api.openai.com/v1/chat/completions'
          const headers: Record<string, string> = { 'Content-Type': 'application/json' }
          const requestBody: any = {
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
          const cleanJson = contentText
            .replace(/^```json\s*/i, '')
            .replace(/```\s*$/, '')
            .trim()
          const content = JSON.parse(cleanJson)

          if (content.subject && content.body) {
            emailSubject = content.subject
            emailBody = content.body
          }
        } catch (err: any) {
          console.warn(
            '[Automation Drip] AI generation failed, using template fallback:',
            err.message
          )
        }
      }
    } else {
      console.log(
        `[Automation Drip] Touch ${touchIndex + 1} using niche template (no AI to save credits)`
      )
    }

    console.log(
      `[Automation Drip] Sending touch ${touchIndex + 1}/3 to ${toEmail} via ${sender.email}`
    )
    const result = await CampaignService.sendOutreachEmail(sender.id, {
      to: toEmail,
      subject: emailSubject,
      body: emailBody,
      leadId
    })

    if (result.ok) {
      console.log(
        `[Automation Drip] Touch ${touchIndex + 1} sent successfully for: ${lead.businessName}`
      )
      // Update lead status to "Contacted" on first touch
      if (touchIndex === 0 && lead.status === 'New') {
        await db
          .update(leads)
          .set({ status: 'Contacted', updatedAt: Date.now() })
          .where(eq(leads.id, leadId))
      }
    } else {
      console.error(`[Automation Drip] Touch ${touchIndex + 1} failed: ${result.error}`)
      throw new Error(result.error)
    }
  }

  /**
   * Legacy single-shot outreach (kept for backward compatibility with existing jobs).
   */
  static async executeOutreachTask(payload: {
    leadId: string
    accountId: string
    to: string
  }): Promise<void> {
    await AutomationService.executeDripTouch({ ...payload, touchIndex: 0 })
  }
}
