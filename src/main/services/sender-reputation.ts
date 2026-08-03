import { db } from '../db/client'
import { senderReputation, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export interface ReputationCheck {
  domain: string
  spfStatus: string
  dkimStatus: string
  dmarcStatus: string
  spamTrapHits: number
  complaintRate: number
  bounceRate: number
  reputationScore: number
}

export async function checkSenderReputation(domain: string, accountId?: string): Promise<any> {
  const existing = db
    .select()
    .from(senderReputation)
    .where(eq(senderReputation.domain, domain))
    .get()

  if (existing && Date.now() - existing.lastCheckedAt < 3600000) {
    return existing
  }

  const spfStatus = await checkSPF(domain)
  const dkimStatus = await checkDKIM(domain)
  const dmarcStatus = await checkDMARC(domain)

  const spamTrapHits = 0
  const complaintRate = 0
  const bounceRate = 0
  const reputationScore = computeReputationScore({
    spfStatus,
    dkimStatus,
    dmarcStatus,
    spamTrapHits,
    complaintRate,
    bounceRate
  })

  const result = db
    .insert(senderReputation)
    .values({
      id: randomUUID(),
      domain,
      accountId: accountId || '',
      ipAddress: null,
      spfStatus,
      dkimStatus,
      dmarcStatus,
      spamTrapHits,
      complaintRate,
      bounceRate,
      reputationScore,
      lastCheckedAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
    .run()

  return result
}

async function checkSPF(domain: string): Promise<string> {
  try {
    const dns = require('dns')
    const records = dns.resolveTxt(domain)
    const hasSPF = records.some((r: string[]) =>
      r.some((txt) => txt.toLowerCase().startsWith('v=spf1'))
    )
    return hasSPF ? 'pass' : 'none'
  } catch {
    return 'none'
  }
}

async function checkDKIM(domain: string): Promise<string> {
  try {
    const dns = require('dns')
    const selector = 'default'
    const records = dns.resolveTxt(`${selector}._domainkey.${domain}`)
    const hasDKIM = records.some((r: string[]) => r.some((txt) => txt.toLowerCase().includes('p=')))
    return hasDKIM ? 'pass' : 'none'
  } catch {
    return 'none'
  }
}

async function checkDMARC(domain: string): Promise<string> {
  try {
    const dns = require('dns')
    const records = dns.resolveTxt(`_dmarc.${domain}`)
    const hasDMARC = records.some((r: string[]) =>
      r.some((txt) => txt.toLowerCase().startsWith('v=dmarc1'))
    )
    return hasDMARC ? 'pass' : 'none'
  } catch {
    return 'none'
  }
}

function computeReputationScore(checks: {
  spfStatus: string
  dkimStatus: string
  dmarcStatus: string
  spamTrapHits: number
  complaintRate: number
  bounceRate: number
}): number {
  let score = 100
  if (checks.spfStatus === 'fail') score -= 30
  if (checks.dkimStatus === 'fail') score -= 30
  if (checks.dmarcStatus === 'fail') score -= 20
  if (checks.spfStatus === 'none') score -= 10
  if (checks.dkimStatus === 'none') score -= 10
  if (checks.dmarcStatus === 'none') score -= 10
  score -= checks.spamTrapHits * 10
  score -= checks.complaintRate * 50
  score -= checks.bounceRate * 20
  return Math.max(0, Math.min(100, score))
}

export async function getAllReputations(): Promise<any[]> {
  return db.select().from(senderReputation).orderBy(senderReputation.reputationScore).all()
}

export async function getReputationSummary(): Promise<any> {
  const all = await getAllReputations()
  const passing = all.filter((r) => r.reputationScore >= 80).length
  const warning = all.filter((r) => r.reputationScore >= 50 && r.reputationScore < 80).length
  const failing = all.filter((r) => r.reputationScore < 50).length
  return {
    total: all.length,
    passing,
    warning,
    failing,
    avgScore:
      all.length > 0
        ? Math.round(all.reduce((sum, r) => sum + r.reputationScore, 0) / all.length)
        : 0
  }
}
