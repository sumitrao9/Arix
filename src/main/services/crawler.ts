import robotsParser from 'robots-parser'
import { safeFetchHtml } from './enricher'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

/**
 * Addresses belonging to the page's own tooling (analytics, error reporting,
 * site builders) rather than to the business. They match the email regex but
 * are never a real contact route, so they are dropped before scoring.
 */
const JUNK_EMAIL_DOMAINS = [
  'example.com',
  'example.org',
  'sentry.io',
  'wixpress.com',
  'squarespace.com',
  'godaddy.com',
  'cloudflare.com',
  'schema.org',
  'w3.org',
  'googleapis.com',
  'gstatic.com',
  'jquery.com',
  'sentry-cdn.com'
]

export interface CrawlPlan {
  domain: string
  urls: string[]
  totalUrls: number
  crawlDelay: number
  status: 'planned' | 'failed'
  error?: string
}

export interface ScrapedLead {
  businessName: string
  email: string
  phone: string
  website: string
  category: string
  address: string
  source: string
  enrichmentScore: number
}

export interface CrawlResult {
  domain: string
  urlsCrawled: number
  leadsFound: number
  status: 'success' | 'partial' | 'failed'
  error?: string
  leads: ScrapedLead[]
}

/**
 * Fetch and parse robots.txt using robots-parser
 */
export async function getRobotsRules(domain: string): Promise<any | null> {
  const url = `https://${domain}/robots.txt`
  try {
    const content = await safeFetchHtml(url)
    if (!content) return null
    return robotsParser(`https://${domain}/robots.txt`, content)
  } catch {
    return null
  }
}

export async function getSitemapUrls(domain: string): Promise<string[]> {
  try {
    const SitemapperClass = (await import('sitemapper')).default
    const sitemapper = new SitemapperClass({
      url: `https://${domain}/sitemap.xml`,
      timeout: 5000
    })
    const result = await sitemapper.fetch()
    return result.sites || []
  } catch {
    return []
  }
}

/**
 * Extract business data from HTML content
 */
function extractBusinessData(html: string, domain: string): ScrapedLead[] {
  const leads: ScrapedLead[] = []

  // Extract email addresses
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  const emails = [...new Set(html.match(emailRegex) || [])]

  // Extract phone numbers
  const phoneRegex = /\+?\d{1,4}[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}/g
  const phones = [...new Set(html.match(phoneRegex) || [])]

  // Extract business name from title tag
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  const businessName = titleMatch ? titleMatch[1].replace(/\s*\|\s*.+$/, '').trim() : domain

  // Extract h1 headings as potential business names
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i)
  const h1Name = h1Match ? h1Match[1].trim() : null

  // Extract meta description
  const metaDescMatch = html.match(
    /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
  )
  const description = metaDescMatch ? metaDescMatch[1] : ''

  // Extract contact page links
  const contactLinks: string[] = []
  const contactRegex = /href=["']([^"']*(?:contact|about|team|reach)[^"']*)["']/gi
  let contactMatch
  while ((contactMatch = contactRegex.exec(html)) !== null) {
    contactLinks.push(contactMatch[1])
  }

  // Determine category from content keywords
  const categoryKeywords = {
    technology: ['software', 'tech', 'saas', 'cloud', 'ai', 'machine learning', 'api', 'developer'],
    healthcare: ['health', 'medical', 'clinic', 'hospital', 'pharmacy', 'wellness', 'care'],
    finance: ['finance', 'financial', 'bank', 'investment', 'insurance', 'accounting', 'tax'],
    legal: ['law', 'legal', 'attorney', 'lawyer', 'justice', 'court'],
    'real estate': ['real estate', 'property', 'housing', 'mortgage', 'realtor', 'land'],
    retail: ['shop', 'store', 'retail', 'e-commerce', 'buy', 'sale', 'market'],
    restaurant: ['restaurant', 'food', 'cafe', 'kitchen', 'dining', 'menu', 'chef'],
    construction: ['construction', 'building', 'contracting', 'renovation', 'architecture'],
    marketing: ['marketing', 'advertising', 'agency', 'brand', 'seo', 'digital', 'campaign'],
    consulting: ['consulting', 'consultant', 'advisory', 'strategy', 'professional services']
  }

  let category = 'general'
  const htmlLower = html.toLowerCase()
  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((kw) => htmlLower.includes(kw))) {
      category = cat
      break
    }
  }

  // Generate enrichment score based on data completeness
  let score = 0
  if (emails.length > 0) score += 30
  if (phones.length > 0) score += 20
  if (businessName && businessName !== domain) score += 20
  if (description) score += 15
  if (h1Name) score += 15
  score = Math.min(score, 100)

  // Create lead entries for each email found
  for (const email of emails) {
    leads.push({
      businessName: h1Name || businessName,
      email,
      phone: phones[0] || '',
      website: `https://${domain}`,
      category,
      address: '',
      source: `crawl:${domain}`,
      enrichmentScore: score
    })
  }

  // If no emails found but we have a business, create a lead with just the website
  if (emails.length === 0 && (businessName || h1Name)) {
    leads.push({
      businessName: h1Name || businessName,
      email: '',
      phone: phones[0] || '',
      website: `https://${domain}`,
      category,
      address: '',
      source: `crawl:${domain}`,
      enrichmentScore: Math.max(score - 20, 10)
    })
  }

  return leads
}

