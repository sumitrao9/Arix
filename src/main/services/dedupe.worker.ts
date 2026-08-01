import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'

if (isMainThread) {
  throw new Error('dedupe.worker.ts must be run as a worker thread')
}

interface WorkerInput {
  leads: Array<{
    id: string
    businessName: string
    website?: string | null
    email?: string | null
  }>
  threshold?: number
}

interface DuplicateGroupResult {
  leadIds: string[]
  similarity: number
  matchType: string
}

const SIMILARITY_THRESHOLD = 0.7

parentPort?.on('message', (input: WorkerInput) => {
  try {
    const groups = findDuplicateGroups(input.leads, input.threshold || SIMILARITY_THRESHOLD)
    const result: DuplicateGroupResult[] = groups.map((group) => {
      const first = group[0]
      const second = group[1]
      let similarity = 0
      let matchType = 'businessName'
      if (first.businessName && second.businessName) {
        const nameSim = computeSimilarity(first.businessName, second.businessName)
        if (nameSim > similarity) {
          similarity = nameSim
          matchType = 'businessName'
        }
      }
      if (first.website && second.website) {
        const d1 = extractDomain(first.website)
        const d2 = extractDomain(second.website)
        if (d1 && d2) {
          const domSim = computeSimilarity(d1, d2)
          if (domSim > similarity) {
            similarity = domSim
            matchType = 'website'
          }
        }
      }
      if (first.email && second.email) {
        const ed1 = extractEmailDomain(first.email)
        const ed2 = extractEmailDomain(second.email)
        if (ed1 && ed2 && ed1 === ed2) {
          similarity = Math.max(similarity, 0.95)
          matchType = 'emailDomain'
        }
      }
      return {
        leadIds: group.map((l) => l.id),
        similarity: parseFloat(similarity.toFixed(2)),
        matchType
      }
    })
    parentPort?.postMessage({ ok: true, result })
  } catch (error: any) {
    parentPort?.postMessage({ ok: false, error: error?.message || String(error) })
  }
})

function computeSimilarity(s1: string, s2: string): number {
  if (!s1 || !s2) return 0
  const str1 = s1.toLowerCase().trim()
  const str2 = s2.toLowerCase().trim()
  if (str1 === str2) return 1.0
  if (str1.length === 0 || str2.length === 0) return 0.0
  const len1 = str1.length
  const len2 = str2.length
  const matchWindow = Math.max(0, Math.floor(Math.max(len1, len2) / 2) - 1)
  const matches1 = new Array(len1).fill(false)
  const matches2 = new Array(len2).fill(false)
  let m = 0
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
  let prefix = 0
  for (let i = 0; i < Math.min(4, len1, len2); i++) {
    if (str1[i] === str2[i]) prefix++
    else break
  }
  return jaro + prefix * 0.1 * (1.0 - jaro)
}

function extractDomain(url?: string | null): string | null {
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

function extractEmailDomain(email?: string | null): string | null {
  if (!email) return null
  const match = email.match(/@(.+)$/)
  return match ? match[1].toLowerCase() : null
}

function findDuplicateGroups(leadsList: any[], threshold = SIMILARITY_THRESHOLD): any[][] {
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

function findDuplicates(
  lead: { id: string; businessName: string; website?: string | null; email?: string | null },
  otherLeads: Array<{
    id: string
    businessName: string
    website?: string | null
    email?: string | null
  }>,
  threshold = SIMILARITY_THRESHOLD
): any[] {
  if (!lead || !otherLeads.length) return []

  const matches: any[] = []

  otherLeads.forEach((other) => {
    if (lead.id === other.id) return

    let similarity = 0
    let matchType: string | null = null

    if (lead.businessName && other.businessName) {
      const nameSim = computeSimilarity(lead.businessName, other.businessName)
      if (nameSim > similarity) {
        similarity = nameSim
        matchType = 'businessName'
      }
    }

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

    if (lead.email && other.email) {
      const ed1 = extractEmailDomain(lead.email)
      const ed2 = extractEmailDomain(other.email)
      if (ed1 && ed2 && ed1 === ed2) {
        similarity = Math.max(similarity, 0.95)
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
