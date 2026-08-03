import { db } from '../db/client'
import { leads, emailTracking } from '../db/schema'
import { eq, gte, desc, sql } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface RevenueForecast {
  period: string
  startDate: number
  endDate: number
  totalPipelineValue: number
  weightedPipelineValue: number
  predictedRevenue: number
  actualRevenue: number
  confidence: number
  bySource: Array<{ source: string; value: number; weighted: number; predicted: number }>
  byStage: Array<{ stage: string; count: number; value: number; weighted: number; winRate: number }>
  byMonth: Array<{ month: string; value: number; weighted: number; predicted: number }>
  trend: Array<{ date: string; predicted: number; actual: number }>
  topDeals: Array<{
    leadId: string
    businessName: string
    stage: string
    value: number
    probability: number
  }>
}

export interface DealStageConfig {
  stage: string
  winRate: number
  avgDaysToClose: number
  weight: number
}

export const DEFAULT_STAGE_CONFIG: DealStageConfig[] = [
  { stage: 'New', winRate: 0.05, avgDaysToClose: 60, weight: 0.1 },
  { stage: 'Contacted', winRate: 0.15, avgDaysToClose: 45, weight: 0.2 },
  { stage: 'Replied', winRate: 0.35, avgDaysToClose: 30, weight: 0.4 },
  { stage: 'Interested', winRate: 0.55, avgDaysToClose: 20, weight: 0.6 },
  { stage: 'Demo Scheduled', winRate: 0.7, avgDaysToClose: 14, weight: 0.8 },
  { stage: 'Proposal Sent', winRate: 0.8, avgDaysToClose: 7, weight: 0.9 },
  { stage: 'Won', winRate: 1.0, avgDaysToClose: 0, weight: 1.0 },
  { stage: 'Lost', winRate: 0.0, avgDaysToClose: 0, weight: 0.0 }
]

export function calculateRevenueForecast(
  options: {
    period?: 'week' | 'month' | 'quarter' | 'year'
    startDate?: number
    endDate?: number
    includeHistory?: boolean
  } = {}
): RevenueForecast {
  const now = Date.now()
  const period = options.period || 'month'
  const startDate = options.startDate || getPeriodStart(period, now)
  const endDate = options.endDate || getPeriodEnd(period, now)

  const allLeads = db.select().from(leads).all()
  const stageConfigMap = new Map(DEFAULT_STAGE_CONFIG.map((s) => [s.stage, s]))

  const pipelineLeads = allLeads.filter((l) => l.status && l.status !== 'Lost')
  const totalPipelineValue = pipelineLeads.reduce((sum, l) => sum + estimateDealValue(l), 0)
  const weightedPipelineValue = pipelineLeads.reduce((sum, l) => {
    const config = stageConfigMap.get(l.status || 'New')
    const weight = config?.weight || 0.1
    return sum + estimateDealValue(l) * weight
  }, 0)

  const predictedRevenue = calculatePredictedRevenue(pipelineLeads, stageConfigMap)
  const actualRevenue = calculateActualRevenue(allLeads, startDate, endDate)
  const confidence = calculateForecastConfidence(allLeads, stageConfigMap)

  const bySource = calculateRevenueBySource(allLeads, stageConfigMap, startDate, endDate)
  const byStage = calculateRevenueByStage(allLeads, stageConfigMap)
  const byMonth = calculateRevenueByMonth(allLeads, stageConfigMap, period, now)
  const trend = calculateRevenueTrend(allLeads, stageConfigMap, startDate, endDate)
  const topDeals = getTopDeals(pipelineLeads, stageConfigMap)

  return {
    period,
    startDate,
    endDate,
    totalPipelineValue: Math.round(totalPipelineValue),
    weightedPipelineValue: Math.round(weightedPipelineValue),
    predictedRevenue: Math.round(predictedRevenue),
    actualRevenue: Math.round(actualRevenue),
    confidence: Math.round(confidence),
    bySource,
    byStage,
    byMonth,
    trend,
    topDeals
  }
}

export async function getHistoricalForecasts(limit: number = 12): Promise<RevenueForecast[]> {
  const forecasts = (store.get('revenue.forecasts') as RevenueForecast[]) || []
  return forecasts.sort((a, b) => b.startDate - a.startDate).slice(0, limit)
}

