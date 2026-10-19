import nodemailer from 'nodemailer'
import { ImapFlow } from 'imapflow'
import {
  ProviderBase,
  SendMailParams,
  SendResult,
  VerifyResult,
  FetchResult,
  Message,
  DEFAULT_IMAP_PORT,
  DEFAULT_SMTP_PORT,
  CONNECT_TIMEOUT_MS,
  BACKFILL_MESSAGE_COUNT,
  extractAddress,
  snippetFrom,
  stripHtml,
  streamToString
} from './provider-base'

interface ImapSmtpCreds {
  appPassword?: string
  accessToken?: string
}

export class ImapSmtpProvider extends ProviderBase {
  protected creds: ImapSmtpCreds
  private _cachedTransport: any = null

  constructor(account: any, creds: ImapSmtpCreds) {
    super(account)
    this.creds = creds
  }

  /**
   * Resolve SMTP host/port for an account without instantiating the full
   * provider. Shared so EmailService can reuse one source of truth for
   * SMTP host resolution instead of duplicating the gmail/outlook logic.
   */
  static resolveSmtpHost(account: {
    provider?: string
    smtpHost?: string | null
    smtpPort?: number | null
  }): { host: string; port: number; secure: boolean } | null {
    if (account.smtpHost) {
      const port = account.smtpPort || DEFAULT_SMTP_PORT
      return { host: account.smtpHost, port, secure: port === 465 }
    }
    const provider = account.provider
    if (provider === 'gmail') return { host: 'smtp.gmail.com', port: 465, secure: true }
    if (provider === 'outlook' || provider === 'hotmail') {
      return { host: 'smtp.office365.com', port: 587, secure: false }
    }
    return null
  }

  /**
   * Resolve IMAP host/port for an account without instantiating the full
   * provider. Shared so EmailService.fetchUnreadMessages can reuse one
   * source of truth.
   */
  static resolveImapHost(account: {
    provider?: string
    imapHost?: string | null
    imapPort?: number | null
  }): { host: string; port: number; secure: boolean } | null {
    if (account.imapHost) {
      const port = account.imapPort || DEFAULT_IMAP_PORT
      return { host: account.imapHost, port, secure: true }
    }
    const provider = account.provider
    if (provider === 'gmail') return { host: 'imap.gmail.com', port: 993, secure: true }
    if (provider === 'outlook' || provider === 'hotmail') {
      return { host: 'outlook.office365.com', port: 993, secure: true }
    }
    return null
  }

  private _smtpConfig() {
    const email = this.account?.email
    const password = this.creds.appPassword
    const smtpHost = this.account?.smtpHost
    const smtpPort = this.account?.smtpPort
    if (!smtpHost && this.account && this.account.provider === 'gmail') {
      return { service: 'gmail', auth: { user: email, pass: password } }
    }
    if (!smtpHost && this.account && this.account.provider === 'outlook') {
      return { service: 'hotmail', auth: { user: email, pass: password } }
    }
    const port = smtpPort || DEFAULT_SMTP_PORT
    return {
      host: smtpHost,
      port,
      secure: port === 465,
      auth: { user: email, pass: password },
      connectionTimeout: CONNECT_TIMEOUT_MS
    }
  }

  private _transport() {
    if (!this._cachedTransport)
      this._cachedTransport = nodemailer.createTransport(this._smtpConfig())
    return this._cachedTransport
  }

  async verify(): Promise<VerifyResult> {
    try {
      await this._transport().verify()
      return { ok: true }
    } catch (e: any) {
      return { ok: false, error: String(e.message || e) }
    }
  }

  async sendMail({
    to,
    subject,
    body,
    inReplyTo,
    references,
    fromName
  }: SendMailParams): Promise<SendResult> {
    if (!to || !body || (!subject && !inReplyTo)) {
      return { ok: false, error: 'to and body are required, and subject unless replying in-thread' }
    }
    const transport = this._transport()
    const fromAddr = (transport.options.auth && transport.options.auth.user) || this.account?.email
    const mail: any = {
      from: fromName ? `"${fromName}" <${fromAddr}>` : fromAddr,
      to,
      subject: subject || '',
      text: body
    }
    if (inReplyTo) {
      mail.inReplyTo = inReplyTo
      mail.references = references || inReplyTo
    }
    try {
      const info = await transport.sendMail(mail)
      return { ok: true, messageId: info.messageId }
    } catch (e: any) {
      return { ok: false, error: String(e.message || e) }
    }
  }

