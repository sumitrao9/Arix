import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface ScoringRule {
  field: string
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'exists' | 'not_empty' | 'in' | 'matches_regex'
  value: any
  points: number
  weight: number
  description: string
}

interface ScoringDimension {
  name: string
  maxPoints: number
  rules: ScoringRule[]
}

interface LeadScoreResult {
  leadId: string
  totalScore: number
  maxScore: number
  percentage: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  breakdown: Record<string, { score: number; maxScore: number; percentage: number }>
  recommendations: string[]
  priority: 'hot' | 'warm' | 'cold' | 'unknown'
  shouldContact: boolean
}

const SCORING_DIMENSIONS: ScoringDimension[] = [
  {
    name: 'Company Profile',
    maxPoints: 25,
    rules: [
      {
        field: 'companySize',
        operator: 'in',
        value: ['50-200', '200-1000', '1000-5000', '5000+'],
        points: 25,
        weight: 1,
        description: 'Company size indicates budget and decision-making authority'
      },
      {
        field: 'companySize',
        operator: 'in',
        value: ['10-50', '1-10'],
        points: 10,
        weight: 1,
        description: 'Smaller companies may have limited budget'
      },
      {
        field: 'website',
        operator: 'exists',
        value: true,
        points: 10,
        weight: 0.5,
        description: 'Company has a website — more credible'
      },
      {
        field: 'category',
        operator: 'not_empty',
        value: null,
        points: 10,
        weight: 0.5,
        description: 'Company has a categorized industry'
      }
    ]
  },
  {
    name: 'Enrichment Data',
    maxPoints: 25,
    rules: [
      {
        field: 'enrichmentScore',
        operator: 'greater_than',
        value: 70,
        points: 25,
        weight: 1,
        description: 'High enrichment score — well-researched lead'
      },
      {
        field: 'enrichmentScore',
        operator: 'greater_than',
        value: 40,
        points: 15,
        weight: 0.8,
        description: 'Medium enrichment score — partially researched'
      },
      {
        field: 'enrichmentScore',
        operator: 'less_than',
        value: 40,
        points: 5,
        weight: 0.3,
        description: 'Low enrichment score — needs more research'
      },
      {
        field: 'decisionMaker',
        operator: 'exists',
        value: true,
        points: 15,
        weight: 0.7,
        description: 'Decision maker identified'
      },
      {
        field: 'phone',
        operator: 'not_empty',
        value: null,
        points: 10,
        weight: 0.5,
        description: 'Phone number available for outreach'
      }
    ]
  },
  {
    name: 'Engagement Signals',
    maxPoints: 20,
    rules: [
      {
        field: 'status',
        operator: 'equals',
        value: 'Replied',
        points: 20,
        weight: 1,
        description: 'Lead has already replied — high intent'
      },
      {
        field: 'status',
        operator: 'equals',
        value: 'Interested',
        points: 18,
        weight: 0.9,
        description: 'Lead expressed interest'
      },
      {
        field: 'status',
        operator: 'equals',
        value: 'Contacted',
        points: 10,
        weight: 0.5,
        description: 'Lead has been contacted — awaiting response'
      },
      {
        field: 'status',
        operator: 'equals',
        value: 'New',
        points: 5,
        weight: 0.2,
        description: 'New lead — no engagement yet'
      }
    ]
  },
  {
    name: 'Contact Quality',
    maxPoints: 15,
    rules: [
      {
        field: 'email',
        operator: 'not_empty',
        value: null,
        points: 10,
        weight: 1,
        description: 'Valid email address available'
      },
      {
        field: 'firstName',
        operator: 'not_empty',
        value: null,
        points: 5,
        weight: 0.5,
        description: 'First name known — enables personalization'
      },
      {
        field: 'lastName',
        operator: 'not_empty',
        value: null,
        points: 5,
        weight: 0.5,
        description: 'Last name known — enables personalization'
      }
    ]
  },
  {
    name: 'Priority & Tags',
    maxPoints: 15,
    rules: [
      {
        field: 'priority',
        operator: 'equals',
        value: 'A',
        points: 15,
        weight: 1,
        description: 'Priority A lead — highest value'
      },
      {
        field: 'priority',
        operator: 'equals',
        value: 'B',
        points: 10,
        weight: 0.7,
        description: 'Priority B lead — medium value'
      },
      {
        field: 'priority',
        operator: 'equals',
        value: 'C',
        points: 5,
        weight: 0.3,
        description: 'Priority C lead — lower value'
      },
      {
        field: 'tags',
        operator: 'contains',
        value: 'hot',
        points: 10,
        weight: 0.8,
        description: 'Tagged as hot lead'
      },
      {
        field: 'tags',
        operator: 'contains',
        value: 'enterprise',
        points: 8,
        weight: 0.6,
        description: 'Tagged as enterprise account'
      }
    ]
  }
]

