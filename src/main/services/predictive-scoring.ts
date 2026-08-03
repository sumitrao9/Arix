import { db } from '../db/client'
import { leads, emailTracking, emailTrackingEvents, emailAccounts, jobQueue } from '../db/schema'
import { eq, gte, lt, desc, count, sql } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface PredictiveScore {
  leadId: string
  score: number
  confidence: number
  probability: number
  factors: Array<{ factor: string; weight: number; contribution: number }>
  similarLeads: Array<{ leadId: string; businessName: string; status: string; score: number }>
  recommendation: 'pursue_aggressively' | 'pursue' | 'nurture' | 'pause' | 'discard'
  estimatedDealValue: number
  expectedCloseDate: number
  channel: string
  historicalAccuracy: number
}

export interface ConversionPattern {
  source: string
  totalLeads: number
  conversions: number
  conversionRate: number
  avgDealValue: number
  avgDaysToClose: number
  bestPerformingCategory?: string
  bestPerformingTime?: { hour: number; day: number }
}

export interface ScoreAccuracy {
  date: string
  predictions: Array<{ leadId: string; predictedScore: number; actualStatus: string }>
  accuracy: number
  totalPredictions: number
  correctPredictions: number
}

export function calculatePredictiveScore(leadId: string): PredictiveScore | null {
  const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
  if (!lead) return null

  const patterns = getConversionPatterns()
  const leadPattern = patterns.find((p) => p.source === lead.leadSource) || patterns[0]
  const trackingEvents = db
    .select()
    .from(emailTrackingEvents)
    .where(eq(emailTrackingEvents.leadId, leadId))
    .all()

  let score = 0
  const factors: Array<{ factor: string; weight: number; contribution: number }> = []

  const sourceWeight = leadPattern?.conversionRate || 0.1
  const sourceContribution = Math.round(sourceWeight * 100)
  score += sourceContribution
  factors.push({ factor: 'Source Performance', weight: 0.25, contribution: sourceContribution })

  if (lead.enrichmentScore) {
    const enrichmentContribution = Math.min(25, Math.round((lead.enrichmentScore / 100) * 25))
    score += enrichmentContribution
    factors.push({ factor: 'Enrichment Score', weight: 0.2, contribution: enrichmentContribution })
  }

  const openEvents = trackingEvents.filter((e) => e.eventType === 'open').length
  const clickEvents = trackingEvents.filter((e) => e.eventType === 'click').length
  const replyEvents = trackingEvents.filter((e) => e.eventType === 'reply').length

  const engagementContribution = Math.min(20, openEvents * 5 + clickEvents * 8 + replyEvents * 15)
  score += engagementContribution
  factors.push({ factor: 'Engagement Level', weight: 0.2, contribution: engagementContribution })

  if (lead.status === 'Replied') {
    const replyContribution = 20
    score += replyContribution
    factors.push({ factor: 'Reply Status', weight: 0.15, contribution: replyContribution })
  } else if (lead.status === 'Contacted') {
    const contactedContribution = 10
    score += contactedContribution
    factors.push({ factor: 'Contacted Status', weight: 0.1, contribution: contactedContribution })
  }

  if (lead.priority === 'A') {
    score += 10
    factors.push({ factor: 'Priority A', weight: 0.1, contribution: 10 })
  } else if (lead.priority === 'B') {
    score += 5
    factors.push({ factor: 'Priority B', weight: 0.05, contribution: 5 })
  }

  if (lead.website) {
    score += 3
    factors.push({ factor: 'Has Website', weight: 0.03, contribution: 3 })
  }

  if (lead.phone) {
    score += 2
    factors.push({ factor: 'Has Phone', weight: 0.02, contribution: 2 })
  }

  score = Math.min(100, Math.max(0, score))

  const confidence = calculateConfidence(lead, trackingEvents, leadPattern)
  const probability = Math.round((score / 100) * (leadPattern?.conversionRate || 0.1) * 10) / 10
  const recommendation = getRecommendation(score, probability)
  const estimatedDealValue = calculateEstimatedDealValue(lead, leadPattern)
  const expectedCloseDate = calculateExpectedCloseDate(lead, leadPattern)
  const similarLeads = findSimilarLeads(leadId, lead)
  const historicalAccuracy = getHistoricalAccuracy()

  return {
    leadId,
    score,
    confidence,
    probability,
    factors,
    similarLeads,
    recommendation,
    estimatedDealValue,
    expectedCloseDate,
    channel: lead.leadSource || 'unknown',
    historicalAccuracy
  }
}

