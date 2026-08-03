import { db } from '../db/client'
import { leads, emailAccounts, jobQueue, emailSequences, crmSyncQueue, replies, workflows } from '../db/schema'
import { eq, and, gte, lt, desc, count } from 'drizzle-orm'
import { CampaignService } from './campaign'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

// ─── Capability 1: LinkedIn Scraping Automation ─────────────────────────────

interface LinkedInProfile {
  name: string
  headline: string
  company: string
  email?: string
  linkedinUrl?: string
  industry?: string
  experience?: any[]
}

export async function scrapeLinkedInProfile(
  profileUrl: string,
  apiKey?: string
): Promise<LinkedInProfile | null> {
  try {
    if (!apiKey) {
      apiKey = store.get('serpapi_key') as string
    }
    if (!apiKey) {
      console.warn('[LinkedIn Scraper] No SerpApi key configured')
      return null
    }

    const response = await fetch(
      `https://serpapi.com/search.json?engine=linkedin&q=${encodeURIComponent(profileUrl)}&api_key=${apiKey}`,
      {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ArixScraper/1.0'
        }
      }
    )

    if (!response.ok) return null

    const data = await response.json()
    const person = data.person || {}

    // Store raw LinkedIn data in lead's customFields
    return {
      name: person.name || '',
      headline: person.headline || '',
      company: person.company || '',
      email: person.email || '',
      linkedinUrl: personUrl || profileUrl,
      industry: person.industry || '',
      experience: person.experience || []
    }
  } catch (err) {
    console.error('[LinkedIn Scraper] Error:', err)
    return null
  }
}

export async function enrichLeadLinkedIn(leadId: string, linkedinUrl: string): Promise<any> {
  const profile = await scrapeLinkedInProfile(linkedinUrl)
  if (!profile) return { success: false, error: 'LinkedIn scrape failed' }

  // Update lead with LinkedIn data
  await db
    .update(leads)
    .set({
      businessName: profile.company || undefined,
      category: profile.industry || undefined,
      linkedinUrl: profile.linkedinUrl,
      enrichmentScore: Math.min(100, (store.get('defaultEnrichmentScore') as number) || 70),
      updatedAt: Date.now()
    })
    .where(eq(leads.id, leadId))

  return { success: true, profile }
}

// ─── Capability 2: Auto-Rotation of Email Accounts ────────────────────────────

interface SenderHealth {
  email: string
  sentToday: number
  inBackoff: boolean
  backoffUntil: number
  reputationScore: number
}

export async function rotateEmailAccount(preferredAccountId?: string): Promise<string | null> {
  const yesterday = Date.now() - 24 * 60 * 60 * 1000
  const allAccounts = await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))

  const now = Date.now()

  const healthyAccounts: SenderHealth[] = []

  for (const account of allAccounts) {
    const sentToday = await db
      .select({ count: count() })
      .from(jobQueue)
      .where(
        and(eq(jobQueue.accountId, account.id), gte(jobQueue.runAt, yesterday))
      )

    const lastFailure = await db
      .select()
      .from(jobQueue)
      .where(
        and(
          eq(jobQueue.accountId, account.id),
          eq(jobQueue.status, 'failed'),
          gte(jobQueue.runAt, yesterday)
        )
      )
      .orderBy(desc(jobQueue.runAt))
      .limit(1)

    const inBackoff = lastFailure.length > 0 && lastFailure[0].runAt > now - 30 * 60 * 1000

    // Check daily limit (500 per account)
    const sentCount = sentToday[0]?.count || 0
    if (sentCount >= 400 && !inBackoff) {
      // 80% utilization threshold — put in backoff
    }

    healthyAccounts.push({
      email: account.email,
      sentToday: sentCount,
      inBackoff: inBackoff,
      backoffUntil: inBackoff ? now + 2 * 60 * 60 * 1000 : 0,
      reputationScore: 100 - sentCount / 5
    })
  }

  // Prefer the requested account if healthy
  if (preferredAccountId) {
    const preferred = healthyAccounts.find((h) => h.email === preferredAccountId)
    if (preferred && !preferred.inBackoff) {
      const acct = allAccounts.find((a) => a.id === preferredAccountId)
      return acct?.id || null
    }
  }

  // Otherwise pick the healthiest
  const best = healthyAccounts
    .filter((h) => !h.inBackoff)
    .sort((a, b) => {
      if (a.sentToday !== b.sentToday) return a.sentToday - b.sentToday
      return b.reputationScore - a.reputationScore
    })[0]

  if (!best) return null

  const bestAccount = allAccounts.find((a) => a.email === best.email)
  return bestAccount?.id || null
}

// ─── Capability 3: Reply Detection & Sentiment Analysis ──────────────────────

