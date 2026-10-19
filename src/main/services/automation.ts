import { db } from '../db/client'
import { leads, emailAccounts, jobQueue } from '../db/schema'
import { eq } from 'drizzle-orm'
import { CampaignService } from './campaign'
import { scoreToPriority } from './scoring'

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
  // 1. WhatsApp Bots & Instant Booking Automations
  {
    keywords: [
      'whatsapp',
      'bot',
      'chat',
      'salon',
      'clinic',
      'dentist',
      'doctor',
      'gym',
      'fitness',
      'spa',
      'hotel',
      'restaurant',
      'real estate',
      'realtor',
      'booking'
    ],
    touches: [
      {
        subject: `Automated WhatsApp booking & inquiry bot for {name}`,
        body: `Hi,\n\nI was looking at {name} and noticed how many customer inquiries and appointment bookings likely come in after hours or during busy peak times.\n\nI build custom 24/7 WhatsApp AI Chatbots that automatically answer FAQs, qualify leads, schedule bookings, and send instant appointment confirmations directly inside WhatsApp without your team lifting a finger.\n\nWould you be open to a quick 3-minute video demo showing how it works for {category} businesses?\n\nBest regards,\nAutomation & Chatbot Engineer`
      },
      {
        subject: `Quick question re: WhatsApp customer flow for {name}`,
        body: `Hi,\n\nFollowing up on my note from earlier this week. Most {category} businesses miss 30-40% of potential bookings simply because customers don't get an instant reply when messaging on WhatsApp or Instagram.\n\nOur automated WhatsApp bot connects directly with your calendar and responds within 5 seconds, capturing customers before they check competitors.\n\nHappy to show you a quick live sandbox with your business info. Worth a 5-minute chat?\n\nBest,\nAutomation & Chatbot Engineer`
      },
      {
        subject: `Last check-in — WhatsApp booking system for {name}`,
        body: `Hi,\n\nI know inboxes get flooded so I won't follow up again after this.\n\nIf you ever want to automate your customer inquiries, increase repeat bookings, and deploy an intelligent WhatsApp bot for {name}, feel free to keep my contact handy.\n\nHave a great week!\n\nBest,\nAutomation & Chatbot Engineer`
      }
    ]
  },
  // 2. High-Performance Web Development & Modern Redesigns
  {
    keywords: [
      'web',
      'design',
      'store',
      'shop',
      'retail',
      'ecommerce',
      'plumber',
      'electrician',
      'roofing',
      'contractor',
      'hvac',
      'law',
      'legal',
      'firm',
      'agency'
    ],
    touches: [
      {
        subject: `Website modernization & conversion upgrade for {name}`,
        body: `Hi,\n\nI came across {name} while looking at top businesses in the {category} space. You've built a solid brand reputation, but your current web presence could easily be driving 2x-3x more qualified leads and customer calls.\n\nI'm a full-stack web developer specializing in ultra-fast, modern, mobile-first websites with integrated lead capture, SEO optimization, and instant WhatsApp chat widgets.\n\nI put together a few quick mockup ideas for how {name}'s site could look and convert. Open to checking them out?\n\nBest regards,\nLead Web Developer`
      },
      {
        subject: `Re: website ideas & free audit for {name}`,
        body: `Hi,\n\nCircling back from my previous message. In short: over 75% of local searches happen on mobile devices where speed and instant call/WhatsApp actions make or break the sale.\n\nI can send over a 5-minute Loom audit of {name}'s online setup highlighting 3 quick tweaks you can make immediately to boost Google rankings and conversions.\n\nWould you like me to share that over?\n\nBest,\nLead Web Developer`
      },
      {
        subject: `Final note — web dev & growth for {name}`,
        body: `Hi,\n\nI'll keep this brief — if you're ever looking to revamp {name}'s website, build custom web apps, or add automated lead generation tools, I'd love to help whenever the timing aligns.\n\nFeel free to reply anytime.\n\nBest,\nLead Web Developer`
      }
    ]
  },
  // 3. Custom AI, Workflow Automation & Backend Systems
  {
    keywords: [
      'tech',
      'automation',
      'software',
      'consulting',
      'digital',
      'saas',
      'finance',
      'logistics',
      'b2b'
    ],
    touches: [
      {
        subject: `Automating repetitive operational bottlenecks at {name}`,
        body: `Hi,\n\nI was reviewing {name} and spotted several workflow areas that could be automated to save your team dozens of manual hours every week.\n\nI engineer custom automation pipelines, AI integration tools, CRM sync routines, and custom web applications that scale your operations without increasing overhead.\n\nAre you open to a brief 5-minute conversation to see where automation would deliver the highest ROI for your team?\n\nBest,\nAutomation Architect`
      },
      {
        subject: `Following up — automation pipelines for {name}`,
        body: `Hi,\n\nJust wanted to loop back in. We recently helped a similar company eliminate manual data entry and lead follow-up delays using custom webhooks and AI automations.\n\nIf {name} handles manual reporting, customer routing, or data reconciliation, there's likely an immediate 5x efficiency gain waiting to be unlocked.\n\nOpen to a short call this week?\n\nBest,\nAutomation Architect`
      },
      {
        subject: `Last note — custom systems & automation for {name}`,
        body: `Hi,\n\nLast message from me. If you ever need custom software, WhatsApp bots, or end-to-end automation infrastructure built for {name}, I'm always available to connect.\n\nWishing you continued success!\n\nBest,\nAutomation Architect`
      }
    ]
  },
  // 4. Universal Fallback (Web Dev + WhatsApp Bot + Automation)
  {
    keywords: [],
    touches: [
      {
        subject: `Growing revenue & digital systems at {name}`,
        body: `Hi,\n\nI wanted to reach out directly because I specialize in helping businesses like {name} grow revenue through modern web development, 24/7 WhatsApp customer bots, and custom workflow automations.\n\nWhether you need a high-converting website redesign, an automated WhatsApp booking assistant, or software to streamline your daily operations, I build systems that deliver real results.\n\nWould you be open to exploring opportunities on a quick 5-minute chat?\n\nBest,\nWeb & Automation Specialist`
      },
      {
        subject: `Following up — digital growth ideas for {name}`,
        body: `Hi,\n\nJust following up on my previous message. If you're currently looking to get more local leads, automate customer replies via WhatsApp, or upgrade your online presence, I'd love to share a few specific ideas tailored for {name}.\n\nNo pitch, just practical growth steps. Would a brief call work?\n\nBest,\nWeb & Automation Specialist`
      },
      {
        subject: `Final note — {name}`,
        body: `Hi,\n\nI won't crowd your inbox any further. If you ever need web development, WhatsApp bots, or automation systems built to scale {name}, feel free to reach out anytime.\n\nWishing you all the best,\nWeb & Automation Specialist`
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
        // Notify the user — lead is hot but needs manual follow-up
        const { addBriefItem: addBrief } = await import('./executive-brief')
        const { sendNotification } = await import('./notification-router')
        addBrief({
          type: 'follow_up',
          title: `Follow up: ${lead.businessName}`,
          description: `High-score lead (${score}) needs outreach — email accounts at daily limit`,
          priority: 'high',
          source: 'automation',
          entityId: leadId,
          completedAt: undefined
        })
        sendNotification({
          title: `Hot lead needs attention: ${lead.businessName}`,
          body: `Score ${score} but email quota full — please follow up manually`,
          priority: 'high',
          category: 'executive',
          source: 'automation',
          entityId: leadId
        })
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
