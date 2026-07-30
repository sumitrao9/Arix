// Lead enrichment using existing signals (Google Maps data + website signals)
// No external APIs. Easy to plug in Hunter.io later if needed.

const https = require('https')
const cheerio = require('cheerio')

async function fetchWebsite(url, timeout = 5000) {
  if (!url) return null
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), timeout)
      https
        .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
          clearTimeout(timer)
          let data = ''
          res.on('data', (chunk) => {
            data += chunk
            if (data.length > 500000) res.destroy()
          })
          res.on('end', () => resolve(data))
          res.on('error', reject)
        })
        .on('error', reject)
    })
  } catch {
    return null
  }
}

// Extract names from meta tags, About/Contact pages, founder mentions
function extractContactNames(html) {
  if (!html) return []
  const $ = cheerio.load(html)
  const names = new Set()

  // Meta tags: author, article:author
  const author = $('meta[name="author"], meta[property="article:author"]').attr('content')
  if (author) names.add(author)

  // Founder/CEO/Owner mentions in text
  const text = $('body').text()
  const patterns = [
    /(?:Founder|CEO|Owner|President|Founder & CEO)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi,
    /(?:Founded by|Created by)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi
  ]
  patterns.forEach((pattern) => {
    let match
    while ((match = pattern.exec(text)) !== null) {
      names.add(match[1])
    }
  })

  return Array.from(names).slice(0, 3)
}

// Extract emails from visible text
function extractEmails(html) {
  if (!html) return []
  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  const matches = html.match(emailPattern) || []
  return [...new Set(matches)].filter((e) => !e.includes('example.')).slice(0, 3)
}

// Estimate company size from website signals
function estimateCompanySize(html, rating, reviewCount) {
  if (!html) return 'unknown'

  const text = html.toLowerCase()
  const score = 0

  // Team size indicators
  if (/\b(1000\+|large|enterprise|multinational|500\+)\b/.test(text)) return 'enterprise'
  if (/\b(100-500|mid-size|mid-market|scales)\b/.test(text)) return 'mid-market'
  if (/\b(10-100|small team|team of|startup)\b/.test(text)) return 'small'
  if (/\b(1-10|solo|founder|freelance|individual)\b/.test(text)) return 'solo'

  // Review count heuristic: more reviews = likely bigger
  if (reviewCount >= 500) return 'enterprise'
  if (reviewCount >= 100) return 'mid-market'
  if (reviewCount >= 20) return 'small'
  if (reviewCount >= 5) return 'solo'

  return 'unknown'
}

// Calculate lead enrichment score (0-100)
function calculateEnrichmentScore(lead) {
  let score = 0

  // Website presence: +20 points
  if (lead.website) score += 20

  // Google rating: +20 points
  if (lead.rating) {
    if (lead.rating >= 4.5) score += 20
    else if (lead.rating >= 4.0) score += 15
    else if (lead.rating >= 3.5) score += 10
    else score += 5
  }

  // Review count: +20 points
  if (lead.reviewCount) {
    if (lead.reviewCount >= 500) score += 20
    else if (lead.reviewCount >= 100) score += 15
    else if (lead.reviewCount >= 20) score += 10
    else if (lead.reviewCount >= 5) score += 5
  }

  // Company size: +20 points
  const sizeScores = { enterprise: 20, 'mid-market': 15, small: 10, solo: 5, unknown: 0 }
  score += sizeScores[lead.companySize] || 0

  // Decision maker found: +20 points
  if (lead.decisionMaker?.name) score += 20

  return Math.min(score, 100)
}

// Main enricher
async function enrichLead(lead) {
  if (!lead.website) {
    return { ...lead, enrichmentScore: calculateEnrichmentScore(lead) }
  }

  const html = await fetchWebsite(lead.website)
  if (!html) {
    return { ...lead, enrichmentScore: calculateEnrichmentScore(lead) }
  }

  const contactNames = extractContactNames(html)
  const emails = extractEmails(html)
  const companySize = estimateCompanySize(html, lead.rating, lead.reviewCount)

  const enriched = {
    ...lead,
    companySize,
    decisionMaker:
      contactNames.length > 0
        ? {
            name: contactNames[0],
            email: emails[0] || null
          }
        : null
  }

  enriched.enrichmentScore = calculateEnrichmentScore(enriched)
  return enriched
}

module.exports = { enrichLead, calculateEnrichmentScore }
