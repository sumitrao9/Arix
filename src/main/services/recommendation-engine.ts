import { Opportunity } from './opportunity-analyzer'

export interface Service {
  name: string
  gaps: string[]
  severity: string
  priceLow: number
  priceHigh: number
}

export interface Proposal {
  services: Service[]
  totalLow: number
  totalHigh: number
  bundled: boolean
  pitchSummary: string
}

const PRICE_RANGES: Record<string, { low: number; high: number }> = {
  'Website Design + AI Booking Assistant': { low: 150000, high: 250000 },
  'Website Redesign': { low: 80000, high: 150000 },
  'Mobile-Responsive Rebuild': { low: 60000, high: 120000 },
  'Website Security Fix': { low: 15000, high: 30000 },
  'Website Performance Optimization': { low: 25000, high: 50000 },
  'Booking System': { low: 30000, high: 60000 },
  'AI Chat Assistant': { low: 25000, high: 50000 },
  'Analytics & Tracking Setup': { low: 10000, high: 20000 },
  'CRM Setup': { low: 20000, high: 45000 },
  'Email Marketing Setup': { low: 15000, high: 35000 },
  'Reputation & Review Growth Package': { low: 25000, high: 60000 },
  'SEO Fundamentals Package': { low: 12000, high: 25000 },
  'SEO Structured Data Setup': { low: 8000, high: 15000 },
  'Careers Page / Employer Branding': { low: 10000, high: 20000 }
}
const DEFAULT_RANGE = { low: 15000, high: 40000 }

const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 }

/**
 * Turns the opportunity list into a single bundled proposal — a prospect
 * with 3 problems gets one pitch with 3 line items, not 3 separate emails.
 */
export function buildProposal(opportunities: Opportunity[]): Proposal {
  if (!opportunities || !opportunities.length) {
    return {
      services: [],
      totalLow: 0,
      totalHigh: 0,
      bundled: false,
      pitchSummary: 'No gaps detected — no proposal to make right now.'
    }
  }

  const byService = new Map<string, Service>()
  for (const o of opportunities) {
    const range = PRICE_RANGES[o.potentialService] || DEFAULT_RANGE
    if (!byService.has(o.potentialService)) {
      byService.set(o.potentialService, {
        name: o.potentialService,
        gaps: [],
        severity: o.severity,
        priceLow: range.low,
        priceHigh: range.high
      })
    }
    const entry = byService.get(o.potentialService)!
    entry.gaps.push(o.gap)
    if (
      rank[o.severity as 'HIGH' | 'MEDIUM' | 'LOW'] <
      rank[entry.severity as 'HIGH' | 'MEDIUM' | 'LOW']
    ) {
      entry.severity = o.severity
    }
  }

  const services: Service[] = [...byService.values()]
  services.sort(
    (a, b) =>
      rank[a.severity as 'HIGH' | 'MEDIUM' | 'LOW'] - rank[b.severity as 'HIGH' | 'MEDIUM' | 'LOW']
  )

  const totalLow = services.reduce((sum, s) => sum + s.priceLow, 0)
  const totalHigh = services.reduce((sum, s) => sum + s.priceHigh, 0)

  const pitchSummary =
    services.length > 1
      ? `Bundled proposal covering ${services.length} services: ${services.map((s) => s.name).join(', ')}.`
      : `Single-service proposal: ${services[0].name}.`

  return { services, totalLow, totalHigh, bundled: services.length > 1, pitchSummary }
}
