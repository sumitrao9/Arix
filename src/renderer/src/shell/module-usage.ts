/**
 * Usage-driven module ranking.
 *
 * Arix ships 85 modules and previously showed all of them flat in the sidebar,
 * so every feature competed for attention equally. Rather than removing
 * features, we learn which ones this user actually reaches for and float those
 * to the top; everything else stays one expand or one search away.
 *
 * Scoring is recency-weighted frequency: a module opened often but not for
 * months should lose to one opened a few times this week.
 */

export const USAGE_KEY = 'arix-module-usage-v1'
export const HALF_LIFE_MS = 7 * 24 * 60 * 60 * 1000 // a week
/** Visits older than this contribute nothing and are pruned. */
export const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000
/** Cap stored timestamps per module so the record cannot grow without bound. */
export const MAX_VISITS_PER_MODULE = 50

export interface UsageRecord {
  /** Timestamps of recent opens, newest last. */
  visits: number[]
}

export type UsageMap = Record<string, UsageRecord>

/**
 * Exponential decay: a visit is worth 1.0 now, 0.5 after one half-life.
 */
export function decayWeight(ageMs: number): number {
  if (ageMs <= 0) return 1
  return Math.pow(0.5, ageMs / HALF_LIFE_MS)
}

export function scoreModule(record: UsageRecord | undefined, now: number): number {
  if (!record?.visits?.length) return 0
  let total = 0
  for (const t of record.visits) {
    const age = now - t
    if (age > MAX_AGE_MS) continue
    total += decayWeight(age)
  }
  return total
}

export function recordVisit(map: UsageMap, moduleId: string, now: number): UsageMap {
  const existing = map[moduleId]?.visits ?? []
  const visits = [...existing, now]
    .filter((t) => now - t <= MAX_AGE_MS)
    .slice(-MAX_VISITS_PER_MODULE)
  return { ...map, [moduleId]: { visits } }
}

/**
 * Highest-scoring modules first. `eligible` restricts the result to ids that
 * still exist in the registry, so a renamed or removed module cannot linger.
 * Ties break alphabetically to keep ordering stable between renders.
 */
export function rankModules(
  map: UsageMap,
  now: number,
  options: { limit?: number; eligible?: Set<string>; exclude?: Set<string> } = {}
): string[] {
  const { limit, eligible, exclude } = options
  return Object.keys(map)
    .filter((id) => (eligible ? eligible.has(id) : true))
    .filter((id) => !exclude?.has(id))
    .map((id) => ({ id, score: scoreModule(map[id], now) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limit ?? Infinity)
    .map((x) => x.id)
}

/** Drops modules whose visits have all aged out. */
export function pruneUsage(map: UsageMap, now: number): UsageMap {
  const out: UsageMap = {}
  for (const [id, rec] of Object.entries(map)) {
    const visits = (rec?.visits ?? []).filter((t) => now - t <= MAX_AGE_MS)
    if (visits.length) out[id] = { visits }
  }
  return out
}

// --- storage boundary ------------------------------------------------------

export function loadUsage(): UsageMap {
  try {
    const raw = localStorage.getItem(USAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const out: UsageMap = {}
    for (const [id, rec] of Object.entries(parsed as Record<string, unknown>)) {
      const visits = (rec as UsageRecord)?.visits
      if (Array.isArray(visits)) out[id] = { visits: visits.filter((t) => typeof t === 'number') }
    }
    return out
  } catch {
    return {}
  }
}

export function saveUsage(map: UsageMap): void {
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota or private mode - ranking simply stays where it was */
  }
}

/** Records an open and persists it. Safe to call on every module activation. */
export function trackModuleOpen(moduleId: string, now: number = Date.now()): void {
  if (!moduleId) return
  saveUsage(pruneUsage(recordVisit(loadUsage(), moduleId, now), now))
}
