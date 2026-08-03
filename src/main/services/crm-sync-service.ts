import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { db } from '../db/client'
import { crmSyncConfigs, crmSyncLogs, leads, emailTrackingEvents } from '../db/schema'
import { isUrlSafe } from '../security'
import { eq, desc, and, gt, lt } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { EncryptionService } from './encryption'
import { todayString } from './providers/provider-base'

interface CrmFieldMapping {
  leadField: string
  crmField: string
}

interface CrmSyncResult {
  success: boolean
  imported: number
  exported: number
  errors: string[]
  durationMs: number
}

interface CrmCredentials {
  apiKey?: string
  accessToken?: string
  clientId?: string
  clientSecret?: string
  username?: string
  password?: string
  baseUrl?: string
  accountId?: string
}

export class CrmSyncService extends EventEmitter {
  private providers: Map<
    string,
    (creds: CrmCredentials, method: string, path: string, body?: any) => Promise<any>
  >

  constructor() {
    super()
    this.providers = new Map()
    this.initProviders()
  }

  private initProviders() {
    this.providers.set('hubspot', async (creds, method, path, body?) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      }
      if (creds.accessToken) headers['Authorization'] = `Bearer ${creds.accessToken}`
      else if (creds.apiKey) headers['Authorization'] = `Bearer ${creds.apiKey}`
      return await this._apiRequest('https://api.hubapi.com' + path, method, headers, body)
    })

    this.providers.set('salesforce', async (creds, method, path, body?) => {
      const instanceUrl = creds.baseUrl || 'https://login.salesforce.com'
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }

      if (creds.accessToken && creds.accountId) {
        headers['Authorization'] = `Bearer ${creds.accessToken}`
        return await this._apiRequest(instanceUrl + path, method, headers, body)
      }

      const tokenRes = await this._apiRequest(
        instanceUrl + '/services/oauth2/token',
        'GET',
        headers,
        null,
        'urlencoded',
        `grant_type=refresh_token&refresh_token=${creds.password}&client_id=${creds.clientId}&client_secret=${creds.clientSecret}`
      )

      const accessToken = tokenRes.access_token
      const apiUrl = tokenRes.instance_url || instanceUrl
      headers['Authorization'] = `Bearer ${accessToken}`

      if (tokenRes.id) {
        await this.saveOAuthToken('salesforce', tokenRes)
      }

      return await this._apiRequest(apiUrl + path, method, headers, body)
    })

    this.providers.set('pipedrive', async (creds, method, path, body?) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      if (creds.accessToken) headers['Authorization'] = `Bearer ${creds.accessToken}`
      else if (creds.apiKey) headers['Authorization'] = `Bearer ${creds.apiKey}`
      return await this._apiRequest('https://api.pipedrive.com/v1' + path, method, headers, body)
    })

    this.providers.set('zoho', async (creds, method, path, body?) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      if (creds.accessToken) headers['Authorization'] = `Bearer ${creds.accessToken}`
      return await this._apiRequest('https://www.zohoapis.com/crm/v2' + path, method, headers, body)
    })

    this.providers.set('erpnext', async (creds, method, path, body?) => {
      const baseUrl = creds.baseUrl || 'https://your-erpnext-instance.frappe.cloud'
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      }
      if (creds.apiKey) {
        headers['Authorization'] = `Basic ${creds.apiKey}`
      } else if (creds.accessToken) {
        headers['Authorization'] = `Bearer ${creds.accessToken}`
      }
      return await this._apiRequest(baseUrl + '/api/resource' + path, method, headers, body)
    })
  }

  private async _apiRequest(
    url: string,
    method: string,
    headers: Record<string, string>,
    body?: any,
    contentType?: string,
    urlEncodedBody?: string
  ): Promise<any> {
    if (!(await isUrlSafe(url))) {
      throw new Error('API URL blocked by security policy')
    }
    const res = await fetch(url, {
      method,
      headers,
      body: contentType === 'urlencoded' ? urlEncodedBody : body ? JSON.stringify(body) : undefined
    })

    const text = await res.text()
    let data: any = {}
    try {
      data = JSON.parse(text)
    } catch {
      data = { raw: text }
    }

    if (!res.ok) {
      const error: any = new Error(data.message || data.error || `HTTP ${res.status}`)
      error.status = res.status
      error.data = data
      throw error
    }

    return data
  }

  private async saveOAuthToken(provider: string, token: any): Promise<void> {
    const now = Date.now()
    const config = store.get(`crm-oauth-${provider}`) as any
    if (config) {
      config.accessToken = token.access_token
      config.refreshToken = token.refresh_token || config.refreshToken
      config.tokenExpiresAt = now + (token.expires_in || 3600) * 1000
      store.set(`crm-oauth-${provider}`, config)
    }
  }

  private async loadCredentials(provider: string): Promise<CrmCredentials | null> {
    if (!db) return null

    const configRow = (
      await db.select().from(crmSyncConfigs).where(eq(crmSyncConfigs.provider, provider))
    )[0]
    if (!configRow) return null

    const decrypted = EncryptionService.decrypt(configRow.credentials)
    if (!decrypted) return null

    return JSON.parse(decrypted) as CrmCredentials
  }

  private getProvider(
    provider: string
  ): ((creds: CrmCredentials, method: string, path: string, body?: any) => Promise<any>) | null {
    return this.providers.get(provider) || null
  }

  private parseFieldMapping(mappingJson: string | null): Record<string, CrmFieldMapping> {
    if (!mappingJson) return {}
    try {
      return JSON.parse(mappingJson)
    } catch {
      return {}
    }
  }

  async syncAll(): Promise<void> {
    if (!db) return
    const configs = await db
      .select()
      .from(crmSyncConfigs)
      .where(eq(crmSyncConfigs.autoSync, 1))
      .orderBy(desc(crmSyncConfigs.lastSyncAt))

    for (const config of configs) {
      try {
        await this.syncByConfigId(config.id)
      } catch (err: any) {
        console.error(`[CrmSyncService] Sync failed for ${config.name}:`, err.message)
        await this.logSync(config.id, 'sync', 'lead', null, 'error', err.message)
      }
    }
  }

  async syncByConfigId(configId: string, executionId?: string): Promise<CrmSyncResult> {
    if (!db) throw new Error('Database not available')

    const config = (
      await db.select().from(crmSyncConfigs).where(eq(crmSyncConfigs.id, configId))
    )[0]
    if (!config) throw new Error(`CRM config ${configId} not found`)

    const start = Date.now()
    const provider = this.getProvider(config.provider)
    if (!provider) throw new Error(`Unsupported CRM provider: ${config.provider}`)

    const creds = await this.loadCredentials(config.provider)
    if (!creds) throw new Error(`No credentials found for ${config.provider}`)

    await this.logSync(config.id, 'sync', 'lead', null, 'success', null, start)

    const result: CrmSyncResult = {
      success: true,
      imported: 0,
      exported: 0,
      errors: [],
      durationMs: Date.now() - start
    }

    try {
      const mapping = this.parseFieldMapping(config.fieldMapping)
      const allLeads = await db.select().from(leads)

      if (config.syncDirection === 'to-crm' || config.syncDirection === 'two-way') {
        for (const lead of allLeads) {
          try {
            const crmData = this.mapLeadToCrm(lead, mapping)
            await provider(creds, 'POST', `/arix/${config.provider}/leads`, crmData)
            result.exported++
          } catch (err: any) {
            result.errors.push(`Export failed for lead ${lead.id}: ${err.message}`)
          }
        }
      }

      if (config.syncDirection === 'from-crm' || config.syncDirection === 'two-way') {
        try {
          const remoteLeads = await provider(creds, 'GET', `/arix/${config.provider}/leads`)
          const remoteList = Array.isArray(remoteLeads)
            ? remoteLeads
            : remoteLeads.leads || remoteLeads.data || []
          for (const remoteLead of remoteList) {
            try {
              const localData = this.mapCrmToLead(remoteLead, mapping)
              const existing = (
                await db
                  .select()
                  .from(leads)
                  .where(eq(leads.email, localData.email || ''))
              )[0]
              if (existing) {
                await db.update(leads).set(localData).where(eq(leads.id, existing.id))
              } else {
                await db.insert(leads).values({
                  ...localData,
                  id: `crm-${config.provider}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  businessName: localData.businessName || localData.email || 'CRM Import',
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  dedupeKey: localData.dedupeKey || localData.email || `crm-${Date.now()}`
                })
              }
              result.imported++
            } catch (err: any) {
              result.errors.push(`Import failed for lead: ${err.message}`)
            }
          }
        } catch (err: any) {
          result.errors.push(`Bulk import failed: ${err.message}`)
        }
      }

      await db
        .update(crmSyncConfigs)
        .set({
          lastSyncAt: Date.now(),
          lastSyncStatus: result.errors.length > 0 ? 'partial' : 'success',
          lastSyncError: result.errors.length > 0 ? result.errors.join('; ') : null,
          updatedAt: Date.now()
        })
        .where(eq(crmSyncConfigs.id, configId))

      if (executionId) {
        this.emit('sync:complete', { configId, executionId, result })
        eventBus.publish('crm:sync:complete', { configId, executionId, result })
      }
    } catch (err: any) {
      result.success = false
      result.errors.push(err.message)
      await db
        .update(crmSyncConfigs)
        .set({ lastSyncStatus: 'error', lastSyncError: err.message, updatedAt: Date.now() })
        .where(eq(crmSyncConfigs.id, configId))
    }

    result.durationMs = Date.now() - start
    await this.logSync(
      config.id,
      'sync',
      'lead',
      null,
      result.success ? 'success' : 'error',
      result.errors.join('; ') || null,
      start,
      Date.now()
    )

    return result
  }

  async syncLeadToCrm(
    provider: string,
    leadId: string,
    executionId?: string
  ): Promise<{ success: boolean; crmId?: string; error?: string }> {
    if (!db) return { success: false, error: 'Database not available' }
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return { success: false, error: 'Lead not found' }

    const config = (
      await db.select().from(crmSyncConfigs).where(eq(crmSyncConfigs.provider, provider))
    )[0]
    if (!config) {
      console.warn(`[CrmSyncService] No CRM config found for provider ${provider}`)
      return { success: false, error: `No CRM config found for provider ${provider}` }
    }

    const providerFn = this.getProvider(provider)
    if (!providerFn) {
      console.error(`[CrmSyncService] No provider implementation for ${provider}`)
      return { success: false, error: `No provider implementation for ${provider}` }
    }

    const creds = await this.loadCredentials(provider)
    if (!creds) return { success: false, error: 'No credentials found' }

    const mapping = this.parseFieldMapping(config.fieldMapping)
    const crmData = this.mapLeadToCrm(lead, mapping)

    try {
      const response = await providerFn(creds, 'POST', `/arix/${provider}/leads`, crmData)
      this.emit('lead:synced', { leadId, provider, executionId })
      await this.logSync(config.id, 'export', 'lead', leadId, 'success', null)
      return { success: true, crmId: response?.id?.toString() ?? response?.vid?.toString() }
    } catch (err: any) {
      this.emit('sync:error', { leadId, provider, error: err.message })
      await this.logSync(config.id, 'export', 'lead', leadId, 'error', err.message)
      return { success: false, error: err.message }
    }
  }

  private mapLeadToCrm(lead: any, mapping: Record<string, CrmFieldMapping>): Record<string, any> {
    const result: Record<string, any> = {}
    const defaultMapping: Record<string, string> = {
      businessName: 'company',
      email: 'email',
      phone: 'phone',
      website: 'website',
      address: 'address',
      category: 'industry',
      status: 'status',
      owner: 'owner',
      enrichmentScore: 'score'
    }

    for (const [leadField, fieldMapping] of Object.entries(mapping)) {
      const value = lead[leadField] || lead[fieldMapping.leadField]
      if (value !== undefined) {
        result[fieldMapping.crmField] = value
      }
    }

    if (Object.keys(result).length === 0) {
      for (const [leadField, crmField] of Object.entries(defaultMapping)) {
        if (lead[leadField] !== undefined && lead[leadField] !== null) {
          result[crmField] = lead[leadField]
        }
      }
    }

    return result
  }

  private mapCrmToLead(remote: any, mapping: Record<string, CrmFieldMapping>): Record<string, any> {
    const result: Record<string, any> = {}
    if (remote.id) result.id = `crm-${remote.id}`
    if (remote.company) result.businessName = remote.company
    if (remote.email) result.email = remote.email
    if (remote.phone) result.phone = remote.phone
    if (remote.website) result.website = remote.website
    result.category = remote.industry || remote.category || null
    result.status = remote.status || 'New'
    result.owner = remote.owner || null
    if (remote.score !== undefined) result.enrichmentScore = remote.score
    return result
  }

  private async logSync(
    configId: string,
    operation: string,
    entityType: string | null,
    entityId: string | null,
    status: string,
    error: string | null = null,
    startedAt?: number,
    completedAt?: number
  ): Promise<void> {
    if (!db) return
    await db.insert(crmSyncLogs).values({
      id: `cslog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      configId,
      operation,
      entityType,
      entityId,
      status,
      error,
      startedAt: startedAt || Date.now(),
      completedAt: completedAt || Date.now(),
      itemCount: 0
    })
  }

  async listConfigs(): Promise<any[]> {
    if (!db) return []
    return await db.select().from(crmSyncConfigs).orderBy(desc(crmSyncConfigs.createdAt))
  }

  async saveConfig(config: {
    id?: string
    provider: string
    name: string
    credentials: string
    syncDirection?: string
    fieldMapping?: string
    autoSync?: boolean
    syncIntervalMinutes?: number
  }): Promise<string> {
    if (!db) throw new Error('Database not available')
    const id = config.id || `crm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    const existing = await db.select().from(crmSyncConfigs).where(eq(crmSyncConfigs.id, id))
    if (existing.length > 0) {
      await db
        .update(crmSyncConfigs)
        .set({
          provider: config.provider,
          name: config.name,
          credentials: EncryptionService.encrypt(config.credentials),
          syncDirection: config.syncDirection || 'two-way',
          fieldMapping: config.fieldMapping || null,
          autoSync: config.autoSync ? 1 : 0,
          syncIntervalMinutes: config.syncIntervalMinutes || 30,
          updatedAt: now
        })
        .where(eq(crmSyncConfigs.id, id))
    } else {
      await db.insert(crmSyncConfigs).values({
        id,
        provider: config.provider,
        name: config.name,
        credentials: EncryptionService.encrypt(config.credentials),
        syncDirection: config.syncDirection || 'two-way',
        fieldMapping: config.fieldMapping || null,
        autoSync: config.autoSync ? 1 : 0,
        syncIntervalMinutes: config.syncIntervalMinutes || 30,
        lastSyncStatus: 'idle',
        createdAt: now,
        updatedAt: now
      })
    }
    return id
  }

  async deleteConfig(id: string): Promise<void> {
    if (!db) return
    await db.delete(crmSyncConfigs).where(eq(crmSyncConfigs.id, id))
    await db.delete(crmSyncLogs).where(eq(crmSyncLogs.configId, id))
  }

  async getLogs(configId?: string, limit = 100): Promise<any[]> {
    if (!db) return []
    if (configId) {
      return await db
        .select()
        .from(crmSyncLogs)
        .where(eq(crmSyncLogs.configId, configId))
        .orderBy(desc(crmSyncLogs.startedAt))
        .limit(limit)
    }
    return await db.select().from(crmSyncLogs).orderBy(desc(crmSyncLogs.startedAt)).limit(limit)
  }

  async testConnection(config: {
    provider: string
    credentials: string
  }): Promise<{ ok: boolean; error?: string }> {
    try {
      const providerFn = this.getProvider(config.provider)
      if (!providerFn) return { ok: false, error: `Unsupported provider: ${config.provider}` }

      const creds: CrmCredentials = JSON.parse(config.credentials)
      let path = ''
      let method = 'GET'

      switch (config.provider) {
        case 'hubspot':
          path = '/crm/v3/objects/contacts'
          method = 'GET'
          break
        case 'salesforce':
          path = '/services/data/v58.0/sobjects/Lead'
          method = 'GET'
          break
        case 'pipedrive':
          path = '/users/me'
          method = 'GET'
          break
        case 'zoho':
          path = '/Leads'
          method = 'GET'
          break
        default:
          return { ok: false, error: `No test endpoint for ${config.provider}` }
      }

      await providerFn(creds, method, path)
      return { ok: true }
    } catch (err: any) {
      return { ok: false, error: err.message }
    }
  }

  async getProviderList(): Promise<string[]> {
    return Array.from(this.providers.keys())
  }
}

import Store from 'electron-store'
const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()
