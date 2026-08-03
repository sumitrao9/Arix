import { db } from '../db/client'
import { externalWebhooks, webhookDeliveries } from '../db/schema'
import { EncryptionService } from './encryption'
import { eq, desc, and } from 'drizzle-orm'
import { randomUUID } from 'crypto'

interface ExternalWebhookConfig {
  id: string
  name: string
  targetUrl: string
  eventTypes: string[]
  authType: string
  authValue?: string
  active: boolean
}

interface WebhookDeliveryResult {
  ok: boolean
  status?: number
  error?: string
}

const DEFAULT_EVENT_TYPES: string[] = [
  'lead.created',
  'lead.enriched',
  'lead.assigned',
  'email.sent',
  'email.reply_received',
  'email.bounced',
  'campaign.completed',
  'workflow.completed',
  'ab_test.winner'
]

export class ExternalWebhookService {
  async deliver(eventType: string, data: any): Promise<WebhookDeliveryResult[]> {
    if (!db) return []

    const configs = await db
      .select()
      .from(externalWebhooks)
      .where(and(eq(externalWebhooks.active, 1), eq(externalWebhooks.targetUrl, 'placeholder')))

    const allConfigs = await db
      .select()
      .from(externalWebhooks)
      .where(eq(externalWebhooks.active, 1))
    const matching = allConfigs.filter((c) => {
      try {
        const types = JSON.parse(c.eventTypes)
        return types.includes('*') || types.includes(eventType)
      } catch {
        return false
      }
    })

    const results: WebhookDeliveryResult[] = []

    for (const config of matching) {
      const result = await this.deliverTo(config, eventType, data)
      results.push(result)

      await db.insert(webhookDeliveries).values({
        id: `ewd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        endpointId: config.id,
        payload: JSON.stringify({ eventType, data }).slice(0, 2000),
        responseStatus: result.status,
        success: Boolean(result.ok),
        deliveredAt: Date.now(),
        error: result.error || null
      })
    }

    return results
  }

  private async deliverTo(
    config: any,
    eventType: string,
    data: any
  ): Promise<WebhookDeliveryResult> {
    try {
      const targetUrl = EncryptionService.decrypt(config.targetUrl) || config.targetUrl
      const authValue = config.authValue ? EncryptionService.decrypt(config.authValue) : undefined

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Arix-Event': eventType,
        'X-Arix-Signature': this.generateSignature(targetUrl, eventType, data)
      }

      if (authValue) {
        if (config.authType === 'bearer') {
          headers['Authorization'] = `Bearer ${authValue}`
        } else if (config.authType === 'basic') {
          headers['Authorization'] = `Basic ${Buffer.from(authValue).toString('base64')}`
        }
      }

      const payload = {
        eventType,
        data,
        timestamp: Date.now(),
        source: 'arix'
      }

      const res = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        redirect: 'follow'
      })

      if (!res.ok) {
        const body = (await res.text()).slice(0, 500)
        return { ok: false, status: res.status, error: `HTTP ${res.status}: ${body}` }
      }

      return { ok: true, status: res.status }
    } catch (err: any) {
      return { ok: false, error: err.message }
    }
  }

  private generateSignature(url: string, eventType: string, data: any): string {
    const crypto = require('crypto')
    const payload = `${eventType}:${url}:${JSON.stringify(data)}`
    return crypto
      .createHmac('sha256', process.env.ARIES_WEBHOOK_SECRET || 'arix-default-secret')
      .update(payload)
      .digest('hex')
  }

  async listConfigs(): Promise<any[]> {
    if (!db) return []
    return await db.select().from(externalWebhooks).orderBy(desc(externalWebhooks.createdAt))
  }

  async saveConfig(config: {
    id?: string
    name: string
    targetUrl: string
    eventTypes: string[] | string
    authType?: string
    authValue?: string
    active?: boolean
  }): Promise<string> {
    if (!db) throw new Error('Database not available')
    const id = config.id || `ewh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()

    const eventTypesStr = Array.isArray(config.eventTypes)
      ? JSON.stringify(config.eventTypes)
      : config.eventTypes

    const encryptedUrl = EncryptionService.encrypt(config.targetUrl)
    const encryptedAuth = config.authValue ? EncryptionService.encrypt(config.authValue) : null

    const existing = config.id
      ? await db.select().from(externalWebhooks).where(eq(externalWebhooks.id, config.id))
      : []

    if (existing.length > 0) {
      await db
        .update(externalWebhooks)
        .set({
          name: config.name,
          targetUrl: encryptedUrl,
          eventTypes: eventTypesStr,
          authType: config.authType || 'none',
          authValue: encryptedAuth,
          active: config.active ? 1 : 0,
          updatedAt: now
        })
        .where(eq(externalWebhooks.id, config.id!))
    } else {
      await db.insert(externalWebhooks).values({
        id,
        name: config.name,
        targetUrl: encryptedUrl,
        eventTypes: eventTypesStr,
        authType: config.authType || 'none',
        authValue: encryptedAuth,
        active: config.active ? 1 : 0,
        createdAt: now,
        updatedAt: now
      })
    }
    return id
  }

  async deleteConfig(id: string): Promise<void> {
    if (!db) return
    await db.delete(externalWebhooks).where(eq(externalWebhooks.id, id))
  }

  async listDeliveryLog(limit = 100): Promise<any[]> {
    if (!db) return []
    return await db
      .select()
      .from(webhookDeliveries)
      .orderBy(desc(webhookDeliveries.deliveredAt))
      .limit(limit)
  }

  getEventTypes(): string[] {
    return DEFAULT_EVENT_TYPES
  }
}
