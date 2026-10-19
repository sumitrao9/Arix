import { describe, it, expect, vi } from 'vitest'

// crawler.ts pulls in the Drizzle client at module load for its DB-writing
// paths. extractLeadsFromHtml is pure, so the client is stubbed to keep this
// suite free of Electron/SQLite setup.
vi.mock('../db/client', () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({ where: vi.fn(() => ({ limit: vi.fn(async () => []) })) }))
    })),
    insert: vi.fn(() => ({ values: vi.fn(async () => undefined) }))
  }
}))

import { extractLeadsFromHtml } from './crawler'

const SOURCE = 'https://gurgaondental.in/contact'

const page = (body: string, head = '<title>Gurgaon Dental Care</title>'): string =>
  `<html><head>${head}</head><body>${body}</body></html>`

describe('extractLeadsFromHtml', () => {
  describe('regex capture-group regressions', () => {
    // Both of these regexes have zero capture groups, so the extractor's
    // original match[1] indexing threw a TypeError. executeCrawl catches and
    // records the throw as a per-URL error string, so every page containing a
    // real email silently produced zero leads instead of surfacing a crash.
    it('reads emails from a page without throwing', () => {
      const leads = extractLeadsFromHtml(
        page('<h1>Gurgaon Dental Care</h1><p>hello@gurgaondental.in</p>'),
        SOURCE
      )
      expect(leads).toHaveLength(1)
      expect(leads[0].email).toBe('hello@gurgaondental.in')
    })

    it('reads street addresses from a page without throwing', () => {
      const leads = extractLeadsFromHtml(
        page('<h1>Gurgaon Dental Care</h1><p>hi@gurgaondental.in</p><p>123 Sector Road</p>'),
        SOURCE
      )
      expect(leads[0].address).toContain('123 Sector Road')
    })
  })

  describe('never fabricates contact information', () => {
    it('leaves email empty when the page has none, rather than inventing one', () => {
      const leads = extractLeadsFromHtml(page('<h1>Gurgaon Dental Care</h1>'), SOURCE)

      expect(leads).toHaveLength(1)
      expect(leads[0].email).toBe('')
      // The specific address the old code would have synthesised.
      expect(leads[0].email).not.toBe('info@gurgaondental.in')
    })

    it('still records the business so it can be enriched or filtered later', () => {
      const leads = extractLeadsFromHtml(page('<h1>Gurgaon Dental Care</h1>'), SOURCE)
      expect(leads[0].businessName).toBe('Gurgaon Dental Care')
      expect(leads[0].website).toBe(SOURCE)
    })
  })

  describe('one page describes one business', () => {
    it('does not turn every heading into a separate lead', () => {
      const leads = extractLeadsFromHtml(
        page(
          `<h1>Gurgaon Dental Care</h1>
           <h2>Our Services</h2>
           <h3>Meet the Team</h3>
           <p>hello@gurgaondental.in</p>`
        ),
        SOURCE
      )

      expect(leads).toHaveLength(1)
      expect(leads.map((l) => l.businessName)).not.toContain('Our Services')
      expect(leads.map((l) => l.businessName)).not.toContain('Meet the Team')
    })

    it('emits one lead per distinct real email, sharing the business name', () => {
      const leads = extractLeadsFromHtml(
        page('<h1>Gurgaon Dental Care</h1><p>hello@gurgaondental.in ceo@gurgaondental.in</p>'),
        SOURCE
      )

      expect(leads).toHaveLength(2)
      expect(new Set(leads.map((l) => l.businessName))).toEqual(new Set(['Gurgaon Dental Care']))
      expect(leads.map((l) => l.email).sort()).toEqual([
        'ceo@gurgaondental.in',
        'hello@gurgaondental.in'
      ])
    })

    it('prefers structured data over the h1 for the business name', () => {
      const leads = extractLeadsFromHtml(
        page('<h1>Welcome!</h1><p>hi@x.in</p><script>{"businessName": "Acme Dental"}</script>'),
        SOURCE
      )
      expect(leads[0].businessName).toBe('Acme Dental')
    })
  })

  describe('noise filtering', () => {
    it('drops addresses belonging to site tooling rather than the business', () => {
      const leads = extractLeadsFromHtml(
        page(
          '<h1>Gurgaon Dental Care</h1><p>abc@sentry.io x@wixpress.com real@gurgaondental.in</p>'
        ),
        SOURCE
      )

      expect(leads.map((l) => l.email)).toEqual(['real@gurgaondental.in'])
    })
  })

  describe('scoring reflects only observed fields', () => {
    it('scores a page with email, phone and address above a bare one', () => {
      const rich = extractLeadsFromHtml(
        page('<h1>Gurgaon Dental Care</h1><p>hi@g.in +91 98765 43210</p><p>123 Sector Road</p>'),
        SOURCE
      )
      const bare = extractLeadsFromHtml(page('<h1>Gurgaon Dental Care</h1>'), SOURCE)

      expect(rich[0].enrichmentScore).toBeGreaterThan(bare[0].enrichmentScore)
      expect(bare[0].enrichmentScore).toBeLessThanOrEqual(100)
    })

    it('never exceeds 100', () => {
      const leads = extractLeadsFromHtml(
        page(
          '<h1>Gurgaon Dental Care</h1><p>hi@g.in +91 98765 43210</p><p>123 Sector Road</p><p>4.8 stars 220 reviews</p>'
        ),
        SOURCE
      )
      expect(leads[0].enrichmentScore).toBeLessThanOrEqual(100)
    })
  })
})
