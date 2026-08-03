import * as dns from 'dns'
import { promisify } from 'util'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const resolveTxt = promisify(dns.resolveTxt)
const resolveMx = promisify(dns.resolveMx)

const SPAM_TRIGGER_WORDS = new Set([
  'free',
  'winner',
  'congratulations',
  'click here',
  'buy now',
  'act now',
  'limited time',
  'urgent',
  'immediate',
  'exclusive',
  'secret',
  'revealed',
  'miracle',
  'guarantee',
  'no obligation',
  'risk free',
  'no credit card',
  'double your',
  'triple your',
  '100% free',
  'best price',
  'cash bonus',
  'extra income',
  'work from home',
  'make money',
  'earn $',
  'get paid',
  'financial freedom',
  'investment opportunity',
  'opportunity',
  'urgent response',
  'respond immediately',
  'do not delete',
  'remove from list',
  'unsubscribe',
  'click below',
  'sign up free',
  'subscribe',
  'opt in',
  'bulk email',
  'mass email',
  'email marketing',
  'spam',
  'viagra',
  'cialis',
  'pharmacy',
  'pills',
  'weight loss',
  'diet',
  'lottery',
  'winner',
  'prize',
  'jackpot',
  'casino',
  'gambling',
  'betting',
  'nigerian',
  'prince',
  'inheritance',
  'funds',
  'wire transfer',
  'western union'
])

const SPAM_PATTERNS = [
  /\b(?:free|winner|congratulations)\b.*\b(?:now|today|immediately)\b/i,
  /\b(?:click here|buy now|act now)\b/i,
  /\b(?:make money|earn \$|get paid|financial freedom)\b/i,
  /\b(?:100%|guarantee|risk free|no obligation)\b/i,
  /\b(?:urgent|immediate|exclusive|secret)\b.*\b(?:offer|deal|discount)\b/i,
  /!{3,}/,
  /\$\$\$/,
  /\b(?:viagra|cialis|pharmacy|pills)\b/i,
  /\b(?:lottery|winner|prize|jackpot)\b/i,
  /\b(?:casino|gambling|betting)\b/i
]

export interface InboxPlacementResult {
  id: string
  emailSubject: string
  emailBody: string
  sendingDomain: string
  sendingIp?: string
  timestamp: number
  overallScore: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  gmailScore: number
  outlookScore: number
  yahooScore: number
  spamTriggerCount: number
  spamTriggers: string[]
  domainHealth: {
    spf: boolean
    dkim: boolean
    dmarc: boolean
    mxRecords: boolean
    reputationScore: number
  }
  ipReputation?: {
    ip: string
    blacklisted: boolean
    blacklists: string[]
    score: number
  }
  recommendations: string[]
  estimatedInboxRate: number
}

export interface BlacklistCheck {
  name: string
  listed: boolean
  url?: string
}

export async function checkInboxPlacement(options: {
  subject: string
  body: string
  sendingDomain: string
  sendingIp?: string
}): Promise<InboxPlacementResult> {
  const now = Date.now()
  const id = `inbox-check-${now}-${Math.random().toString(36).substring(2, 7)}`

  const subject = options.subject || ''
  const body = options.body || ''
  const sendingDomain = options.sendingDomain || ''

  const spamTriggers = detectSpamTriggers(subject, body)
  const domainHealth = await checkDomainHealth(sendingDomain)
  const ipReputation = options.sendingIp ? await checkIPReputation(options.sendingIp) : undefined
  const gmailScore = calculateGmailScore(spamTriggers, domainHealth, ipReputation)
  const outlookScore = calculateOutlookScore(spamTriggers, domainHealth, ipReputation)
  const yahooScore = calculateYahooScore(spamTriggers, domainHealth, ipReputation)
  const overallScore = Math.round((gmailScore + outlookScore + yahooScore) / 3)

  let grade: 'A' | 'B' | 'C' | 'D' | 'F'
  if (overallScore >= 90) grade = 'A'
  else if (overallScore >= 75) grade = 'B'
  else if (overallScore >= 60) grade = 'C'
  else if (overallScore >= 40) grade = 'D'
  else grade = 'F'

  const estimatedInboxRate = Math.min(100, Math.max(0, overallScore - spamTriggers.length * 5))

  const recommendations = generateRecommendations(
    spamTriggers,
    domainHealth,
    ipReputation,
    overallScore
  )

  return {
    id,
    emailSubject: subject,
    emailBody: body,
    sendingDomain,
    sendingIp: options.sendingIp,
    timestamp: now,
    overallScore,
    grade,
    gmailScore,
    outlookScore,
    yahooScore,
    spamTriggerCount: spamTriggers.length,
    spamTriggers,
    domainHealth,
    ipReputation,
    recommendations,
    estimatedInboxRate
  }
}

