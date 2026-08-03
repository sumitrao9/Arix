import { describe, it, expect } from 'vitest'
import {
  scoreToPriority,
  calculateOpportunityScore,
  evaluateTags,
  SCORING_VERSION
} from './scoring'

describe('scoring.ts', () => {
  it('returns SCORING_VERSION', () => {
    expect(SCORING_VERSION).toBe('v2')
  })

  describe('scoreToPriority', () => {
    it('maps scores >= 80 to A', () => {
      expect(scoreToPriority(80)).toBe('A')
      expect(scoreToPriority(100)).toBe('A')
    })

    it('maps scores >= 55 to B', () => {
      expect(scoreToPriority(55)).toBe('B')
      expect(scoreToPriority(79)).toBe('B')
    })

    it('maps scores >= 30 to C', () => {
      expect(scoreToPriority(30)).toBe('C')
      expect(scoreToPriority(54)).toBe('C')
    })

    it('maps scores < 30 to D', () => {
      expect(scoreToPriority(0)).toBe('D')
      expect(scoreToPriority(29)).toBe('D')
    })
  })

  describe('calculateOpportunityScore', () => {
    it('returns a score >= 0 for empty lead', () => {
      const score = calculateOpportunityScore({})
      expect(score).toBeGreaterThanOrEqual(0)
    })

    it('adds base points for website presence', () => {
      const score = calculateOpportunityScore({ website: 'https://example.com' })
      expect(score).toBeGreaterThanOrEqual(10)
    })

    it('adds points for missing email', () => {
      const score = calculateOpportunityScore({ email: '' })
      expect(score).toBeGreaterThanOrEqual(20)
    })

    it('adds points for missing phone', () => {
      const score = calculateOpportunityScore({ phone: '' })
      expect(score).toBeGreaterThanOrEqual(8)
    })

    it('adds points for low review count', () => {
      const score = calculateOpportunityScore({ reviewCount: 5 })
      expect(score).toBeGreaterThanOrEqual(15)
    })

    it('reduces points for high reviews but score may still be positive', () => {
      const score = calculateOpportunityScore({ reviewCount: 200 })
      expect(score).toBeGreaterThanOrEqual(-5)
    })

    it('clamps score between 0 and 100', () => {
      const lead = {
        website: 'https://example.com',
        email: '',
        phone: '',
        reviewCount: 5,
        rating: 2,
        companySize: 'solo' as const,
        customFields: JSON.stringify({ aiEnrichment: { personalizedObservation: 'test' } })
      }
      const score = calculateOpportunityScore(lead)
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(100)
    })
  })

  describe('evaluateTags', () => {
    it('returns No Website when no website present', () => {
      const tags = evaluateTags({})
      expect(tags).toContain('No Website')
    })

    it('returns Has Website when website present', () => {
      const tags = evaluateTags({ website: 'https://example.com' })
      expect(tags).toContain('Has Website')
    })

    it('returns No Email Found when no email', () => {
      const tags = evaluateTags({ email: '' })
      expect(tags).toContain('No Email Found')
    })

    it('returns Personal Email for non-role email', () => {
      const tags = evaluateTags({ email: 'john.doe@company.com' })
      expect(tags).toContain('Personal Email')
    })

    it('returns Role Email for role-based email', () => {
      const tags = evaluateTags({ email: 'info@company.com' })
      expect(tags).toContain('Role Email (Low Quality)')
    })

    it('returns Low Reviews for < 20 reviews', () => {
      const tags = evaluateTags({ reviewCount: 10 })
      expect(tags).toContain('Low Reviews')
    })

    it('returns High Reviews for >= 150 reviews', () => {
      const tags = evaluateTags({ reviewCount: 200 })
      expect(tags).toContain('High Reviews')
    })

    it('returns Poor Rating for < 3.5', () => {
      const tags = evaluateTags({ rating: 3 })
      expect(tags).toContain('Poor Rating')
    })

    it('returns Top Rated for >= 4.5', () => {
      const tags = evaluateTags({ rating: 4.8 })
      expect(tags).toContain('Top Rated')
    })

    it('returns Solo Operator for solo company size', () => {
      const tags = evaluateTags({ companySize: 'solo' })
      expect(tags).toContain('Solo Operator')
    })

    it('returns AI Enriched when aiEnrichment present', () => {
      const tags = evaluateTags({
        customFields: JSON.stringify({ aiEnrichment: { personalizedObservation: 'test' } })
      })
      expect(tags).toContain('AI Enriched')
    })

    it('returns hot/cold lead tags based on score', () => {
      const coldTags = evaluateTags({
        email: 'john@company.com',
        phone: '555-1234',
        reviewCount: 0,
        rating: 5,
        companySize: 'enterprise',
        customFields: JSON.stringify({})
      })
      expect(coldTags).toContain('❄️ Cold Lead')

      const hotTags = evaluateTags({
        website: 'https://example.com',
        email: '',
        phone: '',
        reviewCount: 5,
        rating: 2,
        companySize: 'solo',
        customFields: JSON.stringify({
          websiteQuality: {
            checked: true,
            hasSSL: false,
            isMobileFriendly: false,
            speed: 'WARNING'
          },
          aiEnrichment: { personalizedObservation: 'test' }
        })
      })
      expect(hotTags).toContain('🔥 Hot Lead')
    })
  })
})