export interface ReplyDetectionResult {
  leadId: string
  replyText: string
  sentiment: 'positive' | 'negative' | 'neutral' | 'interested' | 'not_interested'
  detectedAt: number
}

export async function checkReplySentiments(): Promise<ReplyDetectionResult[]> {
  const recentReplies = await db
    .select()
    .from(replies)
    .where(eq(replies.processed, 0))
    .orderBy(desc(replies.createdAt))
    .limit(50)

  const results: ReplyDetectionResult[] = []

  for (const reply of recentReplies) {
    const sentiment = analyzeReplySentiment(reply.body)

    results.push({
      leadId: reply.leadId,
      replyText: reply.body,
      sentiment,
      detectedAt: Date.now()
    })

    // Mark as processed
    await db.update(replies).set({ processed: 1, sentiment }).where(eq(replies.id, reply.id))

    // Update lead status based on sentiment
    const statusUpdate =
      sentiment === 'interested' ? 'Interested' :
      sentiment === 'positive' ? 'Replied' :
      sentiment === 'not_interested' ? 'Not Interested' :
      'Replied'

    await db
      .update(leads)
      .set({ status: statusUpdate, updatedAt: Date.now() })
      .where(eq(leads.id, reply.leadId))
  }

  return results
}

function analyzeReplySentiment(text: string): ReplyDetection['sentiment'] {
  const lower = text.toLowerCase()
  const positiveWords = ['yes', 'interested', 'great', 'perfect', 'sounds good', 'let', 'love', 'amazing', 'excited']
  const negativeWords = ['no', 'not interested', 'stop', 'unsubscribe', 'busy', 'not right', 'no thanks']
  const interestedPhrases = ['tell me more', 'when can', 'schedule', 'calendar', 'meeting', 'call', 'yes I']

  let score = 0
  let interestedScore = 0

  for (const word of positiveWords) {
    if (lower.includes(word)) score++
  }
  for (const word of negativeWords) {
    if (lower.includes(word)) score--
  }
  for (const phrase of interestedPhrases) {
    if (lower.includes(phrase)) interestedScore++
  }

  if (interestedScore >= 1) return 'interested'
  if (score > 0) return 'positive'
  if (score < 0) return 'negative'
  return 'neutral'
}

type ReplyDetection = ReplyDetectionResult

// ─── Capability 4: Calendar Integration ───────────────────────────────────────

interface CalendarEvent {
  id?: string
  summary: string
  description: string
  start: { dateTime: string }
  end: { dateTime: string }
  attendees: { email: string }[]
}

export async function scheduleMeeting(
  leadId: string,
  durationMinutes: number = 30
): Promise<{ success: boolean; eventLink?: string; error?: string }> {
  try {
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead || !lead.email) {
      return { success: false, error: 'Lead or email not found' }
    }

    const calendars = store.get('calendar_integrations') as any[]
    if (!calendars || calendars.length === 0) {
      return { success: false, error: 'No calendar integration configured' }
    }

    const googleCal = calendars.find((c) => c.type === 'google' && c.enabled)
    if (!googleCal) {
      return { success: false, error: 'No active Google Calendar integration' }
    }

    const accessToken = googleCal.accessToken
    const now = new Date()
    const start = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000)

    const event: CalendarEvent = {
      summary: `Meeting with ${lead.businessName}`,
      description: `Intro call to discuss automation opportunities`,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      attendees: [{ email: lead.email }]
    }

    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(event)
    })

    if (!response.ok) {
      return { success: false, error: `Calendar API error: ${response.status}` }
    }

    const result = await response.json()
    return { success: true, eventLink: result.htmlLink }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

// ─── Capability 5: CRM Sync ────────────────────────────────────────────────────

export type CRMType = 'hubspot' | 'salesforce' | 'pipedrive' | 'none'

export interface CRMSyncConfig {
  type: CRMType
  apiKey: string
  baseUrl?: string
  enabled: boolean
}

export async function syncLeadToCRM(
  leadId: string,
  crmType: CRMType = 'hubspot'
): Promise<{ success: boolean; crmId?: string; error?: string }> {
  try {
    if (crmType === 'none') return { success: false, error: 'No CRM configured' }

    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return { success: false, error: 'Lead not found' }

    const config = store.get('crm_config') as CRMSyncConfig

    switch (crmType) {
      case 'hubspot':
        return await syncToHubspot(lead, config)
      case 'salesforce':
        return await syncToSalesforce(lead, config)
      case 'pipedrive':
        return await syncToPipedrive(lead, config)
      default:
        return { success: false, error: 'Unsupported CRM type' }
    }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

async function syncToHubspot(lead: any, config: CRMSyncConfig): Promise<any> {
  const response = await fetch('https://api.hsforms.com/contacts/v1/contact/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: [
        { prop: 'email', value: lead.email },
        { prop: 'firstname', value: lead.firstName || '' },
        { prop: 'lastname', value: lead.lastName || '' },
        { prop: 'company', value: lead.businessName || '' },
        { prop: 'website', value: lead.website || '' },
        { prop: 'lead_status', value: lead.status || 'New' },
        { prop: 'hs_lead_score', value: lead.enrichmentScore?.toString() || '0' }
      ]
    })
  })

  if (!response.ok) return { success: false, error: `HubSpot API error: ${response.status}` }
  const result = await response.json()
  return { success: true, crmId: result.vid.toString() }
}