export async function bulkCheckInboxPlacement(
  emails: Array<{ subject: string; body: string; sendingDomain: string; sendingIp?: string }>
): Promise<InboxPlacementResult[]> {
  const results: InboxPlacementResult[] = []
  for (const email of emails) {
    const result = await checkInboxPlacement(email)
    results.push(result)
  }
  return results.sort((a, b) => b.overallScore - a.overallScore)
}

export async function checkBlacklists(domain: string, ip?: string): Promise<BlacklistCheck[]> {
  const blacklists = [
    'zen.spamhaus.org',
    'bl.spamcop.net',
    'dnsbl.sorbs.net',
    'b.barracudacentral.org',
    'psbl.surriel.com',
    'dnsbl-1.uceprotect.net'
  ]

  const results: BlacklistCheck[] = []
  for (const bl of blacklists) {
    try {
      const queryDomain = ip ? `${ip}.${bl}` : `${domain}.${bl}`
      const records = await promisify(dns.resolve4)(queryDomain)
      results.push({ name: bl, listed: records.length > 0 })
    } catch {
      results.push({ name: bl, listed: false })
    }
  }

  return results
}

export async function checkDomainHealth(domain: string): Promise<{
  spf: boolean
  dkim: boolean
  dmarc: boolean
  mxRecords: boolean
  reputationScore: number
}> {
  const mxRecords = await checkMxRecords(domain)
  const txtRecords = await checkTxtRecords(domain)

  const spfRecord = txtRecords.find((r) => r.includes('v=spf1'))
  const dkimRecords = txtRecords.filter(
    (r) => r.includes('google._domainkey') || r.includes(' selectors:')
  )
  const dmarcRecord = txtRecords.find((r) => r.includes('v=DMARC1'))

  const spf = !!spfRecord
  const dkim = dkimRecords.length > 0
  const dmarc = !!dmarcRecord

  let reputationScore = 50
  if (mxRecords) reputationScore += 15
  if (spf) reputationScore += 15
  if (dkim) reputationScore += 10
  if (dmarc) reputationScore += 10

  return {
    spf,
    dkim,
    dmarc,
    mxRecords,
    reputationScore: Math.min(100, reputationScore)
  }
}

async function checkMxRecords(domain: string): Promise<boolean> {
  try {
    const records = await promisify(dns.resolveMx)(domain)
    return records && records.length > 0
  } catch {
    return false
  }
}

async function checkTxtRecords(domain: string): Promise<string[]> {
  try {
    const records = await promisify(dns.resolveTxt)(domain)
    return records.flat()
  } catch {
    return []
  }
}

async function checkIPReputation(
  ip: string
): Promise<{ ip: string; blacklisted: boolean; blacklists: string[]; score: number } | undefined> {
  const blacklists = await checkBlacklists('', ip)
  const listed = blacklists.filter((b) => b.listed)
  const score = listed.length === 0 ? 100 : Math.max(0, 100 - listed.length * 20)

  return {
    ip,
    blacklisted: listed.length > 0,
    blacklists: listed.map((b) => b.name),
    score
  }
}