export async function batchCalculatePredictiveScores(
  leadIds: string[]
): Promise<PredictiveScore[]> {
  const scores: PredictiveScore[] = []
  for (const leadId of leadIds) {
    const score = calculatePredictiveScore(leadId)
    if (score) scores.push(score)
  }
  return scores.sort((a, b) => b.score - a.score)
}

export async function getHotLeads(threshold: number = 70): Promise<PredictiveScore[]> {
  const allLeads = await db.select().from(leads).all()
  const scores = await batchCalculatePredictiveScores(allLeads.map((l) => l.id))
  return scores.filter((s) => s.score >= threshold)
}

export async function getLeadsToNurture(): Promise<PredictiveScore[]> {
  const allLeads = await db.select().from(leads).all()
  const scores = await batchCalculatePredictiveScores(allLeads.map((l) => l.id))
  return scores.filter((s) => s.recommendation === 'nurture' || s.recommendation === 'pause')
}

export function getConversionPatterns(): ConversionPattern[] {
  const allLeads = db.select().from(leads).all()
  const patterns = new Map<string, any[]>()

  allLeads.forEach((lead) => {
    const source = lead.leadSource || 'unknown'
    if (!patterns.has(source)) patterns.set(source, [])
    patterns.get(source)!.push(lead)
  })

  const conversionPatterns: ConversionPattern[] = []
  for (const [source, sourceLeads] of patterns.entries()) {
    const conversions = sourceLeads.filter((l) => l.status === 'Won').length
    const conversionRate = sourceLeads.length > 0 ? conversions / sourceLeads.length : 0
    const avgDealValue = (store.get('avgDealValue') as number) || 5000

    conversionPatterns.push({
      source,
      totalLeads: sourceLeads.length,
      conversions,
      conversionRate,
      avgDealValue,
      avgDaysToClose: 30
    })
  }

  return conversionPatterns.sort((a, b) => b.conversionRate - a.conversionRate)
}

export async function getPredictionAccuracy(): Promise<ScoreAccuracy[]> {
  const accuracyRecords = (store.get('predictive.accuracy') as ScoreAccuracy[]) || []
  return accuracyRecords.slice(-30)
}

export async function recordPredictionAccuracy(
  leadId: string,
  predictedScore: number,
  actualStatus: string
): Promise<void> {
  const today = new Date().toISOString().split('T')[0]
  const accuracyRecords = (store.get('predictive.accuracy') as ScoreAccuracy[]) || []
  const existingIndex = accuracyRecords.findIndex((r) => r.date === today)

  const prediction = { leadId, predictedScore, actualStatus }

  if (existingIndex >= 0) {
    accuracyRecords[existingIndex].predictions.push(prediction)
    accuracyRecords[existingIndex].totalPredictions++
    const correct = actualStatus === 'Won' || actualStatus === 'Replied'
    if (correct) accuracyRecords[existingIndex].correctPredictions++
    accuracyRecords[existingIndex].accuracy = Math.round(
      (accuracyRecords[existingIndex].correctPredictions /
        accuracyRecords[existingIndex].totalPredictions) *
        100
    )
  } else {
    const correct = actualStatus === 'Won' || actualStatus === 'Replied'
    accuracyRecords.push({
      date: today,
      predictions: [prediction],
      accuracy: correct ? 100 : 0,
      totalPredictions: 1,
      correctPredictions: correct ? 1 : 0
    })
  }

  store.set('predictive.accuracy', accuracyRecords.slice(-30))
}

export async function getTopConversionSources(): Promise<ConversionPattern[]> {
  const patterns = getConversionPatterns()
  return patterns
    .filter((p) => p.totalLeads >= 5)
    .sort((a, b) => b.conversionRate - a.conversionRate)
    .slice(0, 10)
}