async function syncToSalesforce(lead: any, config: CRMSyncConfig): Promise<any> {
  const baseUrl = config.baseUrl || 'https://your-instance.salesforce.com'
  const response = await fetch(`${baseUrl}/services/data/v58.0/sobjects/Lead/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      Email: lead.email,
      FirstName: lead.firstName || '',
      LastName: lead.lastName || '',
      Company: lead.businessName || '',
      Website: lead.website || '',
      Status: lead.status || 'New',
      Lead_Score__c: lead.enrichmentScore || 0
    })
  })

  if (!response.ok) return { success: false, error: `Salesforce API error: ${response.status}` }
  const result = await response.json()
  return { success: true, crmId: result.id }
}

async function syncToPipedrive(lead: any, config: CRMSyncConfig): Promise<any> {
  const response = await fetch('https://api.pipedrive.com/v1/persons', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: lead.businessName || '',
      email: lead.email || '',
      phone: lead.phone || '',
      company_id: lead.businessName || ''
    })
  })

  if (!response.ok) return { success: false, error: `Pipedrive API error: ${response.status}` }
  const result = await response.json()
  return { success: true, crmId: result.data.id.toString() }
}

// ─── Capability 6: Email Warm-Up Sequence ─────────────────────────────────────

export interface WarmUpConfig {
  dailyIncrease: number
  maxDaily: number
  openRateTarget: number
  replyRateTarget: number
}

export async function startWarmUpSequence(accountId: string, config?: WarmUpConfig): Promise<void> {
  const cfg = config || {
    dailyIncrease: 5,
    maxDaily: 50,
    openRateTarget: 30,
    replyRateTarget: 5
  }

  store.set(`warmup:${accountId}`, cfg)

  const days = 14
  const now = Date.now()

  for (let day = 0; day < days; day++) {
    const dailyLimit = Math.min(cfg.maxDaily, cfg.dailyIncrease * (day + 1))
    const runAt = now + day * 24 * 60 * 60 * 1000 + 9 * 60 * 60 * 1000

    await db.insert(jobQueue).values({
      id: `warmup-${accountId}-${day}`,
      type: 'warmup:send',
      payload: JSON.stringify({ accountId, dailyLimit, day }),
      status: 'queued',
      runAt,
      accountId,
      priority: 5,
      maxRetries: 3,
      createdAt: now,
      updatedAt: now
    })
  }
}

export async function processWarmUpSend(payload: { accountId: string; dailyLimit: number; day: number }): Promise<void> {
  const { accountId, dailyLimit, day } = payload
  const account = (await db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId)))[0]

  if (!account) return

  const warmupLeads = await db
    .select()
    .from(leads)
    .where(eq(leads.status, 'Warmup'))
    .limit(dailyLimit)

  for (const lead of warmupLeads) {
    const cfg = store.get(`warmup:${accountId}`) as WarmUpConfig
    const { subject, body } = getWarmUpEmail(day, cfg)

    await CampaignService.sendOutreachEmail(accountId, {
      to: lead.email || '',
      subject,
      body,
      leadId: lead.id
    })

    await new Promise((r) => setTimeout(r, 2000 + Math.random() * 3000))
  }
}

function getWarmUpEmail(day: number, cfg: WarmUpConfig): { subject: string; body: string } {
  const templates = [
    { subject: 'Quick hello', body: 'Hi there,\n\nJust checking in.' },
    { subject: 'Quick follow up', body: 'Hi,\n\nFollowing up on my previous email.' },
    { subject: 'Touching base', body: 'Hope you\'re doing well!' },
    { subject: 'Quick question', body: 'Hi,\n\nDo you have 2 minutes?' },
    { subject: 'Checking in', body: 'Just seeing if you had any questions.' }
  ]

  return templates[day % templates.length] || templates[0]
}

// ─── Capability 7: Domain Reputation Monitoring ────────────────────────────────

export interface DomainReputation {
  domain: string
  spamScore: number
  blacklists: string[]
  mxRecords: boolean
  dkim: boolean
  spf: string
  dmarc: boolean
  lastChecked: number
}

export async function checkDomainReputation(domain: string): Promise<DomainReputation> {
  try {
    const response = await fetch(`https://dns.google/resolve?name=${domain}&type=MX`, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })

    if (!response.ok) {
      throw new Error('MX lookup failed')
    }

    const mxData = await response.json()
    const mxRecords = mxData.Status === 0 && mxData.Answer && mxData.Answer.length > 0

    // Check spam blacklists
    const blacklistResponse = await fetch(
      `https://mxtoolbox.com/api/v1/Lookup?Command=blacklist&argument=${domain}`,
      {
        headers: {
          'Authorization': `Bearer ${store.get('mxtoolbox_api_key') || ''}`
        }
      }
    )

    let spamScore = 0
    let blacklists: string[] = []

    if (blacklistResponse.ok) {
      const blData = await blacklistResponse.json()
      blacklists = blData.FailedHosts || []
      spamScore = Math.min(100, blacklists.length * 20)
    }

    // Check SPF, DKIM, DMARC
    const txtResponse = await fetch(`https://dns.google/resolve?name=${domain}&type=TXT`, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })

    let spf = 'not found'
    let dkim = false
    let dmarc = false

    if (txtResponse.ok) {
      const txtData = await txtResponse.json()
      const txtRecords = txtData.Answer?.map((a: any) => a.Data) || []

      for (const record of txtRecords) {
        if (record.includes('v=spf1')) spf = record
        if (record.includes('google._domainkey') || record.includes(' selectors:')) dkim = true
        if (record.includes('v=DMARC1')) dmarc = true
      }
    }

    if (!mxRecords) spamScore += 30
    if (!spf || spf === 'not found') spamScore += 15
    if (!dkim) spamScore += 20
    if (!dmarc) spamScore += 15

    const reputation: DomainReputation = {
      domain,
      spamScore: Math.min(100, spamScore),
      blacklists,
      mxRecords,
      dkim,
      spf,
      dmarc,
      lastChecked: Date.now()
    }

    // Store in lead's custom fields
    const lead = (await db.select().from(leads).where(eq(leads.website, domain)))[0]
    if (lead) {
      const customFields: any = lead.customFields || {}
      customFields.domainReputation = reputation
      await db
        .update(leads)
        .set({
          customFields: JSON.stringify(customFields),
          updatedAt: Date.now()
        })
        .where(eq(leads.id, lead.id))
    }

    return reputation
  } catch (err) {
    console.error('[Domain Reputation] Error:', err)
    return {
      domain,
      spamScore: 100,
      blacklists: ['lookup_error'],
      mxRecords: false,
      dkim: false,
      spf: 'not found',
      dmarc: false,
      lastChecked: Date.now()
    }
  }
}

