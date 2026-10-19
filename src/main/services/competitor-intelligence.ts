import { db } from '../db/client'
import { leads, emailTracking, emailTrackingEvents, emailAccounts } from '../db/schema'
import { eq, desc } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface Competitor {
  id: string
  name: string
  domain?: string
  aliases: string[]
  keywords: string[]
  color: string
  priority: 'high' | 'medium' | 'low'
  createdAt: number
  updatedAt: number
}

export interface CompetitorMention {
  id: string
  competitorId: string
  leadId?: string
  source: 'email' | 'web' | 'social' | 'manual'
  contentType: string
  content: string
  sentiment: 'positive' | 'neutral' | 'negative'
  context: string
  metadata: Record<string, any>
  detectedAt: number
}

export interface CompetitorInsight {
  competitorId: string
  competitorName: string
  totalMentions: number
  mentionsBySource: Record<string, number>
  sentimentBreakdown: { positive: number; neutral: number; negative: number }
  recentMentions: CompetitorMention[]
  topLeads: Array<{ leadId: string; businessName: string; mentionCount: number }>
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  trends: Array<{ date: string; count: number; sentiment: string }>
}

export function createCompetitor(options: {
  name: string
  domain?: string
  aliases?: string[]
  keywords?: string[]
  color?: string
  priority?: Competitor['priority']
}): Competitor {
  const now = Date.now()
  return {
    id: `competitor-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: options.name,
    domain: options.domain,
    aliases: options.aliases || [],
    keywords: options.keywords || [],
    color: options.color || getRandomColor(),
    priority: options.priority || 'medium',
    createdAt: now,
    updatedAt: now
  }
}

export async function saveCompetitor(competitor: Competitor): Promise<boolean> {
  try {
    const competitors = getCompetitors()
    const idx = competitors.findIndex((c) => c.id === competitor.id)
    if (idx >= 0) competitors[idx] = competitor
    else competitors.push(competitor)
    store.set('competitors.list', competitors)
    return true
  } catch {
    return false
  }
}

export function getCompetitors(): Competitor[] {
  return (store.get('competitors.list') as Competitor[]) || []
}

export function getCompetitor(competitorId: string): Competitor | undefined {
  return getCompetitors().find((c) => c.id === competitorId)
}

export async function deleteCompetitor(competitorId: string): Promise<boolean> {
  try {
    const mentions = getCompetitorMentions().filter((m) => m.competitorId !== competitorId)
    store.set(
      'competitors.list',
      getCompetitors().filter((c) => c.id !== competitorId)
    )
    store.set('competitors.mentions', mentions)
    return true
  } catch {
    return false
  }
}

export function recordCompetitorMention(
  mention: Omit<CompetitorMention, 'id' | 'detectedAt'>
): CompetitorMention {
  const newMention: CompetitorMention = {
    id: `mention-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    ...mention,
    detectedAt: Date.now()
  }

  const mentions = getCompetitorMentions()
  mentions.push(newMention)
  store.set('competitors.mentions', mentions.slice(-5000))

  return newMention
}

export function getCompetitorMentions(competitorId?: string): CompetitorMention[] {
  const mentions = (store.get('competitors.mentions') as CompetitorMention[]) || []
  if (competitorId) return mentions.filter((m) => m.competitorId === competitorId)
  return mentions
}

export function getMentionsForLead(leadId: string): CompetitorMention[] {
  return getCompetitorMentions().filter((m) => m.leadId === leadId)
}

export function detectCompetitorMentions(
  content: string,
  competitorId?: string
): Array<{
  competitorId: string
  competitorName: string
  match: string
  type: 'name' | 'alias' | 'keyword'
}> {
  const competitors = competitorId
    ? getCompetitors().filter((c) => c.id === competitorId)
    : getCompetitors()

  const matches: Array<{
    competitorId: string
    competitorName: string
    match: string
    type: 'name' | 'alias' | 'keyword'
  }> = []
  const lowerContent = content.toLowerCase()

  for (const competitor of competitors) {
    if (lowerContent.includes(competitor.name.toLowerCase())) {
      matches.push({
        competitorId: competitor.id,
        competitorName: competitor.name,
        match: competitor.name,
        type: 'name'
      })
    }
    for (const alias of competitor.aliases) {
      if (lowerContent.includes(alias.toLowerCase())) {
        matches.push({
          competitorId: competitor.id,
          competitorName: competitor.name,
          match: alias,
          type: 'alias'
        })
      }
    }
    for (const keyword of competitor.keywords) {
      if (lowerContent.includes(keyword.toLowerCase())) {
        matches.push({
          competitorId: competitor.id,
          competitorName: competitor.name,
          match: keyword,
          type: 'keyword'
        })
      }
    }
  }

  return matches
}

