import * as dns from 'dns'
import { promisify } from 'util'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const resolveTxt = promisify(dns.resolveTxt)
const resolveMx = promisify(dns.resolveMx)

export interface DomainHealthReport {
  domain: string
  mxRecords: boolean
  spf: { found: boolean; record?: string; valid: boolean; includesAll: boolean; issues: string[] }
  dkim: { found: boolean; selectors: string[]; valid: boolean; issues: string[] }
  dmarc: {
    found: boolean
    record?: string
    policy: 'none' | 'quarantine' | 'reject' | 'unknown'
    valid: boolean
    issues: string[]
  }
  overallScore: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  recommendations: string[]
  lastChecked: number
}

export async function checkDomainHealth(domain: string): Promise<DomainHealthReport> {
  const now = Date.now()
  const mxRecords = await checkMxRecords(domain)
  const txtRecords = await checkTxtRecords(domain)

  const spfRecord = txtRecords.find((r) => r.includes('v=spf1'))
  const dkimRecords = txtRecords.filter(
    (r) => r.includes('google._domainkey') || r.includes(' selectors:')
  )
  const dmarcRecord = txtRecords.find((r) => r.includes('v=DMARC1'))

  const spf = evaluateSPF(spfRecord)
  const dkim = evaluateDKIM(dkimRecords)
  const dmarc = evaluateDMARC(dmarcRecord)

  const issues = [...spf.issues, ...dkim.issues, ...dmarc.issues]
  const recommendations = generateRecommendations(spf, dkim, dmarc, mxRecords)

  let score = 100
  if (!mxRecords) score -= 30
  if (!spf.found) score -= 25
  else if (!spf.valid) score -= 15
  if (!dkim.found) score -= 25
  else if (!dkim.valid) score -= 15
  if (!dmarc.found) score -= 20
  else if (!dmarc.valid) score -= 10

  score = Math.max(0, Math.min(100, score))

  let grade: 'A' | 'B' | 'C' | 'D' | 'F'
  if (score >= 90) grade = 'A'
  else if (score >= 75) grade = 'B'
  else if (score >= 60) grade = 'C'
  else if (score >= 40) grade = 'D'
  else grade = 'F'

  return {
    domain,
    mxRecords,
    spf: {
      found: spf.found,
      record: spf.record,
      valid: spf.valid,
      includesAll: spf.includesAll,
      issues: spf.issues
    },
    dkim: { found: dkim.found, selectors: dkim.selectors, valid: dkim.valid, issues: dkim.issues },
    dmarc: {
      found: dmarc.found,
      record: dmarc.record,
      policy: dmarc.policy,
      valid: dmarc.valid,
      issues: dmarc.issues
    },
    overallScore: score,
    grade,
    recommendations,
    lastChecked: now
  }
}

async function checkMxRecords(domain: string): Promise<boolean> {
  try {
    const records = await resolveMx(domain)
    return records && records.length > 0
  } catch {
    return false
  }
}

async function checkTxtRecords(domain: string): Promise<string[]> {
  try {
    const records = await resolveTxt(domain)
    return records.flat()
  } catch {
    return []
  }
}

function evaluateSPF(record?: string) {
  const found = !!record
  const issues: string[] = []
  let valid = false
  let includesAll = false

  if (!found) {
    issues.push('No SPF record found')
  } else {
    valid = record.includes('v=spf1')
    includesAll = record.includes('include:') || record.includes('a') || record.includes('mx')
    if (!record.includes('~all') && !record.includes('-all') && !record.includes('?all')) {
      issues.push('SPF record missing mechanism qualifier (~all, -all, or ?all)')
    }
    if (record.includes('+all')) {
      issues.push('SPF record uses +all (allows all servers)')
    }
    if (!includesAll) {
      issues.push('SPF record does not include any mechanisms')
    }
  }

  return { found, record, valid, includesAll, issues }
}