export async function saveForecast(forecast: RevenueForecast): Promise<void> {
  const forecasts = (store.get('revenue.forecasts') as RevenueForecast[]) || []
  const idx = forecasts.findIndex(
    (f) => f.startDate === forecast.startDate && f.period === forecast.period
  )
  if (idx >= 0) forecasts[idx] = forecast
  else forecasts.push(forecast)
  store.set('revenue.forecasts', forecasts.slice(-50))
}

export async function recordActualRevenue(leadId: string, amount: number): Promise<void> {
  const records =
    (store.get('revenue.actuals') as Array<{ leadId: string; amount: number; date: number }>) || []
  records.push({ leadId, amount, date: Date.now() })
  store.set('revenue.actuals', records.slice(-1000))
}

export function getWinRateBySource(source: string, allLeads: any[]): number {
  const sourceLeads = allLeads.filter((l) => l.leadSource === source)
  if (sourceLeads.length === 0) return 0.1
  const won = sourceLeads.filter((l) => l.status === 'Won').length
  return won / sourceLeads.length
}

export function getAverageDealValue(allLeads: any[]): number {
  const wonLeads = allLeads.filter((l) => l.status === 'Won')
  if (wonLeads.length === 0) return (store.get('avgDealValue') as number) || 5000
  const total = wonLeads.reduce((sum, l) => sum + estimateDealValue(l), 0)
  return Math.round(total / wonLeads.length)
}

export function getRevenueByMonth(
  allLeads: any[],
  months: number = 6
): Array<{ month: string; revenue: number; deals: number }> {
  const result: Array<{ month: string; revenue: number; deals: number }> = []
  const now = new Date()

  for (let i = months - 1; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1).getTime()
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime()
    const monthName = new Date(monthStart).toLocaleString('default', {
      month: 'short',
      year: 'numeric'
    })

    const monthLeads = allLeads.filter((l) => {
      const createdAt = l.createdAt || 0
      return l.status === 'Won' && createdAt >= monthStart && createdAt < monthEnd
    })

    const revenue = monthLeads.reduce((sum, l) => sum + estimateDealValue(l), 0)
    result.push({ month: monthName, revenue: Math.round(revenue), deals: monthLeads.length })
  }

  return result
}

export function getPipelineVelocity(allLeads: any[]): {
  avgDaysToClose: number
  dealsPerMonth: number
  velocityScore: number
} {
  const stageConfigMap = new Map(DEFAULT_STAGE_CONFIG.map((s) => [s.stage, s]))
  const activeLeads = allLeads.filter(
    (l) => l.status && !['Won', 'Lost', 'New'].includes(l.status || '')
  )

  const totalDays = activeLeads.reduce((sum, l) => {
    const config = stageConfigMap.get(l.status || 'New')
    return sum + (config?.avgDaysToClose || 30)
  }, 0)

  const avgDaysToClose = activeLeads.length > 0 ? Math.round(totalDays / activeLeads.length) : 30
  const dealsPerMonth = Math.round(allLeads.filter((l) => l.status === 'Won').length / 12)
  const velocityScore =
    avgDaysToClose > 0 ? Math.round((30 / avgDaysToClose) * 50 + dealsPerMonth * 5) : 0

  return {
    avgDaysToClose,
    dealsPerMonth,
    velocityScore: Math.min(100, velocityScore)
  }
}

export async function getRevenueTargets(): Promise<{
  monthly: number
  quarterly: number
  yearly: number
  currentMonthly: number
  currentQuarterly: number
  currentYearly: number
  progress: number
}> {
  const targets = (store.get('revenue.targets') as any) || {
    monthly: 50000,
    quarterly: 150000,
    yearly: 600000
  }
  const allLeads = db.select().from(leads).all()
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).getTime()
  const yearStart = new Date(now.getFullYear(), 0, 1).getTime()

  const currentMonthly = allLeads
    .filter((l) => l.status === 'Won' && (l.createdAt || 0) >= monthStart)
    .reduce((sum, l) => sum + estimateDealValue(l), 0)

  const currentQuarterly = allLeads
    .filter((l) => l.status === 'Won' && (l.createdAt || 0) >= quarterStart)
    .reduce((sum, l) => sum + estimateDealValue(l), 0)

  const currentYearly = allLeads
    .filter((l) => l.status === 'Won' && (l.createdAt || 0) >= yearStart)
    .reduce((sum, l) => sum + estimateDealValue(l), 0)

  const progress = targets.yearly > 0 ? Math.round((currentYearly / targets.yearly) * 100) : 0

  return {
    monthly: targets.monthly,
    quarterly: targets.quarterly,
    yearly: targets.yearly,
    currentMonthly: Math.round(currentMonthly),
    currentQuarterly: Math.round(currentQuarterly),
    currentYearly: Math.round(currentYearly),
    progress: Math.min(100, progress)
  }
}