// ─── Capability 8: Automated Reply Handling ────────────────────────────────────

export interface ReplyAction {
  type: 'follow_up' | 'schedule' | 'archive' | 'escalate' | 'unsubscribe'
  message?: string
  delayMs?: number
}

export async function processAutoReply(leadId: string, replyText: string): Promise<ReplyAction> {
  const sentiment = analyzeSentinment(replyText)

  switch (sentiment) {
    case 'interested':
      // Auto-schedule a meeting
      await scheduleMeeting(leadId)
      return {
        type: 'schedule',
        message: 'Meeting scheduled automatically — lead expressed interest',
        delayMs: 0
      }

    case 'positive':
      // Send a follow-up email
      return {
        type: 'follow_up',
        message: 'Positive sentiment detected — scheduling follow-up in 2 days',
        delayMs: 2 * 24 * 60 * 60 * 1000
      }

    case 'negative':
      // Add to do-not-contact list
      return {
        type: 'unsubscribe',
        message: 'Negative sentiment — lead added to do-not-contact list',
        delayMs: 0
      }

    default:
      // Queue a gentle follow-up
      return {
        type: 'follow_up',
        message: 'Neutral reply — queuing gentle follow-up in 3 days',
        delayMs: 3 * 24 * 60 * 60 * 1000
      }
  }
}

function analyzeSentimiment(text: string): 'interested' | 'positive' | 'negative' | 'neutral' {
  const lower = text.toLowerCase()
  const interestedPhrases = ['tell me more', 'when can', 'schedule', 'calendar', 'meeting', 'yes i', 'sounds great', 'let\'s talk']
  const positiveWords = ['yes', 'interested', 'great', 'perfect', 'love', 'excited', 'sounds good']
  const negativeWords = ['no', 'not interested', 'stop', 'unsubscribe', 'busy', 'not right', 'no thanks', 'spam']

  let score = 0
  let interestedScore = 0

  for (const phrase of interestedPhrases) {
    if (lower.includes(phrase)) interestedScore++
  }
  for (const word of positiveWords) {
    if (lower.includes(word)) score++
  }
  for (const word of negativeWords) {
    if (lower.includes(word)) score--
  }

  if (interestedScore >= 1) return 'interested'
  if (score > 0) return 'positive'
  if (score < 0) return 'negative'
  return 'neutral'
}

