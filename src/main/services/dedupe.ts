export const SIMILARITY_THRESHOLD = 0.7 // 70% match threshold

/**
 * Calculates string similarity using Jaro-Winkler Distance (best for names)
 */
export function computeSimilarity(s1: string, s2: string): number {
  if (!s1 || !s2) return 0
  const str1 = s1.toLowerCase().trim()
  const str2 = s2.toLowerCase().trim()

  if (str1 === str2) return 1.0
  if (str1.length === 0 || str2.length === 0) return 0.0

  const len1 = str1.length
  const len2 = str2.length

  // Maximum distance between matching characters
  const matchWindow = Math.max(0, Math.floor(Math.max(len1, len2) / 2) - 1)

  const matches1 = new Array(len1).fill(false)
  const matches2 = new Array(len2).fill(false)

  let m = 0 // matches

  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchWindow)
    const end = Math.min(len2, i + matchWindow + 1)

    for (let j = start; j < end; j++) {
      if (!matches2[j] && str1[i] === str2[j]) {
        matches1[i] = true
        matches2[j] = true
        m++
        break
      }
    }
  }

  if (m === 0) return 0.0

  // Count transpositions
  let t = 0
  let k = 0
  for (let i = 0; i < len1; i++) {
    if (matches1[i]) {
      while (k < len2 && !matches2[k]) k++
      if (k < len2 && str1[i] !== str2[k]) t++
      k++
    }
  }
  t = t / 2

  const jaro = (m / len1 + m / len2 + (m - t) / m) / 3.0

  // Winkler modification (scaling factor 0.1, max 4 prefix characters)
  let prefix = 0
  for (let i = 0; i < Math.min(4, len1, len2); i++) {
    if (str1[i] === str2[i]) {
      prefix++
    } else {
      break
    }
  }

  return jaro + prefix * 0.1 * (1.0 - jaro)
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

export interface DuplicateCandidate {
  id: string
  lead1: { id: string; name: string; website: string; email: string }
  lead2: { id: string; name: string; website: string; email: string }
  similarity: number
  matchFields: string[]
  suggested: 'merge' | 'keep-both' | 'review'
}

const MATCH_FIELD_LABELS: Record<DuplicateMatch['matchType'], string> = {
  businessName: 'Business Name',
  website: 'Website',
  emailDomain: 'Email Domain'
}

/**
 * Convert grouped duplicate leads into flat, pairwise UI candidates with a
 * real similarity score and matched-field labels for each pair.
 */
export function buildDuplicateCandidates(
  groups: any[][],
  threshold = SIMILARITY_THRESHOLD
): DuplicateCandidate[] {
  const candidates: DuplicateCandidate[] = []

  for (const group of groups) {
    for (let i = 0; i < group.length - 1; i++) {
      const lead1 = group[i]
      const lead2 = group[i + 1]
      const matches = findDuplicates(lead1, [lead2], threshold)
      if (matches.length === 0) continue

      const best = matches[0]
      const matchFields = Array.from(new Set(matches.map((m) => MATCH_FIELD_LABELS[m.matchType])))
      const similarityPct = Math.round(best.similarity * 100)

      candidates.push({
        id: `${lead1.id}-${lead2.id}`,
        lead1: {
          id: lead1.id,
          name: lead1.businessName || '',
          website: lead1.website || '',
          email: lead1.email || ''
        },
        lead2: {
          id: lead2.id,
          name: lead2.businessName || '',
          website: lead2.website || '',
          email: lead2.email || ''
        },
        similarity: similarityPct,
        matchFields,
        suggested: similarityPct >= 85 ? 'merge' : similarityPct >= 70 ? 'review' : 'keep-both'
      })
    }
  }

  return candidates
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
      } catch (e) {
        console.error('[Dedupe] Failed to parse lead tags:', e)
      }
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
      } catch (e) {
        console.error('[Dedupe] Failed to parse lead history:', e)
      }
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