export function setRevenueTargets(targets: {
  monthly?: number
  quarterly?: number
  yearly?: number
}): void {
  const existing = (store.get('revenue.targets') as any) || {}
  store.set('revenue.targets', { ...existing, ...targets })
}

function getPeriodStart(period: string, now: number): number {
  const date = new Date(now)
  switch (period) {
    case 'week':
      return new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay()).getTime()
    case 'month':
      return new Date(date.getFullYear(), date.getMonth(), 1).getTime()
    case 'quarter':
      return new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3, 1).getTime()
    case 'year':
      return new Date(date.getFullYear(), 0, 1).getTime()
    default:
      return new Date(date.getFullYear(), date.getMonth(), 1).getTime()
  }
}

function getPeriodEnd(period: string, now: number): number {
  const date = new Date(now)
  switch (period) {
    case 'week':
      return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() - date.getDay() + 7
      ).getTime()
    case 'month':
      return new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime()
    case 'quarter':
      return new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 1).getTime()
    case 'year':
      return new Date(date.getFullYear() + 1, 0, 1).getTime()
    default:
      return new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime()
  }
}

function estimateDealValue(lead: any): number {
  const baseValue = (store.get('avgDealValue') as number) || 5000
  const score = lead.enrichmentScore || 50
  const multiplier = 0.5 + (score / 100) * 1.0
  return Math.round(baseValue * multiplier)
}

function calculatePredictedRevenue(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>
): number {
  return leads
    .filter((l) => l.status && l.status !== 'Lost')
    .reduce((sum, l) => {
      const config = stageConfigMap.get(l.status || 'New')
      const winRate = config?.winRate || 0.1
      return sum + estimateDealValue(l) * winRate
    }, 0)
}

function calculateActualRevenue(leads: any[], startDate: number, endDate: number): number {
  return leads
    .filter(
      (l) => l.status === 'Won' && (l.createdAt || 0) >= startDate && (l.createdAt || 0) < endDate
    )
    .reduce((sum, l) => sum + estimateDealValue(l), 0)
}

function calculateForecastConfidence(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>
): number {
  const pipelineLeads = leads.filter((l) => l.status && l.status !== 'Lost' && l.status !== 'New')
  if (pipelineLeads.length < 5) return 30
  if (pipelineLeads.length < 20) return 50
  if (pipelineLeads.length < 50) return 70
  return 85
}

function calculateRevenueBySource(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>,
  startDate: number,
  endDate: number
): RevenueForecast['bySource'] {
  const sourceMap = new Map<string, any[]>()
  leads.forEach((l) => {
    const source = l.leadSource || 'unknown'
    if (!sourceMap.has(source)) sourceMap.set(source, [])
    sourceMap.get(source)!.push(l)
  })

  return Array.from(sourceMap.entries())
    .map(([source, sourceLeads]) => {
      const pipeline = sourceLeads.filter((l) => l.status && l.status !== 'Lost')
      const value = pipeline.reduce((sum, l) => sum + estimateDealValue(l), 0)
      const weighted = pipeline.reduce((sum, l) => {
        const config = stageConfigMap.get(l.status || 'New')
        return sum + estimateDealValue(l) * (config?.weight || 0.1)
      }, 0)
      const predicted = pipeline.reduce((sum, l) => {
        const config = stageConfigMap.get(l.status || 'New')
        return sum + estimateDealValue(l) * (config?.winRate || 0.1)
      }, 0)
      return {
        source,
        value: Math.round(value),
        weighted: Math.round(weighted),
        predicted: Math.round(predicted)
      }
    })
    .sort((a, b) => b.predicted - a.predicted)
}