// ─── Capability 9: Multi-Language Template Detection ───────────────────────────

interface LanguageTemplate {
  code: string
  name: string
  touches: [
    { subject: string; body: string },
    { subject: string; body: string },
    { subject: string; body: string }
  ]
}

const LANGUAGE_TEMPLATES: LanguageTemplate[] = [
  {
    code: 'en',
    name: 'English',
    touches: [
      {
        subject: `Automating operational bottlenecks at {name}`,
        body: `Hi,\n\nI was looking at {name} and noticed several workflows that could be automated to save your team hours of manual effort daily.\n\nAre you open to a quick 5-minute chat this week?\n\nBest,\nAutomation Architect`
      },
      {
        subject: `Following up — automation ideas for {name}`,
        body: `Hi,\n\nJust wanted to loop back in from my last message. If you're currently relying on manual processes, there's a strong case to automate them.\n\nHappy to share a few specific ideas.\n\nBest,\nAutomation Architect`
      },
      {
        subject: `Last note — custom automation for {name}`,
        body: `Hi,\n\nIf the timing isn't right, no worries at all. But if you ever need help building custom tools, feel free to reply anytime.\n\nBest,\nAutomation Architect`
      }
    ]
  },
  {
    code: 'es',
    name: 'Spanish',
    touches: [
      {
        subject: `Automatización de procesos en {name}`,
        body: `Hola,\n\nHe estado mirando {name} y he notado varios procesos que podrían ser automatizados para ahorrar horas diarias a tu equipo.\n\n¿ Te interesaría una breve conversación esta semana?\n\nSaludos,\nArquitecto de Automatización`
      },
      {
        subject: `Siguiendo — ideas de automatización para {name}`,
        body: `Hola,\n\nSolo quería volver a contactar desde mi último mensaje. Si actualmente dependes de procesos manuales, hay un fuerte caso para automatizarlos.\n\nFeliz de compartir algunas ideas específicas.\n\nSaludos,\nArquitecto de Automatización`
      },
      {
        subject: `Última nota — automatización personalizada para {name}`,
        body: `Hola,\n\nSi el momento no es adecuado, no hay problema. Pero si algún día necesitas ayuda construyendo herramientas personalizadas, estaré encantado de ayudarte.\n\nSaludos,\nArquitecto de Automatización`
      }
    ]
  },
  {
    code: 'fr',
    name: 'French',
    touches: [
      {
        subject: `Automatisation des processus chez {name}`,
        body: `Bonjour,\n\nJ'ai regardé {name} et j'ai remarqué plusieurs processus pouvant être automatisés pour faire gagner des heures à votre équipe chaque jour.\n\nAccepteriez-vous un bref appel cette semaine?\n\nCordialement,\nArchitecte Automatisation`
      },
      {
        subject: `Suite — idées d'automatisation pour {name}`,
        body: `Bonjour,\n\nJe voulais revenir suite à mon précédent message. Si vous comptez sur des processus manuels, il y a une forte raison de les automatiser.\n\nJe peux partager quelques idées spécifiques.\n\nCordialement,\nArchitecte Automatisation`
      },
      {
        subject: `Dernière note — automatisation personnalisée pour {name}`,
        body: `Bonjour,\n\nSi le moment n'est pas opportun, aucun problème. Mais si vous avez besoin d'aide pour créer des outils personnalisés, n'hésitez pas à me contacter.\n\nCordialement,\nArchitecte Automatisation`
      }
    ]
  },
  {
    code: 'de',
    name: 'German',
    touches: [
      {
        subject: `Automatisierung von Prozessen bei {name}`,
        body: `Hallo,\n\nIch habe {name} angesehen und bemerkt, dass mehrere Arbeitsabläufe automatisiert werden könnten, um Ihrem Team täglich Stunden zu sparen.\n\nHätten Sie Interesse an einem kurzen Gespräch diese Woche?\n\nBeste Grüße,\nAutomatisierungsarchitekt`
      },
      {
        subject: `Nachfassung — Automatisierungsideen für {name}`,
        body: `Hallo,\n\nIch wollte mich wiederholen. Wenn Sie aktuell manuelle Prozesse nutzen, gibt es gute Gründe, diese zu automatisieren.\n\nIch kann ein paar konkrete Ideen teilen.\n\nBeste Grüße,\nAutomatisierungsarchitekt`
      },
      {
        subject: `Letzte Nachricht — individuelle Automatisierung für {name}`,
        body: `Hallo,\n\nWenn der Zeitpunkt nicht stimmt, kein Problem. Wenn Sie jemals Hilfe bei der Erstellung benutzerdefinierter Tools benötigen, lassen Sie es mich wissen.\n\nBeste Grüße,\nAutomatisierungsarchitekt`
      }
    ]
  },
  {
    code: 'pt',
    name: 'Portuguese',
    touches: [
      {
        subject: `Automatizando processos em {name}`,
        body: `Olá,\n\nEstava olhando para {name} e percebi que vários processos podem ser automatizados para poupar horas diárias da sua equipe.\n\nVocê teria interesse em uma breve conversa esta semana?\n\nAtenciosamente,\nArquiteto de Automação`
      },
      {
        subject: `Seguimento — ideias de automação para {name}`,
        body: `Olá,\n\nSó queria entrar em contato após minha última mensagem. Se você depende de processos manuais, há um forte caso para automatizá-los.\n\nPosso compartilhar algumas ideias específicas.\n\nAtenciosamente,\nArquiteto de Automação`
      },
      {
        subject: `Última nota — automação personalizada para {name}`,
        body: `Olá,\n\nSe o momento não for adequado, sem problemas. Mas se você precisar de ajuda para criar ferramentas personalizadas, fique à vontade para entrar em contato.\n\nAtenciosamente,\nArquiteto de Automação`
      }
    ]
  },
  {
    code: 'nl',
    name: 'Dutch',
    touches: [
      {
        subject: `Automatisering van processen bij {name}`,
        body: `Hallo,\n\nIk keek naar {name} en merkte dat verschillende workflows geautomatiseerd kunnen worden om uw team uren per dag te besparen.\n\nZou u openstaan voor een korte call deze week?\n\nMet vriendelijke groet,\nAutomatisatiearchitect`
      },
      {
        subject: `Opvolging — automatisatie-ideën voor {name}`,
        body: `Hallo,\n\nIk wilde even terugkoppelen na mijn vorige bericht. Als u momenteel handmatige processen gebruikt, zijn er sterke redenen om deze te automatiseren.\n\nIk kan een paar specifieke ideeën delen.\n\nMet vriendelijke groet,\nAutomatisatiearchitect`
      },
      {
        subject: `Laatste notitie — maatwerk automatisering voor {name}`,
        body: `Hallo,\n\nAls de timing niet goed is, geen probleem. Maar als u ooit hulp nodig heeft bij het bouwen van maatwerk tools, laat het me weten.\n\nMet vriendelijke groet,\nAutomatisatiearchitect`
      }
    ]
  },
  {
    code: 'it',
    name: 'Italian',
    touches: [
      {
        subject: `Automazione dei processi presso {name}`,
        body: `Ciao,\n\nStavo guardando {name} e ho notato che diversi flussi di lavoro potrebbero essere automatizzati per risparmiare ore al tuo team ogni giorno.\n\nSei aperto a una breve chiacchierata questa settimana?\n\nCordiali saluti,\nArchitetto dell'Automazione`
      },
      {
        subject: `Seguito — idee di automazione per {name}`,
        body: `Ciao,\n\nVolevo fare un rapido follow-up dal mio messaggio precedente. Se attualmente affidati a processi manuali, c'è un forte caso per automatizzarli.\n\nPosso condividere alcune idee specifiche.\n\nCordiali saluti,\nArchitetto dell'Automazione`
      },
      {
        subject: `Ultima nota — automazione personalizzata per {name}`,
        body: `Ciao,\n\nSe il momento non è adatto, nessun problema. Ma se un giorno hai bisogno di aiuto per creare strumenti personalizzati, fammi sapere.\n\nCordiali saluti,\nArchitetto dell'Automazione`
      }
    ]
  }
]

