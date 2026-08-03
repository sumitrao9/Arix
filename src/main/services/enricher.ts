import { runDeepScan, fetchUrl } from './deep-scan'
import { analyzeWebsite } from './website-analyzer'
import { analyzeTechnology } from './technology-analyzer'
import { normalizeBusiness, Business } from './normalize-business'
import { analyzeBusiness, businessMaturity } from './business-analyzer'
import { findOpportunities } from './opportunity-analyzer'
import { buildProposal } from './recommendation-engine'
import { scoreLead } from './scoring-engine'
import { decideAction, SCORING_VERSION_V3 as SCORING_VERSION } from './decision-engine'
import { generateAutoNote } from './auto-notes'
import { ScreenshotService } from './screenshot'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import * as dns from 'dns'
import { RateLimiter } from './rate-limiter'

export interface EnrichmentResult {
  ok: boolean
  error?: string
  business?: Business
  websiteAnalysis?: any
  techStack?: any
  businessProfile?: any
  opportunities?: any[]
  proposal?: any
  scoreResult?: any
  action?: string
  note?: string
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some(isNaN)) return true
  const [first, second] = parts
  if (first === 127) return true
  if (first === 169 && second === 254) return true
  if (first === 10) return true
  if (first === 172 && second >= 16 && second <= 31) return true
  if (first === 192 && second === 168) return true
  if (first >= 224 && first <= 239) return true
  if (ip === '0.0.0.0') return true
  return false
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().trim()
  if (normalized === '::1' || normalized === '::' || normalized === '0:0:0:0:0:0:0:1') return true
  if (normalized.startsWith('fe80:')) return true
  if (normalized.startsWith('fc00:') || normalized.startsWith('fd00:')) return true
  return false
}

export function isPrivateIP(ip: string): boolean {
  return ip.includes(':') ? isPrivateIPv6(ip) : isPrivateIPv4(ip)
}

export async function resolveIP(hostname: string): Promise<string> {
  return new Promise((resolve, reject) => {
    dns.lookup(hostname, (err, address) => {
      if (err) reject(err)
      else resolve(address)
    })
  })
}

// ─── Per-domain rate limiter (uses the shared RateLimiter utility) ───────────
const domainRateLimiters = new Map<string, RateLimiter>()

function getDomainRateLimiter(hostname: string): RateLimiter {
  const key = hostname.toLowerCase()
  let limiter = domainRateLimiters.get(key)
  if (!limiter) {
    limiter = new RateLimiter({ tokensPerInterval: 8, intervalMs: 1000 })
    domainRateLimiters.set(key, limiter)
  }
  return limiter
}

export async function safeFetchHtml(targetUrl: string, maxRedirects = 3): Promise<string | null> {
  let currentUrl = targetUrl
  let redirectCount = 0

  while (redirectCount <= maxRedirects) {
    try {
      const parsedUrl = new URL(currentUrl)
      const ip = await resolveIP(parsedUrl.hostname)
      if (isPrivateIP(ip)) {
        throw new Error(`SSRF Blocked: Unsafe IP address resolved: ${ip}`)
      }

      await getDomainRateLimiter(parsedUrl.hostname).acquire(1)

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)

      const response = await fetch(currentUrl, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ArixEnricher/1.0'
        }
      })

      clearTimeout(timeout)

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        redirectCount++
        const location = response.headers.get('location')
        if (!location) throw new Error('Redirect missing location header')
        currentUrl = new URL(location, currentUrl).toString()
        continue
      }

      if (!response.ok) return null
      const buffer = await response.arrayBuffer()
      if (buffer.byteLength > 1024 * 1024) throw new Error('Payload size exceeded 1MB limit')
      return new TextDecoder('utf-8').decode(buffer)
    } catch (err) {
      console.error(`Fetch failed for ${currentUrl}:`, err)
      return null
    }
  }
  return null
}

/**
 * Enhanced enrichment pipeline — replaces the basic enricher with the full
 * AgencyOS enrichment chain: deep scan → website analysis → tech analysis →
 * business normalization → business analysis → opportunity discovery →
 * proposal building → scoring → action decision → auto-note generation.
 *
 * Each stage is a pure function returning typed objects consumed by the
 * next stage. No AI/LLM is used — all analysis is deterministic rule-based.
 */
