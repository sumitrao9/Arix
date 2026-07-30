export const SIMILARITY_THRESHOLD = 0.7 // 70% match threshold

/**
 * Calculates string similarity using normalized Levenshtein Distance
 */
export function computeSimilarity(str1: string, str2: string): number {
  if (!str1 || !str2) return 0
  const s1 = str1.toLowerCase().trim()
  const s2 = str2.toLowerCase().trim()
  if (s1 === s2) return 1

  const m = s1.length
  const n = s2.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1, // Deletion
          dp[i][j - 1] + 1, // Insertion
          dp[i - 1][j - 1] + 1 // Substitution
        )
      }
    }
  }

  const distance = dp[m][n]
  const maxLength = Math.max(m, n)
  return 1 - distance / maxLength
}

/**
 * Extract main domain name from a URL
 */
export function extractDomain(url?: string | null): string | null {
  if (!url) return null
  try {
    const cleanUrl = url.startsWith('http') ? url : `https://${url}`
    const u = new URL(cleanUrl)
    const parts = u.hostname.split('.')
    return parts.length > 1 ? parts[parts.length - 2] : parts[0]
  } catch {
    return null
  }
}

/**
 * Extract domain name from an email address
 */
export function extractEmailDomain(email?: string | null): string | null {
  if (!email) return null
  const match = email.match(/@(.+)$/)
  return match ? match[1].toLowerCase() : null
}

export interface DuplicateMatch {
  leadId: string
  similarity: number
  matchType: 'businessName' | 'website' | 'emailDomain'
}

/**
 * Identify potential duplicates for a given lead in a list
 */
export function findDuplicates(
  lead: { id: string; businessName: string; website?: string | null; email?: string | null },
  otherLeads: Array<{
    id: string
    businessName: string
    website?: string | null
    email?: string | null
  }>,
  threshold = SIMILARITY_THRESHOLD
): DuplicateMatch[] {
  if (!lead || !otherLeads.length) return []

  const matches: DuplicateMatch[] = []

  otherLeads.forEach((other) => {
    if (lead.id === other.id) return

    let similarity = 0
    let matchType: DuplicateMatch['matchType'] | null = null

    // 1. Compare business names
    if (lead.businessName && other.businessName) {
      const nameSim = computeSimilarity(lead.businessName, other.businessName)
      if (nameSim > similarity) {
        similarity = nameSim
        matchType = 'businessName'
      }
    }

    // 2. Compare website domains
    if (lead.website && other.website) {
      const d1 = extractDomain(lead.website)
      const d2 = extractDomain(other.website)
      if (d1 && d2) {
        const domSim = computeSimilarity(d1, d2)
        if (domSim > similarity) {
          similarity = domSim
          matchType = 'website'
        }
      }
    }

    // 3. Compare email domains
    if (lead.email && other.email) {
      const ed1 = extractEmailDomain(lead.email)
      const ed2 = extractEmailDomain(other.email)
      if (ed1 && ed2 && ed1 === ed2) {
        similarity = Math.max(similarity, 0.95) // High weight matching email domains
        matchType = 'emailDomain'
      }
    }

    if (similarity >= threshold && matchType) {
      matches.push({
        leadId: other.id,
        similarity: parseFloat(similarity.toFixed(2)),
        matchType
      })
    }
  })

  return matches.sort((a, b) => b.similarity - a.similarity)
}

/**
 * Group duplicates in a list of leads
 */
export function findDuplicateGroups(leadsList: any[], threshold = SIMILARITY_THRESHOLD): any[][] {
  const groups: any[][] = []
  const processed = new Set<string>()

  for (let i = 0; i < leadsList.length; i++) {
    if (processed.has(leadsList[i].id)) continue

    const group = [leadsList[i]]
    processed.add(leadsList[i].id)

    for (let j = i + 1; j < leadsList.length; j++) {
      if (processed.has(leadsList[j].id)) continue

      const dupes = findDuplicates(leadsList[i], [leadsList[j]], threshold)
      if (dupes.length > 0) {
        group.push(leadsList[j])
        processed.add(leadsList[j].id)
      }
    }

    if (group.length > 1) {
      groups.push(group)
    }
  }

  return groups
}

/**
 * Merge multiple duplicate leads into a single master lead
 */
export function mergeLeads(leadGroup: any[]): any {
  if (leadGroup.length === 0) return null
  if (leadGroup.length === 1) return leadGroup[0]

  const sortedByAge = [...leadGroup].sort((a, b) => a.createdAt - b.createdAt)
  const primary = sortedByAge[0] // Oldest lead is primary

  const merged = {
    ...primary,
    id: primary.id,
    tags: [] as string[],
    history: [] as any[]
  }

  // 1. Merge tags uniquely
  const tagSet = new Set<string>()
  leadGroup.forEach((lead) => {
    if (lead.tags) {
      try {
        const parsed = typeof lead.tags === 'string' ? JSON.parse(lead.tags) : lead.tags
        if (Array.isArray(parsed)) parsed.forEach((t) => tagSet.add(t))
      } catch {}
    }
  })
  merged.tags = Array.from(tagSet)

  // 2. Merge history log chronologically
  const historyMap = new Map<number, any>()
  leadGroup.forEach((lead) => {
    if (lead.history) {
      try {
        const parsed = typeof lead.history === 'string' ? JSON.parse(lead.history) : lead.history
        if (Array.isArray(parsed)) {
          parsed.forEach((h) => {
            if (h.at) historyMap.set(h.at, h)
          })
        }
      } catch {}
    }
  })
  merged.history = Array.from(historyMap.values()).sort((a, b) => a.at - b.at)

  // 3. Append notes mentioning merged ID records
  const mergedIds = leadGroup
    .filter((l) => l.id !== primary.id)
    .map((l) => l.id)
    .join(', ')

  const mergeLogMsg = `[Merged duplicates: ${mergedIds}]`
  merged.notes = merged.notes ? `${merged.notes}\n${mergeLogMsg}` : mergeLogMsg

  // 4. Fill in missing details from other duplicates if primary is empty
  leadGroup.forEach((other) => {
    if (!merged.website && other.website) merged.website = other.website
    if (!merged.phone && other.phone) merged.phone = other.phone
    if (!merged.email && other.email) merged.email = other.email
    if (!merged.address && other.address) merged.address = other.address
    if (!merged.category && other.category) merged.category = other.category
  })

  return merged
}