function calculateRevenueByStage(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>
): RevenueForecast['byStage'] {
  const stageMap = new Map<string, any[]>()
  leads.forEach((l) => {
    const stage = l.status || 'New'
    if (!stageMap.has(stage)) stageMap.set(stage, [])
    stageMap.get(stage)!.push(l)
  })

  return Array.from(stageMap.entries())
    .map(([stage, stageLeads]) => {
      const config = stageConfigMap.get(stage) || DEFAULT_STAGE_CONFIG[0]
      const value = stageLeads.reduce((sum, l) => sum + estimateDealValue(l), 0)
      return {
        stage,
        count: stageLeads.length,
        value: Math.round(value),
        weighted: Math.round(value * config.weight),
        winRate: Math.round(config.winRate * 100)
      }
    })
    .sort((a, b) => b.value - a.value)
}

function calculateRevenueByMonth(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>,
  period: string,
  now: number
): RevenueForecast['byMonth'] {
  const months = period === 'year' ? 12 : period === 'quarter' ? 3 : 1
  const result: RevenueForecast['byMonth'] = []
  const date = new Date(now)

  for (let i = 0; i < months; i++) {
    const monthStart = new Date(date.getFullYear(), date.getMonth() + i, 1).getTime()
    const monthEnd = new Date(date.getFullYear(), date.getMonth() + i + 1, 1).getTime()
    const monthName = new Date(monthStart).toLocaleString('default', { month: 'short' })

    const monthLeads = leads.filter((l) => {
      const created = l.createdAt || 0
      return l.status && l.status !== 'Lost' && created >= monthStart && created < monthEnd
    })

    const value = monthLeads.reduce((sum, l) => sum + estimateDealValue(l), 0)
    const weighted = monthLeads.reduce((sum, l) => {
      const config = stageConfigMap.get(l.status || 'New')
      return sum + estimateDealValue(l) * (config?.weight || 0.1)
    }, 0)
    const predicted = monthLeads.reduce((sum, l) => {
      const config = stageConfigMap.get(l.status || 'New')
      return sum + estimateDealValue(l) * (config?.winRate || 0.1)
    }, 0)

    result.push({
      month: monthName,
      value: Math.round(value),
      weighted: Math.round(weighted),
      predicted: Math.round(predicted)
    })
  }

  return result
}

function calculateRevenueTrend(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>,
  startDate: number,
  endDate: number
): RevenueForecast['trend'] {
  const trend: RevenueForecast['trend'] = []
  const dayMs = 24 * 60 * 60 * 1000
  const days = Math.ceil((endDate - startDate) / dayMs)

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate + i * dayMs)
    const dateStr = date.toISOString().split('T')[0]
    const dayEnd = date.getTime() + dayMs

    const actual = leads
      .filter(
        (l) =>
          l.status === 'Won' && (l.createdAt || 0) >= date.getTime() && (l.createdAt || 0) < dayEnd
      )
      .reduce((sum, l) => sum + estimateDealValue(l), 0)

    const predicted = leads
      .filter(
        (l) =>
          l.status &&
          l.status !== 'Lost' &&
          l.status !== 'Won' &&
          (l.createdAt || 0) >= date.getTime() &&
          (l.createdAt || 0) < dayEnd
      )
      .reduce((sum, l) => {
        const config = stageConfigMap.get(l.status || 'New')
        return sum + estimateDealValue(l) * (config?.winRate || 0.1)
      }, 0)

    trend.push({ date: dateStr, predicted: Math.round(predicted), actual: Math.round(actual) })
  }

  return trend
}

function getTopDeals(
  leads: any[],
  stageConfigMap: Map<string, DealStageConfig>
): RevenueForecast['topDeals'] {
  return leads
    .filter((l) => l.status && l.status !== 'Lost')
    .map((l) => {
      const config = stageConfigMap.get(l.status || 'New')
      return {
        leadId: l.id,
        businessName: l.businessName,
        stage: l.status || 'New',
        value: estimateDealValue(l),
        probability: (config?.winRate || 0.1) * 100
      }
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 20)
}
