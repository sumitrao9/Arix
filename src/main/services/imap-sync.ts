import { ImapFlow } from 'imapflow'
import { db } from '../db/client'
import { emailAccounts, leads, messages, threads, blacklist } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EncryptionService } from './encryption'
import os from 'os'

function checkThrottle(): boolean {
  try {
    const cpus = os.cpus()
    const load = os.loadavg()
    const cores = cpus.length || 1
    const normalizedLoad = load[0] / cores

    // Trigger resource throttle if normalized load > 0.85
    if (normalizedLoad > 0.85) {
      console.log(
        `[Throttle Guard] Throttling background tasks: CPU load is high (${Math.round(normalizedLoad * 100)}%)`
      )
      return true
    }

    // Check battery state using Electron powerMonitor
    const { powerMonitor } = require('electron')
    if (powerMonitor && powerMonitor.isOnBattery()) {
      console.log('[Throttle Guard] Throttling background tasks: Running on battery power')
      return true
    }
  } catch (e) {
    // Graceful fallback if any subsystem fails
  }
  return false
}

/**
 * Sync inbox messages for a single email account
 */
export async function syncImapInbox(
  accountId: string
): Promise<{ ok: boolean; count: number; error?: string }> {
  const account = (await db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId)))[0]
  if (!account) return { ok: false, count: 0, error: 'Account not found' }

  if (checkThrottle()) {
    console.log(
      `[Throttle Guard] Suspending sync loop for account ${account.email} due to system resource throttle.`
    )
    return { ok: true, count: 0, error: 'Suspended by resource throttle' }
  }

  // Safe bypass: Skip real network connection attempts for mock/test accounts to prevent connection timeout crashes
  const emailLower = account.email.toLowerCase()
  if (
    emailLower.endsWith('.local') ||
    emailLower.endsWith('.test') ||
    emailLower.endsWith('.example') ||
    emailLower.includes('@example.com')
  ) {
    console.log(`[IMAP Sync] Skipping real IMAP connection for test account: ${account.email}`)
    return { ok: true, count: 0 }
  }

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
      // Search for new/unseen messages using correct imapflow API
      let uids: number[] = []
      if (highestUid > 0) {
        uids = await client.search({ uid: `${highestUid + 1}:*` }, { uid: true })
      } else {
        uids = await client.search({ unseen: true }, { uid: true })
      }

      // Fetch message envelopes for matched UIDs
      const list =
        uids.length > 0
          ? client.fetch(uids.join(','), { envelope: true, uid: true }, { uid: true })
          : (async function* () {})() // empty async generator if no messages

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

        // Check if reply indicates opt-out unsubscribe request
        const lowerSubject = (msg.envelope.subject || '').toLowerCase()
        const isOptOut =
          lowerSubject.includes('unsubscribe') ||
          lowerSubject.includes('opt-out') ||
          lowerSubject.includes('stop')

        if (isOptOut) {
          console.log(
            `[Unsubscribe Trigger] Opt-out keyword detected from ${fromAddress}. Adding to blacklist.`
          )
          try {
            await db.insert(blacklist).values({
              id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              matchType: 'email',
              value: fromAddress,
              reason: 'Automatic unsubscribe opt-out via email reply keyword',
              createdAt: now
            })
          } catch (e) {
            // Already blacklisted
          }
        }

        // 3. Update lead status if matching lead exists and is in outreach
        if (lead) {
          const currentHistory = lead.history ? JSON.parse(lead.history) : []

          if (isOptOut) {
            currentHistory.push({ at: now, event: `Opt-out request received. Lead unsubscribed.` })
            await db
              .update(leads)
              .set({
                status: 'blacklisted',
                history: JSON.stringify(currentHistory),
                updatedAt: now
              })
              .where(eq(leads.id, lead.id))
          } else if (lead.status !== 'Replied') {
            currentHistory.push({
              at: now,
              event: `Reply received from: ${fromAddress}. Campaign paused for this lead.`
            })
            await db
              .update(leads)
              .set({
                status: 'Replied', // Pauses visual campaign follow-ups
                history: JSON.stringify(currentHistory),
                updatedAt: now
              })
              .where(eq(leads.id, lead.id))
          }

          // Emit real-time lead:replied notification to Electron window
          try {
            const { BrowserWindow } = require('electron')
            const win = BrowserWindow.getAllWindows()[0]
            if (win) {
              win.webContents.send('lead:replied', {
                leadId: lead.id,
                businessName: lead.businessName,
                email: fromAddress,
                isOptOut: !!isOptOut
              })
            }
          } catch {}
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
  try {
    const accounts = await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))
    for (const acc of accounts) {
      console.log(`[IMAP Sync] Starting sync for: ${acc.email}`)
      try {
        await syncImapInbox(acc.id)
      } catch (err) {
        console.error(`[IMAP Sync] Individual sync failed for ${acc.email}:`, err)
      }
    }
  } catch (err) {
    console.error('[IMAP Sync] Sync loop failed:', err)
  }
}
