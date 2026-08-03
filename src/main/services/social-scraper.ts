import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface LinkedInCompanyData {
  linkedinUrl: string
  companyName: string
  description: string
  industry: string
  companySize: string
  founded: string
  headquarters: string
  website: string
  employees: number
  employeeCount?: number
  specialties: string[]
  logo?: string
  coverPhoto?: string
  followerCount?: number
}

export interface TwitterProfileData {
  username: string
  displayName: string
  bio: string
  followerCount: number
  followingCount: number
  tweetCount: number
  verified: boolean
  location: string
  website: string
  joinedAt: string
  avatarUrl?: string
}

export interface CrunchbaseData {
  crunchbaseUrl: string
  companyName: string
  description: string
  industries: string[]
  companyStatus: string
  foundedDate: string
  headquarters: string
  website: string
  employeeCount?: number
  fundingTotal?: number
  fundingRounds?: number
  lastFundingType?: string
  lastFundingDate?: string
  investors: string[]
  tags: string[]
}

export interface SocialEnrichmentResult {
  leadId: string
  linkedin?: LinkedInCompanyData | null
  twitter?: TwitterProfileData | null
  crunchbase?: CrunchbaseData | null
  enrichedAt: number
  sources: string[]
  confidence: number
}

export async function scrapeLinkedInCompany(
  linkedinUrl: string
): Promise<LinkedInCompanyData | null> {
  try {
    const apiKey = store.get('serpapi_key') as string
    if (!apiKey) return null

    const response = await fetch(
      `https://serpapi.com/search.json?engine=linkedin_company&url=${encodeURIComponent(linkedinUrl)}&api_key=${apiKey}`
    )
    if (!response.ok) return null
    const data = await response.json()
    const company = data.company || data

    return {
      linkedinUrl,
      companyName: company.name || company.title || '',
      description: company.description || '',
      industry: company.industry || company.industries || '',
      companySize: company.company_size || company.size || '',
      founded: company.founded || '',
      headquarters: company.headquarters || company.location || '',
      website: company.website || company.website_url || '',
      employees: company.employees_count || company.employee_count || 0,
      specialties: Array.isArray(company.specialties) ? company.specialties : [],
      logo: company.logo_url || company.logo,
      followerCount: company.follower_count || 0
    }
  } catch (err) {
    console.error('[Social Scraper] LinkedIn error:', err)
    return null
  }
}

export async function scrapeTwitterProfile(username: string): Promise<TwitterProfileData | null> {
  try {
    const apiKey = store.get('serpapi_key') as string
    if (!apiKey) return null

    const response = await fetch(
      `https://serpapi.com/search.json?engine=twitter&username=${encodeURIComponent(username)}&api_key=${apiKey}`
    )
    if (!response.ok) return null
    const data = await response.json()
    const profile = data.profile || data.user || data

    return {
      username: profile.username || username,
      displayName: profile.display_name || profile.name || username,
      bio: profile.description || profile.bio || '',
      followerCount: profile.followers_count || profile.followers || 0,
      followingCount: profile.following_count || profile.following || 0,
      tweetCount: profile.statuses_count || profile.tweets || 0,
      verified: profile.verified || profile.is_verified || false,
      location: profile.location || '',
      website: profile.url || profile.website || '',
      joinedAt: profile.created_at || profile.joined_at || '',
      avatarUrl: profile.profile_image_url || profile.avatar_url
    }
  } catch (err) {
    console.error('[Social Scraper] Twitter error:', err)
    return null
  }
}

export async function scrapeCrunchbase(crunchbaseUrl: string): Promise<CrunchbaseData | null> {
  try {
    const apiKey = store.get('serpapi_key') as string
    if (!apiKey) return null

    const response = await fetch(
      `https://serpapi.com/search.json?engine=crunchbase&url=${encodeURIComponent(crunchbaseUrl)}&api_key=${apiKey}`
    )
    if (!response.ok) return null
    const data = await response.json()
    const company = data.company || data.organization || data

    return {
      crunchbaseUrl,
      companyName: company.name || company.title || '',
      description: company.description || company.about || '',
      industries: Array.isArray(company.industries)
        ? company.industries
        : company.industry
          ? [company.industry]
          : [],
      companyStatus: company.status || company.company_status || 'active',
      foundedDate: company.founded_date || company.founded || '',
      headquarters: company.headquarters || company.location || '',
      website: company.website || company.website_url || '',
      employeeCount: company.employee_count || company.num_employees || undefined,
      fundingTotal: company.total_funding || company.funding_total || undefined,
      fundingRounds: company.num_funding_rounds || company.funding_rounds || undefined,
      lastFundingType: company.last_funding_type || company.last_funding || undefined,
      lastFundingDate: company.last_funding_date || undefined,
      investors: Array.isArray(company.investors)
        ? company.investors.map((i: any) => i.name || i)
        : [],
      tags: Array.isArray(company.tags) ? company.tags : []
    }
  } catch (err) {
    console.error('[Social Scraper] Crunchbase error:', err)
    return null
  }
}

