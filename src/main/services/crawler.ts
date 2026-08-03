import robotsParser from 'robots-parser'
import { safeFetchHtml } from './enricher'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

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