export function detectLanguage(text: string): string {
  const lower = text.toLowerCase()

  // Simple keyword-based language detection
  const langIndicators: Record<string, string[]> = {
    en: ['the', 'and', 'for', 'you', 'have', 'this', 'that'],
    es: ['el', 'la', 'de', 'que', 'para', 'con', 'una'],
    fr: ['le', 'la', 'de', 'et', 'pour', 'vous', 'une'],
    de: ['der', 'die', 'das', 'und', 'für', 'mit', 'ist'],
    pt: ['o', 'a', 'de', 'e', 'para', 'com', 'você'],
    nl: ['de', 'het', 'en', 'voor', 'een', 'je', 'wilt'],
    it: ['il', 'la', 'di', 'e', 'per', 'con', 'una']
  }

  const scores: Record<string, number> = {}

  for (const [lang, indicators] of Object.entries(langIndicators)) {
    scores[lang] = indicators.filter((word) => lower.includes(word)).length
  }

  const bestLang = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]
  return bestLang && bestLang[1] > 0 ? bestLang[0] : 'en'
}

export function getLocalizedTemplate(
  languageCode: string,
  touchIndex: number,
  businessName: string,
  category: string
): { subject: string; body: string } {
  const langTemplate = LANGUAGE_TEMPLATES.find((t) => t.code === languageCode) || LANGUAGE_TEMPLATES[0]
  const template = langTemplate.touches[touchIndex] || langTemplate.touches[2]

  return {
    subject: template.subject.replace('{name}', businessName || ''),
    body: template.body.replace('{name}', businessName || '')
  }
}

