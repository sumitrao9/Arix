import fs from 'fs'
import path from 'path'
import http from 'http'
import https from 'https'
import dns from 'dns'
import * as cheerio from 'cheerio'
import { app } from 'electron'

const SOCIAL_HOSTS = /(facebook|instagram|twitter|x\.com|linkedin|youtube|tiktok|pinterest)\.com/i
const FETCH_TIMEOUT_MS = 10000
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g

const TECH_SIGNATURES: [string, RegExp][] = [
  ['WordPress', /wp-content|wp-includes|\/wp-json\//i],
  ['Shopify', /cdn\.shopify\.com|Shopify\.theme/i],
  ['Wix', /static\.wixstatic\.com|wix\.com/i],
  ['Squarespace', /squarespace\.com|static1\.squarespace/i],
  ['Webflow', /webflow\.com|data-wf-page/i],
  ['Joomla', /\/media\/jui\/|Joomla!/i],
  ['Drupal', /Drupal\.settings|sites\/default\/files/i],
  ['React', /data-reactroot|__NEXT_DATA__|react-dom/i],
  ['Cloudflare', /cloudflare/i]
]

function fetchOnce(url: string, timeoutMs: number): Promise<any> {
  return new Promise((resolve) => {
    let target: URL
    try {
      target = new URL(url)
    } catch (e) {
      return resolve({ ok: false, error: 'Invalid URL' })
    }
    const lib = target.protocol === 'http:' ? http : https
    const req = lib.get(
      target,
      { timeout: timeoutMs, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Arix/1.0)' } },
      (res) => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk) => {
          size += chunk.length
          if (size > 2_000_000) {
            req.destroy()
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () =>
          resolve({
            ok: true,
            status: res.statusCode || 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
            alpnProtocol: (res.socket as any)?.alpnProtocol,
            redirected: (res.statusCode || 0) >= 300 && (res.statusCode || 0) < 400,
            location: res.headers.location
          })
        )
        res.on('error', resolve)
      }
    )
    req.on('timeout', () => {
      req.destroy()
      resolve({ ok: false, error: 'Request timed out' })
    })
    req.on('error', (e) => resolve({ ok: false, error: String(e.message || e) }))
  })
}

export async function fetchUrl(
  url: string,
  timeoutMs = FETCH_TIMEOUT_MS,
  { followRedirects = true, maxRedirects = 3 } = {}
): Promise<any> {
  let current = url
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetchOnce(current, timeoutMs)
    if (!followRedirects || !res.ok || !res.redirected || !res.location) return res
    try {
      current = new URL(res.location, current).href
    } catch (e) {
      return res
    }
  }
  return fetchOnce(current, timeoutMs)
}

export function fetchBinary(url: string, timeoutMs: number = FETCH_TIMEOUT_MS): Promise<any> {
  return new Promise((resolve) => {
    let target: URL
    try {
      target = new URL(url)
    } catch (e) {
      return resolve({ ok: false, error: 'Invalid URL' })
    }
    const lib = target.protocol === 'http:' ? http : https
    const req = lib.get(
      target,
      { timeout: timeoutMs, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Arix/1.0)' } },
      (res) => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk) => {
          size += chunk.length
          if (size > 2_000_000) {
            req.destroy()
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () =>
          resolve({
            ok: true,
            status: res.statusCode,
            headers: res.headers,
            buffer: Buffer.concat(chunks)
          })
        )
        res.on('error', resolve)
      }
    )
    req.on('timeout', () => {
      req.destroy()
      resolve({ ok: false, error: 'Request timed out' })
    })
    req.on('error', (e) => resolve({ ok: false, error: String(e.message || e) }))
  })
}

function extractJsonLd(html: string): any[] {
  const out: any[] = []
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    try {
      out.push(JSON.parse(m[1]))
    } catch {
      // skip malformed block
    }
  }
  return out
}

function extractSocialLinks($: cheerio.CheerioAPI): string[] {
  const links = new Set<string>()
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href')
    if (href && SOCIAL_HOSTS.test(href)) links.add(href)
  })
  return [...links]
}

