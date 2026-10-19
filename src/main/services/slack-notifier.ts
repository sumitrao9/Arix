import { db } from '../db/client'
import { slackNotifications } from '../db/schema'
import { EncryptionService } from './encryption'
import { isUrlSafe } from '../security'
import { eq, desc, and } from 'drizzle-orm'

interface SlackPayload {
  text: string
  channel?: string
  attachments?: any[]
}

const DEFAULT_EVENTS: string[] = [
  'campaign_milestone',
  'lead_replied',
  'lead_escalation',
  'workflow_completed',
  'workflow_failed',
  'campaign_winner',
  'ab_test_complete'
]

const EVENT_TEMPLATES: Record<string, (data: any) => { text: string; attachments?: any[] }> = {
  campaign_milestone: (d: any) => ({
    text: `📊 *Campaign Milestone* — ${d.campaignName || 'Campaign'} reached ${d.metric || 'target'}`,
    attachments: [
      {
        // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, sent to Slack's API which requires a literal hex string (main process, no CSS token cascade)
        color: '#3b82f6',
        fields: [
          { title: 'Variant', value: d.variant || 'N/A', short: true },
          { title: 'Count', value: String(d.count || 0), short: true }
        ]
      }
    ]
  }),
  lead_replied: (d: any) => ({
    text: `💌 *New Reply* — ${d.businessName || 'Lead'} replied`,
    attachments: [
      // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, see note above
      { color: '#22c55e', text: d.snippet || '' }
    ]
  }),
  lead_escalation: (d: any) => ({
    text: `⚠️ *SLA Escalation* — ${d.businessName || 'Lead'} (ID: ${d.leadId}) exceeded response SLA`,
    attachments: [
      {
        // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, see note above
        color: '#ef4444',
        fields: [
          { title: 'Timer', value: d.timerName || 'SLA Timer', short: true },
          { title: 'Action', value: d.escalationAction || 'notify', short: true }
        ]
      }
    ]
  }),
  workflow_completed: (d: any) => ({
    text: `✅ *Workflow Completed* — ${d.workflowName || 'Workflow'} finished successfully`,
    attachments: [
      {
        // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, see note above
        color: '#10b981',
        fields: [{ title: 'Execution', value: d.executionId || 'N/A', short: true }]
      }
    ]
  }),
  workflow_failed: (d: any) => ({
    text: `❌ *Workflow Failed* — ${d.workflowName || 'Workflow'} encountered an error`,
    attachments: [
      // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, see note above
      { color: '#ef4444', text: d.error || '' }
    ]
  }),
  campaign_winner: (d: any) => ({
    text: `🏆 *A/B Test Winner* — Variant ${d.winningVariant} won ${d.campaignName || 'campaign'}`,
    attachments: [
      {
        // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, see note above
        color: '#f59e0b',
        fields: [
          { title: 'Confidence', value: `${d.confidence || 95}%`, short: true },
          { title: 'Metric', value: d.testMetric || 'open_rate', short: true }
        ]
      }
    ]
  }),
  ab_test_complete: (d: any) => ({
    text: `📈 *A/B Test Complete* — ${d.campaignName || 'Campaign'} results finalized`,
    attachments: [
      // eslint-disable-next-line no-restricted-syntax -- Slack attachment color, see note above
      { color: '#8b5cf6', text: JSON.stringify(d.variants || {}, null, 2) }
    ]
  })
}

export class SlackNotifier {
  async notify(
    eventType: string,
    data: any
  ): Promise<{ ok: boolean; delivered: number; error?: string }> {
    if (!db) return { ok: false, delivered: 0, error: 'Database not available' }

    const configs = await db
      .select()
      .from(slackNotifications)
      .where(and(eq(slackNotifications.active, 1), eq(slackNotifications.eventTypes, eventType)))

    if (configs.length === 0) {
      return { ok: true, delivered: 0 }
    }

    const template = EVENT_TEMPLATES[eventType] || ((d: any) => ({ text: JSON.stringify(d || {}) }))
    let delivered = 0
    const errors: string[] = []

    for (const config of configs) {
      const webhookUrl = EncryptionService.decrypt(config.webhookUrl)
      if (!webhookUrl) {
        errors.push(`Could not decrypt webhook URL for ${config.name}`)
        continue
      }
      if (!(await isUrlSafe(webhookUrl))) {
        errors.push(`Webhook URL blocked by security policy for ${config.name}`)
        continue
      }

      const { text, attachments } = template(data)
      const payload: SlackPayload = {
        text,
        ...(config.channel ? { channel: config.channel } : {}),
        ...(attachments ? { attachments } : {})
      }

      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })

        if (res.ok) {
          delivered++
        } else {
          errors.push(`${config.name}: HTTP ${res.status}`)
        }
      } catch (err: any) {
        errors.push(`${config.name}: ${err.message}`)
      }
    }

    return { ok: errors.length < configs.length, delivered, error: errors.join('; ') }
  }

  async listConfigs(): Promise<any[]> {
    if (!db) return []
    return await db.select().from(slackNotifications).orderBy(desc(slackNotifications.createdAt))
  }

  async saveConfig(config: {
    id?: string
    name: string
    webhookUrl: string
    channel?: string
    eventTypes: string[]
    active?: boolean
  }): Promise<string> {
    if (!db) throw new Error('Database not available')
    const id = config.id || `slack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    const existing = config.id
      ? await db.select().from(slackNotifications).where(eq(slackNotifications.id, config.id))
      : []

    if (existing.length > 0) {
      await db
        .update(slackNotifications)
        .set({
          name: config.name,
          webhookUrl: EncryptionService.encrypt(config.webhookUrl),
          channel: config.channel || null,
          eventTypes: JSON.stringify(config.eventTypes),
          active: config.active ? 1 : 0,
          updatedAt: now
        })
        .where(eq(slackNotifications.id, config.id!))
    } else {
      await db.insert(slackNotifications).values({
        id,
        name: config.name,
        webhookUrl: EncryptionService.encrypt(config.webhookUrl),
        channel: config.channel || null,
        eventTypes: JSON.stringify(config.eventTypes),
        active: config.active ? 1 : 0,
        createdAt: now,
        updatedAt: now
      })
    }
    return id
  }

  async deleteConfig(id: string): Promise<void> {
    if (!db) return
    await db.delete(slackNotifications).where(eq(slackNotifications.id, id))
  }

  async testConnection(
    webhookUrl: string,
    channel?: string,
    testMsg = 'Test notification from Arix'
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const decrypted = EncryptionService.decrypt(webhookUrl)
      const url = decrypted || webhookUrl
      if (!(await isUrlSafe(url))) {
        return { ok: false, error: 'Webhook URL blocked by security policy' }
      }
      const payload: SlackPayload = { text: testMsg }
      if (channel) payload.channel = channel

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (res.ok) return { ok: true }
      const errText = await res.text()
      return { ok: false, error: `HTTP ${res.status}: ${errText.slice(0, 200)}` }
    } catch (err: any) {
      return { ok: false, error: err.message }
    }
  }

  getEventTypes(): string[] {
    return DEFAULT_EVENTS
  }
}
