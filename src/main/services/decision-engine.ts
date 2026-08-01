import { ScoreResult, scoreLead, ScoringContext } from './scoring-engine'
import { Opportunity } from './opportunity-analyzer'

export const SCORING_VERSION_V3 = 'v3'

interface LeadLike {
  id: string
  businessName: string
  website?: string | null
  phone?: string | null
  email?: string | null
  rating?: string | number | null
  reviewCount?: number | null
  priority?: string
  status?: string
  customFields?: string | null
  decisionMaker?: string | null
  tags?: string | null
}

const REPLY_UPGRADE_FROM = new Set(['New', 'Sent', 'Qualified'])

export function scoreToPriorityV3(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 80) return 'A'
  if (score >= 55) return 'B'
  if (score >= 30) return 'C'
  return 'D'
}

const THRESHOLDS: { min: number; action: string }[] = [
  { min: 95, action: 'Call today' },
  { min: 90, action: 'Email today' },
  { min: 80, action: 'Priority' },
  { min: 70, action: 'Good lead' },
  { min: 60, action: 'Follow later' },
  { min: 0, action: 'Archive' }
]

export function decideAction(total: number): string {
  const match = THRESHOLDS.find((t) => total >= t.min)
  return match ? match.action : 'Archive'
}

export { REPLY_UPGRADE_FROM, scoreLead }
export type { ScoreResult, ScoringContext, LeadLike }
