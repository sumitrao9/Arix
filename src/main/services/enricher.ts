import * as cheerio from 'cheerio'
import dns from 'dns'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { evaluateTags, calculateOpportunityScore, SCORING_VERSION } from './scoring'

// SSRF Safe IP Validation Helpers
function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some(isNaN)) return true // Block invalid formats
  const [first, second] = parts

  if (first === 127) return true // Loopback
  if (first === 169 && second === 254) return true // Link-local
  if (first === 10) return true // RFC 1918 Class A
  if (first === 172 && second >= 16 && second <= 31) return true // RFC 1918 Class B
  if (first === 192 && second === 168) return true // RFC 1918 Class C
  if (first >= 224 && first <= 239) return true // Multicast
  if (ip === '0.0.0.0') return true

  return false
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().trim()
  if (normalized === '::1' || normalized === '::' || normalized === '0:0:0:0:0:0:0:1') return true
  if (normalized.startsWith('fe80:')) return true // Link-local
  if (normalized.startsWith('fc00:') || normalized.startsWith('fd00:')) return true // Unique Local
  return false
}

async function resolveIP(hostname: string): Promise<string> {
  return new Promise((resolve, reject) => {
    dns.lookup(hostname, (err, address) => {
      if (err) reject(err)
      else resolve(address)
    })
  })
}

/**
 * SSRF-safe URL content fetcher
 */
export async function safeFetchHtml(targetUrl: string, maxRedirects = 3): Promise<string | null> {
  let currentUrl = targetUrl
  let redirectCount = 0

  while (redirectCount <= maxRedirects) {
    try {
      const parsedUrl = new URL(currentUrl)

      // SSRF validation
      const ip = await resolveIP(parsedUrl.hostname)
      const isUnsafe = ip.includes(':') ? isPrivateIPv6(ip) : isPrivateIPv4(ip)
      if (isUnsafe) {
        throw new Error(`SSRF Blocked: Unsafe IP address resolved: ${ip}`)
      }

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000) // 5s timeout

      const response = await fetch(currentUrl, {
        redirect: 'manual', // handle manually to enforce redirect limits & check hosts
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ArixEnricher/1.0'
        }
      })

      clearTimeout(timeout)

      // Handle Redirects manually
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        redirectCount++
        const location = response.headers.get('location')
        if (!location) throw new Error('Redirect missing location header')
        currentUrl = new URL(location, currentUrl).toString()
        continue
      }

      if (!response.ok) return null

      // Limit response size to 1MB
      const buffer = await response.arrayBuffer()
      if (buffer.byteLength > 1024 * 1024) {
        throw new Error('Payload size exceeded 1MB limit')
      }

      const decoder = new TextDecoder('utf-8')
      return decoder.decode(buffer)
    } catch (err) {
      console.error(`Fetch failed for ${currentUrl}:`, err)
      return null
    }
  }

  return null
}

// Extractor Helpers
export function extractContactNames(html: string): string[] {
  const $ = cheerio.load(html)
  const names = new Set<string>()

  const author = $('meta[name="author"], meta[property="article:author"]').attr('content')
  if (author && author.trim()) names.add(author.trim())

  const text = $('body').text()
  const patterns = [
    /(?:Founder|CEO|Owner|President|Founder & CEO)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
    /(?:Founded by|Created by)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi
  ]

  patterns.forEach((pattern) => {
    let match
    while ((match = pattern.exec(text)) !== null) {
      if (match[1]) names.add(match[1].trim())
    }
  })

  return Array.from(names).slice(0, 3)
}

export function extractEmails(html: string): string[] {
  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  const matches = html.match(emailPattern) || []
  return [...new Set(matches)].filter((e) => !e.includes('example.')).slice(0, 3)
}

