import { db } from '../db/client'
import { leads, replies, sentimentAnalyses, messages, emailTrackingEvents } from '../db/schema'
import { eq, desc, sql } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from './event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type HealthLevel = 'healthy' | 'at_risk' | 'churn_risk' | 'critical'
export type SurveyStatus = 'sent' | 'responded' | 'reminded' | 'expired'

export interface HealthScore {
  leadId: string
  score: number
  level: HealthLevel
  factors: Array<{ name: string; weight: number; score: number; impact: number }>
  lastActivityAt: number
  churnRisk: number
  expansionOpportunities: number
  npsScore?: number
  trend: Array<{ date: string; score: number }>
  nextCheckAt: number
  calculatedAt: number
}

export interface NPSSurvey {
  id: string
  leadId: string
  status: SurveyStatus
  sentAt: number
  respondedAt?: number
  npsScore?: number
  feedback?: string
  reminderCount: number
  expiresAt: number
  createdAt: number
  updatedAt: number
}

export interface ChurnRisk {
  leadId: string
  businessName: string
  riskScore: number
  level: HealthLevel
  reasons: string[]
  lastEngagement: number
  daysSinceLastContact: number
  lastStatus: string
  recommendedAction: string
  createdAt: number
}

export async function calculateHealthScore(leadId: string): Promise<HealthScore> {
  const lead = await db
    .select()
    .from(leads)
    .where(eq(leads.id, leadId))
    .then((r) => r[0])
  if (!lead) throw new Error('Lead not found')

  const now = Date.now()
  const factors: HealthScore['factors'] = []

  const lastActivity = lead.updatedAt
  const daysInactive = (now - lastActivity) / (24 * 60 * 60 * 1000)
  const activityScore = Math.max(0, 100 - daysInactive * 5)
  factors.push({
    name: 'Recent Activity',
    weight: 0.3,
    score: activityScore,
    impact: activityScore * 0.3
  })

  const recentReplies = await db.select().from(replies).where(eq(replies.leadId, leadId)).all()
  const replySentiments = recentReplies.map((r) => r.sentiment)
  const positiveReplies = replySentiments.filter((s) => s === 'positive').length
  const negativeReplies = replySentiments.filter((s) => s === 'negative').length
  const sentimentScore =
    replySentiments.length > 0
      ? ((positiveReplies - negativeReplies) / replySentiments.length) * 100
      : 50
  factors.push({
    name: 'Reply Sentiment',
    weight: 0.2,
    score: sentimentScore,
    impact: sentimentScore * 0.2
  })

  const recentTracking = await db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.leadId, leadId))
    .orderBy(desc(emailTrackingEvents.createdAt))
    .all()
  const opens = recentTracking.filter((e) => e.eventType === 'open').length
  const clicks = recentTracking.filter((e) => e.eventType === 'click').length
  const engagementScore = Math.min(100, opens * 10 + clicks * 15)
  factors.push({
    name: 'Email Engagement',
    weight: 0.2,
    score: engagementScore,
    impact: engagementScore * 0.2
  })

  const enrichmentScore = lead.enrichmentScore || 50
  factors.push({
    name: 'Enrichment Score',
    weight: 0.15,
    score: enrichmentScore,
    impact: enrichmentScore * 0.15
  })

  const statusScore = getScoreByStatus(lead.status || undefined)
  factors.push({
    name: 'Lead Status',
    weight: 0.15,
    score: statusScore,
    impact: statusScore * 0.15
  })

  const totalScore = factors.reduce((sum, f) => sum + f.impact, 0)
  const churnRisk = 100 - totalScore
  const level = getHealthLevel(totalScore, daysInactive, churnRisk)

  const npsSurvey = getNPSForLead(leadId)
  const npsScore = npsSurvey?.npsScore

  const trend = getHealthTrend(leadId, lead)

  return {
    leadId,
    score: Math.round(totalScore),
    level,
    factors,
    lastActivityAt: lastActivity,
    churnRisk: Math.round(churnRisk),
    expansionOpportunities: calculateExpansionOpportunities(lead),
    npsScore,
    trend,
    nextCheckAt: now + 24 * 60 * 60 * 1000,
    calculatedAt: now
  }
}

export async function calculateAllHealthScores(): Promise<HealthScore[]> {
  const allLeads = await db.select().from(leads).all()
  const scores: HealthScore[] = []
  for (const lead of allLeads) {
    try {
      const score = await calculateHealthScore(lead.id)
      scores.push(score)
      store.set(`health.score.${lead.id}`, score)
    } catch (err) {
      log.warn(`[Health] Failed to calculate score for lead ${lead.id}:`, err)
    }
  }
  store.set('health.scores', scores)
  return scores
}

