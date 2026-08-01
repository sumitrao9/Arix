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
  email: string
  password?: string
  accessToken?: string
  imapHost?: string
  imapPort?: number
  smtpHost?: string
  smtpPort?: number
}

export class ImapSmtpProvider extends ProviderBase {
  protected creds: ImapSmtpCreds
  private _cachedTransport: any = null

  constructor(account: any, creds: ImapSmtpCreds) {
    super(account)
    this.creds = creds
  }

  private _smtpConfig() {
    const { email, password, smtpHost, smtpPort } = this.creds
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
    const fromAddr = (transport.options.auth && transport.options.auth.user) || this.creds.email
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
    const { email, password, accessToken, imapHost, imapPort } = this.creds
    let host = imapHost
    const port = imapPort || DEFAULT_IMAP_PORT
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
          } catch {}

          const toEnvelope = msg.envelope && msg.envelope.to && msg.envelope.to[0]
          messages.push({
            fromAddr,
            toAddr: (toEnvelope && toEnvelope.address) || this.creds.email || '',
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
      } catch {}
    }

    return { messages, highestUid }
  }
}