function evaluateDKIM(records: string[]) {
  const found = records.length > 0
  const selectors = records.map((r) => {
    const match = r.match(/google\._domainkey\.([^.]+)/)
    return match ? match[1] : 'default'
  })
  const issues: string[] = []

  if (!found) {
    issues.push('No DKIM records found')
  } else {
    if (selectors.length === 0) {
      issues.push('DKIM selectors could not be parsed')
    }
  }

  return { found, selectors, valid: found, issues }
}

function evaluateDMARC(record?: string) {
  const found = !!record
  const issues: string[] = []
  let policy: 'none' | 'quarantine' | 'reject' | 'unknown' = 'unknown'
  let valid = false

  if (!found) {
    issues.push('No DMARC record found')
  } else {
    valid = record.includes('v=DMARC1')
    if (record.includes('p=none')) policy = 'none'
    else if (record.includes('p=quarantine')) policy = 'quarantine'
    else if (record.includes('p=reject')) policy = 'reject'
    if (policy === 'none') issues.push('DMARC policy is set to none (no protection)')
    if (!record.includes('ruaf=') && !record.includes('rua=')) {
      issues.push('DMARC record missing aggregate report address')
    }
  }

  return { found, record, policy, valid, issues }
}

function generateRecommendations(spf: any, dkim: any, dmarc: any, mxRecords: boolean): string[] {
  const recommendations: string[] = []
  if (!mxRecords) recommendations.push('Add MX records for your domain to receive emails')
  if (!spf.found) recommendations.push('Add an SPF record to authorize your sending servers')
  else if (!spf.valid) recommendations.push('Fix SPF record syntax')
  if (!dkim.found) recommendations.push('Set up DKIM signing for your domain')
  if (!dmarc.found) recommendations.push('Add a DMARC record to protect against spoofing')
  else if (dmarc.policy === 'none')
    recommendations.push('Upgrade DMARC policy from none to quarantine or reject')
  if (spf.found && spf.record && spf.record.includes('+all'))
    recommendations.push('Remove +all from SPF record - it allows anyone to send as your domain')
  if (recommendations.length === 0) recommendations.push('Domain looks healthy - all checks passed')
  return recommendations
}

export async function checkMultipleDomains(domains: string[]): Promise<DomainHealthReport[]> {
  const reports: DomainHealthReport[] = []
  for (const domain of domains) {
    const report = await checkDomainHealth(domain)
    reports.push(report)
  }
  return reports.sort((a, b) => a.overallScore - b.overallScore)
}

export async function getSendingDomains(): Promise<string[]> {
  const { emailAccounts } = await import('../db/schema')
  const { db } = await import('../db/client')
  const { eq } = await import('drizzle-orm')
  const accounts = await db.select().from(emailAccounts)
  const domains = new Set<string>()
  for (const account of accounts) {
    if (account.email) {
      const domain = account.email.split('@')[1]
      if (domain) domains.add(domain)
    }
  }
  return Array.from(domains)
}

export async function runDomainHealthCheck(): Promise<{
  checked: number
  healthy: number
  warnings: number
  critical: number
  reports: DomainHealthReport[]
}> {
  const domains = await getSendingDomains()
  const reports = await checkMultipleDomains(domains)
  const healthy = reports.filter((r) => r.grade === 'A' || r.grade === 'B').length
  const warnings = reports.filter((r) => r.grade === 'C').length
  const critical = reports.filter((r) => r.grade === 'D' || r.grade === 'F').length
  return { checked: reports.length, healthy, warnings, critical, reports }
}

export function getHealthConfig(): { checkIntervalHours: number; alertOnGradeBelow: string } {
  return {
    checkIntervalHours: (store.get('domainHealth.checkIntervalHours') as number) || 24,
    alertOnGradeBelow: (store.get('domainHealth.alertOnGradeBelow') as string) || 'C'
  }
}

export function setHealthConfig(config: {
  checkIntervalHours?: number
  alertOnGradeBelow?: string
}): void {
  if (config.checkIntervalHours !== undefined)
    store.set('domainHealth.checkIntervalHours', config.checkIntervalHours)
  if (config.alertOnGradeBelow !== undefined)
    store.set('domainHealth.alertOnGradeBelow', config.alertOnGradeBelow)
}
