import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface ReferralProgram {
  id: string
  name: string
  description: string
  status: 'active' | 'paused' | 'completed'
  rewardType: 'fixed' | 'percentage' | 'product' | 'credit'
  rewardValue: number
  rewardDescription: string
  minReferralValue?: number
  maxRewardsPerReferrer?: number
  expiryDays?: number
  rules: Record<string, any>
  createdAt: number
  updatedAt: number
}

export interface Referral {
  id: string
  programId: string
  referrerLeadId: string
  referrerName: string
  referrerEmail: string
  refereeLeadId: string
  refereeName: string
  refereeEmail: string
  status: 'pending' | 'contacted' | 'converted' | 'rewarded' | 'expired' | 'cancelled'
  source: string
  value: number
  rewardAmount: number
  rewardStatus: 'pending' | 'issued' | 'redeemed' | 'cancelled'
  referredAt: number
  convertedAt?: number
  rewardedAt?: number
  expiresAt?: number
  notes: string
  createdAt: number
  updatedAt: number
}

export interface ReferralStats {
  totalReferrals: number
  pendingReferrals: number
  convertedReferrals: number
  expiredReferrals: number
  totalRewardsIssued: number
  totalRewardsValue: number
  conversionRate: number
  avgReferralValue: number
  topReferrers: Array<{
    referrerId: string
    referrerName: string
    referrals: number
    conversions: number
    rewards: number
  }>
  bySource: Array<{ source: string; count: number; conversions: number }>
  byProgram: Array<{
    programId: string
    programName: string
    referrals: number
    conversions: number
  }>
  trend: Array<{ date: string; referrals: number; conversions: number }>
}

