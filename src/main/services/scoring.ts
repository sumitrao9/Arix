export const SCORING_VERSION = 'v2'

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

type LeadSignals = {
  website?: string | null
  phone?: string | null
  email?: string | null
  rating?: string | number | null
  reviewCount?: number | null
  companySize?: string | null
  customFields?: string | null
}

/**
 * Parses customFields JSON once and returns relevant quality signals.
 */
function parseWebsiteQuality(customFields?: string | null): {
  hasSSL: boolean
  isMobileFriendly: boolean
  isSlow: boolean
  hasAiEnrichment: boolean
} {
  if (!customFields)
    return { hasSSL: true, isMobileFriendly: true, isSlow: false, hasAiEnrichment: false }
  try {
    const parsed = JSON.parse(customFields)
    const wq = parsed.websiteQuality || {}
    return {
      hasSSL: wq.checked ? !!wq.hasSSL : true,
      isMobileFriendly: wq.checked ? !!wq.isMobileFriendly : true,
      isSlow: wq.checked ? wq.speed === 'WARNING' : false,
      hasAiEnrichment: !!parsed.aiEnrichment?.personalizedObservation
    }
  } catch {
    return { hasSSL: true, isMobileFriendly: true, isSlow: false, hasAiEnrichment: false }
  }
}

/**
 * Maps an opportunity score to a priority tier label.
 * A = Hot Lead (≥80), B = Warm (≥55), C = Cold (≥30), D = Low quality (<30)
 */
export function scoreToPriority(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 80) return 'A'
  if (score >= 55) return 'B'
  if (score >= 30) return 'C'
  return 'D'
}

/**
 * Evaluate deterministic signal-based tags for a lead.
 * Tags highlight key pain points and opportunities for outreach personalization.
 */
export function evaluateTags(lead: LeadSignals): string[] {
  const tags: string[] = []
  const { hasSSL, isMobileFriendly, isSlow, hasAiEnrichment } = parseWebsiteQuality(
    lead.customFields
  )
  const rating = lead.rating ? Number(lead.rating) : null
  const reviews = lead.reviewCount || 0

  // Website presence
  if (lead.website) {
    tags.push('Has Website')
    if (!hasSSL) tags.push('No SSL')
    if (!isMobileFriendly) tags.push('Mobile Issues')
    if (isSlow) tags.push('Slow Site')
  } else {
    tags.push('No Website')
  }

  // Contact quality
  if (!lead.phone) tags.push('No Phone')
  if (!lead.email) {
    tags.push('No Email Found')
  } else if (isRoleEmail(lead.email)) {
    tags.push('Role Email (Low Quality)')
  } else {
    tags.push('Personal Email')
  }

  // Review signals
  if (reviews < 20) tags.push('Low Reviews')
  else if (reviews >= 150) tags.push('High Reviews')

  // Rating signals
  if (rating !== null) {
    if (rating < 3.5) tags.push('Poor Rating')
    else if (rating >= 4.5) tags.push('Top Rated')
  }

  // Company size
  if (lead.companySize) {
    const sizeLabel =
      lead.companySize === 'solo'
        ? 'Solo Operator'
        : lead.companySize === 'small'
          ? 'Small Business'
          : lead.companySize === 'mid-market'
            ? 'Mid-Market'
            : lead.companySize === 'enterprise'
              ? 'Enterprise'
              : null
    if (sizeLabel) tags.push(sizeLabel)
  }

  // Enrichment quality
  if (hasAiEnrichment) tags.push('AI Enriched')

  // Priority heat tag
  const score = calculateOpportunityScore(lead)
  if (score >= 80) tags.push('🔥 Hot Lead')
  else if (score < 30) tags.push('❄️ Cold Lead')

  return [...new Set(tags)]
}

/**
 * Calculates a multi-signal weighted opportunity score (0–100).
 * Higher score = more pain points = bigger opportunity for our services.
 */
export function calculateOpportunityScore(lead: LeadSignals): number {
  let score = 0
  const { hasSSL, isMobileFriendly, isSlow, hasAiEnrichment } = parseWebsiteQuality(
    lead.customFields
  )
  const rating = lead.rating ? Number(lead.rating) : null
  const reviews = lead.reviewCount || 0

  // === Website Signals ===
  if (lead.website) {
    score += 10 // Has digital presence (base opportunity)
    if (!hasSSL) score += 15 // Security gap
    if (!isMobileFriendly) score += 12 // Mobile layout broken
    if (isSlow) score += 8 // Performance issue
  }

  // === Contact Reachability ===
  if (!lead.email)
    score += 20 // No email = we can find/provide contact
  else if (isRoleEmail(lead.email)) score += 10 // Role email = hard to reach DM
  if (!lead.phone) score += 8 // Missing phone = contact gap

  // === Review Signals (Growth Stage) ===
  if (reviews < 20)
    score += 15 // Growth stage — needs marketing/scale help
  else if (reviews >= 150) score -= 5 // Established — harder pitch

  // === Rating Signals (Pain Points) ===
  if (rating !== null) {
    if (rating < 3.5)
      score += 15 // Reputation issue = urgent need
    else if (rating >= 4.5) score -= 5 // Happy customers = less urgency
  }

  // === Company Size (Deal Potential) ===
  const sizeScores: Record<string, number> = {
    solo: 20, // Direct DM, easiest close
    small: 15, // Fast decision cycle
    'mid-market': 10, // Bigger contract value
    enterprise: 5, // Long sales cycle
    unknown: 0
  }
  score += sizeScores[lead.companySize || 'unknown'] || 0

  // === Enrichment Quality Bonus ===
  if (hasAiEnrichment) score += 10 // We have a personalized hook ready

  return Math.max(0, Math.min(score, 100))
}