export function scoreLead(leadId: string): LeadScoreResult {
  const lead = db.select().from(leads).where(eq(leads.id, leadId))
  if (!lead.length) {
    throw new Error(`Lead ${leadId} not found`)
  }

  const l = lead[0]
  let totalScore = 0
  let maxPossibleScore = 0
  const breakdown: Record<string, { score: number; maxScore: number; percentage: number }> = {}
  const recommendations: string[] = []

  for (const dim of SCORING_DIMENSIONS) {
    let dimScore = 0
    let dimMax = 0

    for (const rule of dim.rules) {
      dimMax += rule.points * rule.weight

      const fieldValue = (l as any)[rule.field]
      let ruleMatched = false

      switch (rule.operator) {
        case 'equals':
          ruleMatched = fieldValue === rule.value
          break
        case 'contains':
          ruleMatched = fieldValue && fieldValue.includes(rule.value)
          break
        case 'greater_than':
          ruleMatched = typeof fieldValue === 'number' && fieldValue > rule.value
          break
        case 'less_than':
          ruleMatched = typeof fieldValue === 'number' && fieldValue < rule.value
          break
        case 'exists':
          ruleMatched = fieldValue !== null && fieldValue !== undefined && fieldValue !== ''
          break
        case 'not_empty':
          ruleMatched = fieldValue !== null && fieldValue !== undefined && fieldValue !== ''
          break
        case 'in':
          ruleMatched = Array.isArray(rule.value) && rule.value.includes(fieldValue)
          break
        case 'matches_regex':
          try {
            ruleMatched = fieldValue && new RegExp(rule.value).test(fieldValue)
          } catch {
            ruleMatched = false
          }
          break
      }

      if (ruleMatched) {
        dimScore += rule.points * rule.weight
      }
    }

    const clampedMax = Math.max(0, dimMax)
    const clampedScore = Math.min(dim.score, dimMax > 0 ? (dimScore / dimMax) * dim.maxPoints : 0)

    totalScore += clampedScore
    maxPossibleScore += dim.maxPoints

    breakdown[dim.name] = {
      score: Math.round(clampedScore * 100) / 100,
      maxScore: dim.maxPoints,
      percentage: dim.maxPoints > 0 ? Math.round((clampedScore / dim.maxPoints) * 100) : 0
    }
  }

  const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0

  let grade: 'A' | 'B' | 'C' | 'D' | 'F'
  if (percentage >= 80) grade = 'A'
  else if (percentage >= 60) grade = 'B'
  else if (percentage >= 40) grade = 'C'
  else if (percentage >= 20) grade = 'D'
  else grade = 'F'

  let priority: 'hot' | 'warm' | 'cold' | 'unknown'
  if (percentage >= 70) priority = 'hot'
  else if (percentage >= 40) priority = 'warm'
  else if (percentage >= 15) priority = 'cold'
  else priority = 'unknown'

  const shouldContact = percentage >= 30 && l.email && l.email.length > 0

  if (percentage < 30) {
    recommendations.push('Low score — consider enriching more data or qualifying further')
  }
  if (!l.email) {
    recommendations.push('No email address — find contact info before outreach')
  }
  if (!l.website) {
    recommendations.push('No website — check LinkedIn or other sources for company info')
  }
  if (!l.decisionMaker) {
    recommendations.push('No decision maker identified — find the right contact')
  }
  if (l.enrichmentScore && l.enrichmentScore < 40) {
    recommendations.push('Low enrichment score — run website scrape for more data')
  }
  if (l.status === 'New') {
    recommendations.push('New lead — start with a personalized intro email')
  }
  if (l.priority === 'A') {
    recommendations.push('Priority A lead — prioritize outreach immediately')
  }

  return {
    leadId,
    totalScore: Math.round(totalScore * 100) / 100,
    maxScore: maxPossibleScore,
    percentage,
    grade,
    breakdown,
    recommendations,
    priority,
    shouldContact
  }
}

export async function scoreAllLeads(): Promise<LeadScoreResult[]> {
  const allLeads = await db.select().from(leads)
  const results: LeadScoreResult[] = []

  for (const lead of allLeads) {
    try {
      const score = scoreLead(lead.id)
      results.push(score)

      await db
        .update(leads)
        .set({
          enrichmentScore: score.totalScore,
          scoringVersion: 'rule-based-v1',
          updatedAt: Date.now()
        })
        .where(eq(leads.id, lead.id))
    } catch (err) {
      console.error(`[Lead Scoring] Error scoring lead ${lead.id}:`, err)
    }
  }

  return results.sort((a, b) => b.totalScore - a.totalScore)
}

export function getScoringDimensions(): ScoringDimension[] {
  return SCORING_DIMENSIONS
}

export function addCustomScoringRule(dimensionName: string, rule: ScoringRule): boolean {
  const dim = SCORING_DIMENSIONS.find((d) => d.name === dimensionName)
  if (!dim) return false
  dim.rules.push(rule)
  dim.maxPoints += rule.points * rule.weight
  return true
}

export function getLeadPriority(score: number): 'hot' | 'warm' | 'cold' | 'unknown' {
  if (score >= 70) return 'hot'
  if (score >= 40) return 'warm'
  if (score >= 15) return 'cold'
  return 'unknown'
}

export function getLeadGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 80) return 'A'
  if (score >= 60) return 'B'
  if (score >= 40) return 'C'
  if (score >= 20) return 'D'
  return 'F'
}