export function analyzeMentionSentiment(content: string): 'positive' | 'neutral' | 'negative' {
  const positiveWords = [
    'great',
    'love',
    'excellent',
    'amazing',
    'best',
    'good',
    'happy',
    'satisfied',
    'recommend',
    'impressed',
    'wonderful',
    'fantastic',
    'awesome'
  ]
  const negativeWords = [
    'bad',
    'terrible',
    'awful',
    'worst',
    'hate',
    'disappointed',
    'frustrated',
    'poor',
    'horrible',
    'never',
    'avoid',
    'issues',
    'problems',
    'complaint'
  ]

  const lowerContent = content.toLowerCase()
  let positiveScore = 0
  let negativeScore = 0

  positiveWords.forEach((word) => {
    if (lowerContent.includes(word)) positiveScore++
  })
  negativeWords.forEach((word) => {
    if (lowerContent.includes(word)) negativeScore++
  })

  if (positiveScore > negativeScore) return 'positive'
  if (negativeScore > positiveScore) return 'negative'
  return 'neutral'
}

export async function scanEmailsForCompetitors(): Promise<CompetitorMention[]> {
  const emails = db.select().from(emailTracking).all()
  const events = db.select().from(emailTrackingEvents).all()
  const competitors = getCompetitors()
  const mentions: CompetitorMention[] = []

  const contents = new Map<string, { leadId: string; source: string; content: string }>()

  emails.forEach((email) => {
    if (email.subject) {
      const subject = email.subject
      const key = `${email.leadId || ''}-subject`
      if (!contents.has(key))
        contents.set(key, { leadId: email.leadId || '', source: 'email', content: subject })
      else contents.get(key)!.content += ' ' + subject
    }
    if (email.body) {
      const body = email.body
      const key = `${email.leadId || ''}-body`
      if (!contents.has(key))
        contents.set(key, { leadId: email.leadId || '', source: 'email', content: body })
      else contents.get(key)!.content += ' ' + body
    }
  })

  events.forEach((event: any) => {
    if ((event as any).eventData) {
      const key = `${event.leadId || ''}-event-${event.id}`
      contents.set(key, {
        leadId: event.leadId || '',
        source: 'email',
        content: JSON.stringify((event as any).eventData)
      })
    }
  })

  for (const [, { leadId, source, content }] of contents.entries()) {
    const matches = detectCompetitorMentions(content)
    for (const match of matches) {
      const sentiment = analyzeMentionSentiment(content)
      mentions.push(
        recordCompetitorMention({
          competitorId: match.competitorId,
          leadId,
          source: source as any,
          contentType: 'text',
          content: content.slice(0, 500),
          sentiment,
          context: content.slice(0, 200),
          metadata: { match }
        })
      )
    }
  }

  return mentions
}

export function getCompetitorInsight(competitorId: string): CompetitorInsight | null {
  const competitor = getCompetitor(competitorId)
  if (!competitor) return null

  const mentions = getCompetitorMentions(competitorId)
  const mentionsBySource: Record<string, number> = {}
  const sentimentBreakdown = { positive: 0, neutral: 0, negative: 0 }
  const leadMentionCount = new Map<string, number>()
  const recentMentions = mentions.sort((a, b) => b.detectedAt - a.detectedAt).slice(0, 20)

  mentions.forEach((m) => {
    mentionsBySource[m.source] = (mentionsBySource[m.source] || 0) + 1
    sentimentBreakdown[m.sentiment]++
    if (m.leadId) {
      leadMentionCount.set(m.leadId, (leadMentionCount.get(m.leadId) || 0) + 1)
    }
  })

  const topLeads = Array.from(leadMentionCount.entries())
    .map(([leadId, count]) => ({ leadId, mentionCount: count }))
    .sort((a, b) => b.mentionCount - a.mentionCount)
    .slice(0, 10)
    .map((l) => {
      const lead = db.select().from(leads).where(eq(leads.id, l.leadId)).get()
      return {
        leadId: l.leadId,
        businessName: lead?.businessName || 'Unknown',
        mentionCount: l.mentionCount
      }
    })

  const trends = calculateMentionTrends(mentions)
  const threatLevel = calculateThreatLevel(mentions, sentimentBreakdown)

  return {
    competitorId,
    competitorName: competitor.name,
    totalMentions: mentions.length,
    mentionsBySource,
    sentimentBreakdown,
    recentMentions,
    topLeads,
    threatLevel,
    trends
  }
}

export function getAllCompetitorInsights(): CompetitorInsight[] {
  const competitors = getCompetitors()
  return competitors
    .map((c) => getCompetitorInsight(c.id))
    .filter((i): i is CompetitorInsight => i !== null)
}

