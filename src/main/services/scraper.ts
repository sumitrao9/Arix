import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { safeFetchHtml } from './enricher'

export interface ScrapedContact {
  name: string
  email: string
  phone: string
  company: string
  title: string
  linkedin: string
  source: string
}

export interface EnrichmentResult {
  leadId: string
  email: string
  phone: string
  company: string
  title: string
  linkedin: string
  techStack: string[]
  revenue: string
  employeeCount: string
  industry: string
  location: string
  description: string
  score: number
}

export class ScraperService {
  /**
   * Scrape a website for contact information and business data.
   * Apollo-like: extracts emails, phones, social links, and company info.
   */
  static async scrapeWebsite(url: string): Promise<{
    success: boolean
    contacts: ScrapedContact[]
    companyInfo?: {
      name: string
      description: string
      industry: string
      revenue: string
      employeeCount: string
      location: string
      techStack: string[]
    }
    error?: string
  }> {
    try {
      const domain = url.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]
      const html = await safeFetchHtml(url)

      if (!html) {
        return { success: false, contacts: [], error: 'Failed to fetch page' }
      }

      const contacts = this.extractContacts(html, domain)
      const companyInfo = this.extractCompanyInfo(html, domain)

      return {
        success: true,
        contacts,
        companyInfo
      }
    } catch (err: any) {
      return { success: false, contacts: [], error: err.message }
    }
  }

  /**
   * Extract contact information from HTML
   */
  private static extractContacts(html: string, domain: string): ScrapedContact[] {
    const contacts: ScrapedContact[] = []

    // Extract mailto links
    const mailtoRegex = /mailto:([^?]+)/gi
    const mailtoMatches = html.match(mailtoRegex) || []
    const emails = [...new Set(mailtoMatches.map((m) => m.replace('mailto:', '').split('?')[0]))]

    // Extract phone numbers
    const phoneRegex = /\+?\d{1,4}[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}/g
    const phones = [...new Set(html.match(phoneRegex) || [])]

    // Extract LinkedIn profiles
    const linkedinRegex = /linkedin\.com\/in\/([a-zA-Z0-9_-]+)/gi
    const linkedinMatches = html.match(linkedinRegex) || []

    // Extract names from common patterns
    const namePatterns = [
      /<h1[^>]*>([^<]+)<\/h1>/i,
      /<title[^>]*>([^<]+)<\/title>/i,
      /property=["']og:title["'][^>]*content=["']([^"']+)["']/i,
      /<meta[^>]*name=["']author["'][^>]*content=["']([^"']+)["']/i
    ]

    const names: string[] = []
    for (const pattern of namePatterns) {
      const match = html.match(pattern)
      if (match) {
        const name = match[1].trim()
        if (name && name.length > 2 && name.length < 100) {
          names.push(name)
        }
      }
    }

    // Create contact entries
    const maxContacts = Math.max(emails.length, 1)
    for (let i = 0; i < maxContacts; i++) {
      contacts.push({
        name: names[i] || '',
        email: emails[i] || '',
        phone: phones[i] || '',
        company: domain,
        title: '',
        linkedin: linkedinMatches[i] ? `https://${linkedinMatches[i]}` : '',
        source: `https://${domain}`
      })
    }

    return contacts
  }

  /**
   * Extract company information from HTML
   */
  private static extractCompanyInfo(
    html: string,
    domain: string
  ): {
    name: string
    description: string
    industry: string
    revenue: string
    employeeCount: string
    location: string
    techStack: string[]
  } {
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
    const name = titleMatch ? titleMatch[1].replace(/\s*\|\s*.+$/, '').trim() : domain

    const metaDescMatch = html.match(
      /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
    )
    const description = metaDescMatch ? metaDescMatch[1] : ''

    const metaKeywordsMatch = html.match(
      /<meta[^>]*name=["']keywords["'][^>]*content=["']([^"']+)["']/i
    )
    const keywords = metaKeywordsMatch ? metaKeywordsMatch[1].split(',').map((k) => k.trim()) : []

    // Detect industry from keywords
    const industryKeywords = {
      SaaS: ['saas', 'software as a service', 'cloud software'],
      Technology: ['technology', 'tech', 'software', 'developer', 'engineering'],
      Healthcare: ['health', 'medical', 'healthcare', 'pharmaceutical'],
      Finance: ['finance', 'financial', 'banking', 'investment', 'insurance'],
      'E-commerce': ['e-commerce', 'online store', 'shopping', 'retail'],
      Consulting: ['consulting', 'advisory', 'professional services'],
      Education: ['education', 'learning', 'training', 'academic'],
      'Real Estate': ['real estate', 'property', 'housing', 'mortgage']
    }

    let industry = 'General'
    const htmlLower = html.toLowerCase()
    for (const [ind, keywords] of Object.entries(industryKeywords)) {
      if (keywords.some((kw) => htmlLower.includes(kw))) {
        industry = ind
        break
      }
    }

    // Detect tech stack from script tags and frameworks
    const techStack: string[] = []
    const techPatterns = [
      { pattern: /react/i, tech: 'React' },
      { pattern: /vue\.js/i, tech: 'Vue.js' },
      { pattern: /angular/i, tech: 'Angular' },
      { pattern: /next\.js/i, tech: 'Next.js' },
      { pattern: /node\.js/i, tech: 'Node.js' },
      { pattern: /python/i, tech: 'Python' },
      { pattern: /ruby/i, tech: 'Ruby' },
      { pattern: /java/i, tech: 'Java' },
      { pattern: /django/i, tech: 'Django' },
      { pattern: /laravel/i, tech: 'Laravel' },
      { pattern: /wordpress/i, tech: 'WordPress' },
      { pattern: /shopify/i, tech: 'Shopify' },
      { pattern: /magento/i, tech: 'Magento' },
      { pattern: /aws/i, tech: 'AWS' },
      { pattern: /google cloud/i, tech: 'Google Cloud' },
      { pattern: /azure/i, tech: 'Azure' },
      { pattern: /docker/i, tech: 'Docker' },
      { pattern: /kubernetes/i, tech: 'Kubernetes' }
    ]

    for (const { pattern, tech } of techPatterns) {
      if (pattern.test(html)) {
        techStack.push(tech)
      }
    }

    return {
      name,
      description,
      industry,
      revenue: '',
      employeeCount: '',
      location: '',
      techStack
    }
  }

  /**
   * Enrich a lead by scraping their website
   */
  static async enrichLead(leadId: string): Promise<EnrichmentResult | null> {
    const lead = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1)
    if (!lead.length) return null

    const website = lead[0].website
    if (!website) return null

    const result = await this.scrapeWebsite(website)
    if (!result.success) return null

    const contact = result.contacts[0]
    const companyInfo = result.companyInfo

    // Update lead with enriched data
    const updateData: any = {
      enrichmentScore: contact.email ? 70 : 40,
      updatedAt: Date.now()
    }

    if (contact.email) updateData.email = contact.email
    if (contact.phone) updateData.phone = contact.phone
    if (companyInfo) {
      updateData.category = companyInfo.industry
      if (companyInfo.techStack.length > 0) {
        updateData.customFields = JSON.stringify({
          techStack: companyInfo.techStack,
          websiteAnalysis: companyInfo
        })
      }
    }

    await db.update(leads).set(updateData).where(eq(leads.id, leadId))

    return {
      leadId,
      email: contact.email || '',
      phone: contact.phone || '',
      company: companyInfo?.name || '',
      title: contact.title || '',
      linkedin: contact.linkedin || '',
      techStack: companyInfo?.techStack || [],
      revenue: companyInfo?.revenue || '',
      employeeCount: companyInfo?.employeeCount || '',
      industry: companyInfo?.industry || '',
      location: companyInfo?.location || '',
      description: companyInfo?.description || '',
      score: contact.email ? 70 : 40
    }
  }
}
