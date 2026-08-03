import { db } from '../db/client'
import { leads, revenueAttribution } from '../db/schema'
import { eq, desc, gte, sql } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from './event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type DealStage =
  'prospecting' | 'qualified' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost'
export type ForecastCategory = 'pipeline' | 'best_case' | 'commit' | 'closed_won' | 'closed_lost'

export interface DealStageConfig {
  stage: DealStage
  label: string
  probability: number
  color: string
  nextStage: DealStage
  pipelineOrder: number
}

export const DEFAULT_STAGES: DealStageConfig[] = [
  {
    stage: 'prospecting',
    label: 'Prospecting',
    probability: 10,
    color: '#94a3b8',
    nextStage: 'qualified',
    pipelineOrder: 0
  },
  {
    stage: 'qualified',
    label: 'Qualified',
    probability: 25,
    color: '#3b82f6',
    nextStage: 'proposal',
    pipelineOrder: 1
  },
  {
    stage: 'proposal',
    label: 'Proposal Sent',
    probability: 50,
    color: '#f59e0b',
    nextStage: 'negotiation',
    pipelineOrder: 2
  },
  {
    stage: 'negotiation',
    label: 'Negotiation',
    probability: 75,
    color: '#8b5cf6',
    nextStage: 'closed_won',
    pipelineOrder: 3
  },
  {
    stage: 'closed_won',
    label: 'Won',
    probability: 100,
    color: '#10b981',
    nextStage: 'closed_won',
    pipelineOrder: 4
  },
  {
    stage: 'closed_lost',
    label: 'Lost',
    probability: 0,
    color: '#ef4444',
    nextStage: 'prospecting',
    pipelineOrder: 5
  }
]