/**
 * Execute a crawl for a domain and extract lead data
 */
export async function executeDomainCrawl(domain: string): Promise<CrawlResult> {
  try {
    const cleanDomain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]

    // Get robots rules
    const robots = await getRobotsRules(cleanDomain)

    // Get sitemap URLs
    let urls = await getSitemapUrls(cleanDomain)

    if (urls.length === 0) {
      const base = `https://${cleanDomain}`
      urls = ['/', '/about', '/services', '/products', '/contact', '/team', '/careers'].map(
        (p) => base + p
      )
    }

    // Filter by robots.txt
    const allowedUrls = urls.filter((url) => {
      if (!robots) return true
      try {
        const path = new URL(url).pathname
        return robots.isAllowed(path, '*')
      } catch {
        return true
      }
    })

    // Crawl each URL and extract leads
    const allLeads: ScrapedLead[] = []
    let urlsCrawled = 0

    for (const url of allowedUrls.slice(0, 10)) {
      try {
        const html = await safeFetchHtml(url)
        if (html) {
          urlsCrawled++
          const pageLeads = extractBusinessData(html, cleanDomain)
          allLeads.push(...pageLeads)
        }
        // Respect crawl delay
        await new Promise((r) => setTimeout(r, 1000))
      } catch {
        continue
      }
    }

    // Deduplicate leads by email
    const seenEmails = new Set<string>()
    const uniqueLeads = allLeads.filter((lead) => {
      if (!lead.email) return true
      if (seenEmails.has(lead.email.toLowerCase())) return false
      seenEmails.add(lead.email.toLowerCase())
      return true
    })

    // Save leads to database
    for (const lead of uniqueLeads) {
      try {
        const existing = await db.select().from(leads).where(eq(leads.email, lead.email)).limit(1)
        if (existing.length === 0 && lead.email) {
          await db.insert(leads).values({
            id: randomUUID(),
            dedupeKey: lead.website || lead.email,
            businessName: lead.businessName,
            email: lead.email,
            phone: lead.phone,
            website: lead.website,
            category: lead.category,
            address: lead.address,
            leadSource: lead.source,
            enrichmentScore: lead.enrichmentScore,
            status: 'New',
            priority: 'B',
            createdAt: Date.now(),
            updatedAt: Date.now()
          })
        }
      } catch {
        // Skip duplicates or DB errors
      }
    }

    return {
      domain: cleanDomain,
      urlsCrawled,
      leadsFound: uniqueLeads.length,
      status: uniqueLeads.length > 0 ? 'success' : 'partial',
      leads: uniqueLeads
    }
  } catch (err: any) {
    return {
      domain,
      urlsCrawled: 0,
      leadsFound: 0,
      status: 'failed',
      error: err.message,
      leads: []
    }
  }
}

/**
 * Plans a crawl for a domain respecting sitemaps and robots.txt delay/disallows
 */
