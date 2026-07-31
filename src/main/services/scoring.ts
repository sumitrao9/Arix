export const SCORING_VERSION = 'v1'

const ROLE_EMAIL_PREFIXES = new Set([
  'info',
  'support',
  'admin',
  'contact',
  'sales',
  'noreply',
  'no-reply',
  'hello',
  'office',
  'help',
  'enquiries',
  'inquiries',
  'team',
  'mail',
  'webmaster',
  'billing',
  'accounts',
  'careers',
  'jobs',
  'marketing'
])

function isRoleEmail(email?: string): boolean {
  if (!email || !email.includes('@')) return false
  const prefix = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z-]/g, '')
  return ROLE_EMAIL_PREFIXES.has(prefix)
}

/**
 * Evaluate deterministic tags based on lead parameters querying custom rules from DB
 */
export function evaluateTags(lead: {
  website?: string | null
  phone?: string | null
  email?: string | null
  reviewCount?: number | null
  customFields?: string | null
}): string[] {
  const tags: string[] = []

  // Dynamic DB lookup via direct synchronous select is ideal. We fallback to default rules if DB client throws/not imported.
  let rules: any[] = []
  try {
    const { db } = require('../db/client')
    const { scoringRules } = require('../db/schema')
    rules = db.select().from(scoringRules).all()
  } catch {
    rules = [
      { conditionType: 'has_website', tag: 'Has Website' },
      { conditionType: 'phone_missing', tag: 'No Phone' },
      { conditionType: 'reviews_less', value: '20', tag: 'Low Reviews' },
      { conditionType: 'reviews_high', value: '150', tag: 'High Reviews' },
      { conditionType: 'no_email', tag: 'No Email Found' },
      { conditionType: 'no_ssl', tag: 'No SSL' }
    ]
  }

  for (const rule of rules) {
    let triggered = false
    switch (rule.conditionType) {
      case 'has_website':
        triggered = !!lead.website
        break
      case 'phone_missing':
        triggered = !lead.phone
        break
      case 'reviews_less':
        triggered = (lead.reviewCount || 0) < (Number(rule.value) || 20)
        break
      case 'reviews_high':
        triggered = (lead.reviewCount || 0) >= (Number(rule.value) || 150)
        break
      case 'no_email':
        triggered = !lead.email
        break
      case 'no_ssl':
        if (lead.customFields) {
          try {
            const parsed = JSON.parse(lead.customFields)
            triggered = parsed.websiteQuality?.checked && !parsed.websiteQuality?.hasSSL
          } catch {}
        }
        break
    }
    if (triggered) {
      tags.push(rule.tag)
    }
  }

  // Base fallback email quality tags
  if (lead.email) {
    if (isRoleEmail(lead.email)) {
      tags.push('Role Email (Low Quality)')
    } else {
      tags.push('Personal Email')
    }
  }

  return [...new Set(tags)]
}

/**
 * Calculates a dynamic opportunity score based on customized db scoring weights
 */
export function calculateOpportunityScore(lead: {
  website?: string | null
  phone?: string | null
  rating?: string | number | null
  reviewCount?: number | null
  companySize?: string | null
  email?: string | null
  customFields?: string | null
}): number {
  let score = 0

  let rules: any[] = []
  try {
    const { db } = require('../db/client')
    const { scoringRules } = require('../db/schema')
    rules = db.select().from(scoringRules).all()
  } catch {
    rules = [
      { conditionType: 'has_website', points: 15 },
      { conditionType: 'phone_missing', points: 10 },
      { conditionType: 'reviews_less', value: '20', points: 15 },
      { conditionType: 'reviews_high', value: '150', points: 10 },
      { conditionType: 'no_email', points: 20 },
      { conditionType: 'no_ssl', points: 12 }
    ]
  }

  for (const rule of rules) {
    let triggered = false
    switch (rule.conditionType) {
      case 'has_website':
        triggered = !!lead.website
        break
      case 'phone_missing':
        triggered = !lead.phone
        break
      case 'reviews_less':
        triggered = (lead.reviewCount || 0) < (Number(rule.value) || 20)
        break
      case 'reviews_high':
        triggered = (lead.reviewCount || 0) >= (Number(rule.value) || 150)
        break
      case 'no_email':
        triggered = !lead.email
        break
      case 'no_ssl':
        if (lead.customFields) {
          try {
            const parsed = JSON.parse(lead.customFields)
            triggered = parsed.websiteQuality?.checked && !parsed.websiteQuality?.hasSSL
          } catch {}
        }
        break
    }
    if (triggered) {
      score += Number(rule.points) || 10
    }
  }

  // Base fallback scores for size potential
  const sizeScores: Record<string, number> = {
    enterprise: 30,
    'mid-market': 20,
    small: 10,
    solo: 5,
    unknown: 0
  }
  score += sizeScores[lead.companySize || 'unknown'] || 0

  return Math.min(score, 100)
}
