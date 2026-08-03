import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type MessageChannel = 'sms' | 'whatsapp'
export type MessageStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'opted_out'

export interface MessageTemplate {
  id: string
  name: string
  channel: MessageChannel
  body: string
  variables: string[]
  category: 'follow_up' | 'reminder' | 'promotion' | 'notification' | 'welcome' | 'custom'
  active: boolean
  createdAt: number
  updatedAt: number
}

export interface OutgoingMessage {
  id: string
  channel: MessageChannel
  to: string
  from?: string
  body: string
  templateId?: string
  leadId?: string
  status: MessageStatus
  providerMessageId?: string
  error?: string
  sentAt?: number
  deliveredAt?: number
  readAt?: number
  optedOut: boolean
  createdAt: number
  updatedAt: number
}

export interface OptInStatus {
  phone: string
  channel: MessageChannel
  optedIn: boolean
  source: string
  optedInAt?: number
  optedOutAt?: number
  ipAddress?: string
}

export interface SmsConfig {
  provider: 'twilio' | 'none'
  accountSid?: string
  authToken?: string
  phoneNumber?: string
  enabled: boolean
}

export interface WhatsAppConfig {
  provider: 'twilio' | 'meta' | 'none'
  accountSid?: string
  authToken?: string
  phoneNumber?: string
  businessId?: string
  enabled: boolean
}

function getSmsConfig(): SmsConfig {
  return (store.get('messaging.sms') as SmsConfig) || { provider: 'none', enabled: false }
}

function getWhatsAppConfig(): WhatsAppConfig {
  return (store.get('messaging.whatsapp') as WhatsAppConfig) || { provider: 'none', enabled: false }
}

export function createTemplate(options: {
  name: string
  channel: MessageChannel
  body: string
  category?: MessageTemplate['category']
  variables?: string[]
}): MessageTemplate {
  const now = Date.now()
  const variables = extractVariables(options.body)
  return {
    id: `tpl-${now}`,
    name: options.name,
    channel: options.channel,
    body: options.body,
    variables,
    category: options.category || 'custom',
    active: true,
    createdAt: now,
    updatedAt: now
  }
}

export function extractVariables(text: string): string[] {
  const matches = text.match(/\{\{(\w+)\}\}/g) || []
  return [...new Set(matches.map((m) => m.replace(/[{}]/g, '')))]
}

export function interpolateTemplate(template: string, data: Record<string, any>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] || `{{${key}}}`)
}

export async function saveTemplate(template: MessageTemplate): Promise<boolean> {
  try {
    const templates = getTemplates()
    const existingIndex = templates.findIndex((t) => t.id === template.id)
    if (existingIndex >= 0) templates[existingIndex] = template
    else templates.push(template)
    store.set('messaging.templates', templates)
    return true
  } catch (err) {
    console.error('[Messaging] Save template error:', err)
    return false
  }
}

export function getTemplates(): MessageTemplate[] {
  return (store.get('messaging.templates') as MessageTemplate[]) || []
}

export function getTemplate(templateId: string): MessageTemplate | undefined {
  return getTemplates().find((t) => t.id === templateId)
}

export function getTemplatesByChannel(channel: MessageChannel): MessageTemplate[] {
  return getTemplates().filter((t) => t.channel === channel && t.active)
}

export async function deleteTemplate(templateId: string): Promise<boolean> {
  try {
    const templates = getTemplates().filter((t) => t.id !== templateId)
    store.set('messaging.templates', templates)
    return true
  } catch {
    return false
  }
}