export async function planDomainCrawl(domain: string): Promise<CrawlPlan> {
  try {
    const cleanDomain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]

    const robots = await getRobotsRules(cleanDomain)

    let urls = await getSitemapUrls(cleanDomain)

    if (urls.length === 0) {
      const base = `https://${cleanDomain}`
      urls = ['/', '/about', '/services', '/products', '/contact'].map((p) => base + p)
    }

    const allowedUrls = urls.filter((url) => {
      if (!robots) return true
      try {
        const path = new URL(url).pathname
        return robots.isAllowed(path, '*')
      } catch {
        return true
      }
    })

    let crawlDelay = 1000
    if (robots) {
      const delay = robots.getCrawlDelay('*')
      if (delay) crawlDelay = delay * 1000
    }

    return {
      domain: cleanDomain,
      urls: allowedUrls,
      totalUrls: allowedUrls.length,
      crawlDelay,
      status: 'planned'
    }
  } catch (err: any) {
    return {
      domain,
      urls: [],
      totalUrls: 0,
      crawlDelay: 1000,
      status: 'failed',
      error: err.message
    }
  }
}

/**
 * Execute a crawl plan and extract leads from each page.
 * This replaces the mock progress in DiscoveryPanel with real backend execution.
 */
export async function executeCrawl(
  plan: CrawlPlan,
  options: {
    minRating?: number
    minReviews?: number
    niche?: string
    location?: string
    maxPages?: number
  } = {}
): Promise<CrawlResult> {
  const { minRating = 0, minReviews = 0, niche, location, maxPages = plan.urls.length } = options

  const urlsToCrawl = plan.urls.slice(0, maxPages)
  const leads: ScrapedLead[] = []
  let urlsCrawled = 0
  let errors: string[] = []

  for (const url of urlsToCrawl) {
    try {
      const html = await safeFetchHtml(url)
      if (!html) {
        errors.push(`No content from ${url}`)
        continue
      }

      const pageLeads = extractLeadsFromHtml(html, url, {
        niche,
        location,
        minRating,
        minReviews
      })

      leads.push(...pageLeads)
      urlsCrawled++

      // Respect crawl delay
      await new Promise((r) => setTimeout(r, plan.crawlDelay || 1000))
    } catch (err: any) {
      errors.push(`Failed to crawl ${url}: ${err.message}`)
    }
  }

  const status = urlsCrawled === 0 ? 'failed' : errors.length > urlsCrawled ? 'partial' : 'success'

  return {
    domain: plan.domain,
    urlsCrawled,
    leadsFound: leads.length,
    status,
    error: errors.length > 0 ? errors.join('; ') : undefined,
    leads
  }
}

/**
 * Extract lead data from HTML content using regex and DOM parsing heuristics.
 * This is a lightweight extractor that works without a full browser context.
 *
 * Exported for tests: the failures this function had were silent (exceptions
 * were swallowed by executeCrawl's catch), so it needs direct coverage.
 */
