import { enrichLeadData } from '../services/enricher'
import { db } from './client'
import { leads } from './schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

const MOCK_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="author" content="SY Tech Group">
  <title>SY Tech Home</title>
</head>
<body>
  <h1>Welcome to SY Tech</h1>
  <p>Founded by CEO: John Doe in 2026. We are a fast-growing tech startup.</p>
  <p>For inquiries, email us at contact@sytech.local or support@sytech.local</p>
  <p>We use viewport meta for styling.</p>
</body>
</html>
`

// Mock global fetch safely
const originalFetch = global.fetch

async function runEnrichmentTest() {
  console.log('--- Starting Lead Enrichment & Scoring Test ---')

  // 1. Mock the native fetch response
  global.fetch = (async (url: string) => {
    console.log(`[Mock Fetch] Intercepted outbound request to: ${url}`)
    return {
      ok: true,
      status: 200,
      headers: new Map([['content-type', 'text/html']]),
      arrayBuffer: async () => {
        return new TextEncoder().encode(MOCK_HTML).buffer
      }
    } as any
  }) as any

  // 2. Clear previous test leads
  await db.delete(leads).where(eq(leads.dedupeKey, 'sy-tech-local-dedupe'))

  const leadId = randomUUID()
  const now = Date.now()

  // 3. Insert mock lead
  await db.insert(leads).values({
    id: leadId,
    businessName: 'Sy Tech Local',
    website: 'https://example.com',
    phone: '123-456-7890',
    email: 'info@sytech.local',
    rating: '4.8',
    reviewCount: 15,
    dedupeKey: 'sy-tech-local-dedupe',
    createdAt: now,
    updatedAt: now
  })

  console.log('[Test] Seeded mock lead into SQLite.')

  // 4. Run enrichment
  console.log('[Test] Triggering lead enrichment...')
  await enrichLeadData(leadId)

  // 5. Read back and verify results
  let lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  const decisionMaker = lead.decisionMaker ? JSON.parse(lead.decisionMaker) : null
  const tags = lead.tags ? JSON.parse(lead.tags) : []
  const history = lead.history ? JSON.parse(lead.history) : []

  console.log('[Test] Verify extraction results:')
  console.log(`- Company Size: ${lead.companySize}`)
  console.log(`- Decision Maker Name: ${decisionMaker?.name}`)
  console.log(`- Decision Maker Email: ${decisionMaker?.email}`)
  console.log(`- Score: ${lead.enrichmentScore}`)
  console.log(`- Enriched At: ${lead.enrichedAt}`)
  console.log(`- Scoring Version: ${lead.scoringVersion}`)
  console.log(`- History length: ${history.length}`)
  console.log(`- Evaluated Tags:`, tags)

  // Assertions
  if (lead.companySize !== 'small') {
    throw new Error(`Assertion failed: Expected company size "small" (got ${lead.companySize})`)
  }
  if (decisionMaker?.name !== 'SY Tech Group' && decisionMaker?.name !== 'John Doe') {
    throw new Error(
      `Assertion failed: Expected decision maker "SY Tech Group" or "John Doe" (got ${decisionMaker?.name})`
    )
  }
  if (tags.length === 0) {
    throw new Error('Assertion failed: Tags list is empty')
  }
  if (!lead.enrichedAt || lead.scoringVersion !== 'v1') {
    throw new Error('Assertion failed: Enrichment metadata (enrichedAt, scoringVersion) not set')
  }

  // 6. Test Idempotency (calling again should not duplicate tags or history events)
  console.log('[Test] Re-running enrichment to check idempotency...')
  await enrichLeadData(leadId)

  const reEnrichedLead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  const reHistory = reEnrichedLead.history ? JSON.parse(reEnrichedLead.history) : []

  console.log(`- Re-enriched History length: ${reHistory.length}`)
  if (reHistory.length !== history.length) {
    throw new Error(
      `Idempotency Assertion failed: History length increased from ${history.length} to ${reHistory.length}`
    )
  }

  console.log('[Test] Success: Enrichment is fully idempotent.')

  // Restore fetch
  global.fetch = originalFetch
  console.log('--- Lead Enrichment & Scoring Test Passed ---')
  process.exit(0)
}

runEnrichmentTest().catch((err) => {
  console.error('Enrichment test crashed:', err)
  global.fetch = originalFetch
  process.exit(1)
})