function detectSpamTriggers(subject: string, body: string): string[] {
  const triggers: string[] = []
  const combinedText = `${subject} ${body}`.toLowerCase()

  for (const word of SPAM_TRIGGER_WORDS) {
    if (combinedText.includes(word.toLowerCase())) {
      triggers.push(word)
    }
  }

  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(combinedText)) {
      const match = combinedText.match(pattern)
      if (match) triggers.push(match[0].substring(0, 50))
    }
  }

  if (subject.length < 5) triggers.push('Subject too short')
  if (subject.length > 60) triggers.push('Subject too long')
  if (subject.includes('!!') || subject.includes('!!'))
    triggers.push('Excessive punctuation in subject')
  if (body.includes('<!DOCTYPE') || body.includes('<html'))
    triggers.push('HTML body without proper structure')

  return [...new Set(triggers)]
}

function calculateGmailScore(triggers: string[], domainHealth: any, ipReputation?: any): number {
  let score = 100
  score -= triggers.length * 8
  if (!domainHealth.spf) score -= 10
  if (!domainHealth.dkim) score -= 10
  if (!domainHealth.dmarc) score -= 10
  if (ipReputation && ipReputation.blacklisted) score -= 20
  if (!domainHealth.mxRecords) score -= 5
  return Math.max(0, Math.min(100, score))
}

function calculateOutlookScore(triggers: string[], domainHealth: any, ipReputation?: any): number {
  let score = 100
  score -= triggers.length * 7
  if (!domainHealth.spf) score -= 12
  if (!domainHealth.dkim) score -= 8
  if (!domainHealth.dmarc) score -= 10
  if (ipReputation && ipReputation.blacklisted) score -= 25
  return Math.max(0, Math.min(100, score))
}

function calculateYahooScore(triggers: string[], domainHealth: any, ipReputation?: any): number {
  let score = 100
  score -= triggers.length * 6
  if (!domainHealth.spf) score -= 8
  if (!domainHealth.dkim) score -= 8
  if (!domainHealth.dmarc) score -= 12
  if (ipReputation && ipReputation.blacklisted) score -= 20
  return Math.max(0, Math.min(100, score))
}

function generateRecommendations(
  triggers: string[],
  domainHealth: any,
  ipReputation: any,
  overallScore: number
): string[] {
  const recommendations: string[] = []

  if (triggers.length > 0) {
    recommendations.push(`Remove spam trigger words: ${triggers.slice(0, 5).join(', ')}`)
  }
  if (!domainHealth.spf) recommendations.push('Add SPF record to your domain')
  if (!domainHealth.dkim) recommendations.push('Set up DKIM signing')
  if (!domainHealth.dmarc) recommendations.push('Add DMARC record with at least quarantine policy')
  if (ipReputation && ipReputation.blacklisted) {
    recommendations.push(`Delist IP from blacklists: ${ipReputation.blacklists.join(', ')}`)
  }
  if (overallScore < 60) {
    recommendations.push('Consider using a dedicated IP for sending')
    recommendations.push('Warm up your sending domain before mass sending')
  }
  if (triggers.some((t) => t.includes('free') || t.includes('buy now'))) {
    recommendations.push('Avoid excessive promotional language')
  }
  if (recommendations.length === 0) {
    recommendations.push('Email looks good — no major issues detected')
  }

  return recommendations
}

export async function getInboxPlacementHistory(
  limit: number = 50
): Promise<InboxPlacementResult[]> {
  try {
    const keys = store.store || {}
    const results: InboxPlacementResult[] = []
    for (const [key, value] of Object.entries(keys)) {
      if (key.startsWith('inbox-check-') && value && typeof value === 'object') {
        results.push(value as InboxPlacementResult)
      }
    }
    return results.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit)
  } catch {
    return []
  }
}

export async function getAverageInboxScore(): Promise<number> {
  const history = await getInboxPlacementHistory(100)
  if (history.length === 0) return 0
  const sum = history.reduce((acc, r) => acc + r.overallScore, 0)
  return Math.round(sum / history.length)
}