function extractMeta($: cheerio.CheerioAPI, name: string): string {
  return $(`meta[name="${name}"], meta[property="${name}"]`).first().attr('content') || ''
}

function extractImages($: cheerio.CheerioAPI, baseUrl: string): string[] {
  const out = new Set<string>()
  $('img[src]').each((_, el) => {
    if (out.size >= 20) return
    try {
      out.add(new URL($(el).attr('src')!, baseUrl).href)
    } catch {
      // skip unresolvable src
    }
  })
  return [...out]
}

const PHONE_RE = /(\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g

function extractPhone(html: string): string {
  const text = html.replace(/<[^>]+>/g, ' ')
  const matches = text.match(PHONE_RE) || []
  const candidate = matches.find(
    (m) => m.replace(/\D/g, '').length >= 8 && m.replace(/\D/g, '').length <= 14
  )
  return candidate ? candidate.trim() : ''
}

function extractTitle($: cheerio.CheerioAPI): string {
  return ($('title').first().text() || '').trim()
}

function extractLanguage($: cheerio.CheerioAPI): string {
  return ($('html').attr('lang') || '').split('-')[0].toLowerCase() || ''
}

function extractFaviconUrl($: cheerio.CheerioAPI, baseUrl: string): string {
  const href = $('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
    .first()
    .attr('href')
  if (!href) return `${baseUrl}/favicon.ico`
  try {
    return new URL(href, baseUrl).href
  } catch {
    return ''
  }
}

function extractEmails(html: string): string[] {
  const found = new Set<string>()
  let m: RegExpExecArray | null
  EMAIL_RE.lastIndex = 0
  while ((m = EMAIL_RE.exec(html))) {
    const email = m[0]
    if (/\.(png|jpe?g|gif|svg|webp|css|js)$/i.test(email)) continue
    if (/sentry|wixpress|godaddy|cloudflare|example\.com/i.test(email)) continue
    found.add(email.toLowerCase())
  }
  return [...found]
}

function extractTechnologies(html: string, headers: Record<string, any>): string[] {
  const found = new Set<string>()
  for (const [name, pattern] of TECH_SIGNATURES) {
    if (pattern.test(html)) found.add(name)
  }
  const server = (headers && (headers.server || headers['x-powered-by'])) || ''
  if (/nginx/i.test(server)) found.add('Nginx')
  if (/apache/i.test(server)) found.add('Apache')
  if (/php/i.test(server)) found.add('PHP')
  return [...found]
}

function extractKeywords($: cheerio.CheerioAPI): string[] {
  const raw = extractMeta($, 'keywords')
  return raw
    ? raw
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
    : []
}

function extractOpeningHours(jsonLdItems: any[]): any {
  for (const item of jsonLdItems) {
    const items = Array.isArray(item) ? item : item['@graph'] || [item]
    for (const i of items) {
      if (i.openingHoursSpecification) return i.openingHoursSpecification
      if (i.openingHours) return i.openingHours
    }
  }
  return null
}

function extractDescription($: cheerio.CheerioAPI, jsonLdItems: any[]): string {
  for (const item of jsonLdItems) {
    const items = Array.isArray(item) ? item : item['@graph'] || [item]
    for (const i of items) if (i.description) return i.description
  }
  return extractMeta($, 'description') || extractMeta($, 'og:description') || ''
}

function extractCategories(jsonLdItems: any[]): string[] {
  const cats = new Set<string>()
  for (const item of jsonLdItems) {
    const items = Array.isArray(item) ? item : item['@graph'] || [item]
    for (const i of items) {
      const type = i['@type']
      ;(Array.isArray(type) ? type : [type]).filter(Boolean).forEach((t) => cats.add(t))
    }
  }
  return [...cats]
}

async function fetchDns(hostname: string): Promise<{ a: string[]; mx: string[] }> {
  const result: { a: string[]; mx: string[] } = { a: [], mx: [] }
  try {
    result.a = await dns.promises.resolve4(hostname)
  } catch {
    // no A record or lookup failed
  }
  try {
    result.mx = (await dns.promises.resolveMx(hostname)).map((r: any) => r.exchange)
  } catch {
    // no MX record or lookup failed
  }
  return result
}

async function findSitemapUrls(base: string, robotsTxt: string): Promise<string[]> {
  const fromRobots = (robotsTxt || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^sitemap:/i.test(l))
    .map((l) => l.replace(/^sitemap:/i, '').trim())
  if (fromRobots.length) return fromRobots
  const guess = await fetchUrl(`${base}/sitemap.xml`)
  return guess.ok && guess.status === 200 ? [`${base}/sitemap.xml`] : []
}

export interface DeepScanResult {
  ok: boolean
  error?: string
  scannedAt: string
  html?: string
  headers?: Record<string, any>
  robotsTxt?: string
  sitemapUrls?: string[]
  dns?: { a: string[]; mx: string[] }
  socialLinks?: string[]
  description?: string
  openingHours?: any
  categories?: string[]
  images?: string[]
  emails?: string[]
  technologies?: string[]
  keywords?: string[]
  language?: string
  faviconUrl?: string
  title?: string
  phone?: string
  alpnProtocol?: string | unknown
}

/**
 * Raw-data collection pass for a lead's website: HTML, robots.txt,
 * sitemap, HTTP headers, DNS (A/MX), plus values parsed from that HTML.
 * Pure Node (http/https/dns) — no browser needed.
 */
export async function runDeepScan(website: string): Promise<DeepScanResult> {
  if (!website)
    return { ok: false, error: 'No website on file', scannedAt: new Date().toISOString() }

  let base: string
  let hostname: string
  try {
    const url = new URL(website.startsWith('http') ? website : `https://${website}`)
    base = url.origin
    hostname = url.hostname
  } catch (e) {
    return { ok: false, error: 'Invalid website URL', scannedAt: new Date().toISOString() }
  }

  const [homepage, robots, dnsRecords] = await Promise.all([
    fetchUrl(base),
    fetchUrl(`${base}/robots.txt`),
    fetchDns(hostname)
  ])

  if (!homepage.ok) {
    return {
      ok: false,
      error: homepage.error || 'Website unreachable',
      scannedAt: new Date().toISOString(),
      dns: dnsRecords
    }
  }

  const html = homepage.body
  const $ = cheerio.load(html)
  const jsonLd = extractJsonLd(html)
  const sitemapUrls = await findSitemapUrls(base, robots.ok ? robots.body : '')

  return {
    ok: true,
    scannedAt: new Date().toISOString(),
    html,
    headers: homepage.headers,
    robotsTxt: robots.ok ? robots.body : '',
    sitemapUrls,
    dns: dnsRecords,
    socialLinks: extractSocialLinks($),
    description: extractDescription($, jsonLd),
    openingHours: extractOpeningHours(jsonLd),
    categories: extractCategories(jsonLd),
    images: extractImages($, base),
    emails: extractEmails(html),
    technologies: extractTechnologies(html, homepage.headers),
    keywords: extractKeywords($),
    language: extractLanguage($),
    faviconUrl: extractFaviconUrl($, base),
    title: extractTitle($),
    phone: extractPhone(html),
    alpnProtocol: (homepage as any).alpnProtocol
  }
}

export function getDeepScanDir(): string {
  try {
    return path.join(app.getPath('userData'), 'deepscan')
  } catch {
    return path.join(process.cwd(), 'deepscan')
  }
}

export function saveDeepScanHtml(leadId: string, html: string): string | null {
  try {
    const scanDir = getDeepScanDir()
    fs.mkdirSync(scanDir, { recursive: true })
    const htmlPath = path.join(scanDir, `${leadId}.html`)
    fs.writeFileSync(htmlPath, html, 'utf-8')
    return htmlPath
  } catch {
    return null
  }
}
