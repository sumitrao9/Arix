import { db } from '../db/client'
import { spamScores, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface SpamCheckResult {
  score: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  flags: string[]
  suggestions: string[]
  spamTrapHit: boolean
  deliverabilityRisk: 'low' | 'medium' | 'high'
}

const SPAM_TRAP_DOMAINS = [
  'spamtrap.com',
  'spamtrap.net',
  'spamtrap.org',
  'spamtrap.info',
  'spamtrap.biz',
  'example.com',
  'example.org',
  'test.com',
  'invalid.com',
  'null.com',
  'none.com',
  'none.org',
  'user@example.com',
  'test@test.com',
  'admin@localhost'
]

export function checkSpamScore(email: string, subject: string, body: string): SpamCheckResult {
  const flags: string[] = []
  const suggestions: string[] = []
  let score = 0

  if (!email || !email.includes('@')) {
    score += 20
    flags.push('Invalid email address format')
    suggestions.push('Ensure the recipient email address is valid')
  }

  const domain = email.split('@')[1]
  if (SPAM_TRAP_DOMAINS.includes(domain.toLowerCase())) {
    score += 50
    flags.push('Potential spam trap domain detected')
    suggestions.push('Remove or verify this email address before sending')
  }

  if (subject.length < 5) {
    score += 10
    flags.push('Subject line is too short')
    suggestions.push('Use a more descriptive subject line (at least 5 characters)')
  }

  if (subject.length > 200) {
    score += 5
    flags.push('Subject line is very long')
    suggestions.push('Keep subject line under 200 characters')
  }

  const bodyLower = body.toLowerCase()
  const spamWords = [
    'free',
    'winner',
    'congratulations',
    'click here',
    'act now',
    'limited time',
    'urgent',
    'guaranteed',
    'no obligation',
    'double opt-in',
    'cash',
    'prize',
    'viagra',
    'loan',
    'debt',
    'insurance',
    'crypto',
    'bitcoin',
    'investment',
    'make money',
    'work from home',
    'secret',
    'confidential'
  ]

  let spamWordCount = 0
  for (const word of spamWords) {
    if (bodyLower.includes(word)) {
      spamWordCount++
      flags.push(`Spam-triggering word detected: "${word}"`)
    }
  }

  if (spamWordCount > 3) {
    score += 20
    suggestions.push('Reduce spam-triggering words in the email body')
  } else if (spamWordCount > 0) {
    score += 5
  }

  if (body.length < 20) {
    score += 10
    flags.push('Email body is very short')
    suggestions.push('Add more content to the email body')
  }

  const allCapsWords = (body.match(/\b[A-Z]{4,}\b/g) || []).length
  if (allCapsWords > 3) {
    score += 10
    flags.push('Excessive use of ALL CAPS')
    suggestions.push('Reduce the number of words in ALL CAPS')
  }

  const exclamationCount = (body.match(/!/g) || []).length
  if (exclamationCount > 3) {
    score += 5
    flags.push('Too many exclamation marks')
    suggestions.push('Reduce the number of exclamation marks')
  }

  if (bodyLower.includes('http://') && !bodyLower.includes('https://')) {
    score += 5
    flags.push('Non-HTTPS link detected')
    suggestions.push('Use HTTPS links for better deliverability')
  }

  const linkCount = (body.match(/https?:\/\/[^\s]+/g) || []).length
  if (linkCount > 5) {
    score += 5
    flags.push('Too many links in the email')
    suggestions.push('Reduce the number of links to improve deliverability')
  }

  if (email.toLowerCase().includes(domain.toLowerCase()) && domain.includes('+')) {
    score += 3
    flags.push('Email contains a plus-addressing alias')
  }

  const grade = score >= 80 ? 'F' : score >= 60 ? 'D' : score >= 40 ? 'C' : score >= 20 ? 'B' : 'A'
  const deliverabilityRisk = score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low'

  return {
    score: Math.min(100, score),
    grade,
    flags,
    suggestions,
    spamTrapHit: SPAM_TRAP_DOMAINS.includes(domain.toLowerCase()),
    deliverabilityRisk
  }
}

export async function saveSpamScore(
  messageId: string,
  accountId: string,
  result: SpamCheckResult
): Promise<void> {
  db.insert(spamScores)
    .values({
      id: randomUUID(),
      messageId,
      accountId,
      score: result.score,
      grade: result.grade,
      flags: JSON.stringify(result.flags),
      suggestions: JSON.stringify(result.suggestions),
      spamTrapHit: result.spamTrapHit ? 1 : 0,
      deliverabilityRisk: result.deliverabilityRisk,
      createdAt: Date.now()
    })
    .run()
}

export async function getSpamScores(accountId?: string): Promise<any[]> {
  if (accountId) {
    return db.select().from(spamScores).where(eq(spamScores.accountId, accountId)).all()
  }
  return db.select().from(spamScores).all()
}

export async function getSpamScoreSummary(): Promise<any> {
  const all = db.select().from(spamScores).all()
  const grades = { A: 0, B: 0, C: 0, D: 0, F: 0 }
  for (const s of all) {
    grades[s.grade as keyof typeof grades]++
  }
  return {
    total: all.length,
    grades,
    avgScore: all.length > 0 ? Math.round(all.reduce((sum, s) => sum + s.score, 0) / all.length) : 0
  }
}
