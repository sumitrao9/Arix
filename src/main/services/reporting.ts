import { db } from '../db/client'
import {
  leads,
  emailAccounts,
  jobQueue,
  emailTracking,
  emailTrackingEvents,
  emailSequences,
  revenueAttribution
} from '../db/schema'
import { eq, gte, lt, desc, count, sql } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface DateRange {
  start: number
  end: number
  label?: string
}

export interface FunnelStage {
  stage: string
  count: number
  percentage: number
  dropoff: number
}

export interface CohortData {
  cohortId: string
  cohortDate: string
  leadsAdded: number
  contacted: number
  replied: number
  interested: number
  won: number
  ltv?: number
}

export interface DashboardReport {
  dateRange: DateRange
  summary: {
    totalLeads: number
    newLeads: number
    contacted: number
    replied: number
    interested: number
    won: number
    lost: number
    revenue: number
    avgDealValue: number
    conversionRate: number
    replyRate: number
    winRate: number
  }
  funnel: FunnelStage[]
  trendData: Array<{ date: string; leads: number; contacted: number; replies: number; won: number }>
  topCampaigns: Array<{
    id: string
    name: string
    sent: number
    replies: number
    conversions: number
    revenue: number
  }>
  topPerformers: Array<{
    leadId: string
    businessName: string
    score: number
    status: string
    engagementScore: number
  }>
  channelBreakdown: Record<string, number>
  ownerBreakdown: Record<string, { total: number; won: number; revenue: number }>
  dailyEmailStats: Array<{
    date: string
    sent: number
    opened: number
    clicked: number
    replies: number
  }>
}

export function parseDateRange(
  range: 'today' | 'week' | 'month' | 'quarter' | 'year' | 'all' | { start: number; end: number }
): DateRange {
  const now = Date.now()
  const day = 24 * 60 * 60 * 1000

  switch (range) {
    case 'today': {
      const startOfDay = new Date()
      startOfDay.setHours(0, 0, 0, 0)
      return { start: startOfDay.getTime(), end: now, label: 'Today' }
    }
    case 'week':
      return { start: now - 7 * day, end: now, label: 'Last 7 Days' }
    case 'month':
      return { start: now - 30 * day, end: now, label: 'Last 30 Days' }
    case 'quarter':
      return { start: now - 90 * day, end: now, label: 'Last 90 Days' }
    case 'year':
      return { start: now - 365 * day, end: now, label: 'Last Year' }
    case 'all':
      return { start: 0, end: now, label: 'All Time' }
    default:
      if (range && typeof range === 'object' && 'start' in range && 'end' in range) {
        return { start: range.start, end: range.end, label: 'Custom' }
      }
      return { start: now - 30 * day, end: now, label: 'Last 30 Days' }
  }
}