export function createReferralProgram(options: {
  name: string
  description?: string
  rewardType: ReferralProgram['rewardType']
  rewardValue: number
  rewardDescription: string
  minReferralValue?: number
  maxRewardsPerReferrer?: number
  expiryDays?: number
  rules?: Record<string, any>
}): ReferralProgram {
  const now = Date.now()
  return {
    id: `program-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: options.name,
    description: options.description || '',
    status: 'active',
    rewardType: options.rewardType,
    rewardValue: options.rewardValue,
    rewardDescription: options.rewardDescription,
    minReferralValue: options.minReferralValue,
    maxRewardsPerReferrer: options.maxRewardsPerReferrer,
    expiryDays: options.expiryDays || 90,
    rules: options.rules || {},
    createdAt: now,
    updatedAt: now
  }
}

export async function saveReferralProgram(program: ReferralProgram): Promise<boolean> {
  try {
    const programs = getReferralPrograms()
    const idx = programs.findIndex((p) => p.id === program.id)
    if (idx >= 0) programs[idx] = program
    else programs.push(program)
    store.set('referrals.programs', programs)
    return true
  } catch {
    return false
  }
}

export function getReferralPrograms(): ReferralProgram[] {
  return (store.get('referrals.programs') as ReferralProgram[]) || []
}

export function getReferralProgram(programId: string): ReferralProgram | undefined {
  return getReferralPrograms().find((p) => p.id === programId)
}

export async function deleteReferralProgram(programId: string): Promise<boolean> {
  try {
    store.set(
      'referrals.programs',
      getReferralPrograms().filter((p) => p.id !== programId)
    )
    return true
  } catch {
    return false
  }
}

export function createReferral(options: {
  programId: string
  referrerLeadId: string
  referrerName: string
  referrerEmail: string
  refereeName: string
  refereeEmail: string
  source?: string
  value?: number
  notes?: string
}): Referral {
  const program = getReferralProgram(options.programId)
  if (!program) throw new Error('Program not found')

  const now = Date.now()
  const value = options.value || 0
  let rewardAmount = 0

  if (program.rewardType === 'fixed') {
    rewardAmount = program.rewardValue
  } else if (program.rewardType === 'percentage') {
    rewardAmount = value * (program.rewardValue / 100)
  } else if (program.rewardType === 'credit') {
    rewardAmount = program.rewardValue
  }

  const expiryDays = program.expiryDays || 90

  return {
    id: `referral-${now}-${Math.random().toString(36).slice(2, 9)}`,
    programId: options.programId,
    referrerLeadId: options.referrerLeadId,
    referrerName: options.referrerName,
    referrerEmail: options.referrerEmail,
    refereeLeadId: '',
    refereeName: options.refereeName,
    refereeEmail: options.refereeEmail,
    status: 'pending',
    source: options.source || 'direct',
    value,
    rewardAmount: Math.round(rewardAmount * 100) / 100,
    rewardStatus: 'pending',
    referredAt: now,
    expiresAt: now + expiryDays * 24 * 60 * 60 * 1000,
    notes: options.notes || '',
    createdAt: now,
    updatedAt: now
  }
}

export async function saveReferral(referral: Referral): Promise<boolean> {
  try {
    const referrals = getReferrals()
    const idx = referrals.findIndex((r) => r.id === referral.id)
    if (idx >= 0) referrals[idx] = referral
    else referrals.push(referral)
    store.set('referrals.referrals', referrals)
    return true
  } catch {
    return false
  }
}

export function getReferrals(programId?: string, referrerId?: string): Referral[] {
  const referrals = (store.get('referrals.referrals') as Referral[]) || []
  let filtered = referrals
  if (programId) filtered = filtered.filter((r) => r.programId === programId)
  if (referrerId) filtered = filtered.filter((r) => r.referrerLeadId === referrerId)
  return filtered.sort((a, b) => b.referredAt - a.referredAt)
}

export function getReferral(referralId: string): Referral | undefined {
  return getReferrals().find((r) => r.id === referralId)
}

export async function updateReferralStatus(
  referralId: string,
  status: Referral['status'],
  convertedAt?: number
): Promise<boolean> {
  const referral = getReferral(referralId)
  if (!referral) return false
  referral.status = status
  referral.updatedAt = Date.now()
  if (convertedAt) referral.convertedAt = convertedAt
  await saveReferral(referral)
  return true
}

export async function issueReferralReward(referralId: string): Promise<boolean> {
  const referral = getReferral(referralId)
  if (!referral || referral.status !== 'converted') return false
  referral.rewardStatus = 'issued'
  referral.rewardedAt = Date.now()
  referral.updatedAt = Date.now()
  await saveReferral(referral)
  return true
}

export async function deleteReferral(referralId: string): Promise<boolean> {
  try {
    store.set(
      'referrals.referrals',
      getReferrals().filter((r) => r.id !== referralId)
    )
    return true
  } catch {
    return false
  }
}

export async function getReferralStats(): Promise<ReferralStats> {
  const referrals = getReferrals()
  const programs = getReferralPrograms()
  const converted = referrals.filter((r) => r.status === 'converted')
  const rewarded = referrals.filter(
    (r) => r.rewardStatus === 'issued' || r.rewardStatus === 'redeemed'
  )
  const expired = referrals.filter((r) => r.status === 'expired')
  const pending = referrals.filter((r) => r.status === 'pending' || r.status === 'contacted')

  const totalRewardsValue = rewarded.reduce((sum, r) => sum + r.rewardAmount, 0)
  const avgReferralValue =
    referrals.length > 0
      ? Math.round(referrals.reduce((sum, r) => sum + r.value, 0) / referrals.length)
      : 0
  const conversionRate =
    referrals.length > 0 ? Math.round((converted.length / referrals.length) * 100) : 0

  const referrerMap = new Map<
    string,
    { name: string; referrals: number; conversions: number; rewards: number }
  >()
  referrals.forEach((r) => {
    const key = r.referrerLeadId
    if (!referrerMap.has(key)) {
      referrerMap.set(key, { name: r.referrerName, referrals: 0, conversions: 0, rewards: 0 })
    }
    const data = referrerMap.get(key)!
    data.referrals++
    if (r.status === 'converted') data.conversions++
    if (r.rewardStatus === 'issued' || r.rewardStatus === 'redeemed') data.rewards++
  })

  const topReferrers = Array.from(referrerMap.entries())
    .map(([id, data]) => ({
      referrerId: id,
      referrerName: data.name,
      referrals: data.referrals,
      conversions: data.conversions,
      rewards: data.rewards
    }))
    .sort((a, b) => b.referrals - a.referrals)
    .slice(0, 10)

  const sourceMap = new Map<string, { count: number; conversions: number }>()
  referrals.forEach((r) => {
    if (!sourceMap.has(r.source)) sourceMap.set(r.source, { count: 0, conversions: 0 })
    const data = sourceMap.get(r.source)!
    data.count++
    if (r.status === 'converted') data.conversions++
  })

  const bySource = Array.from(sourceMap.entries())
    .map(([source, data]) => ({ source, ...data }))
    .sort((a, b) => b.count - a.count)

  const programMap = new Map<string, { name: string; referrals: number; conversions: number }>()
  referrals.forEach((r) => {
    const program = programs.find((p) => p.id === r.programId)
    const name = program?.name || 'Unknown'
    if (!programMap.has(r.programId)) {
      programMap.set(r.programId, { name, referrals: 0, conversions: 0 })
    }
    const data = programMap.get(r.programId)!
    data.referrals++
    if (r.status === 'converted') data.conversions++
  })

  const byProgram = Array.from(programMap.entries())
    .map(([programId, data]) => ({
      programId,
      programName: data.name,
      referrals: data.referrals,
      conversions: data.conversions
    }))
    .sort((a, b) => b.referrals - a.referrals)

  const trend = calculateReferralTrend(referrals)

  return {
    totalReferrals: referrals.length,
    pendingReferrals: pending.length,
    convertedReferrals: converted.length,
    expiredReferrals: expired.length,
    totalRewardsIssued: rewarded.length,
    totalRewardsValue: Math.round(totalRewardsValue),
    conversionRate,
    avgReferralValue,
    topReferrers,
    bySource,
    byProgram,
    trend
  }
}

export async function getDefaultPrograms(): Promise<ReferralProgram[]> {
  const now = Date.now()
  return [
    createReferralProgram({
      name: 'Standard Referral Program',
      description: 'Earn rewards for referring new customers',
      rewardType: 'credit',
      rewardValue: 100,
      rewardDescription: '$100 account credit',
      minReferralValue: 500,
      expiryDays: 90,
      rules: { minPurchase: 500 }
    }),
    createReferralProgram({
      name: 'Premium Referral Program',
      description: 'Higher rewards for enterprise referrals',
      rewardType: 'percentage',
      rewardValue: 5,
      rewardDescription: '5% of first deal value',
      minReferralValue: 2000,
      expiryDays: 120,
      rules: { minPurchase: 2000 }
    }),
    createReferralProgram({
      name: 'Partner Referral Program',
      description: 'Partnership referral rewards',
      rewardType: 'fixed',
      rewardValue: 500,
      rewardDescription: '$500 per successful referral',
      expiryDays: 180,
      rules: { partnerOnly: true }
    })
  ]
}

export async function getReferralsForLead(
  leadId: string
): Promise<{ asReferrer: Referral[]; asReferee: Referral[] }> {
  const allReferrals = getReferrals()
  return {
    asReferrer: allReferrals.filter((r) => r.referrerLeadId === leadId),
    asReferee: allReferrals.filter((r) => r.refereeLeadId === leadId)
  }
}

export async function checkExpiredReferrals(): Promise<number> {
  const now = Date.now()
  const referrals = getReferrals()
  let expiredCount = 0

  for (const referral of referrals) {
    if (
      (referral.status === 'pending' || referral.status === 'contacted') &&
      referral.expiresAt &&
      referral.expiresAt < now
    ) {
      referral.status = 'expired'
      referral.updatedAt = now
      await saveReferral(referral)
      expiredCount++
    }
  }

  return expiredCount
}

function calculateReferralTrend(
  referrals: Referral[]
): Array<{ date: string; referrals: number; conversions: number }> {
  const dayMap = new Map<string, { referrals: number; conversions: number }>()

  referrals.forEach((r) => {
    const date = new Date(r.referredAt).toISOString().split('T')[0]
    if (!dayMap.has(date)) dayMap.set(date, { referrals: 0, conversions: 0 })
    const data = dayMap.get(date)!
    data.referrals++
    if (r.status === 'converted') data.conversions++
  })

  return Array.from(dayMap.entries())
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)
}