export async function sendSms(
  to: string,
  body: string,
  options: { from?: string; templateId?: string; leadId?: string } = {}
): Promise<OutgoingMessage> {
  const config = getSmsConfig()
  const messageId = `sms-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

  const message: OutgoingMessage = {
    id: messageId,
    channel: 'sms',
    to,
    from: options.from || config.phoneNumber,
    body,
    templateId: options.templateId,
    leadId: options.leadId,
    status: 'queued',
    optedOut: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  if (!config.enabled || config.provider === 'none') {
    message.status = 'failed'
    message.error = 'SMS not configured'
    store.set(`message:${messageId}`, message)
    return message
  }

  try {
    if (config.provider === 'twilio') {
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization:
              'Basic ' + Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({
            To: to,
            From: options.from || config.phoneNumber || '',
            Body: body
          })
        }
      )

      if (response.ok) {
        const result = await response.json()
        message.status = 'sent'
        message.providerMessageId = result.sid
        message.sentAt = Date.now()
      } else {
        const error = await response.text()
        message.status = 'failed'
        message.error = error
      }
    }
  } catch (err: any) {
    message.status = 'failed'
    message.error = err.message
  }

  store.set(`message:${messageId}`, message)
  return message
}

export async function sendWhatsApp(
  to: string,
  body: string,
  options: { from?: string; templateId?: string; leadId?: string } = {}
): Promise<OutgoingMessage> {
  const config = getWhatsAppConfig()
  const messageId = `wa-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

  const message: OutgoingMessage = {
    id: messageId,
    channel: 'whatsapp',
    to,
    from: options.from || config.phoneNumber,
    body,
    templateId: options.templateId,
    leadId: options.leadId,
    status: 'queued',
    optedOut: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  if (!config.enabled || config.provider === 'none') {
    message.status = 'failed'
    message.error = 'WhatsApp not configured'
    store.set(`message:${messageId}`, message)
    return message
  }

  try {
    if (config.provider === 'twilio') {
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization:
              'Basic ' + Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({
            To: `whatsapp:${to}`,
            From: `whatsapp:${options.from || config.phoneNumber || ''}`,
            Body: body
          })
        }
      )

      if (response.ok) {
        const result = await response.json()
        message.status = 'sent'
        message.providerMessageId = result.sid
        message.sentAt = Date.now()
      } else {
        const error = await response.text()
        message.status = 'failed'
        message.error = error
      }
    }
  } catch (err: any) {
    message.status = 'failed'
    message.error = err.message
  }

  store.set(`message:${messageId}`, message)
  return message
}

export async function sendMessage(
  channel: MessageChannel,
  to: string,
  body: string,
  options: { from?: string; templateId?: string; leadId?: string } = {}
): Promise<OutgoingMessage> {
  if (channel === 'whatsapp') return sendWhatsApp(to, body, options)
  return sendSms(to, body, options)
}

export async function optIn(
  phone: string,
  channel: MessageChannel,
  source: string,
  ipAddress?: string
): Promise<OptInStatus> {
  const status: OptInStatus = {
    phone,
    channel,
    optedIn: true,
    source,
    optedInAt: Date.now(),
    ipAddress
  }
  store.set(`optin:${phone}:${channel}`, status)
  return status
}

export async function optOut(
  phone: string,
  channel: MessageChannel,
  reason?: string
): Promise<OptInStatus> {
  const existing = store.get(`optin:${phone}:${channel}`) as OptInStatus | undefined
  const status: OptInStatus = {
    phone,
    channel,
    optedIn: false,
    source: existing?.source || 'manual',
    optedInAt: existing?.optedInAt,
    optedOutAt: Date.now()
  }
  store.set(`optin:${phone}:${channel}`, status)
  return status
}

export async function checkOptIn(phone: string, channel: MessageChannel): Promise<boolean> {
  const status = store.get(`optin:${phone}:${channel}`) as OptInStatus | undefined
  return status?.optedIn ?? false
}

export async function getOptedOutPhones(channel?: MessageChannel): Promise<string[]> {
  const keys = Object.keys(store.store || {})
  const optedOut: string[] = []
  for (const key of keys) {
    if (key.startsWith('optin:')) {
      const status = store.get(key) as OptInStatus | undefined
      if (status && !status.optedIn && (!channel || status.channel === channel)) {
        optedOut.push(status.phone)
      }
    }
  }
  return optedOut
}