export function getHealthScore(leadId: string): HealthScore | undefined {
  return ((store.get('health.scores') as HealthScore[]) || []).find((s) => s.leadId === leadId)
}

export function getChurnRisks(limit: number = 50): ChurnRisk[] {
  const allLeads = db.select().from(leads).all() as any[]
  const risks: ChurnRisk[] = []
  const now = Date.now()

  for (const lead of allLeads) {
    const score = getHealthScore(lead.id)
    if (!score || score.churnRisk < 40) continue

    const daysSinceContact = (now - (lead.updatedAt || 0)) / (24 * 60 * 60 * 1000)
    const reasons: string[] = []
    if (score.churnRisk > 70) reasons.push('High churn risk score')
    if (daysSinceContact > 30) reasons.push(`No contact in ${Math.round(daysSinceContact)} days`)
    if (
      score.factors.find((f) => f.name === 'Reply Sentiment')?.score &&
      score.factors.find((f) => f.name === 'Reply Sentiment')!.score < 30
    )
      reasons.push('Negative sentiment in replies')
    if (score.npsScore !== undefined && score.npsScore < 7) reasons.push('Low NPS score')

    risks.push({
      leadId: lead.id,
      businessName: lead.businessName || 'Unknown',
      riskScore: score.churnRisk,
      level: getHealthLevel(score.score, daysSinceContact, score.churnRisk),
      reasons,
      lastEngagement: lead.updatedAt,
      daysSinceLastContact: Math.round(daysSinceContact),
      lastStatus: lead.status || 'New',
      recommendedAction: getRecommendedAction(score, reasons),
      createdAt: now
    })
  }

  return risks.sort((a, b) => b.riskScore - a.riskScore).slice(0, limit)
}

export function getHealthTrend(leadId: string, lead: any): Array<{ date: string; score: number }> {
  const history =
    (store.get(`health.history.${leadId}`) as Array<{ date: string; score: number }>) || []
  if (history.length === 0) {
    return [{ date: new Date().toISOString().split('T')[0], score: lead.enrichmentScore || 50 }]
  }
  return history.slice(-30)
}

