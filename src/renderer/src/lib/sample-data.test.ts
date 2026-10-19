import { describe, it, expect } from 'vitest'
import { randomInt, pickRandom, randomPortionOf, SAMPLE_DATA_KEYS } from './sample-data'

describe('randomInt', () => {
  it('stays within the inclusive range', () => {
    for (let i = 0; i < 200; i++) {
      const n = randomInt(5, 8)
      expect(n).toBeGreaterThanOrEqual(5)
      expect(n).toBeLessThanOrEqual(8)
      expect(Number.isInteger(n)).toBe(true)
    }
  })

  it('handles a single-value range', () => {
    expect(randomInt(3, 3)).toBe(3)
  })
})

describe('pickRandom', () => {
  it('always returns an element of the input', () => {
    const items = ['a', 'b', 'c']
    for (let i = 0; i < 50; i++) {
      expect(items).toContain(pickRandom(items))
    }
  })
})

describe('randomPortionOf', () => {
  it('stays within the requested percentage band', () => {
    for (let i = 0; i < 200; i++) {
      const n = randomPortionOf(1000, 0.4, 0.7)
      expect(n).toBeGreaterThanOrEqual(400)
      expect(n).toBeLessThanOrEqual(700)
    }
  })
})

describe('SAMPLE_DATA_KEYS', () => {
  it('never includes user-authored config keys', () => {
    const keys = SAMPLE_DATA_KEYS.map((s) => s.storageKey)
    // Call scripts and DM automation rules are real user config that happens
    // to live alongside sample records in the same panels -- clearing them
    // would destroy work, not demo data.
    expect(keys).not.toContain('arix-call-scripts')
    expect(keys).not.toContain('arix-social-dms')
  })
})