export interface Deal {
  id: string
  leadId: string
  name: string
  value: number
  currency: string
  stage: DealStage
  forecastCategory: ForecastCategory
  probability: number
  closeDate: number
  actualCloseDate?: number
  owner: string
  source: string
  nextStep: string
  notes: string
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export interface PipelineStage {
  stage: DealStage
  label: string
  deals: Deal[]
  totalValue: number
  weightedValue: number
  dealCount: number
}

export interface PipelineView {
  stages: PipelineStage[]
  totalDealValue: number
  totalWeightedValue: number
  totalDeals: number
  conversionRate: number
  forecast: {
    pipeline: number
    bestCase: number
    commit: number
  }
}

export interface ForecastEntry {
  date: string
  stage: DealStage
  value: number
  weighted: number
  count: number
}

export interface WinLossEntry {
  id: string
  leadId: string
  dealId: string
  stage: DealStage
  outcome: 'won' | 'lost'
  reason?: string
  competitorMentioned?: string
  dealValue: number
  closeDate: number
  owner: string
  createdAt: number
}

export function createDeal(options: {
  leadId: string
  name: string
  value: number
  currency?: string
  stage?: DealStage
  closeDate: number
  owner?: string
  source?: string
  notes?: string
}): Deal {
  const now = Date.now()
  const stage = options.stage || 'prospecting'
  const stageConfig = DEFAULT_STAGES.find((s) => s.stage === stage)

  return {
    id: `deal-${now}-${Math.random().toString(36).slice(2, 8)}`,
    leadId: options.leadId,
    name: options.name,
    value: options.value,
    currency: options.currency || 'USD',
    stage,
    forecastCategory: getForecastCategory(stage),
    probability: stageConfig?.probability || 10,
    closeDate: options.closeDate,
    owner: options.owner || '',
    source: options.source || 'manual',
    nextStep: '',
    notes: options.notes || '',
    isActive: true,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveDeal(deal: Deal): Promise<boolean> {
  try {
    const deals = getDeals()
    const idx = deals.findIndex((d) => d.id === deal.id)
    if (idx >= 0) deals[idx] = deal
    else deals.push(deal)
    store.set('pipeline.deals', deals)

    try {
      const existing = await db
        .select()
        .from(revenueAttribution)
        .where(eq(revenueAttribution.leadId, deal.leadId))
        .all()
      const attributionData = {
        id: `ra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        leadId: deal.leadId,
        campaignId: deal.source,
        source: deal.source,
        rep: deal.owner,
        dealValue: deal.value,
        status: deal.stage,
        createdAt: Date.now()
      }
      if (existing.length > 0) {
        await db
          .update(revenueAttribution)
          .set(attributionData)
          .where(eq(revenueAttribution.leadId, deal.leadId))
      } else {
        await db.insert(revenueAttribution).values(attributionData)
      }
    } catch (dbErr: any) {
      log.warn('[Pipeline] DB sync failed:', dbErr.message)
    }

    eventBus.publish('pipeline:deal:saved', { dealId: deal.id, leadId: deal.leadId })
    return true
  } catch (err: any) {
    log.error('[Pipeline] saveDeal error:', err.message)
    return false
  }
}

export function getDeals(leadId?: string): Deal[] {
  const deals = (store.get('pipeline.deals') as Deal[]) || []
  if (leadId) return deals.filter((d) => d.leadId === leadId)
  return deals
}

export function getDeal(dealId: string): Deal | undefined {
  return getDeals().find((d) => d.id === dealId)
}

export async function updateDealStage(
  dealId: string,
  stage: DealStage,
  probability?: number
): Promise<boolean> {
  const deal = getDeal(dealId)
  if (!deal) return false

  const previousStage = deal.stage
  deal.stage = stage
  deal.probability =
    probability || DEFAULT_STAGES.find((s) => s.stage === stage)?.probability || deal.probability
  deal.forecastCategory = getForecastCategory(stage)
  deal.updatedAt = Date.now()

  if (stage === 'closed_won') {
    deal.actualCloseDate = Date.now()
    await recordWinLoss(dealId, 'won', 'Deal won', deal.value)
    await db.update(leads).set({ status: 'Won' }).where(eq(leads.id, deal.leadId))
  } else if (stage === 'closed_lost') {
    await recordWinLoss(dealId, 'lost', 'Deal lost', deal.value)
    await db.update(leads).set({ status: 'Lost' }).where(eq(leads.id, deal.leadId))
  }

  await saveDeal(deal)

  eventBus.publish('pipeline:deal:stage', {
    dealId,
    leadId: deal.leadId,
    previousStage,
    newStage: stage
  })
  return true
}

export async function deleteDeal(dealId: string): Promise<boolean> {
  try {
    store.set(
      'pipeline.deals',
      getDeals().filter((d) => d.id !== dealId)
    )
    return true
  } catch {
    return false
  }
}

export function getPipelineView(owner?: string): PipelineView {
  const deals = getDeals().filter(
    (d) => d.isActive && d.stage !== 'closed_won' && d.stage !== 'closed_lost'
  )
  if (owner) deals.filter((d) => d.owner === owner)

  const stages: PipelineStage[] = DEFAULT_STAGES.filter(
    (s) => s.stage !== 'closed_won' && s.stage !== 'closed_lost'
  ).map((stageConfig) => {
    const stageDeals = deals.filter((d) => d.stage === stageConfig.stage)
    const totalValue = stageDeals.reduce((sum, d) => sum + d.value, 0)
    const weightedValue = stageDeals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0)
    return {
      stage: stageConfig.stage,
      label: stageConfig.label,
      deals: stageDeals,
      totalValue,
      weightedValue,
      dealCount: stageDeals.length
    }
  })

  const totalDealValue = deals.reduce((sum, d) => sum + d.value, 0)
  const totalWeightedValue = deals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0)

  const forecast = {
    pipeline: deals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0),
    bestCase: deals.reduce((sum, d) => sum + d.value * 0.8, 0),
    commit: deals
      .filter((d) => d.forecastCategory === 'commit' || d.forecastCategory === 'closed_won')
      .reduce((sum, d) => sum + d.value * (d.probability / 100), 0)
  }

  return {
    stages,
    totalDealValue,
    totalWeightedValue,
    totalDeals: deals.length,
    conversionRate: calculateConversionRate(),
    forecast: {
      pipeline: Math.round(forecast.pipeline),
      bestCase: Math.round(forecast.bestCase),
      commit: Math.round(forecast.commit)
    }
  }
}

export async function getForecast(options?: {
  period?: 'month' | 'quarter' | 'year'
  owner?: string
}): Promise<ForecastEntry[]> {
  const deals = getDeals().filter(
    (d) => d.isActive && d.stage !== 'closed_won' && d.stage !== 'closed_lost'
  )
  if (options?.owner) deals.filter((d) => d.owner === options.owner)

  const now = new Date()
  const periods = getForecastPeriods(options?.period || 'month', now)

  return periods.map((period) => {
    const periodDeals = deals.filter(
      (d) => d.closeDate >= period.start && d.closeDate <= period.end
    )
    return {
      date: period.label,
      stage: 'pipeline' as DealStage,
      value: periodDeals.reduce((sum, d) => sum + d.value, 0),
      weighted: periodDeals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0),
      count: periodDeals.length
    }
  })
}

export async function getWinLossRecords(limit: number = 50): Promise<WinLossEntry[]> {
  return ((store.get('pipeline.winLoss') as WinLossEntry[]) || [])
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit)
}

export async function recordWinLoss(
  dealId: string,
  outcome: 'won' | 'lost',
  reason?: string,
  dealValue?: number
): Promise<WinLossEntry> {
  const deal = getDeal(dealId)
  const entry: WinLossEntry = {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    leadId: deal?.leadId || '',
    dealId,
    stage: deal?.stage || 'closed_won',
    outcome,
    reason,
    dealValue: dealValue || deal?.value || 0,
    closeDate: Date.now(),
    owner: deal?.owner || '',
    createdAt: Date.now()
  }

  const records = await getWinLossRecords(1000)
  records.unshift(entry)
  store.set('pipeline.winLoss', records.slice(0, 500))
  return entry
}

export async function getPipelineStats(): Promise<{
  totalDeals: number
  activeDeals: number
  wonDeals: number
  lostDeals: number
  totalPipelineValue: number
  totalWeightedValue: number
  avgDealValue: number
  winRate: number
  byStage: Record<string, { count: number; value: number; weighted: number }>
  byOwner: Array<{ owner: string; count: number; value: number }>
}> {
  const deals = getDeals()
  const activeDeals = deals.filter((d) => d.isActive)
  const wonDeals = deals.filter((d) => d.stage === 'closed_won')
  const lostDeals = deals.filter((d) => d.stage === 'closed_lost')

  const byStage: Record<string, { count: number; value: number; weighted: number }> = {}
  activeDeals.forEach((d) => {
    if (!byStage[d.stage]) byStage[d.stage] = { count: 0, value: 0, weighted: 0 }
    byStage[d.stage].count++
    byStage[d.stage].value += d.value
    byStage[d.stage].weighted += d.value * (d.probability / 100)
  })

  const byOwner: Array<{ owner: string; count: number; value: number }> = []
  const ownerMap = new Map<string, { count: number; value: number }>()
  activeDeals.forEach((d) => {
    const key = d.owner || 'unassigned'
    if (!ownerMap.has(key)) ownerMap.set(key, { count: 0, value: 0 })
    ownerMap.get(key)!.count++
    ownerMap.get(key)!.value += d.value
  })
  for (const [owner, data] of ownerMap.entries()) {
    byOwner.push({ owner, count: data.count, value: Math.round(data.value) })
  }

  const avgDealValue =
    deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + d.value, 0) / deals.length) : 0
  const winLoss = deals.filter((d) => d.stage === 'closed_won' || d.stage === 'closed_lost')
  const winRate = winLoss.length > 0 ? Math.round((wonDeals.length / winLoss.length) * 100) : 0

  return {
    totalDeals: deals.length,
    activeDeals: activeDeals.length,
    wonDeals: wonDeals.length,
    lostDeals: lostDeals.length,
    totalPipelineValue: Math.round(activeDeals.reduce((sum, d) => sum + d.value, 0)),
    totalWeightedValue: Math.round(
      activeDeals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0)
    ),
    avgDealValue,
    winRate,
    byStage,
    byOwner: byOwner.sort((a, b) => b.value - a.value)
  }
}

export function getStageConfig(stage: DealStage): DealStageConfig | undefined {
  return DEFAULT_STAGES.find((s) => s.stage === stage)
}

export function getDefaultStages(): DealStageConfig[] {
  return DEFAULT_STAGES
}

function getForecastCategory(stage: DealStage): ForecastCategory {
  switch (stage) {
    case 'closed_won':
      return 'closed_won'
    case 'closed_lost':
      return 'closed_lost'
    case 'prospecting':
      return 'pipeline'
    case 'qualified':
      return 'pipeline'
    case 'proposal':
      return 'best_case'
    case 'negotiation':
      return 'commit'
    default:
      return 'pipeline'
  }
}

function calculateConversionRate(): number {
  const deals = getDeals()
  const won = deals.filter((d) => d.stage === 'closed_won').length
  const lost = deals.filter((d) => d.stage === 'closed_lost').length
  const closed = won + lost
  return closed > 0 ? Math.round((won / closed) * 100) : 0
}

function getForecastPeriods(
  period: string,
  date: Date
): Array<{ label: string; start: number; end: number }> {
  const periods: Array<{ label: string; start: number; end: number }> = []

  if (period === 'month') {
    for (let i = 0; i < 6; i++) {
      const start = new Date(date.getFullYear(), date.getMonth() + i, 1).getTime()
      const end = new Date(date.getFullYear(), date.getMonth() + i + 1, 1).getTime()
      periods.push({
        label: new Date(start).toLocaleString('default', { month: 'short' }),
        start,
        end
      })
    }
  } else if (period === 'quarter') {
    const currentQ = Math.floor(date.getMonth() / 3)
    for (let i = 0; i < 4; i++) {
      const qStart = currentQ + i
      const start = new Date(date.getFullYear(), qStart * 3, 1).getTime()
      const end = new Date(date.getFullYear(), (qStart + 1) * 3, 1).getTime()
      periods.push({ label: `Q${(qStart % 4) + 1}`, start, end })
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const start = new Date(date.getFullYear() + i, 0, 1).getTime()
      const end = new Date(date.getFullYear() + i + 1, 0, 1).getTime()
      periods.push({ label: `${date.getFullYear() + i}`, start, end })
    }
  }

  return periods
}