export async function getMessage(messageId: string): Promise<OutgoingMessage | null> {
  try {
    return (store.get(`message:${messageId}`) as OutgoingMessage) || null
  } catch {
    return null
  }
}

export async function getMessagesByLead(leadId: string): Promise<OutgoingMessage[]> {
  try {
    const keys = Object.keys(store.store || {})
    const messages: OutgoingMessage[] = []
    for (const key of keys) {
      if (key.startsWith('message:')) {
        const message = store.get(key) as OutgoingMessage | undefined
        if (message && message.leadId === leadId) messages.push(message)
      }
    }
    return messages.sort((a, b) => b.createdAt - a.createdAt)
  } catch {
    return []
  }
}

export async function getMessagesByPhone(phone: string): Promise<OutgoingMessage[]> {
  try {
    const keys = Object.keys(store.store || {})
    const messages: OutgoingMessage[] = []
    for (const key of keys) {
      if (key.startsWith('message:')) {
        const message = store.get(key) as OutgoingMessage | undefined
        if (message && message.to === phone) messages.push(message)
      }
    }
    return messages.sort((a, b) => b.createdAt - a.createdAt)
  } catch {
    return []
  }
}

export async function getMessagingStats(): Promise<{
  totalSent: number
  totalDelivered: number
  totalRead: number
  totalFailed: number
  totalOptedOut: number
  byChannel: Record<MessageChannel, { sent: number; delivered: number; failed: number }>
  deliveryRate: number
  optOutRate: number
}> {
  const keys = Object.keys(store.store || {})
  const messages: OutgoingMessage[] = []
  for (const key of keys) {
    if (key.startsWith('message:')) {
      const message = store.get(key) as OutgoingMessage | undefined
      if (message) messages.push(message)
    }
  }

  const totalSent = messages.filter(
    (m) => m.status === 'sent' || m.status === 'delivered' || m.status === 'read'
  ).length
  const totalDelivered = messages.filter(
    (m) => m.status === 'delivered' || m.status === 'read'
  ).length
  const totalRead = messages.filter((m) => m.status === 'read').length
  const totalFailed = messages.filter((m) => m.status === 'failed').length
  const totalOptedOut = messages.filter((m) => m.optedOut).length

  const byChannel = {
    sms: { sent: 0, delivered: 0, failed: 0 },
    whatsapp: { sent: 0, delivered: 0, failed: 0 }
  } as Record<MessageChannel, { sent: number; delivered: number; failed: number }>

  messages.forEach((m) => {
    if (m.status === 'sent' || m.status === 'delivered' || m.status === 'read')
      byChannel[m.channel].sent++
    if (m.status === 'delivered' || m.status === 'read') byChannel[m.channel].delivered++
    if (m.status === 'failed') byChannel[m.channel].failed++
  })

  const deliveryRate = totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 0
  const optOutRate = totalSent > 0 ? Math.round((totalOptedOut / totalSent) * 100) : 0

  return {
    totalSent,
    totalDelivered,
    totalRead,
    totalFailed,
    totalOptedOut,
    byChannel,
    deliveryRate,
    optOutRate
  }
}

export async function getOptInStatus(
  phone: string,
  channel: MessageChannel
): Promise<OptInStatus | null> {
  try {
    return (store.get(`optin:${phone}:${channel}`) as OptInStatus) || null
  } catch {
    return null
  }
}

export function saveSmsConfig(config: Partial<SmsConfig>): void {
  const current = getSmsConfig()
  store.set('messaging.sms', { ...current, ...config })
}

export function saveWhatsAppConfig(config: Partial<WhatsAppConfig>): void {
  const current = getWhatsAppConfig()
  store.set('messaging.whatsapp', { ...current, ...config })
}
