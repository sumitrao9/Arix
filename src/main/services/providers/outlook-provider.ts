import https from 'https'
import {
  ProviderBase,
  SendMailParams,
  SendResult,
  VerifyResult,
  FetchResult
} from './provider-base'
import { ImapSmtpProvider } from './imap-smtp-provider'

const GRAPH_SEND_MAIL_HOST = 'graph.microsoft.com'

interface OutlookCreds {
  appPassword?: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
  tenantId?: string
}

function graphRequest(
  method: string,
  urlPath: string,
  accessToken: string,
  body?: any
): Promise<any> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null
    const req = https.request(
      {
        host: GRAPH_SEND_MAIL_HOST,
        path: urlPath,
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
        }
      },
      (res) => {
        let data = ''
        res.on('data', (c) => {
          data += c
        })
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300)
            resolve(data ? JSON.parse(data) : {})
          else reject(new Error(`Graph API ${res.statusCode}: ${data}`))
        })
      }
    )
    req.on('error', reject)
    if (payload) req.write(payload)
    req.end()
  })
}

export class OutlookProvider extends ProviderBase {
  protected creds: OutlookCreds
  private _fallback: ImapSmtpProvider | null = null
  private _msalApp: any = null

  constructor(account: any, creds: OutlookCreds) {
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

  private async _getAccessToken(): Promise<string> {
    const msal: any = require('@azure/msal-node')
    if (!this._msalApp) {
      this._msalApp = new msal.ConfidentialClientApplication({
        auth: {
          clientId: this.creds.clientId,
          authority: `https://login.microsoftonline.com/${this.creds.tenantId || 'common'}`,
          clientSecret: this.creds.clientSecret
        }
      })
    }
    const result = await this._msalApp.acquireTokenByRefreshToken({
      refreshToken: this.creds.refreshToken,
      scopes: [
        'https://graph.microsoft.com/Mail.Send',
        'https://graph.microsoft.com/Mail.Read',
        'offline_access'
      ]
    })
    if (!result || !result.accessToken) throw new Error('Failed to acquire Microsoft access token')
    return result.accessToken
  }

  async verify(): Promise<VerifyResult> {
    if (!this._isOAuth) return this._getFallback().verify()
    try {
      const token = await this._getAccessToken()
      await graphRequest('GET', '/v1.0/me', token)
      return { ok: true }
    } catch (e: any) {
      return { ok: false, error: String(e.message || e) }
    }
  }

  async sendMail(mail: SendMailParams): Promise<SendResult> {
    if (!this._isOAuth) return this._getFallback().sendMail(mail)
    try {
      const token = await this._getAccessToken()
      const message: any = {
        subject: mail.subject || '',
        body: { contentType: 'Text', content: mail.body },
        toRecipients: [{ emailAddress: { address: mail.to } }]
      }
      if (mail.inReplyTo) {
        message.internetMessageHeaders = [
          { name: 'In-Reply-To', value: mail.inReplyTo },
          { name: 'References', value: mail.references || mail.inReplyTo }
        ]
      }
      await graphRequest('POST', '/v1.0/me/sendMail', token, { message, saveToSentItems: true })
      return { ok: true, messageId: undefined }
    } catch (e: any) {
      return { ok: false, error: String(e.message || e) }
    }
  }

  async fetchNew(sinceUid: number): Promise<FetchResult> {
    if (!this._isOAuth) return this._getFallback().fetchNew(sinceUid)
    const token = await this._getAccessToken()
    const imapProvider = new ImapSmtpProvider(this.account, {
      email: this.account.email,
      accessToken: token,
      imapHost: 'outlook.office365.com',
      imapPort: 993
    })
    return imapProvider.fetchNew(sinceUid)
  }
}
