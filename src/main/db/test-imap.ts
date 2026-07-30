import { syncImapInbox } from '../services/imap-sync'
import { db } from './client'
import { emailAccounts, leads, messages, threads } from './schema'
import { eq } from 'drizzle-orm'
import { ImapFlow } from 'imapflow'
import { todayString } from '../services/campaign'
import { EncryptionService } from '../services/encryption'
// Mock EncryptionService to bypass Electron safeStorage during local tests
EncryptionService.decrypt = (val: string) => val
EncryptionService.encrypt = (val: string) => val

// Mock ImapFlow prototype methods directly for isolated localized tests
;(ImapFlow.prototype as any).connect = async function () {
  console.log('[Mock IMAP] Connected.')
}
;(ImapFlow.prototype as any).logout = async function () {
  console.log('[Mock IMAP] Logged out.')
}
;(ImapFlow.prototype as any).getMailboxLock = async function () {
  return { release: () => {} } as any
}
;(ImapFlow.prototype as any).listMessages = async function* () {
  console.log('[Mock IMAP] Returning mock inbound reply...')
  yield {
    uid: 42,
    envelope: {
      subject: 'Re: Partnership Proposal',
      inReplyTo: 'proposal-msg-id-123',
      from: [{ address: 'customer@reply.local' }]
    }
  } as any
}

async function runImapSyncTest() {
  console.log('--- Starting IMAP Sync & Reply Parser Test ---')

  // 1. Clear previous test records
  await db.delete(emailAccounts)
  await db.delete(leads)
  await db.delete(messages)
  await db.delete(threads)

  // 2. Insert mock active mailbox
  const accountId = 'mailbox-test-99'
  await db.insert(emailAccounts).values({
    id: accountId,
    email: 'outreach@test.local',
    provider: 'gmail',
    authType: 'app_password',
    credentials: JSON.stringify({ pass: 'password123' }), // mock credential format
    status: 'active',
    dailySendCount: 0,
    dailySendDate: todayString(),
    lastSyncUid: 10, // old UID
    createdAt: Date.now(),
    updatedAt: Date.now()
  })

  // 3. Insert mock lead
  const leadId = 'lead-replied-777'
  await db.insert(leads).values({
    id: leadId,
    businessName: 'Mock Reply Corp',
    website: 'https://mockreply.local',
    email: 'customer@reply.local', // matches mock sender address
    status: 'Sent', // currently in outreach
    dedupeKey: 'mock-reply-corp-dedupe',
    createdAt: Date.now(),
    updatedAt: Date.now()
  })

  console.log('[Test] Database setup complete. Running IMAP synchronization...')

  // 4. Trigger Sync
  const result = await syncImapInbox(accountId)
  console.log(`- Sync result: ok=${result.ok}, count=${result.count}`)

  // 5. Read back database and assert
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  const account = (await db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId)))[0]
  const listMessages = await db.select().from(messages)
  const listThreads = await db.select().from(threads)

  console.log('[Test] Verify database state post-sync:')
  console.log(`- Lead status: ${lead.status}`)
  console.log(`- Mailbox lastSyncUid: ${account.lastSyncUid}`)
  console.log(`- Total threads written: ${listThreads.length}`)
  console.log(`- Total messages written: ${listMessages.length}`)

  if (lead.status !== 'Replied') {
    throw new Error(
      `Assertion failed: Expected lead status to update to "Replied" (got ${lead.status})`
    )
  }

  if (account.lastSyncUid !== 42) {
    throw new Error(
      `Assertion failed: Expected lastSyncUid to update to 42 (got ${account.lastSyncUid})`
    )
  }

  if (listMessages.length === 0 || listThreads.length === 0) {
    throw new Error('Assertion failed: Thread/Message history was not persisted in database')
  }

  console.log('--- IMAP Sync & Reply Parser Test Passed ---')
  process.exit(0)
}

runImapSyncTest().catch((err) => {
  console.error('IMAP sync test failed:', err)
  process.exit(1)
})
