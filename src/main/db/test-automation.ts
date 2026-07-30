import { AutomationService } from '../services/automation'
import { JobQueue } from '../job-queue'
import { db } from './client'
import { leads, emailAccounts, jobQueue } from './schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { todayString } from '../services/campaign'

const MOCK_HTML = `
<!DOCTYPE html>
<html>
<body>
  <h1>SY Growth Labs</h1>
  <p>Founded by Founder & CEO: Sarah Connor. We are a scaling enterprise team of 500+ employees.</p>
  <p>Email: sarah@sygrowth.local</p>
</body>
</html>
`

const originalFetch = global.fetch

async function runAutomationTest() {
  console.log('--- Starting Automation & Pipeline Verification Test ---')

  // 1. Mock fetch responses
  global.fetch = (async (url: string) => {
    console.log(`[Mock Fetch] Intercepted outbound request: ${url}`)
    return {
      ok: true,
      status: 200,
      headers: new Map(),
      arrayBuffer: async () => new TextEncoder().encode(MOCK_HTML).buffer
    } as any
  }) as any

  // 2. Clear tables
  await db.delete(leads)
  await db.delete(emailAccounts)
  await db.delete(jobQueue)

  // 3. Insert active email account
  const accountId = 'account-active-99'
  await db.insert(emailAccounts).values({
    id: accountId,
    email: 'hello@sygrowth.local',
    provider: 'gmail',
    authType: 'app_password',
    credentials: 'mock-encrypted-password',
    status: 'active',
    dailySendCount: 0,
    dailySendDate: todayString(),
    createdAt: Date.now(),
    updatedAt: Date.now()
  })

  // 4. Seed new lead
  const leadId = randomUUID()
  await db.insert(leads).values({
    id: leadId,
    businessName: 'SY Growth Labs',
    website: 'https://example.com',
    phone: '555-0199',
    rating: '4.8',
    reviewCount: 600,
    dedupeKey: 'sy-growth-labs-dedupe',
    createdAt: Date.now(),
    updatedAt: Date.now()
  })

  // 5. Initialize Queue & Register handlers
  const queue = new JobQueue()

  // Register handlers
  const { enrichLeadData } = await import('../services/enricher')
  queue.registerHandler('lead:enrich', async (payload: { leadId: string }) => {
    console.log(`[Test Worker] Running lead:enrich for: ${payload.leadId}`)
    await enrichLeadData(payload.leadId)
    await AutomationService.handleLeadEnriched(payload.leadId, queue)
  })

  // 6. Start the pipeline
  console.log('[Test] Triggering handleNewLead event...')
  await AutomationService.handleNewLead(leadId, queue)

  console.log('[Test] Starting worker polling...')
  queue.start(500) // poll every 500ms

  // Wait 2 seconds for worker to process lead:enrich and generate lead:outreach
  await new Promise((resolve) => setTimeout(resolve, 2000))
  queue.stop()

  // 7. Verify result in DB
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  const jobs = await db.select().from(jobQueue)

  console.log('[Test] Verify database state post-run:')
  console.log(`- Lead Score: ${lead.enrichmentScore}`)
  console.log(`- Total jobs in queue table: ${jobs.length}`)
  console.log(
    `- Job types:`,
    jobs.map((j) => `${j.type} (${j.status})`)
  )

  const outreachJob = jobs.find((j) => j.type === 'lead:outreach')

  if (!outreachJob) {
    throw new Error('Assertion failed: lead:outreach job was not generated for qualified lead')
  }

  if (outreachJob.status !== 'queued') {
    throw new Error(
      `Assertion failed: Expected outreach job status to be "queued" (got ${outreachJob.status})`
    )
  }

  global.fetch = originalFetch
  console.log('--- Automation & Pipeline Verification Test Passed ---')
  process.exit(0)
}

runAutomationTest().catch((err) => {
  console.error('Automation test failed:', err)
  global.fetch = originalFetch
  process.exit(1)
})