  private _imapConfig(): any {
    const email = this.account?.email
    const password = this.creds.appPassword
    const accessToken = this.creds.accessToken
    let host = this.account?.imapHost
    const port = this.account?.imapPort || DEFAULT_IMAP_PORT
    if (!host) {
      if (this.account && this.account.provider === 'gmail') host = 'imap.gmail.com'
      else if (this.account && this.account.provider === 'outlook') host = 'outlook.office365.com'
    }
    const auth = accessToken ? { user: email, accessToken } : { user: email, pass: password }
    return {
      host: host || '',
      port,
      secure: true,
      auth,
      logger: false,
      greetingTimeout: CONNECT_TIMEOUT_MS,
      socketTimeout: 30000
    }
  }

  private async _connectImap(): Promise<ImapFlow> {
    const config = this._imapConfig()
    if (!config.host) throw new Error('No IMAP host configured for this account')
    const client = new ImapFlow(config)
    client.on('error', (err: any) => {
      console.error(
        `[ImapSmtpProvider] IMAP socket error (non-fatal): ${err && err.message ? err.message : err}`
      )
    })
    await client.connect()
    return client
  }

  async fetchNew(sinceUid: number): Promise<FetchResult> {
    let client: ImapFlow
    try {
      client = await this._connectImap()
    } catch (error: any) {
      throw new Error(`IMAP connect failed: ${error.message || error}`)
    }

    const messages: Message[] = []
    let highestUid = sinceUid || 0

    try {
      const lock = await client.getMailboxLock('INBOX')
      try {
        let range: string
        let fetchByUid: boolean

        if (sinceUid && sinceUid > 0) {
          range = `${sinceUid + 1}:*`
          fetchByUid = true
        } else {
          const status = await client.status('INBOX', { messages: true })
          const startSeq = Math.max(1, (status.messages || 0) - BACKFILL_MESSAGE_COUNT)
          range = `${startSeq}:*`
          fetchByUid = false
        }

        for await (const msg of client.fetch(
          range,
          { envelope: true, uid: true, source: false },
          { uid: fetchByUid }
        )) {
          if (sinceUid && msg.uid <= sinceUid) continue
          const fromAddr = extractAddress(msg.envelope && msg.envelope.from)
          let bodyText = ''
          let bodyHtml = ''
          try {
            const { content } = await client.download(msg.uid, undefined, { uid: true })
            const raw = await streamToString(content, 20000)
            bodyText = stripHtml(raw)
            bodyHtml = raw
          } catch (e) {
            console.error(`[ImapSmtpProvider] Failed to download message ${msg.uid}:`, e)
          }

          const toEnvelope = msg.envelope && msg.envelope.to && msg.envelope.to[0]
          messages.push({
            fromAddr,
            toAddr: (toEnvelope && toEnvelope.address) || this.account?.email || '',
            subject: (msg.envelope && msg.envelope.subject) || '',
            bodyText,
            bodyHtml,
            snippet: snippetFrom(stripHtml(bodyText)),
            messageId: (msg.envelope && msg.envelope.messageId) || '',
            inReplyTo: (msg.envelope && msg.envelope.inReplyTo) || '',
            references: (msg.envelope && (msg.envelope as any).references) || '',
            uid: msg.uid,
            at: (msg.envelope && msg.envelope.date
              ? new Date(msg.envelope.date)
              : new Date()
            ).toISOString()
          })
          if (msg.uid > highestUid) highestUid = msg.uid
        }
      } finally {
        lock.release()
      }
    } catch (error: any) {
      throw new Error(`IMAP scan failed: ${error.message || error}`)
    } finally {
      try {
        await client.logout()
      } catch (e) {
        console.error('[ImapSmtpProvider] Logout failed:', e)
      }
    }

    return { messages, highestUid }
  }
}
