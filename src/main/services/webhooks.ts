import Store from 'electron-store'
import { createHmac } from 'crypto'
import { isUrlSafe } from '../security'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type WebhookEvent =
  | 'lead.created'
  | 'lead.updated'
  | 'lead.status_changed'
  | 'lead.assigned'
  | 'lead.scored'
  | 'lead.enriched'
  | 'email.sent'
  | 'email.opened'
  | 'email.clicked'
  | 'email.replied'
  | 'email.bounced'
  | 'email.unsubscribed'
  | 'campaign.created'
  | 'campaign.completed'
  | 'campaign.stats_updated'
  | 'booking.created'
  | 'booking.cancelled'
  | 'booking.completed'
  | 'message.sent'
  | 'message.delivered'
  | 'message.failed'
  | 'dsr.created'
  | 'dsr.completed'
  | 'automation.started'
  | 'automation.completed'
  | 'automation.failed'
  | 'automation.step_executed'
  | 'nurture.step_executed'
  | 'sla:escalation'

export interface WebhookEndpoint {
  id: string
  name: string
  url: string
  method: 'GET' | 'POST' | 'PUT'
  headers: Record<string, string>
  events: WebhookEvent[]
  active: boolean
  retryCount: number
  retryDelayMs: number
  timeoutMs: number
  secret?: string
  zapierEnabled: boolean
  zapierHookId?: string
  createdAt: number
  updatedAt: number
  lastTriggeredAt?: number
  lastSuccessAt?: number
  lastFailureAt?: number
  lastFailureReason?: string
  successCount: number
  failureCount: number
}

export interface WebhookPayload {
  id: string
  event: WebhookEvent
  timestamp: number
  data: any
  metadata: {
    source: string
    version: string
    environment: string
  }
}

export interface WebhookLog {
  id: string
  endpointId: string
  event: WebhookEvent
  requestPayload: any
  responseStatus?: number
  responseBody?: string
  error?: string
  durationMs: number
  retryAttempt: number
  success: boolean
  triggeredAt: number
}

export interface ZapierTemplate {
  id: string
  name: string
  description: string
  triggerEvent: WebhookEvent
  zapierUrl: string
  samplePayload: any
  category: string
  active: boolean
}

export function createWebhookEndpoint(options: {
  name: string
  url: string
  events: WebhookEvent[]
  method?: WebhookEndpoint['method']
  headers?: Record<string, string>
  retryCount?: number
  retryDelayMs?: number
  timeoutMs?: number
  secret?: string
  zapierEnabled?: boolean
  zapierHookId?: string
}): WebhookEndpoint {
  const now = Date.now()
  return {
    id: `webhook-${now}`,
    name: options.name,
    url: options.url,
    method: options.method || 'POST',
    headers: options.headers || {},
    events: options.events,
    active: true,
    retryCount: options.retryCount || 3,
    retryDelayMs: options.retryDelayMs || 1000,
    timeoutMs: options.timeoutMs || 5000,
    secret: options.secret,
    zapierEnabled: options.zapierEnabled || false,
    zapierHookId: options.zapierHookId,
    createdAt: now,
    updatedAt: now,
    successCount: 0,
    failureCount: 0
  }
}

export async function saveWebhookEndpoint(endpoint: WebhookEndpoint): Promise<boolean> {
  try {
    const endpoints = getWebhookEndpoints()
    const existingIndex = endpoints.findIndex((e) => e.id === endpoint.id)
    if (existingIndex >= 0) endpoints[existingIndex] = endpoint
    else endpoints.push(endpoint)
    store.set('webhooks.endpoints', endpoints)
    return true
  } catch (err) {
    console.error('[Webhook] Save error:', err)
    return false
  }
}

export function getWebhookEndpoints(): WebhookEndpoint[] {
  return (store.get('webhooks.endpoints') as WebhookEndpoint[]) || []
}

export function getWebhookEndpoint(endpointId: string): WebhookEndpoint | undefined {
  return getWebhookEndpoints().find((e) => e.id === endpointId)
}

export async function deleteWebhookEndpoint(endpointId: string): Promise<boolean> {
  try {
    const endpoints = getWebhookEndpoints().filter((e) => e.id !== endpointId)
    store.set('webhooks.endpoints', endpoints)
    return true
  } catch {
    return false
  }
}

export async function triggerWebhook(event: WebhookEvent, data: any): Promise<void> {
  const endpoints = getWebhookEndpoints().filter((e) => e.active && e.events.includes(event))

  for (const endpoint of endpoints) {
    await sendWebhook(endpoint, event, data)
  }
}

