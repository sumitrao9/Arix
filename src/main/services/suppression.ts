import { db } from '../db/client'
import { suppressionList } from '../db/schema'
import { eq, and } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface SuppressionEntry {
  email?: string
  phone?: string
  domain?: string
  reason: 'spam' | 'unsubscribe' | 'hard_bounce' | 'user_request' | 'low_value' | 'competitor'
  createdAt: number
  expiresAt?: number
  notes?: string
  addedBy?: string
}

export interface SuppressionResult {
  email?: string
  phone?: string
  domain?: string
  reason: SuppressionEntry['reason']
  createdAt: number
  expiresAt?: number
  notes?: string
  addedBy?: string
}

export async function addToSuppressionList(entry: SuppressionEntry): Promise<SuppressionResult> {
  const createdAt = Date.now()
  const id = `supp-${createdAt}-${Math.random().toString(36).substring(2, 9)}`

  const result = await db
    .insert(suppressionList)
    .values({
      id,
      email: entry.email,
      phone: entry.phone,
      domain: entry.domain,
      reason: entry.reason,
      createdAt,
      expiresAt: entry.expiresAt,
      notes: entry.notes,
      addedBy: entry.addedBy
    })
    .returning()

  return (result[0] ?? {
    id: '',
    email: undefined,
    phone: undefined,
    domain: undefined,
    reason: 'spam',
    createdAt: 0
  }) as SuppressionResult
}

export async function removeFromSuppressionList(id: string): Promise<boolean> {
  const result = (await db.delete(suppressionList).where(eq(suppressionList.id, id))) as any
  return (result as any).changes > 0
}

export async function checkSuppression(
  email?: string,
  phone?: string,
  domain?: string
): Promise<{ suppressed: boolean; reason?: string; expiresAt?: number; id?: string }[]> {
  const conditions: any[] = []
  if (email) conditions.push(eq(suppressionList.email, email.toLowerCase()))
  if (phone) conditions.push(eq(suppressionList.phone, phone))
  if (domain) conditions.push(eq(suppressionList.domain, domain))

  if (conditions.length === 0) return []

  const now = Date.now()
  const results = await db
    .select()
    .from(suppressionList)
    .where(and(...conditions))

  const activeResults = Array.isArray(results)
    ? results.filter((r) => !r.expiresAt || r.expiresAt > now)
    : []

  return activeResults.map((r) => ({
    suppressed: true,
    reason: r.reason as any,
    expiresAt: r.expiresAt ?? undefined,
    id: r.id
  })) as any
}

export async function bulkAddSuppression(
  entries: SuppressionEntry[]
): Promise<SuppressionResult[]> {
  const results: SuppressionResult[] = []
  for (const entry of entries) {
    const result = await addToSuppressionList(entry)
    results.push(result)
  }
  return results
}

export async function bulkRemoveSuppression(ids: string[]): Promise<boolean> {
  if (ids.length === 0) return true
  for (const id of ids) {
    await removeFromSuppressionList(id)
  }
  return true
}

export async function getSuppressionStats(): Promise<
  { total: number; byReason: Record<string, number>; expiringSoon: number }[]
> {
  const allEntries = await db.select().from(suppressionList)
  const now = Date.now()
  const thirtyDaysFromNow = now + 30 * 24 * 60 * 60 * 1000

  const stats = allEntries.reduce(
    (acc: any, entry: any) => {
      acc.total++
      acc.byReason[entry.reason] = (acc.byReason[entry.reason] || 0) + 1
      if (entry.expiresAt && entry.expiresAt <= thirtyDaysFromNow) {
        acc.expiringSoon++
      }
      return acc
    },
    { total: 0, byReason: {}, expiringSoon: 0 }
  )

  return [{ total: stats.total, byReason: stats.byReason, expiringSoon: stats.expiringSoon }]
}

export function importSuppressionFromCSV(csvContent: string): SuppressionEntry[] {
  const lines = csvContent.split('\n').filter((l) => l.trim())
  const headers = lines[0].split(',').map((h) => h.trim())
  const entries: SuppressionEntry[] = []

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue
    const values = lines[i].split(',').map((v) => v.trim())

    const entry: SuppressionEntry = {
      reason: (values[3] as any) || 'user_request',
      createdAt: Date.now(),
      notes: values[4] || undefined
    }

    if (headers.includes('email') && values[0]) entry.email = values[0].toLowerCase()
    if (headers.includes('phone') && values[1]) entry.phone = values[1]
    if (headers.includes('domain') && values[2]) entry.domain = values[2].toLowerCase()
    if (headers.includes('expires_at') && values[5]) entry.expiresAt = parseInt(values[5])
    if (headers.includes('added_by') && values[6]) entry.addedBy = values[6]

    if (entry.email || entry.phone || entry.domain) entries.push(entry)
  }

  return entries
}

export function exportSuppressionCSV(): string {
  const headers = [
    'email',
    'phone',
    'domain',
    'reason',
    'created_at',
    'expires_at',
    'notes',
    'added_by'
  ]
  const rows = [headers.join(',')]
  rows.push(
    'example@example.com,temp,example.com,user_request,1722518400000,,test user,test@test.com'
  )
  rows.push('spam@spam.com,,spammonitor.com,spam,1722518400000,,automated,system')
  return rows.join('\n')
}

export async function cleanupExpiredSuppressions(): Promise<number> {
  const now = Date.now()
  const expired = await db
    .delete(suppressionList)
    .where(and(eq(suppressionList.expiresAt, 0), eq(suppressionList.expiresAt, now)))
  return expired.changes
}