export async function getCompetitorStats(): Promise<{
  totalCompetitors: number
  totalMentions: number
  highThreatCount: number
  criticalThreatCount: number
  mentionsBySource: Record<string, number>
  avgSentiment: number
}> {
  const competitors = getCompetitors()
  const mentions = getCompetitorMentions()
  const insights = getAllCompetitorInsights()

  const mentionsBySource: Record<string, number> = {}
  let totalSentiment = 0
  let sentimentCount = 0

  mentions.forEach((m) => {
    mentionsBySource[m.source] = (mentionsBySource[m.source] || 0) + 1
    if (m.sentiment === 'positive') {
      totalSentiment += 1
      sentimentCount++
    } else if (m.sentiment === 'negative') {
      totalSentiment -= 1
      sentimentCount++
    } else sentimentCount++
  })

  const highThreat = insights.filter((i) => i.threatLevel === 'high').length
  const criticalThreat = insights.filter((i) => i.threatLevel === 'critical').length

  return {
    totalCompetitors: competitors.length,
    totalMentions: mentions.length,
    highThreatCount: highThreat,
    criticalThreatCount: criticalThreat,
    mentionsBySource,
    avgSentiment: sentimentCount > 0 ? Math.round((totalSentiment / sentimentCount) * 100) : 0
  }
}

export async function addDefaultCompetitors(): Promise<void> {
  const defaults: Omit<Competitor, 'id' | 'createdAt' | 'updatedAt'>[] = [
    {
      name: 'HubSpot',
      domain: 'hubspot.com',
      aliases: ['hubspot', 'hs'],
      keywords: ['hubspot', 'hub spot'],
      // eslint-disable-next-line no-restricted-syntax -- literal brand color for named competitor, not theme-driven
      color: '#ff7a59',
      priority: 'high'
    },
    {
      name: 'Salesforce',
      domain: 'salesforce.com',
      aliases: ['sfdc', 'sales force'],
      keywords: ['salesforce', 'crm salesforce'],
      // eslint-disable-next-line no-restricted-syntax -- literal brand color for named competitor, not theme-driven
      color: '#00a1e0',
      priority: 'high'
    },
    {
      name: 'Mailchimp',
      domain: 'mailchimp.com',
      aliases: ['mc'],
      keywords: ['mailchimp', 'mail chimp'],
      // eslint-disable-next-line no-restricted-syntax -- literal brand color for named competitor, not theme-driven
      color: '#ffe01b',
      priority: 'medium'
    },
    {
      name: 'ActiveCampaign',
      domain: 'activecampaign.com',
      aliases: ['ac'],
      keywords: ['activecampaign', 'active campaign'],
      // eslint-disable-next-line no-restricted-syntax -- literal brand color for named competitor, not theme-driven
      color: '#2d3e50',
      priority: 'medium'
    },
    {
      name: 'ConvertKit',
      domain: 'convertkit.com',
      aliases: ['ck'],
      keywords: ['convertkit', 'convert kit'],
      // eslint-disable-next-line no-restricted-syntax -- literal brand color for named competitor, not theme-driven
      color: '#ffab00',
      priority: 'medium'
    }
  ]

  for (const competitor of defaults) {
    if (!getCompetitors().some((c) => c.name === competitor.name)) {
      await saveCompetitor({ ...competitor, id: '', createdAt: 0, updatedAt: 0 })
    }
  }
}

function calculateMentionTrends(
  mentions: CompetitorMention[]
): Array<{ date: string; count: number; sentiment: string }> {
  const dayMap = new Map<string, any[]>()
  mentions.forEach((m) => {
    const date = new Date(m.detectedAt).toISOString().split('T')[0]
    if (!dayMap.has(date)) dayMap.set(date, [])
    dayMap.get(date)!.push(m)
  })

  return Array.from(dayMap.entries())
    .map(([date, dayMentions]) => {
      const positive = dayMentions.filter((m) => m.sentiment === 'positive').length
      const negative = dayMentions.filter((m) => m.sentiment === 'negative').length
      const sentiment =
        positive > negative ? 'positive' : negative > positive ? 'negative' : 'neutral'
      return { date, count: dayMentions.length, sentiment }
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)
}

function calculateThreatLevel(
  mentions: CompetitorMention[],
  sentiment: { positive: number; neutral: number; negative: number }
): 'low' | 'medium' | 'high' | 'critical' {
  const total = mentions.length
  if (total === 0) return 'low'
  if (total > 50 && sentiment.negative > sentiment.positive) return 'critical'
  if (total > 30 && sentiment.negative > sentiment.positive) return 'high'
  if (total > 15) return 'medium'
  return 'low'
}

function getRandomColor(): string {
  /* eslint-disable no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues */
  const colors = [
    '#ff6b6b',
    '#4ecdc4',
    '#45b7d1',
    '#f9ca24',
    '#6c5ce7',
    '#a29bfe',
    '#fd79a8',
    '#00b894'
  ]
  /* eslint-enable no-restricted-syntax */
  return colors[Math.floor(Math.random() * colors.length)]
}
