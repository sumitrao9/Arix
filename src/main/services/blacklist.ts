import { db } from '../db/client'
import { blacklist } from '../db/schema'
import { eq, or, and } from 'drizzle-orm'

/**
 * Check if a specific value is blacklisted in SQLite database.
 * Supports exact matches and checks email domains automatically.
 */
export async function isBlacklisted(
  type: 'email' | 'domain' | 'phone',
  value: string
): Promise<boolean> {
  const cleanVal = value.trim().toLowerCase()
  if (!cleanVal) return false

  // 1. Exact Match Check
  const exactMatches = await db
    .select()
    .from(blacklist)
    .where(and(eq(blacklist.matchType, type), eq(blacklist.value, cleanVal)))

  if (exactMatches.length > 0) return true

  // 2. Specialized checks: If matching an email, check its domain too
  if (type === 'email') {
    const match = cleanVal.match(/@(.+)$/)
    if (match) {
      const emailDomain = match[1]
      const domainMatches = await db
        .select()
        .from(blacklist)
        .where(
          and(
            eq(blacklist.matchType, 'domain'),
            or(eq(blacklist.value, emailDomain), eq(blacklist.value, `@${emailDomain}`))
          )
        )
      if (domainMatches.length > 0) return true
    }
  }

  // 3. Specialized checks: If matching a domain, check variations (with/without leading @)
  if (type === 'domain') {
    const alternateVal = cleanVal.startsWith('@') ? cleanVal.slice(1) : `@${cleanVal}`
    const altMatches = await db
      .select()
      .from(blacklist)
      .where(and(eq(blacklist.matchType, 'domain'), eq(blacklist.value, alternateVal)))
    if (altMatches.length > 0) return true
  }

  return false
}

/**
 * Add a value to the blacklist
 */
export async function addBlacklistEntry(
  type: 'email' | 'domain' | 'phone',
  value: string,
  reason = 'Manual entry'
): Promise<void> {
  const cleanVal = value.trim().toLowerCase()
  if (!cleanVal) return

  const exists = await isBlacklisted(type, cleanVal)
  if (exists) return

  await db.insert(blacklist).values({
    id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    matchType: type,
    value: cleanVal,
    reason,
    createdAt: Date.now()
  })
}