async function sendWebhook(
  endpoint: WebhookEndpoint,
  event: WebhookEvent,
  data: any
): Promise<WebhookLog> {
  const payload = buildPayload(event, data, endpoint.secret)
  const startTime = Date.now()
  let success = false
  let responseStatus: number | undefined
  let responseBody: string | undefined
  let error: string | undefined

  if (!(await isUrlSafe(endpoint.url))) {
    error = 'Webhook URL blocked by security policy'
    return {
      id: `wh-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      endpointId: endpoint.id,
      event,
      status: 'failed',
      statusCode: undefined,
      responseBody: error,
      timestamp: startTime,
      error
    } as any
  }

  for (let attempt = 0; attempt <= endpoint.retryCount; attempt++) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), endpoint.timeoutMs)

      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Event': event,
          'X-Webhook-ID': payload.id,
          'X-Webhook-Timestamp': payload.timestamp.toString(),
          ...(endpoint.secret
            ? { 'X-Webhook-Signature': generateSignature(payload, endpoint.secret) }
            : {}),
          ...endpoint.headers
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      })

      clearTimeout(timeoutId)
      responseStatus = response.status
      responseBody = await response.text()
      success = response.ok

      if (success) {
        endpoint.lastSuccessAt = Date.now()
        endpoint.successCount++
        break
      }

      error = `HTTP ${response.status}: ${responseBody.substring(0, 200)}`
    } catch (err: any) {
      error = err.message
      success = false

      if (attempt < endpoint.retryCount) {
        await new Promise((resolve) => setTimeout(resolve, endpoint.retryDelayMs * (attempt + 1)))
      }
    }
  }

  const durationMs = Date.now() - startTime
  endpoint.lastTriggeredAt = Date.now()
  endpoint.lastFailureAt = success ? endpoint.lastFailureAt : Date.now()
  endpoint.lastFailureReason = success ? undefined : error
  if (!success) endpoint.failureCount++
  endpoint.updatedAt = Date.now()

  await saveWebhookEndpoint(endpoint)

  const log: WebhookLog = {
    id: `webhook-log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    endpointId: endpoint.id,
    event,
    requestPayload: payload,
    responseStatus,
    responseBody,
    error,
    durationMs,
    retryAttempt: success ? 0 : endpoint.retryCount,
    success,
    triggeredAt: Date.now()
  }

  store.set(`webhook-log:${log.id}`, log)
  return log
}

function buildPayload(event: WebhookEvent, data: any, secret?: string): WebhookPayload {
  return {
    id: `payload-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    event,
    timestamp: Date.now(),
    data,
    metadata: {
      source: 'arix-automation',
      version: '1.0',
      environment: process.env.NODE_ENV || 'production'
    }
  }
}

function generateSignature(payload: WebhookPayload, secret: string): string {
  const hmac = createHmac('sha256', secret)
  hmac.update(JSON.stringify(payload))
  return hmac.digest('hex')
}

export async function getWebhookLogs(
  endpointId?: string,
  limit: number = 100
): Promise<WebhookLog[]> {
  try {
    const keys = Object.keys(store.store || {})
    const logs: WebhookLog[] = []

    for (const key of keys) {
      if (key.startsWith('webhook-log:')) {
        const log = store.get(key) as WebhookLog | undefined
        if (log && (!endpointId || log.endpointId === endpointId)) {
          logs.push(log)
        }
      }
    }

    return logs.sort((a, b) => b.triggeredAt - a.triggeredAt).slice(0, limit)
  } catch {
    return []
  }
}

export async function getWebhookStats(): Promise<{
  totalEndpoints: number
  activeEndpoints: number
  totalTriggers: number
  successRate: number
  avgResponseTime: number
  recentFailures: WebhookLog[]
  topEvents: Array<{ event: WebhookEvent; count: number }>
}> {
  const endpoints = getWebhookEndpoints()
  const logs = await getWebhookLogs(undefined, 500)

  const activeEndpoints = endpoints.filter((e) => e.active).length
  const totalTriggers = logs.length
  const successCount = logs.filter((l) => l.success).length
  const successRate = totalTriggers > 0 ? Math.round((successCount / totalTriggers) * 100) : 0
  const avgResponseTime =
    totalTriggers > 0
      ? Math.round(logs.reduce((sum, l) => sum + l.durationMs, 0) / totalTriggers)
      : 0

  const recentFailures = logs.filter((l) => !l.success).slice(0, 10)

  const eventCounts: Record<string, number> = {}
  logs.forEach((l) => {
    eventCounts[l.event] = (eventCounts[l.event] || 0) + 1
  })
  const topEvents = Object.entries(eventCounts)
    .map(([event, count]) => ({ event: event as WebhookEvent, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  return {
    totalEndpoints: endpoints.length,
    activeEndpoints,
    totalTriggers,
    successRate,
    avgResponseTime,
    recentFailures,
    topEvents
  }
}

export function getZapierTemplates(): ZapierTemplate[] {
  return [
    {
      id: 'zap-lead-created',
      name: 'New Lead Created',
      description: 'Triggered when a new lead is added to Arix',
      triggerEvent: 'lead.created',
      zapierUrl: 'https://hooks.zapier.com/hooks/catch/{{zapier_hook_id}}/',
      samplePayload: {
        event: 'lead.created',
        data: {
          leadId: 'lead-123',
          businessName: 'Acme Corp',
          email: 'john@acme.com',
          status: 'New'
        }
      },
      category: 'CRM',
      active: true
    },
    {
      id: 'zap-email-opened',
      name: 'Email Opened',
      description: 'Triggered when a prospect opens an email',
      triggerEvent: 'email.opened',
      zapierUrl: 'https://hooks.zapier.com/hooks/catch/{{zapier_hook_id}}/',
      samplePayload: {
        event: 'email.opened',
        data: { messageId: 'msg-123', leadId: 'lead-123', openedAt: Date.now() }
      },
      category: 'Email',
      active: true
    },
    {
      id: 'zap-email-replied',
      name: 'Email Replied',
      description: 'Triggered when a prospect replies to an email',
      triggerEvent: 'email.replied',
      zapierUrl: 'https://hooks.zapier.com/hooks/catch/{{zapier_hook_id}}/',
      samplePayload: {
        event: 'email.replied',
        data: { messageId: 'msg-123', leadId: 'lead-123', replyText: 'Yes, I am interested' }
      },
      category: 'Email',
      active: true
    },
    {
      id: 'zap-booking-created',
      name: 'New Booking Created',
      description: 'Triggered when a new meeting is booked',
      triggerEvent: 'booking.created',
      zapierUrl: 'https://hooks.zapier.com/hooks/catch/{{zapier_hook_id}}/',
      samplePayload: {
        event: 'booking.created',
        data: {
          bookingId: 'booking-123',
          pageId: 'page-1',
          attendeeName: 'John Doe',
          startTime: Date.now()
        }
      },
      category: 'Calendar',
      active: true
    },
    {
      id: 'zap-campaign-completed',
      name: 'Campaign Completed',
      description: 'Triggered when an email campaign finishes',
      triggerEvent: 'campaign.completed',
      zapierUrl: 'https://hooks.zapier.com/hooks/catch/{{zapier_hook_id}}/',
      samplePayload: {
        event: 'campaign.completed',
        data: { campaignId: 'camp-123', sent: 100, replies: 15, conversions: 5 }
      },
      category: 'Campaigns',
      active: true
    },
    {
      id: 'zap-lead-won',
      name: 'Lead Won',
      description: 'Triggered when a lead is marked as won',
      triggerEvent: 'lead.status_changed',
      zapierUrl: 'https://hooks.zapier.com/hooks/catch/{{zapier_hook_id}}/',
      samplePayload: {
        event: 'lead.status_changed',
        data: { leadId: 'lead-123', oldStatus: 'Contacted', newStatus: 'Won' }
      },
      category: 'CRM',
      active: true
    }
  ]
}

export async function createZapierWebhook(
  zapierHookId: string,
  events: WebhookEvent[]
): Promise<WebhookEndpoint> {
  const endpoint = createWebhookEndpoint({
    name: `Zapier Integration ${zapierHookId}`,
    url: `https://hooks.zapier.com/hooks/catch/${zapierHookId}/`,
    events,
    method: 'POST',
    zapierEnabled: true,
    zapierHookId
  })

  await saveWebhookEndpoint(endpoint)
  return endpoint
}

export async function testWebhook(endpointId: string): Promise<WebhookLog> {
  const endpoint = getWebhookEndpoint(endpointId)
  if (!endpoint) {
    throw new Error('Webhook endpoint not found')
  }

  const testData = {
    test: true,
    message: 'This is a test webhook from Arix',
    timestamp: Date.now()
  }
  return await sendWebhook(endpoint, 'lead.created', testData)
}

export function getWebhookEventCategories(): Record<string, WebhookEvent[]> {
  return {
    'Lead Events': [
      'lead.created',
      'lead.updated',
      'lead.status_changed',
      'lead.assigned',
      'lead.scored',
      'lead.enriched'
    ],
    'Email Events': [
      'email.sent',
      'email.opened',
      'email.clicked',
      'email.replied',
      'email.bounced',
      'email.unsubscribed'
    ],
    'Campaign Events': ['campaign.created', 'campaign.completed', 'campaign.stats_updated'],
    'Booking Events': ['booking.created', 'booking.cancelled', 'booking.completed'],
    'Messaging Events': ['message.sent', 'message.delivered', 'message.failed'],
    'System Events': [
      'dsr.created',
      'dsr.completed',
      'automation.started',
      'automation.completed',
      'automation.failed'
    ]
  }
}
