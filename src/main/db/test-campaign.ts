import { rampLimitFor, todayString, CampaignService } from '../services/campaign'
import { db } from './client'
import { emailAccounts, blacklist } from './schema'

async function runCampaignTest() {
  console.log('--- Starting Campaigns & Outreach Test ---')

  // 1. Verify warm-up calculation
  const newAccount = { createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000 } // 2 days old
  const oldAccount = { createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000 } // 30 days old

  const newLimit = rampLimitFor(newAccount)
  const oldLimit = rampLimitFor(oldAccount)

  console.log(`- 2-day-old limit (Warmup): ${newLimit}`)
  console.log(`- 30-day-old limit (Full): ${oldLimit}`)

  if (newLimit >= oldLimit) {
    throw new Error('Assertion failed: Ramping limit did not scale down for new accounts')
  }

  // 2. Clear email accounts and blacklists
  await db.delete(emailAccounts)
  await db.delete(blacklist)

  // 3. Insert mock account (using mocked credentials)
  const mockId = 'account-test-123'
  await db.insert(emailAccounts).values({
    id: mockId,
    email: 'outreach@test.local',
    provider: 'gmail',
    authType: 'app_password',
    credentials: 'mock-encrypted-value', // simulated encrypted string
    status: 'active',
    dailySendCount: 0,
    dailySendDate: todayString(),
    createdAt: Date.now(),
    updatedAt: Date.now()
  })

  // 4. Test blacklist interception
  console.log('[Test] Blacklisting spammy-receiver.local...')
  await db.insert(blacklist).values({
    id: 'bl-test',
    matchType: 'email',
    value: 'spammy-receiver.local',
    createdAt: Date.now()
  })

  const result = await CampaignService.sendOutreachEmail(mockId, {
    to: 'spammy-receiver.local',
    subject: 'Outreach Test',
    body: 'Hello!'
  })

  console.log(`- Blocked status: ${result.ok === false && result.blacklisted === true}`)
  if (result.ok || !result.blacklisted) {
    throw new Error('Assertion failed: Blacklisted email was not intercepted during outreach send')
  }

  console.log('--- Campaigns & Outreach Test Passed ---')
  process.exit(0)
}

runCampaignTest().catch((err) => {
  console.error('Campaign test failed:', err)
  process.exit(1)
})