export async function sendNPSSurvey(leadId: string, template?: string): Promise<NPSSurvey> {
  const lead = await db
    .select()
    .from(leads)
    .where(eq(leads.id, leadId))
    .then((r) => r[0])
  if (!lead) throw new Error('Lead not found')

  const survey: NPSSurvey = {
    id: `nps-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    leadId,
    status: 'sent',
    sentAt: Date.now(),
    reminderCount: 0,
    expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const surveys = getNPSSurveys(leadId)
  surveys.push(survey)
  store.set('health.nps', surveys)

  if (lead.email) {
    const { createEmail, sendEmail } = await import('./email')
    await sendEmail({
      to: lead.email,
      subject: 'Quick question - how likely are you to recommend us?',
      body: generateNPSEmail(lead, survey, template),
      type: 'nps-survey',
      metadata: { surveyId: survey.id, leadId }
    })
  }

  eventBus.publish('health:nps:sent', { leadId, surveyId: survey.id })
  return survey
}

export function getNPSSurveys(leadId?: string): NPSSurvey[] {
  const surveys = (store.get('health.nps') as NPSSurvey[]) || []
  if (leadId) return surveys.filter((s) => s.leadId === leadId).sort((a, b) => b.sentAt - a.sentAt)
  return surveys.sort((a, b) => b.sentAt - a.sentAt)
}

export async function recordNPSScore(
  surveyId: string,
  score: number,
  feedback?: string
): Promise<boolean> {
  const surveys = getNPSSurveys()
  const idx = surveys.findIndex((s) => s.id === surveyId)
  if (idx < 0) return false

  surveys[idx].npsScore = score
  surveys[idx].feedback = feedback
  surveys[idx].status = 'responded'
  surveys[idx].respondedAt = Date.now()
  surveys[idx].updatedAt = Date.now()
  store.set('health.nps', surveys)

  const score_ = await calculateHealthScore(surveys[idx].leadId)
  store.set(`health.score.${surveys[idx].leadId}`, score_)
  eventBus.publish('health:nps:received', { leadId: surveys[idx].leadId, score, surveyId })
  return true
}

export function getNPSStats(): {
  totalSurveys: number
  responseRate: number
  npsScore: number
  detractors: number
  passives: number
  promoters: number
} {
  const surveys = getNPSSurveys().filter((s) => s.npsScore !== undefined)
  const total = getNPSSurveys().length
  const responded = surveys.length
  const npsScore =
    surveys.length > 0
      ? ((surveys.filter((s) => s.npsScore! >= 9).length -
          surveys.filter((s) => s.npsScore! <= 6).length) /
          surveys.length) *
        100
      : 0

  return {
    totalSurveys: total,
    responseRate: total > 0 ? Math.round((responded / total) * 100) : 0,
    npsScore: Math.round(npsScore),
    detractors: surveys.filter((s) => s.npsScore! <= 6).length,
    passives: surveys.filter((s) => s.npsScore! > 6 && s.npsScore! < 9).length,
    promoters: surveys.filter((s) => s.npsScore! >= 9).length
  }
}

export async function getHealthStats(): Promise<{
  totalScores: number
  healthy: number
  atRisk: number
  churnRisk: number
  critical: number
  avgScore: number
  avgNPS: number
  nps: ReturnType<typeof getNPSStats>
  churnRiskLeads: number
  byLevel: Record<string, number>
}> {
  const scores = (store.get('health.scores') as HealthScore[]) || []
  const byLevel: Record<string, number> = {}
  scores.forEach((s) => {
    byLevel[s.level] = (byLevel[s.level] || 0) + 1
  })

  const avgScore =
    scores.length > 0 ? Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length) : 0
  const nps = getNPSStats()

  return {
    totalScores: scores.length,
    healthy: scores.filter((s) => s.level === 'healthy').length,
    atRisk: scores.filter((s) => s.level === 'at_risk').length,
    churnRisk: scores.filter((s) => s.level === 'churn_risk').length,
    critical: scores.filter((s) => s.level === 'critical').length,
    avgScore,
    avgNPS: nps.npsScore,
    nps,
    churnRiskLeads: getChurnRisks().length,
    byLevel
  }
}

function getScoreByStatus(status?: string): number {
  switch (status) {
    case 'Won':
      return 100
    case 'Interested':
      return 80
    case 'Replied':
      return 70
    case 'Demo Scheduled':
      return 75
    case 'Proposal Sent':
      return 65
    case 'Contacted':
      return 50
    case 'Sent':
      return 40
    case 'New':
      return 30
    case 'Lost':
      return 0
    case 'DNC':
      return 0
    default:
      return 50
  }
}

function getHealthLevel(score: number, daysInactive: number, churnRisk: number): HealthLevel {
  if (churnRisk > 70 || daysInactive > 90) return 'critical'
  if (churnRisk > 50 || daysInactive > 60 || score < 40) return 'churn_risk'
  if (churnRisk > 30 || score < 60) return 'at_risk'
  return 'healthy'
}

function calculateExpansionOpportunities(lead: any): number {
  let score = 0
  if (lead.enrichmentScore && lead.enrichmentScore > 70) score += 30
  if (lead.companySize === 'enterprise') score += 20
  if (lead.status === 'Interested' || lead.status === 'Replied') score += 20
  if (lead.priority === 'A') score += 10
  return Math.min(100, score)
}

function getRecommendedAction(score: HealthScore, reasons: string[]): string {
  if (score.churnRisk > 70) return 'Urgent: Contact immediately to prevent churn'
  if (score.churnRisk > 50) return 'Send re-engagement campaign within 48h'
  if (score.churnRisk > 30) return 'Include in weekly check-in cadence'
  if (score.npsScore !== undefined && score.npsScore > 8)
    return 'Explore upsell/cross-sell opportunities'
  return 'Monitor weekly'
}

function generateNPSEmail(lead: any, survey: NPSSurvey, template?: string): string {
  return `
Hi ${lead.firstName || 'there'},

We hope you're enjoying working with us! Could you take a moment to let us know how likely you are to recommend ${lead.businessName || 'our service'} to a friend or colleague?

Your feedback helps us improve. It should only take a minute.

Scale: 0-10 (0=Not at all likely, 10=Extremely likely)

${survey.expiresAt > Date.now() ? `Your NPS survey link: https://docs.arix.app/nps/${survey.id}` : 'Survey expired'}

Thank you!

Best regards,
The Team
  `
}

function getNPSForLead(leadId: string): NPSSurvey | undefined {
  return getNPSSurveys(leadId)[0]
}
