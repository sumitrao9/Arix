import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

const BUSINESS_HOURS = {
  start: 9,
  end: 17,
  timezone: 'UTC'
}

const TIMEZONE_OFFSETS: Record<string, number> = {
  'America/New_York': -5,
  'America/Chicago': -6,
  'America/Denver': -7,
  'America/Los_Angeles': -8,
  'America/Anchorage': -9,
  'Pacific/Honolulu': -10,
  'America/Sao_Paulo': -3,
  'America/Argentina/Buenos_Aires': -3,
  'Europe/London': 0,
  'Europe/Paris': 1,
  'Europe/Berlin': 1,
  'Europe/Rome': 1,
  'Europe/Madrid': 1,
  'Europe/Amsterdam': 1,
  'Europe/Stockholm': 1,
  'Europe/Moscow': 3,
  'Asia/Dubai': 4,
  'Asia/Kolkata': 5.5,
  'Asia/Dhaka': 6,
  'Asia/Bangkok': 7,
  'Asia/Singapore': 8,
  'Asia/Shanghai': 8,
  'Asia/Tokyo': 9,
  'Asia/Seoul': 9,
  'Australia/Sydney': 11,
  'Australia/Melbourne': 11,
  'Pacific/Auckland': 13,
  'Pacific/Fiji': 12
}

interface TimezoneResult {
  timezone: string
  offset: number
  localHour: number
  isBusinessHours: boolean
  nextSendAt: number
  bestSendHour: number
}

function detectTimezoneFromDomain(domain: string): string {
  const ccTldMap: Record<string, string> = {
    '.us': 'America/New_York',
    '.uk': 'Europe/London',
    '.de': 'Europe/Berlin',
    '.fr': 'Europe/Paris',
    '.es': 'Europe/Madrid',
    '.it': 'Europe/Rome',
    '.nl': 'Europe/Amsterdam',
    '.se': 'Europe/Stockholm',
    '.no': 'Europe/Oslo',
    '.dk': 'Europe/Copenhagen',
    '.fi': 'Europe/Helsinki',
    '.ie': 'Europe/Dublin',
    '.pl': 'Europe/Warsaw',
    '.cz': 'Europe/Prague',
    '.ro': 'Europe/Bucharest',
    '.hu': 'Europe/Budapest',
    '.bg': 'Europe/Sofia',
    '.gr': 'Europe/Athens',
    '.br': 'America/Sao_Paulo',
    '.ar': 'America/Argentina/Buenos_Aires',
    '.mx': 'America/Mexico_City',
    '.ca': 'America/Toronto',
    '.au': 'Australia/Sydney',
    '.nz': 'Pacific/Auckland',
    '.jp': 'Asia/Tokyo',
    '.kr': 'Asia/Seoul',
    '.cn': 'Asia/Shanghai',
    '.in': 'Asia/Kolkata',
    '.sg': 'Asia/Singapore',
    '.hk': 'Asia/Hong_Kong',
    '.ae': 'Asia/Dubai',
    '.sa': 'Asia/Riyadh',
    '.za': 'Africa/Johannesburg',
    '.ng': 'Africa/Lagos',
    '.ke': 'Africa/Nairobi',
    '.tr': 'Europe/Istanbul',
    '.ru': 'Europe/Moscow',
    '.ir': 'Asia/Tehran',
    '.pk': 'Asia/Karachi',
    '.bd': 'Asia/Dhaka',
    '.th': 'Asia/Bangkok',
    '.vn': 'Asia/Ho_Chi_Minh',
    '.my': 'Asia/Kuala_Lumpur',
    '.id': 'Asia/Jakarta',
    '.ph': 'Asia/Manila',
    '.fj': 'Pacific/Fiji'
  }

  for (const [tld, tz] of Object.entries(ccTldMap)) {
    if (domain.endsWith(tld)) return tz
  }

  return 'America/New_York'
}

function getTimezoneOffset(timezone: string): number {
  return TIMEZONE_OFFSETS[timezone] || 0
}

