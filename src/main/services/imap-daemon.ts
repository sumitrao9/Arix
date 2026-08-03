import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { ImapFlow } from 'imapflow'
import { db } from '../db/client'
import { emailAccounts, threads, messages, leads, blacklist } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EncryptionService } from './encryption'
import { extractAddress, snippetFrom, stripHtml } from './providers/provider-base'

export interface IdleDaemonEvent {
  accountId: string
  email: string
  newMessages: Array<{
    id: string
    threadId: string
    leadId: string | null
    fromAddr: string
    subject: string
    snippet: string
    at: number
    isOptOut: boolean
  }>
}

export class ImapIdleDaemon extends EventEmitter {
  private activeStreams = new Map<string, ImapFlow>()
  private reconnectTimers = new Map<string, NodeJS.Timeout>()
  private closed = false

  async start(): Promise<void> {
    if (!db) return
    const rows = db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active')).all()
    for (const account of rows) {
      this.spawnIdleListener(account)
    }
  }

  async stop(): Promise<void> {
    this.closed = true
    for (const [accountId, timer] of this.reconnectTimers) {
      clearTimeout(timer)
    }
    this.reconnectTimers.clear()
    for (const [accountId, client] of this.activeStreams) {
      try {
        await client.logout()
      } catch (e) {
        console.error(`[IMAP Daemon] Logout failed for ${accountId}:`, e)
      }
    }
    this.activeStreams.clear()
  }

  private async spawnIdleListener(account: any): Promise<void> {
    if (this.activeStreams.has(account.id) || this.closed) return

    const decrypted = EncryptionService.decrypt(account.credentials)
    if (!decrypted) {
      console.error(`[IMAP Daemon] Failed to decrypt credentials for ${account.email}`)
      return
    }

    let creds: any
    try {
      creds = JSON.parse(decrypted)
    } catch {
      console.error(`[IMAP Daemon] Invalid credential payload for ${account.email}`)
      return
    }

    const password = creds.appPassword || creds.password
    const accessToken = creds.accessToken
    if (!password && !accessToken) {
      console.error(`[IMAP Daemon] No usable credentials for ${account.email}`)
      return
    }

    const host = account.imapHost || this.getDefaultImapHost(account.provider)
    const port = account.imapPort || 993
    const auth = accessToken
      ? { user: account.email, accessToken }
      : { user: account.email, pass: password }

    const client = new ImapFlow({
      host,
      port,
      secure: true,
      auth,
      logger: false,
      greetingTimeout: 15000,
      socketTimeout: 60000
    })

    client.on('error', (err: any) => {
      console.error(`[IMAP Daemon] ${account.email} socket error: ${err?.message || err}`)
      this.scheduleReconnect(account)
    })

    client.on('close', () => {
      if (!this.closed) {
        console.log(`[IMAP Daemon] Connection closed for ${account.email}`)
        this.scheduleReconnect(account)
      }
    })

    client.on('exists', async () => {
      console.log(`[IMAP Daemon] New messages detected in ${account.email}`)
      await this.syncNewMessages(client, account)
    })

    try {
      await client.connect()
      await client.mailboxOpen('INBOX')
      this.activeStreams.set(account.id, client)
      console.log(`[IMAP Daemon] IDLE connection established for ${account.email}`)
    } catch (err: any) {
      console.error(`[IMAP Daemon] Init failed for ${account.email}: ${err?.message || err}`)
      this.scheduleReconnect(account)
    }
  }

  private scheduleReconnect(account: any): void {
    this.activeStreams.delete(account.id)
    if (this.closed) return
    const existing = this.reconnectTimers.get(account.id)
    if (existing) clearTimeout(existing)
    const timer = setTimeout(() => {
      this.reconnectTimers.delete(account.id)
      this.spawnIdleListener(account)
    }, 15000)
    this.reconnectTimers.set(account.id, timer)
  }