export async function enrichLeadFromSocial(
  leadId: string,
  options: {
    linkedinUrl?: string
    twitterUsername?: string
    crunchbaseUrl?: string
  }
): Promise<SocialEnrichmentResult | null> {
  try {
    const linkedin = options.linkedinUrl
      ? await scrapeLinkedInCompany(options.linkedinUrl)
      : undefined
    const twitter = options.twitterUsername
      ? await scrapeTwitterProfile(options.twitterUsername)
      : undefined
    const crunchbase = options.crunchbaseUrl
      ? await scrapeCrunchbase(options.crunchbaseUrl)
      : undefined

    if (!linkedin && !twitter && !crunchbase) return null

    const sources: string[] = []
    if (linkedin) sources.push('linkedin')
    if (twitter) sources.push('twitter')
    if (crunchbase) sources.push('crunchbase')

    const confidence = calculateConfidence(linkedin, twitter, crunchbase)

    return {
      leadId,
      linkedin,
      twitter,
      crunchbase,
      enrichedAt: Date.now(),
      sources,
      confidence
    }
  } catch (err) {
    console.error('[Social Scraper] Enrichment error:', err)
    return null
  }
}

export async function scrapeSocialProfiles(
  leadId: string,
  companyName: string,
  website?: string
): Promise<SocialEnrichmentResult | null> {
  const searchUrl =
    website ||
    `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(companyName)}`

  const linkedin = await scrapeLinkedInCompany(searchUrl)
  if (linkedin) {
    return {
      leadId,
      linkedin,
      enrichedAt: Date.now(),
      sources: ['linkedin'],
      confidence: 60
    }
  }

  return null
}

export async function bulkEnrichFromSocial(
  leadIds: string[],
  getSocialUrls: (
    leadId: string
  ) => Promise<{ linkedinUrl?: string; twitterUsername?: string; crunchbaseUrl?: string }>
): Promise<SocialEnrichmentResult[]> {
  const results: SocialEnrichmentResult[] = []
  for (const leadId of leadIds) {
    const urls = await getSocialUrls(leadId)
    const result = await enrichLeadFromSocial(leadId, urls)
    if (result) results.push(result)
  }
  return results
}

function calculateConfidence(
  linkedin: LinkedInCompanyData | null | undefined,
  twitter: TwitterProfileData | null | undefined,
  crunchbase: CrunchbaseData | null | undefined
): number {
  let confidence = 0
  if (linkedin) {
    confidence += linkedin.companyName ? 20 : 0
    confidence += linkedin.employees > 0 ? 10 : 0
    confidence += linkedin.industry ? 10 : 0
    confidence += linkedin.website ? 10 : 0
  }
  if (twitter) {
    confidence += twitter.displayName ? 10 : 0
    confidence += twitter.followerCount > 0 ? 5 : 0
    confidence += twitter.verified ? 5 : 0
  }
  if (crunchbase) {
    confidence += crunchbase.companyName ? 20 : 0
    confidence += crunchbase.fundingTotal ? 10 : 0
    confidence += crunchbase.industries.length > 0 ? 5 : 0
  }
  return Math.min(100, confidence)
}

export async function getSocialEnrichmentHistory(
  leadId: string
): Promise<SocialEnrichmentResult[]> {
  try {
    const keys = Object.keys(store.store || {})
    const results: SocialEnrichmentResult[] = []
    for (const key of keys) {
      if (key.startsWith('social:') || key.startsWith('enrichment:social:')) {
        const data = store.get(key)
        if (data && typeof data === 'object' && data.leadId === leadId) {
          results.push(data as SocialEnrichmentResult)
        }
      }
    }
    return results.sort((a, b) => b.enrichedAt - a.enrichedAt)
  } catch {
    return []
  }
}

export async function getSocialEnrichmentStats(): Promise<{
  totalEnriched: number
  linkedinCount: number
  twitterCount: number
  crunchbaseCount: number
  avgConfidence: number
}> {
  try {
    const keys = Object.keys(store.store || {})
    const results: SocialEnrichmentResult[] = []
    for (const key of keys) {
      if (key.startsWith('social:') || key.startsWith('enrichment:social:')) {
        const data = store.get(key)
        if (data && typeof data === 'object' && data.leadId) {
          results.push(data as SocialEnrichmentResult)
        }
      }
    }

    const linkedinCount = results.filter((r) => r.linkedin).length
    const twitterCount = results.filter((r) => r.twitter).length
    const crunchbaseCount = results.filter((r) => r.crunchbase).length
    const avgConfidence =
      results.length > 0
        ? Math.round(results.reduce((sum, r) => sum + r.confidence, 0) / results.length)
        : 0

    return {
      totalEnriched: results.length,
      linkedinCount,
      twitterCount,
      crunchbaseCount,
      avgConfidence
    }
  } catch {
    return {
      totalEnriched: 0,
      linkedinCount: 0,
      twitterCount: 0,
      crunchbaseCount: 0,
      avgConfidence: 0
    }
  }
}
