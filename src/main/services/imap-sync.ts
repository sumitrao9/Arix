import { ImapFlow } from 'imapflow'
import { db } from '../db/client'
import { emailAccounts, leads, messages, threads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EncryptionService } from './encryption'

/**
 * Sync inbox messages for a single email account
 */
export async function syncImapInbox(
  accountId: string
): Promise<{ ok: boolean; count: number; error?: string }> {
  const account = (await db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId)))[0]
  if (!account) return { ok: false, count: 0, error: 'Account not found' }

  const rawCreds = EncryptionService.decrypt(account.credentials)
  const creds = JSON.parse(rawCreds)

  const isGmail = account.provider === 'gmail'
  const isOutlook = account.provider === 'outlook'

  let host = 'imap.mail.com'
  if (isGmail) host = 'imap.gmail.com'
  else if (isOutlook) host = 'outlook.office365.com'

  const client: any = new ImapFlow({
    host,
    port: 993,
    secure: true,
    auth: {
      user: account.email,
      pass: creds.pass
    },
    logger: false
  })

  client.on('error', (err: any) => {
    console.error('[imap-sync] IMAP connection error:', err)
  })

  try {
    await client.connect()
    const lock = await client.getMailboxLock('INBOX')
    let newMsgCount = 0
    let highestUid = account.lastSyncUid || 0

    try {
      const searchCriteria = highestUid > 0 ? { uid: `${highestUid + 1}:*` } : { unseen: true }

      // Fetch message details
      const list = client.listMessages('INBOX', searchCriteria, {
        envelope: true,
        uid: true
      })

      // Load leads index for matching
      const allLeads = await db.select().from(leads)
      const emailToLeadMap = new Map<string, any>()
      allLeads.forEach((l) => {
        if (l.email) emailToLeadMap.set(l.email.toLowerCase().trim(), l)
      })

      for await (const msg of list) {
        if (msg.uid > highestUid) highestUid = msg.uid

        const fromObj = msg.envelope?.from?.[0]
        if (!fromObj || !fromObj.address) continue

        const fromAddress = fromObj.address.toLowerCase().trim()
        const lead = emailToLeadMap.get(fromAddress)

        const threadId = msg.envelope.inReplyTo
          ? `thread_${msg.envelope.inReplyTo}`
          : `thread_inbound_${account.id}_${msg.uid}`

        const now = Date.now()

        // 1. Upsert thread
        await db
          .insert(threads)
          .values({
            id: threadId,
            accountId: account.id,
            leadId: lead ? lead.id : null,
            subject: msg.envelope.subject || 'No Subject',
            lastMessageAt: now
          })
          .onConflictDoUpdate({
            target: threads.id,
            set: { lastMessageAt: now }
          })

        // 2. Insert message
        await db.insert(messages).values({
          id: `msg-in-${msg.uid}-${Math.random().toString(36).slice(2, 6)}`,
          threadId,
          accountId: account.id,
          leadId: lead ? lead.id : null,
          direction: 'inbound',
          fromAddr: fromAddress,
          toAddr: account.email,
          subject: msg.envelope.subject || '',
          bodyText: 'Reply email contents fetched via IMAP',
          snippet: (msg.envelope.subject || '').slice(0, 100),
          status: 'received',
          at: now
        })

        // 3. Update lead status if matching lead exists and is in outreach
        if (lead && lead.status !== 'Replied') {
          const currentHistory = lead.history ? JSON.parse(lead.history) : []
          currentHistory.push({ at: now, event: `Reply received from: ${fromAddress}` })

          await db
            .update(leads)
            .set({
              status: 'Replied',
              history: JSON.stringify(currentHistory),
              updatedAt: now
            })
            .where(eq(leads.id, lead.id))
        }

        newMsgCount++
      }
    } finally {
      lock.release()
    }

    await client.logout()

    // Update last sync UID
    if (highestUid > (account.lastSyncUid || 0)) {
      await db
        .update(emailAccounts)
        .set({ lastSyncUid: highestUid })
        .where(eq(emailAccounts.id, account.id))
    }

    return { ok: true, count: newMsgCount }
  } catch (err: any) {
    console.error(`IMAP Sync failed for ${account.email}:`, err)
    return { ok: false, count: 0, error: err.message || String(err) }
  }
}

/**
 * Sync all active email accounts
 */
export async function syncAllActiveAccounts(): Promise<void> {
  const accounts = await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))
  for (const acc of accounts) {
    console.log(`[IMAP Sync] Starting sync for: ${acc.email}`)
    await syncImapInbox(acc.id)
  }
}
