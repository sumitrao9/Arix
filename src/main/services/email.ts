import { MailEngine } from './mail-engine'
import Store from 'electron-store'
import nodemailer from 'nodemailer'
import { ImapFlow } from 'imapflow'
import { EncryptionService } from './encryption'
import { injectTrackingIntoEmail } from './email-tracking'
// Phase 1 fix: email.ts now references imap-smtp-provider instead of
// duplicating smtp/imap host resolution or relying on placeholder hosts.
import { ImapSmtpProvider } from './providers/imap-smtp-provider'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const trackingStore = new StoreClass()

// Global opt-in set via the `email:configureTracking` IPC channel. Explicit
// per-send flags always win; this only supplies the default.
function trackingEnabledByDefault(): boolean {
  return trackingStore.get('tracking.enabled') === true
}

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
    credentials: string
    smtpHost?: string | null
    smtpPort?: number | null
  }) {
    const rawCreds = EncryptionService.decrypt(account.credentials) ?? account.credentials
    const creds: EmailCredentials = JSON.parse(rawCreds)

    let host = account.smtpHost || undefined
    let port = account.smtpPort || 587

    if (!host) {
      // Use ImapSmtpProvider's shared resolution logic instead of
      // duplicating gmail/outlook host strings or using a placeholder.
      const resolved = ImapSmtpProvider.resolveSmtpHost(account)
      if (resolved) {
        host = resolved.host
        port = resolved.port
      }
    }

    if (!host) {
      throw new Error(
        `No SMTP host configured for account ${account.email}. Configure smtpHost in account settings, or use a recognized provider (gmail/outlook).`
      )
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
      secure: port === 465,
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
    imapHost?: string | null
    imapPort?: number | null
  }): Promise<string[]> {
    const rawCreds = EncryptionService.decrypt(account.credentials) ?? account.credentials
    const creds: EmailCredentials = JSON.parse(rawCreds)

    let host = account.imapHost || undefined
    let port = account.imapPort || 993

    if (!host) {
      const resolved = ImapSmtpProvider.resolveImapHost(account)
      if (resolved) {
        host = resolved.host
        port = resolved.port
      }
    }

    if (!host) {
      throw new Error(
        `No IMAP host configured for account ${account.email}. Configure imapHost in account settings, or use a recognized provider (gmail/outlook).`
      )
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
    account: {
      id?: string
      email: string
      provider: string
      authType: string
      credentials: string
      smtpHost?: string | null
      smtpPort?: number | null
    },
    to: string,
    subject: string,
    body: string
  ): Promise<boolean> {
    if (account.id) {
      const engine = new MailEngine()
      const result = await engine.send(account.id, { to, subject, body })
      return result.ok
    }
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
    account: {
      email: string
      provider: string
      authType: string
      credentials: string
      smtpHost?: string | null
      smtpPort?: number | null
    },
    to: string,
    subject: string,
    body: string,
    options: TrackedEmailOptions = {}
  ): Promise<boolean> {
    const transporter = this.createTransporter(account)
    try {
      const messageId =
        options.messageId || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const threadId = options.threadId || messageId

      let htmlBody = options.htmlBody || ''
      let textBody = body
      let trackingPixel = ''
      let clickRedirects = new Map<string, string>()

      const trackOpens = options.trackOpens ?? trackingEnabledByDefault()
      const trackClicks = options.trackClicks ?? trackingEnabledByDefault()

      if (trackOpens || trackClicks) {
        const trackingResult = injectTrackingIntoEmail(
          htmlBody,
          messageId,
          threadId,
          trackClicks ? options.trackLinks || [] : undefined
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

export interface EmailMessage {
  leadId?: string
  to: string
  subject: string
  body: string
  from?: string
  type?: string
  metadata?: Record<string, any>
}

export function createEmail(
  params: Partial<EmailMessage> & { to: string; subject: string; body: string }
): EmailMessage {
  return {
    leadId: params.leadId,
    to: params.to,
    subject: params.subject,
    body: params.body,
    from: params.from || 'noreply@arix.app',
    type: params.type,
    metadata: params.metadata
  }
}

export async function sendEmail(email: EmailMessage): Promise<boolean> {
  try {
    const account = await getDefaultAccount()
    if (!account) {
      console.error('No email account configured')
      return false
    }
    const engine = new MailEngine()
    const result = await engine.send(account.id, {
      to: email.to,
      subject: email.subject,
      body: email.body,
      leadId: email.leadId
    })
    return result.ok
  } catch (err) {
    console.error('Failed to send email:', err)
    return false
  }
}

import { emailAccounts } from '../db/schema'
async function getDefaultAccount(): Promise<{
  id: string
  email: string
  provider: string
  authType: string
  credentials: string
  smtpHost?: string
  smtpPort?: number
}> {
  const db = (await import('../db/client')).db
  return db.select().from(emailAccounts).limit(1).get() as any
}