export async function generateDashboardReport(dateRange: DateRange): Promise<DashboardReport> {
  const allLeads = await db.select().from(leads).where(gte(leads.createdAt, dateRange.start)).all()

  const totalLeads = allLeads.length
  const newLeads = allLeads.filter(
    (l) => l.createdAt >= dateRange.start && l.createdAt <= dateRange.end
  ).length
  const contacted = allLeads.filter((l) => l.status === 'Contacted' || l.status === 'Sent').length
  const replied = allLeads.filter((l) => l.status === 'Replied').length
  const interested = allLeads.filter((l) => l.status === 'Interested').length
  const won = allLeads.filter((l) => l.status === 'Won').length
  const lost = allLeads.filter((l) => l.status === 'Lost').length

  const avgDealValue = (store.get('avgDealValue') as number) || 5000
  const revenue = won * avgDealValue
  const conversionRate = totalLeads > 0 ? (won / totalLeads) * 100 : 0
  const replyRate = contacted > 0 ? (replied / contacted) * 100 : 0
  const winRate = replied > 0 ? (won / replied) * 100 : 0

  const funnel: FunnelStage[] = [
    { stage: 'Leads', count: totalLeads, percentage: 100, dropoff: 0 },
    {
      stage: 'Contacted',
      count: contacted,
      percentage: totalLeads > 0 ? Math.round((contacted / totalLeads) * 100) : 0,
      dropoff: totalLeads > 0 ? Math.round(((totalLeads - contacted) / totalLeads) * 100) : 0
    },
    {
      stage: 'Replied',
      count: replied,
      percentage: contacted > 0 ? Math.round((replied / contacted) * 100) : 0,
      dropoff: contacted > 0 ? Math.round(((contacted - replied) / contacted) * 100) : 0
    },
    {
      stage: 'Interested',
      count: interested,
      percentage: replied > 0 ? Math.round((interested / replied) * 100) : 0,
      dropoff: replied > 0 ? Math.round(((replied - interested) / replied) * 100) : 0
    },
    {
      stage: 'Won',
      count: won,
      percentage: interested > 0 ? Math.round((won / interested) * 100) : 0,
      dropoff: interested > 0 ? Math.round(((interested - won) / interested) * 100) : 0
    }
  ]

  const trendData = generateTrendData(dateRange)

  const topCampaigns = await getTopCampaigns(dateRange)

  const topPerformers = allLeads
    .filter((l) => l.enrichmentScore && l.enrichmentScore > 0)
    .sort((a, b) => (b.enrichmentScore || 0) - (a.enrichmentScore || 0))
    .slice(0, 10)
    .map((l) => ({
      leadId: l.id,
      businessName: l.businessName,
      score: l.enrichmentScore || 0,
      status: l.status || 'New',
      engagementScore:
        l.status === 'Replied' ? 100 : l.status === 'Contacted' ? 50 : l.status === 'New' ? 20 : 0
    }))

  const channelBreakdown = allLeads.reduce(
    (acc, l) => {
      const source = l.leadSource || 'unknown'
      acc[source] = (acc[source] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const ownerBreakdown = allLeads.reduce(
    (acc, l) => {
      if (!l.owner) return acc
      if (!acc[l.owner]) acc[l.owner] = { total: 0, won: 0, revenue: 0 }
      acc[l.owner].total++
      if (l.status === 'Won') {
        acc[l.owner].won++
        acc[l.owner].revenue += avgDealValue
      }
      return acc
    },
    {} as Record<string, { total: number; won: number; revenue: number }>
  )

  const dailyEmailStats = await getDailyEmailStats(dateRange)

  return {
    dateRange,
    summary: {
      totalLeads,
      newLeads,
      contacted,
      replied,
      interested,
      won,
      lost,
      revenue: Math.round(revenue),
      avgDealValue,
      conversionRate: Math.round(conversionRate * 100) / 100,
      replyRate: Math.round(replyRate * 100) / 100,
      winRate: Math.round(winRate * 100) / 100
    },
    funnel,
    trendData,
    topCampaigns,
    topPerformers,
    channelBreakdown,
    ownerBreakdown,
    dailyEmailStats
  }
}

async function getTopCampaigns(dateRange: DateRange): Promise<DashboardReport['topCampaigns']> {
  const sequences = await db
    .select()
    .from(emailSequences)
    .where(gte(emailSequences.createdAt, dateRange.start))
    .all()
  return sequences
    .map((s) => ({
      id: s.id,
      name: s.name,
      sent: 0,
      replies: 0,
      conversions: 0,
      revenue: 0
    }))
    .slice(0, 10)
}

function generateTrendData(dateRange: DateRange): DashboardReport['trendData'] {
  const data: DashboardReport['trendData'] = []
  const day = 24 * 60 * 60 * 1000
  const numDays = Math.ceil((dateRange.end - dateRange.start) / day)
  const interval = numDays > 90 ? 7 : numDays > 30 ? 1 : 1

  for (let d = dateRange.start; d <= dateRange.end; d += interval * day) {
    const dateStr = new Date(d).toISOString().split('T')[0]
    data.push({
      date: dateStr,
      leads: 0,
      contacted: 0,
      replies: 0,
      won: 0
    })
  }

  return data
}

async function getDailyEmailStats(
  dateRange: DateRange
): Promise<DashboardReport['dailyEmailStats']> {
  const trackingEvents = await db
    .select()
    .from(emailTrackingEvents)
    .where(gte(emailTrackingEvents.createdAt, dateRange.start))
    .all()

  const dailyStats: Record<
    string,
    { sent: number; opened: number; clicked: number; replies: number }
  > = {}
  trackingEvents.forEach((e) => {
    const date = new Date(e.createdAt).toISOString().split('T')[0]
    if (!dailyStats[date]) dailyStats[date] = { sent: 0, opened: 0, clicked: 0, replies: 0 }
    dailyStats[date].sent++
    if (e.eventType === 'open') dailyStats[date].opened++
    if (e.eventType === 'click') dailyStats[date].clicked++
    if (e.eventType === 'reply') dailyStats[date].replies++
  })

  return Object.entries(dailyStats)
    .map(([date, stats]) => ({ date, ...stats }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)
}

export async function generateCohortAnalysis(
  cohortSize: 'week' | 'month' = 'week'
): Promise<CohortData[]> {
  const cohorts: CohortData[] = []
  const allLeads = await db.select().from(leads).orderBy(leads.createdAt).all()

  const cohortMap = new Map<string, any[]>()

  allLeads.forEach((lead) => {
    const date = new Date(lead.createdAt)
    let cohortKey: string
    if (cohortSize === 'week') {
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay())
      weekStart.setHours(0, 0, 0, 0)
      cohortKey = weekStart.toISOString().split('T')[0]
    } else {
      cohortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    }

    if (!cohortMap.has(cohortKey)) cohortMap.set(cohortKey, [])
    cohortMap.get(cohortKey)!.push(lead)
  })

  for (const [cohortDate, cohortLeads] of cohortMap.entries()) {
    const contacted = cohortLeads.filter(
      (l) => l.status === 'Contacted' || l.status === 'Sent'
    ).length
    const replied = cohortLeads.filter((l) => l.status === 'Replied').length
    const interested = cohortLeads.filter((l) => l.status === 'Interested').length
    const won = cohortLeads.filter((l) => l.status === 'Won').length

    cohorts.push({
      cohortId: `cohort-${cohortDate}`,
      cohortDate,
      leadsAdded: cohortLeads.length,
      contacted,
      replied,
      interested,
      won,
      ltv: won * ((store.get('avgDealValue') as number) || 5000)
    })
  }

  return cohorts.sort((a, b) => b.cohortDate.localeCompare(a.cohortDate))
}

export async function getRevenueAttribution(dateRange: DateRange): Promise<{
  totalRevenue: number
  bySource: Record<string, number>
  byCampaign: Record<string, number>
  byOwner: Record<string, number>
  monthlyTrend: Array<{ month: string; revenue: number; deals: number }>
}> {
  const allLeads = await db.select().from(leads).where(gte(leads.createdAt, dateRange.start)).all()
  const wonLeads = allLeads.filter((l) => l.status === 'Won')
  const avgDealValue = (store.get('avgDealValue') as number) || 5000
  const totalRevenue = wonLeads.length * avgDealValue

  const bySource = allLeads.reduce(
    (acc, l) => {
      const source = l.leadSource || 'unknown'
      if (l.status === 'Won') acc[source] = (acc[source] || 0) + avgDealValue
      return acc
    },
    {} as Record<string, number>
  )

  const byOwner = wonLeads.reduce(
    (acc, l) => {
      const owner = l.owner || 'unassigned'
      acc[owner] = (acc[owner] || 0) + avgDealValue
      return acc
    },
    {} as Record<string, number>
  )

  const monthlyTrend: Array<{ month: string; revenue: number; deals: number }> = []
  const monthMap = new Map<string, { revenue: number; deals: number }>()
  wonLeads.forEach((l) => {
    const month = new Date(l.createdAt).toISOString().slice(0, 7)
    if (!monthMap.has(month)) monthMap.set(month, { revenue: 0, deals: 0 })
    monthMap.get(month)!.deals++
    monthMap.get(month)!.revenue += avgDealValue
  })
  for (const [month, data] of monthMap.entries()) {
    monthlyTrend.push({ month, revenue: data.revenue, deals: data.deals })
  }
  monthlyTrend.sort((a, b) => a.month.localeCompare(b.month))

  return {
    totalRevenue,
    bySource,
    byCampaign: {},
    byOwner,
    monthlyTrend
  }
}

export async function exportReportCSV(report: DashboardReport, filename?: string): Promise<string> {
  const rows: string[] = []
  rows.push('Metric,Value')
  rows.push(`Total Leads,${report.summary.totalLeads}`)
  rows.push(`New Leads,${report.summary.newLeads}`)
  rows.push(`Contacted,${report.summary.contacted}`)
  rows.push(`Replied,${report.summary.replied}`)
  rows.push(`Interested,${report.summary.interested}`)
  rows.push(`Won,${report.summary.won}`)
  rows.push(`Lost,${report.summary.lost}`)
  rows.push(`Revenue,${report.summary.revenue}`)
  rows.push(`Avg Deal Value,${report.summary.avgDealValue}`)
  rows.push(`Conversion Rate,${report.summary.conversionRate}%`)
  rows.push(`Reply Rate,${report.summary.replyRate}%`)
  rows.push(`Win Rate,${report.summary.winRate}%`)
  rows.push('')
  rows.push('Funnel Stage,Count,Percentage,Dropoff')
  report.funnel.forEach((f) => rows.push(`${f.stage},${f.count},${f.percentage}%,${f.dropoff}%`))
  rows.push('')
  rows.push('Date,Leads,Contacted,Replies,Won')
  report.trendData.forEach((t) =>
    rows.push(`${t.date},${t.leads},${t.contacted},${t.replies},${t.won}`)
  )

  return rows.join('\n')
}

export async function exportReportPDF(report: DashboardReport): Promise<Buffer> {
  const lines: string[] = []
  lines.push('========================================')
  lines.push('        ARIX AUTOMATION REPORT')
  lines.push('========================================')
  lines.push(`Generated: ${new Date().toLocaleString()}`)
  lines.push(`Period: ${report.dateRange.label || 'Custom Range'}`)
  lines.push('')
  lines.push('SUMMARY')
  lines.push('-------')
  lines.push(`Total Leads:        ${report.summary.totalLeads}`)
  lines.push(`New Leads:          ${report.summary.newLeads}`)
  lines.push(`Contacted:          ${report.summary.contacted}`)
  lines.push(`Replied:            ${report.summary.replied}`)
  lines.push(`Interested:         ${report.summary.interested}`)
  lines.push(`Won:                ${report.summary.won}`)
  lines.push(`Lost:               ${report.summary.lost}`)
  lines.push(`Revenue:            $${report.summary.revenue.toLocaleString()}`)
  lines.push(`Avg Deal Value:     $${report.summary.avgDealValue.toLocaleString()}`)
  lines.push(`Conversion Rate:    ${report.summary.conversionRate}%`)
  lines.push(`Reply Rate:         ${report.summary.replyRate}%`)
  lines.push(`Win Rate:           ${report.summary.winRate}%`)
  lines.push('')
  lines.push('FUNNEL')
  lines.push('------')
  report.funnel.forEach((f) =>
    lines.push(
      `${f.stage.padEnd(15)} ${String(f.count).padStart(6)} ${String(f.percentage).padStart(6)}% ${String(f.dropoff).padStart(6)}%`
    )
  )
  lines.push('')
  lines.push('TOP PERFORMERS')
  lines.push('--------------')
  report.topPerformers
    .slice(0, 5)
    .forEach((p, i) =>
      lines.push(`${i + 1}. ${p.businessName} - Score: ${p.score}, Status: ${p.status}`)
    )

  return Buffer.from(lines.join('\n'), 'utf-8')
}

export async function getKPIcards(dateRange: DateRange): Promise<{
  totalLeads: number
  conversionRate: number
  avgResponseTime: number
  activeCampaigns: number
  emailsSent: number
  emailsOpened: number
  emailsClicked: number
  replyRate: number
  bounceRate: number
  unsubscribeRate: number
}> {
  const report = await generateDashboardReport(dateRange)
  const trackingStats = await getCampaignTrackingStats()

  return {
    totalLeads: report.summary.totalLeads,
    conversionRate: report.summary.conversionRate,
    avgResponseTime: 0,
    activeCampaigns: 0,
    emailsSent: trackingStats.totalSent,
    emailsOpened: trackingStats.totalOpened,
    emailsClicked: trackingStats.totalClicked,
    replyRate: trackingStats.replyRate,
    bounceRate: trackingStats.bounceRate,
    unsubscribeRate: trackingStats.unsubscribeRate
  }
}

async function getCampaignTrackingStats(): Promise<{
  totalSent: number
  totalOpened: number
  totalClicked: number
  totalReplied: number
  openRate: number
  clickRate: number
  replyRate: number
  bounceRate: number
  unsubscribeRate: number
}> {
  const allTracking = await db.select().from(emailTracking).all()
  const totalSent = allTracking.length
  const totalOpened = allTracking.reduce((sum, t) => sum + t.opened, 0)
  const totalClicked = allTracking.reduce((sum, t) => sum + t.clicked, 0)

  const allEvents = await db.select().from(emailTrackingEvents).all()
  const replyEvents = allEvents.filter((e) => e.eventType === 'reply')
  const bounceEvents = allEvents.filter((e) => e.eventType === 'bounce')
  const unsubscribeEvents = allEvents.filter((e) => e.eventType === 'unsubscribe')

  const openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0
  const clickRate = totalOpened > 0 ? Math.round((totalClicked / totalOpened) * 100) : 0
  const replyRate = totalSent > 0 ? Math.round((replyEvents.length / totalSent) * 100) : 0
  const bounceRate = totalSent > 0 ? Math.round((bounceEvents.length / totalSent) * 100) : 0
  const unsubscribeRate =
    totalSent > 0 ? Math.round((unsubscribeEvents.length / totalSent) * 100) : 0

  return {
    totalSent,
    totalOpened,
    totalClicked,
    totalReplied: replyEvents.length,
    openRate,
    clickRate,
    replyRate,
    bounceRate,
    unsubscribeRate
  }
}
