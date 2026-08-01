import { MailEngine } from '../services/mail-engine'
import { db } from './client'
import { emailAccounts, leads, messages, threads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EncryptionService } from '../services/encryption'
import { ProviderBase } from '../services/providers/provider-base'
import { todayString } from '../services/campaign'
import type {
  VerifyResult,
  SendResult,
  FetchResult,
  Message
} from '../services/providers/provider-base'

EncryptionService.decrypt = (val: string) => val
EncryptionService.encrypt = (val: string) => val

const mockAccount = {
  id: 'mailbox-test-99',
  email: 'outreach@test.local',
  provider: 'gmail',
  authType: 'app_password',
  credentials: JSON.stringify({ pass: 'password123' }),
  status: 'active',
  dailySendCount: 0,
  dailySendDate: todayString(),
  lastSyncUid: 10,
  lastError: null,
  createdAt: Date.now(),
  updatedAt: Date.now()
}

class MockProvider extends ProviderBase {
  async verify(): Promise<VerifyResult> {
    return { ok: true }
  }
  async sendMail(mail: any): Promise<SendResult> {
    return { ok: true, messageId: 'test-msg-id-123' }
  }
  async fetchNew(sinceUid: number): Promise<FetchResult> {
    if (sinceUid < 50) {
      const mockMsg: Message = {
        fromAddr: 'customer@reply.local',
        toAddr: 'outreach@test.local',
        subject: 'Re: Partnership Proposal',
        bodyText: 'Thanks for reaching out!',
        bodyHtml: '<p>Thanks for reaching out!</p>',
        snippet: 'Thanks for reaching out!',
        messageId: 'customer-msg-456',
        inReplyTo: 'proposal-msg-id-123',
        references: '',
        uid: 42,
        at: new Date().toISOString()
      }
      return { messages: [mockMsg], highestUid: 42 }
    }
    return { messages: [], highestUid: sinceUid }
  }
}

const mockAccountManager = {
  getAccountRaw: (id: string) => (id === mockAccount.id ? mockAccount : null),
  getProvider: (id: string) => (id === mockAccount.id ? new MockProvider(mockAccount) : null),
  listAccounts: () => [mockAccount]
}

async function runImapSyncTest() {
  console.log('--- Starting IMAP Sync & Reply Parser Test ---')

  await db.delete(emailAccounts)
  await db.delete(leads)
  await db.delete(messages)
  await db.delete(threads)

  await db.insert(emailAccounts).values({
    ...mockAccount,
    displayName: 'Test Account',
    signature: '',
    imapHost: '',
    imapPort: 0,
    smtpHost: '',
    smtpPort: 0
  } as any)

  const leadId = 'lead-replied-777'
  await db.insert(leads).values({
    id: leadId,
    businessName: 'Mock Reply Corp',
    website: 'https://mockreply.local',
    email: 'customer@reply.local',
    status: 'Sent',
    dedupeKey: 'mock-reply-corp-dedupe',
    customFields: '{}',
    history: '[]',
    createdAt: Date.now(),
    updatedAt: Date.now()
  })

  console.log('[Test] Database setup complete. Running MailEngine sync...')

  const mailEngine = new MailEngine({ accountManager: mockAccountManager as any })

  const result = await mailEngine.syncAccount(mockAccount.id)
  console.log(`- Sync result: ok=${result.ok}, newMessages=${result.newMessages?.length || 0}`)

  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  const listMessages = await db.select().from(messages)
  const listThreads = await db.select().from(threads)

  console.log('[Test] Verify database state post-sync:')
  console.log(`- Lead status: ${lead?.status}`)
  console.log(`- Mailbox lastSyncUid: ${mockAccount.lastSyncUid}`)
  console.log(`- Total threads written: ${listThreads.length}`)
  console.log(`- Total messages written: ${listMessages.length}`)

  if (!lead || lead.status !== 'Replied') {
    throw new Error(
      `Assertion failed: Expected lead status to update to "Replied" (got ${lead?.status})`
    )
  }

  if (listMessages.length === 0 || listThreads.length === 0) {
    throw new Error('Assertion failed: Thread/Message history was not persisted in database')
  }

  console.log('--- IMAP Sync & Reply Parser Test Passed ---')
}

runImapSyncTest().catch((err) => {
  console.error('IMAP sync test failed:', err)
  process.exit(1)
})
