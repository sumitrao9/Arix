const GENERIC_SCHEMA_TYPES = new Set(['Organization', 'LocalBusiness', 'Thing', 'Place'])

const TLD_COUNTRY: Record<string, string> = {
  in: 'India',
  uk: 'United Kingdom',
  us: 'United States',
  ca: 'Canada',
  au: 'Australia',
  nz: 'New Zealand',
  sg: 'Singapore',
  ae: 'UAE',
  de: 'Germany',
  fr: 'France',
  es: 'Spain',
  it: 'Italy',
  nl: 'Netherlands',
  ie: 'Ireland',
  za: 'South Africa'
}

const TIMEZONE_BY_COUNTRY: Record<string, string> = {
  India: 'Asia/Kolkata',
  'United Kingdom': 'Europe/London',
  'United States': 'America/New_York',
  Canada: 'America/Toronto',
  Australia: 'Australia/Sydney',
  'New Zealand': 'Pacific/Auckland',
  Singapore: 'Asia/Singapore',
  UAE: 'Asia/Dubai',
  Germany: 'Europe/Berlin',
  France: 'Europe/Paris',
  Spain: 'Europe/Madrid',
  Italy: 'Europe/Rome',
  Netherlands: 'Europe/Amsterdam',
  Ireland: 'Europe/Dublin',
  'South Africa': 'Africa/Johannesburg'
}

function inferCountry(website?: string | null): string {
  if (!website) return 'Unknown'
  try {
    const host = new URL(website.startsWith('http') ? website : `https://${website}`).hostname
    const tld = host.split('.').pop()
    return TLD_COUNTRY[tld || ''] || 'Unknown'
  } catch {
    return 'Unknown'
  }
}

function inferTimezone(country: string): string | null {
  return TIMEZONE_BY_COUNTRY[country] || null
}

function suggestCategory(lead: any, scan: any): string | null {
  const cats = (scan && scan.categories) || []
  const specific = cats.find((c: string) => !GENERIC_SCHEMA_TYPES.has(c))
  if (!specific || specific === lead.category) return null
  return specific
}

function dedupe(arr: any[]): any[] {
  return [...new Set((arr || []).filter(Boolean))]
}

function inferIndustry(lead: any, scan: any): string {
  if (lead.category) return lead.category
  const cats = (scan && scan.categories) || []
  const specific = cats.find((c: string) => !GENERIC_SCHEMA_TYPES.has(c))
  return specific || cats[0] || ''
}

export interface Business {
  name: string
  industry: string
  country: string
  timezone: string | null
  language: string | null
  suggestedCategory: string | null
  website: string
  employees: number | null
  emails: string[]
  phones: string[]
  services: string[]
  socials: string[]
  reviews: { rating: number | null; count: number }
  traffic: number | null
  technologies: string[]
  keywords: string[]
}

/**
 * Different sources (scraper cards, JSON-LD, deep-scan HTML) all describe
 * the same business in different shapes. This is the one place that
 * merges them into a single Business structure.
 */
export function normalizeBusiness(lead: any): Business {
  const scan = (lead.customFields && lead.customFields.deepScan) || {}
  const country = inferCountry(lead.website)

  return {
    name: lead.businessName || '',
    industry: inferIndustry(lead, scan),
    country,
    timezone: inferTimezone(country),
    language: scan.language || null,
    suggestedCategory: suggestCategory(lead, scan),
    website: lead.website || '',
    employees: null,
    emails: dedupe([lead.email, ...(scan.emails || [])]),
    phones: dedupe([lead.phone]),
    services: dedupe(
      [lead.category, ...(scan.categories || [])].filter((c) => !GENERIC_SCHEMA_TYPES.has(c))
    ),
    socials: dedupe(scan.socialLinks || []),
    reviews: {
      rating: lead.rating != null && lead.rating !== '' ? Number(lead.rating) : null,
      count: lead.reviewCount != null && lead.reviewCount !== '' ? Number(lead.reviewCount) : 0
    },
    traffic: null,
    technologies: dedupe(scan.technologies || []),
    keywords: dedupe(scan.keywords || [])
  }
}