export async function getWorstConversionSources(): Promise<ConversionPattern[]> {
  const patterns = getConversionPatterns()
  return patterns
    .filter((p) => p.totalLeads >= 3)
    .sort((a, b) => a.conversionRate - b.conversionRate)
    .slice(0, 10)
}

export async function getLeadScoringTrend(
  days: number = 30
): Promise<Array<{ date: string; avgScore: number; hotLeads: number; conversions: number }>> {
  const startDate = Date.now() - days * 24 * 60 * 60 * 1000
  const allLeads = await db.select().from(leads).where(gte(leads.createdAt, startDate)).all()
  const trend: Array<{ date: string; avgScore: number; hotLeads: number; conversions: number }> = []

  const dayMap = new Map<string, any[]>()
  allLeads.forEach((lead) => {
    const date = new Date(lead.createdAt).toISOString().split('T')[0]
    if (!dayMap.has(date)) dayMap.set(date, [])
    dayMap.get(date)!.push(lead)
  })

  for (const [date, dayLeads] of dayMap.entries()) {
    const scores = await batchCalculatePredictiveScores(dayLeads.map((l) => l.id))
    const avgScore =
      scores.length > 0
        ? Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length)
        : 0
    const hotLeads = scores.filter((s) => s.score >= 70).length
    const conversions = dayLeads.filter((l) => l.status === 'Won').length
    trend.push({ date, avgScore, hotLeads, conversions })
  }

  return trend.sort((a, b) => a.date.localeCompare(b.date))
}

function calculateConfidence(lead: any, trackingEvents: any[], leadPattern: any): number {
  let confidence = 50

  if (leadPattern && leadPattern.totalLeads >= 10) confidence += 20
  else if (leadPattern && leadPattern.totalLeads >= 5) confidence += 10

  if (lead.enrichmentScore && lead.enrichmentScore > 0) confidence += 10
  if (trackingEvents.length > 5) confidence += 10
  if (lead.status === 'Replied' || lead.status === 'Contacted') confidence += 10

  return Math.min(100, confidence)
}

function getRecommendation(score: number, probability: number): PredictiveScore['recommendation'] {
  if (score >= 80 && probability >= 0.3) return 'pursue_aggressively'
  if (score >= 60 && probability >= 0.15) return 'pursue'
  if (score >= 40 && probability >= 0.05) return 'nurture'
  if (score >= 20) return 'pause'
  return 'discard'
}

function calculateEstimatedDealValue(lead: any, leadPattern: any): number {
  const baseValue = leadPattern?.avgDealValue || (store.get('avgDealValue') as number) || 5000
  const scoreMultiplier = (lead.enrichmentScore || 50) / 100
  return Math.round(baseValue * (0.5 + scoreMultiplier))
}

function calculateExpectedCloseDate(lead: any, leadPattern: any): number {
  const avgDays = leadPattern?.avgDaysToClose || 30
  const createdDate = new Date(lead.createdAt)
  const expectedClose = new Date(createdDate.getTime() + avgDays * 24 * 60 * 60 * 1000)
  return expectedClose.getTime()
}

function findSimilarLeads(leadId: string, lead: any): PredictiveScore['similarLeads'] {
  const allLeads = db
    .select()
    .from(leads)
    .where(eq(leads.leadSource, lead.leadSource || ''))
    .all()
  const similar = allLeads
    .filter((l) => l.id !== leadId && (l.status === 'Won' || l.status === 'Replied'))
    .slice(0, 5)
    .map((l) => ({
      leadId: l.id,
      businessName: l.businessName,
      status: l.status || 'New',
      score: l.enrichmentScore || 0
    }))
  return similar
}

function getHistoricalAccuracy(): number {
  const accuracyRecords = (store.get('predictive.accuracy') as ScoreAccuracy[]) || []
  if (accuracyRecords.length === 0) return 0
  const recent = accuracyRecords.slice(-10)
  const avgAccuracy = recent.reduce((sum, r) => sum + r.accuracy, 0) / recent.length
  return Math.round(avgAccuracy)
}