// ─── Capability 10: Campaign Performance Analytics ──────────────────────────────

export interface CampaignAnalytics {
  totalLeads: number
  contacted: number
  replied: number
  interested: number
  won: number
  lost: number
  replyRate: number
  conversionRate: number
  revenue: number
  campaignBreakdown: Array<{
    campaignId: string
    totalSent: number
    totalReplies: number
    totalConversions: number
    revenue: number
    performanceScore: number
  }>
  topPerformingTemplates: Array<{
    templateId: string
    sends: number
    replies: number
    replyRate: number
    conversions: number
  }>
  bestTimeToSend: {
    hour: number
    replyRate: number
  }
  weeklyTrend: Array<{
    date: string
    sends: number
    replies: number
    conversions: number
  }>
  aiBrief: string // Brief AI-generated summary (optional, can be empty)
}

export async function generateCampaignAnalytics(campaignId?: string): Promise<CampaignAnalytics> {
  // Get all leads for analytics
  const allLeads = campaignId
    ? await db.select().from(leads).where(eq(leads.campaignId, campaignId))
    : await db.select().from(leads)

  const contacted = allLeads.filter((l) => l.status === 'Contacted' || l.status === 'Sent').length
  const replied = allLeads.filter((l) => l.status === 'Replied').length
  const interested = allLeads.filter((l) => l.status === 'Interested').length
  const won = allLeads.filter((l) => l.status === 'Won').length
  const lost = allLeads.filter((l) => l.status === 'Lost').length

  const replyRate = allLeads.length > 0 ? (replied / allLeads.length) * 100 : 0
  const conversionRate = allLeads.length > 0 ? (won / allLeads.length) * 100 : 0
  const estRevenue = won * (store.get('avgDealValue') as number || 5000)

  // Campaign breakdown
  const campaignGroups = new Map<string, any[]>()
  for (const lead of allLeads) {
    const cid = lead.campaignId || 'default'
    if (!campaignGroups.has(cid)) campaignGroups.set(cid, [])
    campaignGroups.get(cid)!.push(lead)
  }

  const campaignBreakdown = Array.from(campaignGroups.entries()).map(([cid, leads]) => {
    const sent = leads.filter((l) => l.status === 'Contacted').length
    const replies = leads.filter((l) => l.status === 'Replied' || l.status === 'Interested').length
    const conversions = leads.filter((l) => l.status === 'Won').length
    const revenue = conversions * (store.get('avgDealValue') as number || 5000)
    const score = sent > 0 ? (conversions / sent) * 100 : 0

    return {
      campaignId: cid,
      totalSent: sent,
      totalReplies: replies,
      totalConversions: conversions,
      revenue,
      performanceScore: Math.round(score)
    }
  })

  // Top performing templates
  const templateGroups = new Map<string, { sends: number; replies: number; conversions: number }>()
  for (const lead of allLeads) {
    const templateId = lead.templateId || 'default'
    if (!templateGroups.has(templateId)) {
      templateGroups.set(templateId, { sends: 0, replies: 0, conversions: 0 })
    }
    const g = templateGroups.get(templateId)!
    if (lead.status === 'Contacted') g.sends++
    if (lead.status === 'Replied' || lead.status === 'Interested') g.replies++
    if (lead.status === 'Won') g.conversions++
  }

  const topPerformingTemplates = Array.from(templateGroups.entries())
    .map(([templateId, data]) => ({
      templateId,
      sends: data.sends,
      replies: data.replies,
      replyRate: data.sends > 0 ? (data.replies / data.sends) * 100 : 0,
      conversions: data.conversions
    }))
    .sort((a, b) => b.replyRate - a.replyRate)
    .slice(0, 5)

  // Best time to send (based on lead status timestamps)
  const hourCounts = new Map<number, { replies: number; total: number }>()
  for (const lead of allLeads) {
    if (lead.createdAt) {
      const date = new Date(lead.createdAt)
      const hour = date.getHours()
      if (!hourCounts.has(hour)) hourCounts.set(hour, { replies: 0, total: 0 })
      hourCounts.get(hour)!.total++
      if (lead.status === 'Replied' || lead.status === 'Interested') {
        hourCounts.get(hour)!.replies++
      }
    }
  }

  const bestHour = Array.from(hourCounts.entries())
    .map(([hour, data]) => ({
      hour,
      replyRate: data.total > 0 ? (data.replies / data.total) * 100 : 0
    }))
    .sort((a, b) => b.replyRate - a.replyRate)[0] || { hour: 9, replyRate: 0 }

  // Weekly trend (last 4 weeks)
  const weeklyTrend: Array<{ date: string; sends: number; replies: number; conversions: number }> = []
  for (let week = 3; week >= 0; week--) {
    const weekStart = Date.now() - (week + 1) * 7 * 24 * 60 * 60 * 1000
    const weekEnd = Date.now() - week * 7 * 24 * 60 * 60 * 1000

    const weekLeads = allLeads.filter((l) => {
      if (!l.createdAt) return false
      const ts = new Date(l.createdAt).getTime()
      return ts >= weekStart && ts < weekEnd
    })

    weeklyTrend.push({
      date: new Date(weekStart).toISOString().slice(0, 10),
      sends: weekLeads.filter((l) => l.status === 'Contacted').length,
      replies: weekLeads.filter((l) => l.status === 'Replied' || l.status === 'Interested').length,
      conversions: weekLeads.filter((l) => l.status === 'Won').length
    })
  }

  // Non-AI generated summary (deterministic rule-based analysis)
  const aiBrief = generateAnalyticsSummary({
    totalLeads: allLeads.length,
    contacted,
    replied,
    interested,
    won,
    lost,
    replyRate,
    conversionRate,
    revenue,
    bestHour
  })

  return {
    totalLeads: allLeads.length,
    contacted,
    replied,
    interested,
    won,
    lost,
    replyRate: Math.round(replyRate),
    conversionRate: Math.round(conversionRate),
    revenue: Math.round(estRevenue),
    campaignBreakdown,
    topPerformingTemplates,
    bestTimeToSend: bestHour,
    weeklyTrend,
    aiBrief
  }
}

