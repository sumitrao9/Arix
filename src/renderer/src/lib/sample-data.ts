/**
 * Shared helpers for panels that generate sample/demo records because no real
 * backend exists yet (Calls, Social, Deliverability, Campaigns Analytics).
 *
 * Before this, each panel hand-rolled its own `Math.floor(Math.random() * X)
 * + Y` arithmetic inline -- functionally fine, but four different places to
 * read and no way to tell "this app has fake data in it" or clear it in one
 * action. This centralizes the random-generation primitives and keeps a
 * registry of exactly which localStorage keys hold fabricated records, so a
 * user (or a future onboarding flow) can wipe every panel's sample data
 * without hunting through each one individually.
 *
 * Scope note: only keys holding 100%-fabricated records belong in
 * SAMPLE_DATA_KEYS. A panel's *real* user-authored config living alongside
 * its sample records (e.g. Calls' saved call scripts, Social's DM automation
 * rules) must never be listed here -- clearing it would destroy real work,
 * not demo data.
 */

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

/** A random percentage of `total`, clamped between minPct and maxPct (0-1). */
export function randomPortionOf(total: number, minPct: number, maxPct: number): number {
  return Math.floor(total * (minPct + Math.random() * (maxPct - minPct)))
}

export interface SampleDataSource {
  /** Shown in the "clear all sample data" control. */
  label: string
  storageKey: string
}

export const SAMPLE_DATA_KEYS: SampleDataSource[] = [
  { label: 'Call logs', storageKey: 'arix-call-logs' },
  { label: 'Social mentions', storageKey: 'arix-social-mentions' },
  { label: 'Social profiles', storageKey: 'arix-social-profiles' },
  { label: 'Domain reputation', storageKey: 'arix-domain-reputation' },
  { label: 'Warm-up progress', storageKey: 'arix-warmup-progress' },
  { label: 'Bounce records', storageKey: 'arix-bounce-records' },
  { label: 'Campaign analytics', storageKey: 'arix-campaign-analytics' }
]

export function hasSampleData(): boolean {
  return SAMPLE_DATA_KEYS.some((s) => {
    try {
      const raw = localStorage.getItem(s.storageKey)
      return !!raw && raw !== '[]' && raw !== 'null'
    } catch {
      return false
    }
  })
}

/** Clears every registered sample-data key. Leaves unrelated app data untouched. */
export function clearAllSampleData(): void {
  for (const s of SAMPLE_DATA_KEYS) {
    try {
      localStorage.removeItem(s.storageKey)
    } catch {
      /* storage unavailable - nothing to clear */
    }
  }
}