export function extractLeadsFromHtml(
  html: string,
  sourceUrl: string,
  filters: {
    niche?: string
    location?: string
    minRating?: number
    minReviews?: number
  } = {}
): ScrapedLead[] {
  const leads: ScrapedLead[] = []
  const seen = new Set<string>()
  const { niche, minRating = 0, minReviews = 0 } = filters

  // Helper to normalize text
  const text = (s: string) => s.replace(/\s+/g, ' ').trim()

  // Business-name candidates, most authoritative first. A page describes ONE
  // business, so these are fallbacks for the same name — not a list of
  // separate businesses. (Structured data beats the <h1> beats the <title>.)
  const namePatterns = [
    /"businessName"\s*:\s*"([^"]{3,80})"/i,
    /"name"\s*:\s*"([^"]{3,80})"/i,
    /<h1[^>]*>([^<]{3,80})<\/h1>/i,
    /<title>([^<]{3,100})<\/title>/i
  ]

  // Extract emails
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g

  // Extract phones
  const phoneRegex = /(\+?[\d\s\-()]{10,20})/g

  // Extract addresses
  const addressRegex =
    /\d+\s+[A-Za-z0-9\s,]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Way|Ln|Plaza|Pkwy|Highway|Hwy)[,.\s]*[A-Za-z\s]*/gi

  // Extract rating
  const ratingRegex = /(\d(?:\.\d)?)\s*(?:star|★|stars)/i

  // Extract review count
  const reviewRegex = /(\d{1,3}(?:,\d{3})*)\s*(?:reviews?|ratings?)/i

  // Resolve the single best business name for this page.
  let businessName = ''
  for (const pattern of namePatterns) {
    const match = html.match(pattern)
    if (match) {
      const name = text(match[1]).replace(/\s*[|–—-]\s*.+$/, '')
      if (name.length > 2) {
        businessName = name
        break
      }
    }
  }

  // Find all emails. Note: emailRegex has no capture group, so the whole
  // match (index 0) is the address — indexing [1] here threw a TypeError and,
  // because executeCrawl swallows exceptions into its errors[] array, silently
  // zeroed out every page that actually contained an email.
  const emails = new Set<string>()
  let emailMatch
  while ((emailMatch = emailRegex.exec(html)) !== null) {
    const email = emailMatch[0].toLowerCase()
    if (!JUNK_EMAIL_DOMAINS.some((d) => email.includes(d))) {
      emails.add(email)
    }
  }

  // Find all phones
  const phones = new Set<string>()
  let phoneMatch
  while ((phoneMatch = phoneRegex.exec(html)) !== null) {
    const phone = text(phoneMatch[1])
    const digits = phone.replace(/\D/g, '')
    if (digits.length >= 10 && digits.length <= 15) {
      phones.add(phone)
    }
  }

  // Find addresses. addressRegex uses only non-capturing (?:…) groups, so —
  // same bug as emails above — the address lives at index 0, not 1.
  const addresses = new Set<string>()
  let addressMatch
  while ((addressMatch = addressRegex.exec(html)) !== null) {
    addresses.add(text(addressMatch[0]))
  }

  // Find rating
  const ratingMatch = html.match(ratingRegex)
  const rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0

  // Find review count
  const reviewMatch = html.match(reviewRegex)
  const reviewCount = reviewMatch ? parseInt(reviewMatch[1].replace(/,/g, ''), 10) : 0

  // Apply filters
  if (minRating > 0 && rating < minRating) return leads
  if (minReviews > 0 && reviewCount < minReviews) return leads

  const hostname = new URL(sourceUrl).hostname
  const phone = phones.size > 0 ? Array.from(phones)[0] : ''
  const address = addresses.size > 0 ? Array.from(addresses)[0] : ''

  // Confidence in what we actually observed on the page. Nothing here is
  // inferred or invented — each component corresponds to a field we really
  // extracted, so a low score means "sparse page", never "made-up data".
  const scoreFor = (email: string): number => {
    let score = 0
    if (email) score += 40
    if (phone) score += 20
    if (address) score += 15
    if (businessName) score += 15
    if (rating > 0 || reviewCount > 0) score += 10
    return Math.min(score, 100)
  }

  const push = (name: string, email: string): void => {
    const dedupeKey = `${name.toLowerCase()}|${email.toLowerCase()}|${sourceUrl}`
    if (seen.has(dedupeKey)) return
    seen.add(dedupeKey)
    leads.push({
      businessName: name,
      email,
      phone,
      website: sourceUrl,
      address,
      category: niche || 'Discovered Lead',
      source: `crawl-${hostname}`,
      enrichmentScore: scoreFor(email)
    })
  }

  // A page represents one business. Each distinct address found on it is a
  // contact route into that same business, so emit one lead per real email.
  if (emails.size > 0) {
    const name = businessName || hostname
    for (const email of emails) push(name, email)
    return leads
  }

  // No contactable address on the page. Previously this branch invented
  // `info@<hostname>` — a plausible-looking address that may not exist and
  // would bounce or reach a stranger. Emit the business with an empty email
  // instead: it is a genuine discovery, and downstream enrichment or the
  // "Missing Email" filter can decide what to do with it.
  if (businessName) push(businessName, '')

  return leads
}