export async function detectLeadTimezone(leadId: string): Promise<TimezoneResult> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  if (!lead) throw new Error('Lead not found')

  let timezone = 'America/New_York'
  let offset = -5

  if (lead.website) {
    const domain = lead.website.replace(/^https?:\/\//, '').split('/')[0]
    timezone = detectTimezoneFromDomain(domain)
    offset = getTimezoneOffset(timezone)
  } else if (lead.email) {
    const domain = lead.email.split('@')[1]
    timezone = detectTimezoneFromDomain(domain)
    offset = getTimezoneOffset(timezone)
  } else if (lead.category) {
    const categoryTimezones: Record<string, string> = {
      tech: 'America/Los_Angeles',
      finance: 'America/New_York',
      healthcare: 'America/Chicago',
      legal: 'America/New_York',
      manufacturing: 'America/Chicago',
      retail: 'America/New_York',
      education: 'America/New_York',
      government: 'America/New_York',
      'real-estate': 'America/Los_Angeles',
      media: 'America/New_York'
    }
    timezone = categoryTimezones[lead.category.toLowerCase()] || 'America/New_York'
    offset = getTimezoneOffset(timezone)
  }

  const now = new Date()
  const utcHour = now.getUTCHours()
  const localHour = (((utcHour + offset) % 24) + 24) % 24
  const isBusinessHours = localHour >= BUSINESS_HOURS.start && localHour < BUSINESS_HOURS.end

  let bestSendHour = 10
  if (localHour >= BUSINESS_HOURS.end) {
    bestSendHour = (((BUSINESS_HOURS.start - offset) % 24) + 24) % 24
  } else if (localHour < BUSINESS_HOURS.start) {
    bestSendHour = (((BUSINESS_HOURS.start - offset) % 24) + 24) % 24
  } else {
    bestSendHour = (((10 - offset) % 24) + 24) % 24
  }

  const nextSendAt = new Date(now)
  nextSendAt.setUTCHours(bestSendHour, 0, 0, 0)
  if (nextSendAt <= now) {
    nextSendAt.setDate(nextSendAt.getDate() + 1)
  }

  return {
    timezone,
    offset,
    localHour,
    isBusinessHours,
    nextSendAt: nextSendAt.getTime(),
    bestSendHour
  }
}

export async function scheduleSendAtOptimalTime(
  leadId: string,
  emailData: { subject: string; body: string; to: string }
): Promise<{ success: boolean; scheduledAt?: number; error?: string }> {
  try {
    const tz = await detectLeadTimezone(leadId)

    if (!tz.isBusinessHours) {
      const account = (
        await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active')).limit(1)
      )[0]
      if (!account) {
        return { success: false, error: 'No active email account' }
      }

      const { JobQueue } = await import('../job-queue')
      const jobQueueTable = (await import('../db/schema')).jobQueue
      const queue = (global as any).jobQueue || new JobQueue()

      await db.insert(jobQueueTable).values({
        id: `scheduled-send-${leadId}-${Date.now()}`,
        type: 'lead:outreach',
        payload: JSON.stringify({ leadId, accountId: account.id, to: emailData.to }),
        status: 'queued',
        attempts: 0,
        maxAttempts: 3,
        runAt: tz.nextSendAt,
        createdAt: Date.now(),
        updatedAt: Date.now()
      } as any)

      return { success: true, scheduledAt: tz.nextSendAt }
    }

    return { success: true, scheduledAt: Date.now() }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}

export async function getOptimalSendTimes(
  leadIds: string[]
): Promise<Array<{ leadId: string; timezone: string; bestHour: number; nextSendAt: number }>> {
  const results: Array<{ leadId: string; timezone: string; bestHour: number; nextSendAt: number }> =
    []

  for (const leadId of leadIds) {
    try {
      const tz = await detectLeadTimezone(leadId)
      results.push({
        leadId,
        timezone: tz.timezone,
        bestHour: tz.bestSendHour,
        nextSendAt: tz.nextSendAt
      })
    } catch {
      results.push({
        leadId,
        timezone: 'America/New_York',
        bestHour: 10,
        nextSendAt: Date.now() + 24 * 60 * 60 * 1000
      })
    }
  }

  return results.sort((a, b) => a.nextSendAt - b.nextSendAt)
}

export function getBusinessHours(): { start: number; end: number } {
  return { ...BUSINESS_HOURS }
}

export function setBusinessHours(start: number, end: number): void {
  BUSINESS_HOURS.start = start
  BUSINESS_HOURS.end = end
  store.set('scheduling.businessHours', { start, end })
}
