import {
  ProviderBase,
  SendMailParams,
  SendResult,
  VerifyResult,
  FetchResult
} from './provider-base'
import { ImapSmtpProvider } from './imap-smtp-provider'

interface GmailCreds {
  appPassword?: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
  redirectUri?: string
}

export class GmailProvider extends ProviderBase {
  protected creds: GmailCreds
  private _fallback: ImapSmtpProvider | null = null
  private _oauth2Client: any = null

  constructor(account: any, creds: GmailCreds) {
    super(account)
    this.creds = creds
  }

  private get _isOAuth(): boolean {
    return this.account.authType === 'oauth'
  }

  private _getFallback(): ImapSmtpProvider {
    if (!this._fallback) {
      this._fallback = new ImapSmtpProvider(this.account, {
        email: this.account.email,
        password: this.creds.appPassword
      })
    }
    return this._fallback
  }

  private async _getOAuthClient(): Promise<any> {
    if (this._oauth2Client) return this._oauth2Client
    const google: any = require('googleapis').google
    const client = new google.auth.OAuth2(
      this.creds.clientId,
      this.creds.clientSecret,
      this.creds.redirectUri
    )
    client.setCredentials({ refresh_token: this.creds.refreshToken })
    this._oauth2Client = client
    return client
  }

  async verify(): Promise<VerifyResult> {
    if (!this._isOAuth) return this._getFallback().verify()
    try {
      const auth = await this._getOAuthClient()
      const google: any = require('googleapis').google

      const gmail = google.gmail({ version: 'v1', auth })
      await gmail.users.getProfile({ userId: 'me' })
      return { ok: true }
    } catch (e: any) {
      return { ok: false, error: String(e.message || e) }
    }
  }

  async sendMail(mail: SendMailParams): Promise<SendResult> {
    if (!this._isOAuth) return this._getFallback().sendMail(mail)
    try {
      const auth = await this._getOAuthClient()
      const google: any = require('googleapis').google
      const gmail = google.gmail({ version: 'v1', auth })
      const headers: string[] = [
        `To: ${mail.to}`,
        `Subject: ${mail.subject || ''}`,
        mail.fromName
          ? `From: "${mail.fromName}" <${this.account.email}>`
          : `From: ${this.account.email}`,
        'Content-Type: text/plain; charset="UTF-8"'
      ]
      if (mail.inReplyTo) {
        headers.push(`In-Reply-To: ${mail.inReplyTo}`)
        headers.push(`References: ${mail.references || mail.inReplyTo}`)
      }
      const raw = Buffer.from(`${headers.join('\r\n')}\r\n\r\n${mail.body}`)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      const res = await gmail.users.messages.send({ userId: 'me', requestBody: { raw } })
      return { ok: true, messageId: res.data.id }
    } catch (e: any) {
      return { ok: false, error: String(e.message || e) }
    }
  }

  async fetchNew(sinceUid: number): Promise<FetchResult> {
    if (!this._isOAuth) return this._getFallback().fetchNew(sinceUid)
    const auth = await this._getOAuthClient()
    const { token } = await auth.getAccessToken()
    const imapProvider = new ImapSmtpProvider(this.account, {
      email: this.account.email,
      accessToken: token,
      imapHost: 'imap.gmail.com',
      imapPort: 993
    })
    return imapProvider.fetchNew(sinceUid)
  }
}