export function estimateCompanySize(html: string, _rating?: number, reviewCount?: number): string {
  const text = html.toLowerCase()

  if (/\b(1000\+|large|enterprise|multinational|500\+)\b/.test(text)) return 'enterprise'
  if (/\b(100-500|mid-size|mid-market|scales)\b/.test(text)) return 'mid-market'
  if (/\b(10-100|small team|team of|startup)\b/.test(text)) return 'small'
  if (/\b(1-10|solo|founder|freelance|individual)\b/.test(text)) return 'solo'

  const reviews = reviewCount || 0
  if (reviews >= 500) return 'enterprise'
  if (reviews >= 100) return 'mid-market'
  if (reviews >= 20) return 'small'
  if (reviews >= 5) return 'solo'

  return 'unknown'
}

/**
 * Core Lead Enricher logic (idempotent, traceable)
 */
export async function enrichLeadData(leadId: string): Promise<void> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  if (!lead) throw new Error(`Lead ${leadId} not found`)

  let html: string | null = null
  if (lead.website) {
    html = await safeFetchHtml(lead.website)
  }

  let companySize = lead.companySize || 'unknown'
  let decisionMaker: any = lead.decisionMaker ? JSON.parse(lead.decisionMaker) : null
  let customFields: any = lead.customFields ? JSON.parse(lead.customFields) : {}

  if (html) {
    const contactNames = extractContactNames(html)
    const emails = extractEmails(html)
    companySize = estimateCompanySize(
      html,
      lead.rating ? Number(lead.rating) : undefined,
      lead.reviewCount || undefined
    )

    if (contactNames.length > 0) {
      decisionMaker = {
        name: contactNames[0],
        email: emails[0] || decisionMaker?.email || null,
        title: 'Founder/Owner'
      }
    }
  }

  // Populate or update mock quality details
  customFields.websiteQuality = {
    checked: true,
    hasSSL: lead.website ? lead.website.startsWith('https://') : false,
    isMobileFriendly: html ? html.includes('viewport') : false,
    speed: html ? (html.length > 100000 ? 'WARNING' : 'PASS') : 'FAIL'
  }

  // 1. Fetch API keys from electron-store to determine LLM access
  const Store = require('electron-store')
  const store = new Store()
  const openRouterKey =
    (store.get('arix-openrouter-api-key') as string) || process.env.OPENROUTER_API_KEY
  const openAiKey = (store.get('arix-openai-api-key') as string) || process.env.OPENAI_API_KEY

  if (html) {
    if (openRouterKey || openAiKey) {
      try {
        console.log(
          `[Enricher] Extracting dynamic pain points & tech observations via AI for: ${lead.businessName}`
        )
        const textSample = html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .slice(0, 3500)

        const prompt = `Analyze this raw website homepage text snippet for a business named "${lead.businessName}":
---
${textSample}
---
Provide a high-quality B2B sales observation.
Identify:
1. Tech Stack (e.g. WordPress, Shopify, Custom App, Wix).
2. Major pain points or digital improvement suggestions (e.g., outdated layouts, slow loading, missing contact forms, lack of mobile optimizations).
3. A single highly personalized outreach observation sentence (e.g., "I noticed your booking flow requires 4 separate pages" or "I saw you are running WordPress without a lead collection widget").

Return a JSON object containing exactly three keys: "techStack", "painPoints" (an array of strings), and "personalizedObservation" (a string). Return raw JSON string only without markdown formatting.`

        let url = 'https://api.openai.com/v1/chat/completions'
        let headers: Record<string, string> = {
          'Content-Type': 'application/json'
        }
        let requestBody: any = {
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5
        }

        if (openRouterKey) {
          url = 'https://openrouter.ai/api/v1/chat/completions'
          headers['Authorization'] = `Bearer ${openRouterKey}`
          headers['HTTP-Referer'] = 'https://arix.local'
          headers['X-Title'] = 'Arix Personal OS'
          requestBody.model = 'meta-llama/llama-3-8b-instruct:free'
        } else {
          headers['Authorization'] = `Bearer ${openAiKey}`
          requestBody.model = 'gpt-4o-mini'
          requestBody.response_format = { type: 'json_object' }
        }

        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(requestBody)
        })

        const data: any = await response.json()
        const contentText = data.choices?.[0]?.message?.content || '{}'
        const cleanJsonStr = contentText
          .replace(/^```json\s*/i, '')
          .replace(/```\s*$/, '')
          .trim()
        const content = JSON.parse(cleanJsonStr)

        if (content.techStack || content.painPoints || content.personalizedObservation) {
          customFields.aiEnrichment = {
            techStack: content.techStack || 'Unknown',
            painPoints: content.painPoints || [],
            personalizedObservation: content.personalizedObservation || ''
          }
        }
      } catch (e: any) {
        console.warn('[Enricher AI] AI website analysis failed:', e.message)
      }
    }

    // Heuristics fallback parser if AI is unavailable or failed to produce results
    if (!customFields.aiEnrichment) {
      console.log(
        `[Enricher] AI keys missing or failed. Generating local heuristics observations for: ${lead.businessName}`
      )

      let detectedStack = 'Custom Application'
      const htmlLower = html.toLowerCase()
      if (htmlLower.includes('wp-content') || htmlLower.includes('wordpress'))
        detectedStack = 'WordPress'
      else if (htmlLower.includes('shopify.com') || htmlLower.includes('cdn.shopify'))
        detectedStack = 'Shopify'
      else if (htmlLower.includes('wix.com')) detectedStack = 'Wix'
      else if (htmlLower.includes('squarespace')) detectedStack = 'Squarespace'

      const offlinePainPoints: string[] = []
      let sentence = ''

      if (!customFields.websiteQuality.hasSSL) {
        offlinePainPoints.push('Missing SSL security certificate')
        sentence = `I noticed your site does not route to HTTPS secure, which could trigger security warnings for potential customers.`
      } else if (!customFields.websiteQuality.isMobileFriendly) {
        offlinePainPoints.push('Viewport configuration missing (potential mobile layout issues)')
        sentence = `I saw your website does not contain mobile viewport tags, which means visitors on smartphones could experience slow or misaligned screens.`
      } else {
        offlinePainPoints.push('Lack of prominent call-to-actions (lead capture tools)')
        sentence = `I noticed your site is built using ${detectedStack}, and we specialize in configuring custom automated lead captures for businesses in the ${lead.category || 'services'} niche.`
      }

      customFields.aiEnrichment = {
        techStack: detectedStack,
        painPoints: offlinePainPoints,
        personalizedObservation: sentence
      }
    }
  }

  // Re-evaluate tags and calculate opportunity score
  const stringifiedCustomFields = JSON.stringify(customFields)
  const nextTags = evaluateTags({
    website: lead.website,
    phone: lead.phone,
    email: decisionMaker?.email || lead.email,
    reviewCount: lead.reviewCount,
    customFields: stringifiedCustomFields
  })

  const nextScore = calculateOpportunityScore({
    website: lead.website,
    rating: lead.rating,
    reviewCount: lead.reviewCount,
    companySize,
    email: decisionMaker?.email || lead.email,
    customFields: stringifiedCustomFields
  })

  // Idempotent database update: Append history without duplicating
  const now = Date.now()
  let currentHistory: any[] = []
  try {
    if (lead.history) currentHistory = JSON.parse(lead.history)
  } catch {}

  const hasHistoryMessage = currentHistory.some((h) => h.event === 'Lead enriched and scored')
  if (!hasHistoryMessage) {
    currentHistory.push({ at: now, event: 'Lead enriched and scored' })
  }

  await db
    .update(leads)
    .set({
      companySize,
      decisionMaker: JSON.stringify(decisionMaker),
      customFields: stringifiedCustomFields,
      tags: JSON.stringify(nextTags),
      enrichmentScore: nextScore,
      enrichedAt: now,
      scoringVersion: SCORING_VERSION,
      history: JSON.stringify(currentHistory),
      updatedAt: now
    })
    .where(eq(leads.id, leadId))
}
