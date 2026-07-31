import robotsParser from 'robots-parser'
import { safeFetchHtml } from './enricher'

export interface CrawlPlan {
  domain: string
  urls: string[]
  totalUrls: number
  crawlDelay: number
  status: 'planned' | 'failed'
  error?: string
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
    // Dynamically import sitemapper because it is packaged as an ESM module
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
 * Plans a crawl for a domain respecting sitemaps and robots.txt delay/disallows
 */
export async function planDomainCrawl(domain: string): Promise<CrawlPlan> {
  try {
    const cleanDomain = domain.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]

    // 1. Get robots rules
    const robots = await getRobotsRules(cleanDomain)

    // 2. Get sitemap URLs
    let urls = await getSitemapUrls(cleanDomain)

    if (urls.length === 0) {
      // Fallback common routes
      const base = `https://${cleanDomain}`
      urls = ['/', '/about', '/services', '/products', '/contact'].map((p) => base + p)
    }

    // 3. Filter by robots.txt
    const allowedUrls = urls.filter((url) => {
      if (!robots) return true
      try {
        const path = new URL(url).pathname
        return robots.isAllowed(path, '*')
      } catch {
        return true
      }
    })

    // 4. Determine Crawl delay
    let crawlDelay = 1000 // default 1s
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
