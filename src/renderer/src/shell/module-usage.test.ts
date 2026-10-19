import { describe, it, expect } from 'vitest'
import {
  decayWeight,
  scoreModule,
  recordVisit,
  rankModules,
  pruneUsage,
  HALF_LIFE_MS,
  MAX_AGE_MS,
  MAX_VISITS_PER_MODULE,
  type UsageMap
} from './module-usage'

const NOW = 1_700_000_000_000
const days = (n: number) => n * 24 * 60 * 60 * 1000

describe('decayWeight', () => {
  it('is 1 for a visit happening now', () => {
    expect(decayWeight(0)).toBe(1)
  })

  it('halves every half-life', () => {
    expect(decayWeight(HALF_LIFE_MS)).toBeCloseTo(0.5, 6)
    expect(decayWeight(HALF_LIFE_MS * 2)).toBeCloseTo(0.25, 6)
  })
})

describe('scoreModule', () => {
  it('scores an unknown module zero', () => {
    expect(scoreModule(undefined, NOW)).toBe(0)
    expect(scoreModule({ visits: [] }, NOW)).toBe(0)
  })

  it('ignores visits past the max age', () => {
    expect(scoreModule({ visits: [NOW - MAX_AGE_MS - 1] }, NOW)).toBe(0)
  })

  it('accumulates across visits', () => {
    expect(scoreModule({ visits: [NOW, NOW] }, NOW)).toBeCloseTo(2, 6)
  })
})

describe('rankModules', () => {
  it('prefers recent use over stale bulk use', () => {
    // 'old' was opened far more, but months ago; 'fresh' was opened today.
    const map: UsageMap = {
      old: { visits: Array.from({ length: 20 }, () => NOW - days(60)) },
      fresh: { visits: [NOW - days(1), NOW] }
    }
    expect(rankModules(map, NOW)[0]).toBe('fresh')
  })

  it('respects limit, eligibility and exclusions', () => {
    const map: UsageMap = {
      a: { visits: [NOW] },
      b: { visits: [NOW] },
      gone: { visits: [NOW] }
    }
    const eligible = new Set(['a', 'b'])
    expect(rankModules(map, NOW, { eligible })).toEqual(['a', 'b'])
    expect(rankModules(map, NOW, { eligible, exclude: new Set(['a']) })).toEqual(['b'])
    expect(rankModules(map, NOW, { eligible, limit: 1 })).toHaveLength(1)
  })

  it('omits modules with no surviving visits', () => {
    const map: UsageMap = { stale: { visits: [NOW - MAX_AGE_MS - 1] } }
    expect(rankModules(map, NOW)).toEqual([])
  })

  it('breaks ties deterministically', () => {
    const map: UsageMap = { zebra: { visits: [NOW] }, apple: { visits: [NOW] } }
    expect(rankModules(map, NOW)).toEqual(['apple', 'zebra'])
  })
})

describe('recordVisit', () => {
  it('appends without mutating the input', () => {
    const map: UsageMap = { leads: { visits: [NOW - 1000] } }
    const next = recordVisit(map, 'leads', NOW)
    expect(map.leads.visits).toHaveLength(1)
    expect(next.leads.visits).toEqual([NOW - 1000, NOW])
  })

  it('caps stored visits so the record cannot grow forever', () => {
    let map: UsageMap = {}
    for (let i = 0; i < MAX_VISITS_PER_MODULE + 25; i++) map = recordVisit(map, 'leads', NOW + i)
    expect(map.leads.visits).toHaveLength(MAX_VISITS_PER_MODULE)
    // the newest visits are the ones kept
    expect(map.leads.visits.at(-1)).toBe(NOW + MAX_VISITS_PER_MODULE + 24)
  })
})

describe('pruneUsage', () => {
  it('drops fully-expired modules and keeps live ones', () => {
    const map: UsageMap = {
      dead: { visits: [NOW - MAX_AGE_MS - 1] },
      alive: { visits: [NOW - days(1)] }
    }
    const out = pruneUsage(map, NOW)
    expect(Object.keys(out)).toEqual(['alive'])
  })
})