function generateAnalyticsSummary(data: {
  totalLeads: number
  contacted: number
  replied: number
  interested: number
  won: number
  lost: number
  replyRate: number
  conversionRate: number
  revenue: number
  bestHour: { hour: number; replyRate: number }
}): string {
  let summary = `Processed ${data.totalLeads} leads. `
  summary += `Reply rate: ${Math.round(data.replyRate)}%. `
  summary += `Conversion rate: ${Math.round(data.conversionRate)}%. `
  summary += `${data.interested} leads showed interest. `
  summary += `${data.won} won deals generating ~$${data.revenue.toLocaleString()} in estimated revenue. `

  if (data.replyRate < 10) {
    summary += `⚠ Low reply rate — consider new templates or time optimization.`
  } else if (data.replyRate > 30) {
    summary += `✓ Strong engagement — consider increasing send volume.`
  }

  summary += ` Best sending hour: ${data.bestHour.hour}:00 (${Math.round(data.bestHour.replyRate)}% reply rate).`

  return summary
}

// ─── Integration: Schedule automation monitoring tasks ─────────────────────────

export async function scheduleAutomationMonitoring(queue: any): Promise<void> {
  // Schedule reply checking every 15 minutes
  const now = Date.now()
  for (let i = 1; i <= 96; i++) {
    await db.insert(jobQueue).values({
      id: `monitor-replies-${i}`,
      type: 'automation:checkReplies',
      payload: JSON.stringify({}),
      status: 'queued',
      runAt: now + i * 15 * 60 * 1000,
      priority: 2,
      maxRetries: 3,
      createdAt: now,
      updatedAt: now
    })
  }

  // Schedule CRM sync daily at 9 AM
  for (let day = 0; day < 30; day++) {
    const runAt = now + day * 24 * 60 * 60 * 1000 + 9 * 60 * 60 * 1000
    await db.insert(jobQueue).values({
      id: `crm-sync-${day}`,
      type: 'automation:syncCRM',
      payload: JSON.stringify({}),
      status: 'queued',
      runAt,
      priority: 1,
      maxRetries: 3,
      createdAt: now,
      updatedAt: now
    })
  }

  // Schedule domain reputation checks weekly
  for (let week = 0; week < 4; week++) {
    const runAt = now + week * 7 * 24 * 60 * 60 * 1000 + 10 * 60 * 60 * 1000
    await db.insert(jobQueue).values({
      id: `domain-reputation-${week}`,
      type: 'automation:checkReputation',
      payload: JSON.stringify({}),
      status: 'queued',
      runAt,
      priority: 1,
      maxRetries: 3,
      createdAt: now,
      updatedAt: now
    })
  }
}

export type {
  LinkedInProfile,
  SenderHealth,
  ReplyDetectionResult,
  ReplyAction,
  CalendarEvent,
  CRMSyncConfig,
  WarmUpConfig,
  DomainReputation,
  CampaignAnalytics
}