import { db } from '../db/client'
import { emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EncryptionService } from './encryption'
import { GmailProvider } from './providers/gmail-provider'
import { OutlookProvider } from './providers/outlook-provider'
import { ImapSmtpProvider } from './providers/imap-smtp-provider'
import { ProviderBase } from './providers/provider-base'

export interface EmailAccountRecord {
  id: string
  email: string
  provider: string
  authType: string
  status: string
  dailySendCount: number
  dailySendDate: string | null
  lastSyncUid: number
  lastError: string | null
  createdAt: number
  updatedAt: number
}

export interface AddAccountConfig {
  provider?: string
  authType?: string
  email: string
  appPassword?: string
  refreshToken?: string
  clientId?: string
  clientSecret?: string
  tenantId?: string
  displayName?: string
  signature?: string
  imapHost?: string
  imapPort?: number
  smtpHost?: string
  smtpPort?: number
}

function providerClassFor(providerName: string): any {
  if (providerName === 'gmail') return GmailProvider
  if (providerName === 'outlook') return OutlookProvider
  return ImapSmtpProvider
}

export class EmailAccountManager {
  private _providerCache = new Map<string, ProviderBase>()

  listAccounts(): EmailAccountRecord[] {
    if (!db) return []
    const all = db.select().from(emailAccounts).all()
    return all.map(({ credentials, ...rest }) => rest as EmailAccountRecord)
  }

  getAccountRaw(id: string): any {
    if (!db) return null
    return db.select().from(emailAccounts).where(eq(emailAccounts.id, id)).get()
  }

  addAccount(config: AddAccountConfig): { ok: boolean; id?: string; error?: string } {
    if (!config.email) return { ok: false, error: 'Email address is required' }

    const existing = this.listAccounts().find(
      (a) =>
        a.email.toLowerCase() === config.email!.toLowerCase() &&
        a.provider === (config.provider || 'imap')
    )

    const secretPayload =
      config.authType === 'oauth'
        ? JSON.stringify({
            refreshToken: config.refreshToken,
            clientId: config.clientId,
            clientSecret: config.clientSecret,
            tenantId: config.tenantId
          })
        : JSON.stringify({ appPassword: config.appPassword })

    const now = Date.now()

    if (existing) {
      this._providerCache.delete(existing.id)
      db.update(emailAccounts)
        .set({
          authType: config.authType || 'app_password',
          displayName: config.displayName || config.email,
          signature: config.signature || '',
          imapHost: config.imapHost || null,
          imapPort: config.imapPort || null,
          smtpHost: config.smtpHost || null,
          smtpPort: config.smtpPort || null,
          credentials: EncryptionService.encrypt(secretPayload),
          status: 'unverified',
          updatedAt: now
        })
        .where(eq(emailAccounts.id, existing.id))
        .run()

      return { ok: true, id: existing.id }
    }

    const id = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    db.insert(emailAccounts)
      .values({
        id,
        email: config.email,
        provider: config.provider || 'imap',
        authType: config.authType || 'app_password',
        credentials: EncryptionService.encrypt(secretPayload),
        status: 'unverified',
        displayName: config.displayName || config.email,
        signature: config.signature || '',
        imapHost: config.imapHost || null,
        imapPort: config.imapPort || null,
        smtpHost: config.smtpHost || null,
        smtpPort: config.smtpPort || null,
        dailySendCount: 0,
        dailySendDate: null,
        lastSyncUid: 0,
        lastError: null,
        createdAt: now,
        updatedAt: now
      })
      .run()

    return { ok: true, id }
  }

  removeAccount(id: string): { ok: boolean; error?: string } {
    if (!db) return { ok: false, error: 'Database not ready' }
    this._providerCache.delete(id)
    db.delete(emailAccounts).where(eq(emailAccounts.id, id)).run()
    return { ok: true }
  }

  private _decryptCreds(account: any): any {
    const raw = EncryptionService.decrypt(account.credentials)
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }

  getProvider(accountId: string): ProviderBase | null {
    if (this._providerCache.has(accountId)) return this._providerCache.get(accountId)!

    const account = this.getAccountRaw(accountId)
    if (!account) return null

    const creds = this._decryptCreds(account)
    if (!creds) {
      console.error(`Could not decrypt credentials for account ${account.email}`)
      return null
    }

    const ProviderClass = providerClassFor(account.provider)
    const provider = new ProviderClass(account, creds)
    this._providerCache.set(accountId, provider)
    return provider
  }

  async verifyAccount(id: string): Promise<{ ok: boolean; error?: string }> {
    const provider = this.getProvider(id)
    if (!provider) return { ok: false, error: 'Account not found or credentials unreadable' }

    const result = await provider.verify()
    db.update(emailAccounts)
      .set({
        status: result.ok ? 'ok' : 'error',
        lastError: result.ok ? null : result.error || 'Verification failed',
        updatedAt: Date.now()
      })
      .where(eq(emailAccounts.id, id))
      .run()

    return result
  }
}