export async function enrichLeadData(leadId: string): Promise<EnrichmentResult> {
  try {
    const leadArr = await db.select().from(leads).where(eq(leads.id, leadId))
    const lead = leadArr[0]
    if (!lead) throw new Error(`Lead ${leadId} not found`)

    const website = lead.website || ''
    if (!website) {
      const noWebsiteTimestamp = Date.now()
      const business = normalizeBusiness({ ...lead, website: '' })
      const businessProfile = {
        analyzedAt: new Date().toISOString(),
        answers: [],
        maturity: { stars: 1, confidencePercent: 0 }
      }
      const opportunities = findOpportunities(
        { ...lead, website: '' },
        null,
        { ok: false, error: 'No website', analyzedAt: '', checks: [], summary: {} } as any,
        businessProfile
      )
      const proposal = buildProposal(opportunities)
      const scoreResult = scoreLead({
        lead: { ...lead, website: '' },
        business,
        analysis: null,
        techStack: null,
        businessProfile,
        opportunities
      })
      const action = decideAction(scoreResult.total)
      const note = generateAutoNote({ ...lead, website: '' }, scoreResult, opportunities)

      const customFields = {
        deepScan: null,
        websiteAnalysis: { ok: false, error: 'No website' },
        techStack: { detectedAt: new Date().toISOString(), categories: {}, flat: [] },
        businessProfile,
        opportunities,
        proposal,
        scoreResult,
        action,
        lastEnrichedAt: new Date().toISOString()
      }

      let currentHistoryNoWebsite: any[] = []
      try {
        if (lead.history) currentHistoryNoWebsite = JSON.parse(lead.history)
      } catch (e) {
        console.error('[Enricher] Failed to parse lead history:', e)
      }
      const hasHistoryMessageNoWebsite = currentHistoryNoWebsite.some(
        (h) => h.event === 'Lead enriched and scored'
      )
      if (!hasHistoryMessageNoWebsite) {
        currentHistoryNoWebsite.push({ at: noWebsiteTimestamp, event: 'Lead enriched and scored' })
      }

      await db
        .update(leads)
        .set({
          companySize: 'unknown',
          decisionMaker: JSON.stringify(null),
          customFields: JSON.stringify(customFields),
          tags: JSON.stringify([]),
          enrichmentScore: scoreResult.total,
          enrichedAt: noWebsiteTimestamp,
          scoringVersion: SCORING_VERSION,
          notes: note,
          history: JSON.stringify(currentHistoryNoWebsite),
          updatedAt: noWebsiteTimestamp
        })
        .where(eq(leads.id, leadId))

      return {
        ok: true,
        business,
        websiteAnalysis: null,
        techStack: customFields.techStack,
        businessProfile,
        opportunities,
        proposal,
        scoreResult,
        action,
        note
      }
    }

    const scanResult = await runDeepScan(website)

    const scanForAnalysis = {
      html: scanResult.html,
      headers: scanResult.headers,
      robotsTxt: scanResult.robotsTxt,
      sitemapUrls: scanResult.sitemapUrls,
      alpnProtocol: undefined
    }

    const websiteAnalysis = await analyzeWebsite(website, scanForAnalysis)

    const techStack = analyzeTechnology({
      html: scanResult.html,
      headers: scanResult.headers
    })

    const business = normalizeBusiness({
      ...lead,
      customFields: { deepScan: scanResult },
      website
    })

    const businessAnalysis = analyzeBusiness({ ...lead, website }, business, scanResult)
    const businessProfile = {
      analyzedAt: new Date().toISOString(),
      answers: businessAnalysis._list,
      maturity: businessMaturity(businessAnalysis)
    }

    const opportunities = findOpportunities(
      { ...lead, website },
      techStack,
      websiteAnalysis,
      businessProfile
    )

    const proposal = buildProposal(opportunities)

    const scoreResult = scoreLead({
      lead: { ...lead, website },
      business,
      analysis: websiteAnalysis,
      techStack,
      businessProfile,
      opportunities
    })

    const action = decideAction(scoreResult.total)
    const note = generateAutoNote({ ...lead, website }, scoreResult, opportunities)

    const customFields = {
      deepScan: {
        ok: scanResult.ok,
        scannedAt: scanResult.scannedAt,
        dns: scanResult.dns,
        socialLinks: scanResult.socialLinks,
        emails: scanResult.emails,
        technologies: scanResult.technologies,
        keywords: scanResult.keywords,
        language: scanResult.language,
        title: scanResult.title,
        description: scanResult.description,
        openingHours: scanResult.openingHours,
        categories: scanResult.categories,
        images: scanResult.images,
        faviconUrl: scanResult.faviconUrl,
        phone: scanResult.phone
      },
      websiteAnalysis: {
        ok: websiteAnalysis.ok,
        analyzedAt: websiteAnalysis.analyzedAt,
        checks: websiteAnalysis.checks,
        summary: websiteAnalysis.summary
      },
      techStack: {
        detectedAt: techStack.detectedAt,
        categories: techStack.categories,
        flat: techStack.flat
      },
      businessProfile,
      opportunities,
      proposal,
      scoreResult,
      action,
      lastEnrichedAt: new Date().toISOString()
    }

    let currentHistory: any[] = []
    try {
      if (lead.history) currentHistory = JSON.parse(lead.history)
    } catch (e) {
      console.error('[Enricher] Failed to parse lead history:', e)
    }
    const hasHistoryMessage = currentHistory.some((h) => h.event === 'Lead enriched and scored')
    if (!hasHistoryMessage) {
      currentHistory.push({ at: Date.now(), event: 'Lead enriched and scored' })
    }

    const now = Date.now()
    await db
      .update(leads)
      .set({
        companySize: business.employees ? 'small' : 'unknown',
        decisionMaker: JSON.stringify(null),
        customFields: JSON.stringify(customFields),
        enrichmentScore: scoreResult.total,
        enrichedAt: now,
        scoringVersion: SCORING_VERSION,
        notes: note,
        history: JSON.stringify(currentHistory),
        updatedAt: now
      })
      .where(eq(leads.id, leadId))

    return {
      ok: true,
      business,
      websiteAnalysis,
      techStack,
      businessProfile,
      opportunities,
      proposal,
      scoreResult,
      action,
      note
    }
  } catch (err: any) {
    console.error(`[Enricher] Failed to enrich lead ${leadId}:`, err)
    return { ok: false, error: String(err.message || err) }
  }
}

/**
 * Captures a screenshot for a lead (used for the enrichment pipeline).
 * Wraps ScreenshotService for the enricher pipeline.
 */
export async function captureLeadScreenshot(
  website: string,
  leadId: string
): Promise<{ success: boolean; filePath?: string; error?: string }> {
  return await ScreenshotService.captureLeadScreenshot(website, leadId)
}