  private async syncNewMessages(client: ImapFlow, account: any): Promise<void> {
    if (!db) return
    const sinceUid = account.lastSyncUid || 0
    const parsedMessages: any[] = []
    let highestUid = sinceUid

    try {
      const lock = await client.getMailboxLock('INBOX')
      try {
        let range: string
        let fetchByUid: boolean

        if (sinceUid > 0) {
          range = `${sinceUid + 1}:*`
          fetchByUid = true
        } else {
          const status = await client.status('INBOX', { messages: true })
          const startSeq = Math.max(1, (status.messages || 0) - 200)
          range = `${startSeq}:*`
          fetchByUid = false
        }

        for await (const msg of client.fetch(
          range,
          { envelope: true, uid: true, source: false },
          { uid: fetchByUid }
        )) {
          if (sinceUid > 0 && msg.uid <= sinceUid) continue
          const fromAddr = extractAddress(msg.envelope?.from)
          let bodyText = ''
          try {
            const { content } = await client.download(msg.uid, undefined, { uid: true })
            bodyText = await this.streamToString(content, 20000)
          } catch (e) {
            console.error(`[IMAP Daemon] Failed to download message ${msg.uid}:`, e)
          }

          const toEnvelope = msg.envelope?.to?.[0]
          parsedMessages.push({
            fromAddr,
            toAddr: toEnvelope?.address || account.email || '',
            subject: msg.envelope?.subject || '',
            bodyText: stripHtml(bodyText),
            snippet: snippetFrom(stripHtml(bodyText)),
            messageId: msg.envelope?.messageId || '',
            inReplyTo: msg.envelope?.inReplyTo || '',
            uid: msg.uid,
            at: msg.envelope?.date
              ? new Date(msg.envelope.date).toISOString()
              : new Date().toISOString()
          })
          if (msg.uid > highestUid) highestUid = msg.uid
        }
      } finally {
        lock.release()
      }
    } catch (err: any) {
      console.error(`[IMAP Daemon] Sync failed for ${account.email}: ${err?.message || err}`)
      return
    }

    if (parsedMessages.length === 0) return

    const allLeads = db.select().from(leads).all()
    const addressToLead = new Map<string, any>()
    for (const lead of allLeads) {
      if (!lead.email) continue
      const key = lead.email.toLowerCase().trim()
      addressToLead.set(key, lead)
    }

    const newMessageEvents: IdleDaemonEvent['newMessages'] = []

    for (const message of parsedMessages) {
      const lead = addressToLead.get(message.fromAddr.toLowerCase().trim())
      const threadId = message.inReplyTo
        ? `thread_${message.inReplyTo}`
        : `thread_inbound_${account.id}_${message.uid}`

      db.insert(threads)
        .values({
          id: threadId,
          accountId: account.id,
          leadId: lead ? lead.id : null,
          subject: message.subject,
          lastMessageAt: new Date(message.at).getTime()
        })
        .onConflictDoUpdate({
          target: threads.id,
          set: { lastMessageAt: new Date(message.at).getTime() }
        })
        .run()

      db.insert(messages)
        .values({
          id: `msg-in-${message.uid}-${Math.random().toString(36).slice(2, 6)}`,
          threadId,
          accountId: account.id,
          leadId: lead ? lead.id : null,
          direction: 'inbound',
          fromAddr: message.fromAddr,
          toAddr: message.toAddr,
          subject: message.subject,
          bodyText: message.bodyText,
          snippet: message.snippet,
          messageId: message.messageId,
          inReplyTo: message.inReplyTo,
          uid: message.uid,
          status: 'received',
          at: new Date(message.at).getTime()
        })
        .run()

      const lowerSubject = (message.subject || '').toLowerCase()
      const isOptOut =
        lowerSubject.includes('unsubscribe') ||
        lowerSubject.includes('opt-out') ||
        lowerSubject.includes('stop')

      if (lead) {
        const fields: any = {
          customFields: JSON.stringify({
            ...(lead.customFields ? JSON.parse(lead.customFields) : {}),
            lastReply: {
              snippet: message.snippet,
              receivedAt: message.at,
              subject: message.subject
            }
          }),
          history: JSON.stringify([
            ...(lead.history ? JSON.parse(lead.history) : []),
            {
              at: new Date(message.at).getTime(),
              event: isOptOut
                ? 'Opt-out request received. Lead unsubscribed.'
                : `Reply received: "${message.snippet.slice(0, 80)}"`
            }
          ])
        }
        if (isOptOut) {
          fields.status = 'blacklisted'
          try {
            db.insert(blacklist)
              .values({
                id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                matchType: 'email',
                value: message.fromAddr.toLowerCase().trim(),
                reason: 'Automatic unsubscribe opt-out via email reply keyword',
                createdAt: Date.now()
              })
              .run()
          } catch (e) {
            console.error('[IMAP Daemon] Failed to insert blacklist entry:', e)
          }
        }
        db.update(leads).set(fields).where(eq(leads.id, lead.id)).run()
      }

      newMessageEvents.push({
        id: `msg-in-${message.uid}-${Math.random().toString(36).slice(2, 6)}`,
        threadId,
        leadId: lead ? lead.id : null,
        fromAddr: message.fromAddr,
        subject: message.subject,
        snippet: message.snippet,
        at: new Date(message.at).getTime(),
        isOptOut
      })
    }

    if (highestUid > (account.lastSyncUid || 0) && db) {
      db.update(emailAccounts)
        .set({ lastSyncUid: highestUid, updatedAt: Date.now() })
        .where(eq(emailAccounts.id, account.id))
        .run()
    }

    this.emit('messages:received', {
      accountId: account.id,
      email: account.email,
      newMessages: newMessageEvents
    } as IdleDaemonEvent)
    eventBus.publish('imap:messages:received', {
      accountId: account.id,
      email: account.email,
      newMessages: newMessageEvents
    } as IdleDaemonEvent)
  }

  private streamToString(stream: any, maxBytes: number): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!stream) {
        resolve('')
        return
      }
      const chunks: Buffer[] = []
      let size = 0
      stream.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size <= maxBytes) chunks.push(chunk)
      })
      stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
      stream.on('error', reject)
    })
  }

  private getDefaultImapHost(provider: string): string {
    if (provider === 'gmail') return 'imap.gmail.com'
    if (provider === 'outlook') return 'outlook.office365.com'
    return ''
  }
}
