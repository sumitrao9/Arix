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
 * Evaluate deterministic tags based on lead parameters
 */
export function evaluateTags(lead: {
  website?: string | null
  phone?: string | null
  email?: string | null
  reviewCount?: number | null
  customFields?: string | null // stringified JSON
}): string[] {
  const tags: string[] = []

  if (!lead.website) tags.push('No Website')
  else tags.push('Has Website')

  if (!lead.phone) tags.push('No Phone')

  const reviewCount = lead.reviewCount || 0
  if (reviewCount > 0 && reviewCount < 20) tags.push('Low Reviews')
  else if (reviewCount >= 150) tags.push('High Reviews')

  if (!lead.email) {
    tags.push('No Email Found')
  } else {
    if (isRoleEmail(lead.email)) {
      tags.push('Role Email (Low Quality)')
    } else {
      tags.push('Personal Email')
    }
  }

  // Parse customFields website quality details if available
  if (lead.customFields) {
    try {
      const parsed = JSON.parse(lead.customFields)
      if (parsed.websiteQuality) {
        const { checked, hasSSL, isMobileFriendly } = parsed.websiteQuality
        if (checked) {
          if (!hasSSL) tags.push('No SSL')
          if (!isMobileFriendly) tags.push('Not Mobile-Friendly')
        }
      }
    } catch {}
  }

  return tags
}

/**
 * Calculates a deterministic opportunity score between 0 and 100
 */
export function calculateOpportunityScore(lead: {
  website?: string | null
  rating?: string | number | null
  reviewCount?: number | null
  companySize?: string | null
  email?: string | null
  customFields?: string | null
}): number {
  let score = 0

  // 1. Website Opportunity (+20 points max)
  if (!lead.website) {
    score += 20 // Highest opportunity since they don't have one
  } else {
    let websiteDetails: any = null
    if (lead.customFields) {
      try {
        const parsed = JSON.parse(lead.customFields)
        websiteDetails = parsed.websiteQuality
      } catch {}
    }

    if (websiteDetails && websiteDetails.checked) {
      if (!websiteDetails.hasSSL) score += 8 // No SSL is an easy upsell
      if (!websiteDetails.isMobileFriendly) score += 6 // Mobile optimization opportunity
      if (websiteDetails.speed === 'FAIL') score += 6 // Speed improvement opportunity
    }
  }

  // 2. Business Quality & Rating (+20 points max)
  const ratingNum = lead.rating ? Number(lead.rating) : 0
  if (ratingNum > 0) {
    if (ratingNum < 3.5)
      score += 10 // Bad ratings need reputation management
    else if (ratingNum >= 4.5) score += 5 // Good ratings are easy to use for marketing
  }

  const reviewCount = lead.reviewCount || 0
  if (reviewCount < 20) {
    score += 10 // Low reviews need review generation campaigns
  }

  // 3. Email & Lead Contactability (+20 points max)
  if (!lead.email) {
    score += 20 // High opportunity: need to find contact channel
  } else if (isRoleEmail(lead.email)) {
    score += 10 // Moderate opportunity: only has role email, need decision maker
  }

  // 4. Revenue Potential by Company Size (+40 points max)
  const sizeScores: Record<string, number> = {
    enterprise: 40,
    'mid-market': 30,
    small: 15,
    solo: 5,
    unknown: 0
  }
  score += sizeScores[lead.companySize || 'unknown'] || 0

  return Math.min(score, 100)
}
