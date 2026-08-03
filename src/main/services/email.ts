import nodemailer from 'nodemailer'
import { ImapFlow } from 'imapflow'
import { EncryptionService } from './encryption'
import { injectTrackingIntoEmail } from './email-tracking'

export interface EmailCredentials {
  pass?: string
  accessToken?: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
}

export interface TrackedEmailOptions {
  messageId?: string
  threadId?: string
  leadId?: string
  trackOpens?: boolean
  trackClicks?: boolean
  trackLinks?: string[]
  htmlBody?: string
}

export interface EmailCredentials {
  pass?: string
  accessToken?: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
}

export class EmailService {
  /**
   * Create a Nodemailer SMTP transporter using encrypted database credentials
   */
  static createTransporter(account: {
    email: string
    provider: string
    authType: string
    credentials: string // Encrypted base64 JSON
  }) {
    const rawCreds = EncryptionService.decrypt(account.credentials)
    const creds: EmailCredentials = JSON.parse(rawCreds)

    const isGmail = account.provider === 'gmail'
    const isOutlook = account.provider === 'outlook'

    let host = 'smtp.imap.mail' // default fallback placeholder
    let port = 587

    if (isGmail) {
      host = 'smtp.gmail.com'
      port = 465
    } else if (isOutlook) {
      host = 'smtp.office365.com'
      port = 587
    }

    const auth: any = {
      user: account.email
    }

    if (account.authType === 'oauth') {
      auth.type = 'OAuth2'
      auth.clientId = creds.clientId
      auth.clientSecret = creds.clientSecret
      auth.refreshToken = creds.refreshToken
      auth.accessToken = creds.accessToken
    } else {
      auth.pass = creds.pass
    }

    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // true for 465, false for 587
      auth
    })
  }

  /**
   * Helper to verify SMTP credentials
   */
  static async verifySmtp(account: {
    email: string
    provider: string
    authType: string
    credentials: string
  }): Promise<boolean> {
    const transporter = this.createTransporter(account)
    try {
      await transporter.verify()
      return true
    } catch (err) {
      console.error('SMTP Verification failed:', err)
      return false
    }
  }

  /**
   * Fetch unread messages from Inbox using ImapFlow
   */
  static async fetchUnreadMessages(account: {
    email: string
    provider: string
    authType: string
    credentials: string
  }): Promise<string[]> {
    const rawCreds = EncryptionService.decrypt(account.credentials)
    const creds: EmailCredentials = JSON.parse(rawCreds)

    const isGmail = account.provider === 'gmail'
    const isOutlook = account.provider === 'outlook'

    let host = 'imap.mail.com'
    let port = 993

    if (isGmail) {
      host = 'imap.gmail.com'
    } else if (isOutlook) {
      host = 'outlook.office365.com'
    }

    const client: any = new ImapFlow({
      host,
      port,
      secure: true,
      auth:
        account.authType === 'oauth'
          ? {
              user: account.email,
              accessToken: creds.accessToken
            }
          : {
              user: account.email,
              pass: creds.pass
            },
      logger: false
    })

    client.on('error', (err: any) => {
      console.error('[email-service] IMAP connection error:', err)
    })

    const subjects: string[] = []

    await client.connect()
    const lock = await client.getMailboxLock('INBOX')
    try {
      // Find unread messages
      for await (const message of client.listMessages(
        'INBOX',
        { unseen: true },
        { envelope: true }
      )) {
        if (message.envelope && message.envelope.subject) {
          subjects.push(message.envelope.subject)
        }
      }
    } finally {
      lock.release()
    }
    await client.logout()

    return subjects
  }

  static async sendEmail(
    account: { email: string; provider: string; authType: string; credentials: string },
    to: string,
    subject: string,
    body: string
  ): Promise<boolean> {
    const transporter = this.createTransporter(account)
    try {
      await transporter.sendMail({
        from: account.email,
        to,
        subject,
        text: body
      })
      return true
    } catch (err) {
      console.error('Failed to send email:', err)
      return false
    }
  }

  static async sendTrackedEmail(
    account: { email: string; provider: string; authType: string; credentials: string },
    to: string,
    subject: string,
    body: string,
    options: TrackedEmailOptions = {}
  ): Promise<boolean> {
    const transporter = this.createTransporter(account)
    try {
      const messageId = options.messageId || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const threadId = options.threadId || messageId

      let htmlBody = options.htmlBody || ''
      let textBody = body
      let trackingPixel = ''
      let clickRedirects = new Map<string, string>()

      if (options.trackOpens || options.trackClicks) {
        const trackingResult = injectTrackingIntoEmail(
          htmlBody,
          messageId,
          threadId,
          options.trackClicks ? (options.trackLinks || []) : undefined
        )
        htmlBody = trackingResult.html
        trackingPixel = trackingResult.trackingPixel
        clickRedirects = trackingResult.clickRedirects

        if (!htmlBody && textBody) {
          htmlBody = `<p>${textBody.replace(/\n/g, '<br>')}</p>`
        }
      }

      await transporter.sendMail({
        from: account.email,
        to,
        subject,
        text: textBody,
        html: htmlBody || undefined,
        headers: options.messageId ? { 'X-Message-ID': messageId } : undefined
      })

      return true
    } catch (err) {
      console.error('Failed to send tracked email:', err)
      return false
    }
  }
}
