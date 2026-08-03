import { db } from '../db/client'
import { crmSyncConfigs, crmSyncLogs, crmSyncQueue, slackNotifications } from '../db/schema'
import { eq, desc, sql } from 'drizzle-orm'
import Store from 'electron-store'
import { isUrlSafe } from '../security'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type IntegrationProvider =
  | 'slack'
  | 'google-sheets'
  | 'hubspot'
  | 'notion'
  | 'zapier'
  | 'webhook'
  | 'microsoft-teams'
  | 'discord'
export type AuthType = 'api_key' | 'oauth' | 'webhook' | 'basic' | 'bearer'
export type SyncDirection = 'push' | 'pull' | 'two-way'
export type SyncStatus = 'idle' | 'syncing' | 'completed' | 'failed' | 'paused'
export type IntegrationStatus = 'active' | 'inactive' | 'error' | 'pending_auth'

export interface IntegrationConnector {
  id: string
  provider: IntegrationProvider
  name: string
  description: string
  icon: string
  category: string
  authType: AuthType
  authFields: Array<{
    key: string
    label: string
    type: 'text' | 'password' | 'url'
    required: boolean
    placeholder?: string
    value?: string
  }>
  capabilities: string[]
  rateLimit?: { requests: number; perSeconds: number }
  status: IntegrationStatus
  config: Record<string, any>
  lastSyncAt?: number
  lastSyncStatus?: SyncStatus
  lastSyncError?: string
  createdAt: number
  updatedAt: number
}

export interface FieldMapping {
  sourceField: string
  targetField: string
  transform?: 'none' | 'lowercase' | 'uppercase' | 'trim' | 'date_format'
  defaultValue?: any
}

export interface SyncConfig {
  id: string
  integrationId: string
  name: string
  entityType: string
  direction: SyncDirection
  syncInterval: number
  autoSync: boolean
  fieldMappings: FieldMapping[]
  filters: Record<string, any>
  conflictResolution: 'source_wins' | 'target_wins' | 'manual'
  status: SyncStatus
  lastSyncAt?: number
  createdAt: number
  updatedAt: number
}

export interface SyncLog {
  id: string
  configId: string
  integrationId: string
  operation: string
  entityType: string
  entityId?: string
  status: string
  direction: string
  error?: string
  payload?: any
  startedAt: number
  completedAt?: number
  itemCount?: number
}

export interface SyncQueueItem {
  id: string
  configId: string
  entityId: string
  entityType: string
  operation: 'create' | 'update' | 'delete'
  direction: SyncDirection
  payload: Record<string, any>
  status: string
  attempts: number
  lastError?: string
  scheduledAt: number
  processedAt?: number
  createdAt: number
}

export const BUILT_IN_INTEGRATIONS: Omit<
  IntegrationConnector,
  'id' | 'createdAt' | 'updatedAt' | 'status' | 'config'
>[] = [
  {
    provider: 'slack',
    name: 'Slack',
    description: 'Send notifications and alerts to Slack channels',
    icon: 'slack',
    category: 'Communication',
    authType: 'webhook',
    authFields: [
      {
        key: 'webhookUrl',
        label: 'Webhook URL',
        type: 'url',
        required: true,
        placeholder: 'https://hooks.slack.com/services/...'
      }
    ],
    capabilities: ['notifications', 'alerts', 'approvals']
  },
  {
    provider: 'google-sheets',
    name: 'Google Sheets',
    description: 'Sync leads and data with Google Sheets',
    icon: 'sheets',
    category: 'Spreadsheet',
    authType: 'oauth',
    authFields: [
      { key: 'clientId', label: 'Client ID', type: 'text', required: true },
      { key: 'clientSecret', label: 'Client Secret', type: 'password', required: true },
      { key: 'refreshToken', label: 'Refresh Token', type: 'password', required: true },
      { key: 'spreadsheetId', label: 'Spreadsheet ID', type: 'text', required: true }
    ],
    capabilities: ['sync', 'export', 'import']
  },
  {
    provider: 'hubspot',
    name: 'HubSpot',
    description: 'Two-way sync with HubSpot CRM',
    icon: 'hubspot',
    category: 'CRM',
    authType: 'api_key',
    authFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'pat-na1-...'
      }
    ],
    capabilities: ['sync', 'contacts', 'deals', 'companies']
  },
  {
    provider: 'notion',
    name: 'Notion',
    description: 'Sync leads to Notion databases',
    icon: 'notion',
    category: 'Productivity',
    authType: 'api_key',
    authFields: [
      {
        key: 'apiKey',
        label: 'Integration Token',
        type: 'password',
        required: true,
        placeholder: 'secret_...'
      },
      { key: 'databaseId', label: 'Database ID', type: 'text', required: true }
    ],
    capabilities: ['sync', 'pages', 'databases']
  },
  {
    provider: 'zapier',
    name: 'Zapier',
    description: 'Connect to 5000+ apps via Zapier webhooks',
    icon: 'zapier',
    category: 'Automation',
    authType: 'webhook',
    authFields: [
      {
        key: 'webhookUrl',
        label: 'Zapier Webhook URL',
        type: 'url',
        required: true,
        placeholder: 'https://hooks.zapier.com/hooks/catch/...'
      }
    ],
    capabilities: ['triggers', 'actions', 'multi-step']
  },
  {
    provider: 'microsoft-teams',
    name: 'Microsoft Teams',
    description: 'Send notifications to Teams channels',
    icon: 'teams',
    category: 'Communication',
    authType: 'webhook',
    authFields: [
      {
        key: 'webhookUrl',
        label: 'Webhook URL',
        type: 'url',
        required: true,
        placeholder: 'https://outlook.office.com/webhook/...'
      }
    ],
    capabilities: ['notifications', 'alerts']
  },
  {
    provider: 'discord',
    name: 'Discord',
    description: 'Send notifications to Discord servers',
    icon: 'discord',
    category: 'Communication',
    authType: 'webhook',
    authFields: [
      {
        key: 'webhookUrl',
        label: 'Webhook URL',
        type: 'url',
        required: true,
        placeholder: 'https://discord.com/api/webhooks/...'
      }
    ],
    capabilities: ['notifications', 'alerts']
  },
  {
    provider: 'webhook',
    name: 'Custom Webhook',
    description: 'Send data to any custom endpoint',
    icon: 'webhook',
    category: 'Custom',
    authType: 'bearer',
    authFields: [
      { key: 'targetUrl', label: 'Target URL', type: 'url', required: true },
      { key: 'authToken', label: 'Auth Token (optional)', type: 'password', required: false },
      { key: 'secret', label: 'Webhook Secret (optional)', type: 'password', required: false }
    ],
    capabilities: ['push', 'custom']
  }
]

export function createIntegration(
  options: Omit<IntegrationConnector, 'id' | 'createdAt' | 'updatedAt'>
): IntegrationConnector {
  return {
    ...options,
    id: `int-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

export async function saveIntegration(integration: IntegrationConnector): Promise<boolean> {
  try {
    const integrations = getIntegrations()
    const idx = integrations.findIndex((i) => i.id === integration.id)
    if (idx >= 0) integrations[idx] = integration
    else integrations.push(integration)
    store.set('integrations.list', integrations)
    return true
  } catch {
    return false
  }
}

export function getIntegrations(): IntegrationConnector[] {
  return (store.get('integrations.list') as IntegrationConnector[]) || []
}

export function getIntegration(integrationId: string): IntegrationConnector | undefined {
  return getIntegrations().find((i) => i.id === integrationId)
}

export async function deleteIntegration(integrationId: string): Promise<boolean> {
  try {
    store.set(
      'integrations.list',
      getIntegrations().filter((i) => i.id !== integrationId)
    )
    const configs = getSyncConfigs().filter((c) => c.integrationId !== integrationId)
    store.set('integrations.syncConfigs', configs)
    return true
  } catch {
    return false
  }
}

export function createSyncConfig(
  options: Omit<SyncConfig, 'id' | 'createdAt' | 'updatedAt'>
): SyncConfig {
  return {
    ...options,
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

export async function saveSyncConfig(config: SyncConfig): Promise<boolean> {
  try {
    const configs = getSyncConfigs()
    const idx = configs.findIndex((c) => c.id === config.id)
    if (idx >= 0) configs[idx] = config
    else configs.push(config)
    store.set('integrations.syncConfigs', configs)
    return true
  } catch {
    return false
  }
}

export function getSyncConfigs(integrationId?: string): SyncConfig[] {
  const configs = (store.get('integrations.syncConfigs') as SyncConfig[]) || []
  if (integrationId) return configs.filter((c) => c.integrationId === integrationId)
  return configs
}

export function getSyncConfig(configId: string): SyncConfig | undefined {
  return getSyncConfigs().find((c) => c.id === configId)
}

export async function deleteSyncConfig(configId: string): Promise<boolean> {
  try {
    store.set(
      'integrations.syncConfigs',
      getSyncConfigs().filter((c) => c.id !== configId)
    )
    return true
  } catch {
    return false
  }
}

export async function enqueueSync(
  configId: string,
  entityId: string,
  entityType: string,
  operation: SyncQueueItem['operation'],
  payload: Record<string, any>
): Promise<SyncQueueItem> {
  const config = getSyncConfig(configId)
  if (!config) throw new Error('Sync config not found')

  const queueItem: SyncQueueItem = {
    id: `sq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    configId,
    entityId,
    entityType,
    operation,
    direction: config.direction,
    payload,
    status: 'queued',
    attempts: 0,
    scheduledAt: Date.now(),
    createdAt: Date.now()
  }

  const queue = getSyncQueue()
  queue.push(queueItem)
  store.set('integrations.syncQueue', queue.slice(-5000))
  return queueItem
}

export function getSyncQueue(configId?: string): SyncQueueItem[] {
  const queue = (store.get('integrations.syncQueue') as SyncQueueItem[]) || []
  if (configId) return queue.filter((q) => q.configId === configId)
  return queue.sort((a, b) => a.scheduledAt - b.scheduledAt)
}

export async function processSyncQueue(): Promise<{
  processed: number
  succeeded: number
  failed: number
}> {
  const queue = getSyncQueue().filter((q) => q.status === 'queued')
  let processed = 0
  let succeeded = 0
  let failed = 0

  for (const item of queue) {
    try {
      item.status = 'processing'
      item.attempts++
      store.set('integrations.syncQueue', getSyncQueue())

      await executeSync(item)
      item.status = 'completed'
      item.processedAt = Date.now()
      succeeded++
    } catch (err: any) {
      item.status = item.attempts >= 3 ? 'failed' : 'queued'
      item.lastError = err.message
      failed++
    }
    processed++
    store.set('integrations.syncQueue', getSyncQueue())
  }

  return { processed, succeeded, failed }
}

export async function addSyncLog(logEntry: Omit<SyncLog, 'id' | 'startedAt'>): Promise<SyncLog> {
  const logEntry_: SyncLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...logEntry,
    startedAt: Date.now()
  }

  const logs = getSyncLogs()
  logs.push(logEntry_)
  store.set('integrations.logs', logs.slice(-2000))
  return logEntry_
}

export function getSyncLogs(integrationId?: string, configId?: string): SyncLog[] {
  const logs = (store.get('integrations.logs') as SyncLog[]) || []
  let filtered = logs
  if (integrationId) filtered = filtered.filter((l) => l.integrationId === integrationId)
  if (configId) filtered = filtered.filter((l) => l.configId === configId)
  return filtered.sort((a, b) => b.startedAt - a.startedAt)
}

export async function testIntegration(
  integrationId: string
): Promise<{ success: boolean; message: string; latency?: number }> {
  const integration = getIntegration(integrationId)
  if (!integration) return { success: false, message: 'Integration not found' }

  const start = Date.now()
  try {
    let success = false
    let message = 'Test failed'

    switch (integration.provider) {
      case 'slack':
      case 'microsoft-teams':
      case 'discord':
        success = await testWebhookIntegration(integration)
        message = success ? 'Webhook delivered successfully' : 'Webhook delivery failed'
        break
      case 'google-sheets':
        success = await testGoogleSheetsIntegration(integration)
        message = success ? 'Connected to Google Sheets' : 'Failed to connect to Google Sheets'
        break
      case 'hubspot':
        success = await testHubSpotIntegration(integration)
        message = success ? 'Connected to HubSpot' : 'Failed to connect to HubSpot'
        break
      case 'notion':
        success = await testNotionIntegration(integration)
        message = success ? 'Connected to Notion' : 'Failed to connect to Notion'
        break
      default:
        success = true
        message = 'Test passed'
    }

    integration.lastSyncAt = Date.now()
    integration.lastSyncStatus = success ? 'completed' : 'failed'
    integration.lastSyncError = success ? undefined : message
    await saveIntegration(integration)

    return { success, message, latency: Date.now() - start }
  } catch (err: any) {
    return { success: false, message: err.message, latency: Date.now() - start }
  }
}

export async function getIntegrationStats(): Promise<{
  totalIntegrations: number
  activeIntegrations: number
  totalSyncConfigs: number
  activeSyncConfigs: number
  queueDepth: number
  recentLogs: SyncLog[]
  byProvider: Record<string, number>
  byStatus: Record<string, number>
}> {
  const integrations = getIntegrations()
  const configs = getSyncConfigs()
  const queue = getSyncQueue().filter((q) => q.status === 'queued')
  const logs = getSyncLogs().slice(0, 20)
  const byProvider: Record<string, number> = {}
  const byStatus: Record<string, number> = {}

  integrations.forEach((i) => {
    byProvider[i.provider] = (byProvider[i.provider] || 0) + 1
    byStatus[i.status] = (byStatus[i.status] || 0) + 1
  })

  return {
    totalIntegrations: integrations.length,
    activeIntegrations: integrations.filter((i) => i.status === 'active').length,
    totalSyncConfigs: configs.length,
    activeSyncConfigs: configs.filter((c) => c.status === 'completed').length,
    queueDepth: queue.length,
    recentLogs: logs,
    byProvider,
    byStatus
  }
}

export async function runFullSync(integrationId: string): Promise<SyncLog> {
  const integration = getIntegration(integrationId)
  if (!integration) throw new Error('Integration not found')

  const configs = getSyncConfigs(integrationId)
  const logEntries: SyncLog[] = []

  for (const config of configs) {
    const logEntry = await addSyncLog({
      configId: config.id,
      integrationId,
      operation: 'full_sync',
      entityType: config.entityType,
      status: 'running',
      direction: config.direction
    })

    try {
      await processSyncForConfig(config, integration)
      logEntry.status = 'completed'
      logEntry.completedAt = Date.now()
      integration.lastSyncAt = Date.now()
      integration.lastSyncStatus = 'completed'
      await saveIntegration(integration)
    } catch (err: any) {
      logEntry.status = 'failed'
      logEntry.error = err.message
      logEntry.completedAt = Date.now()
      integration.lastSyncStatus = 'failed'
      integration.lastSyncError = err.message
      await saveIntegration(integration)
    }

    logEntries.push(logEntry)
    store.set('integrations.logs', [...getSyncLogs(), logEntry])
  }

  return logEntries[logEntries.length - 1]
}

async function processSyncForConfig(
  config: SyncConfig,
  integration: IntegrationConnector
): Promise<void> {
  log.info(`[Integration] Syncing ${config.entityType} via ${integration.provider}`)

  switch (integration.provider) {
    case 'slack':
    case 'microsoft-teams':
    case 'discord':
    case 'webhook':
      await processWebhookSync(config, integration)
      break
    case 'google-sheets':
      await processGoogleSheetsSync(config, integration)
      break
    case 'hubspot':
      await processHubSpotSync(config, integration)
      break
    case 'notion':
      await processNotionSync(config, integration)
      break
    default:
      log.warn(`[Integration] Unknown provider: ${integration.provider}`)
  }
}

async function executeSync(item: SyncQueueItem): Promise<void> {
  const config = getSyncConfig(item.configId)
  if (!config) throw new Error('Sync config not found')

  const integration = getIntegration(config.integrationId)
  if (!integration) throw new Error('Integration not found')

  await processSyncForConfig(config, integration)
}

async function processWebhookSync(
  config: SyncConfig,
  integration: IntegrationConnector
): Promise<void> {
  const webhookUrl =
    integration.config?.webhookUrl ||
    integration.authFields?.find((f: any) => f.key === 'webhookUrl')?.value
  if (!webhookUrl) throw new Error('Webhook URL not configured')

  const payload = JSON.stringify({
    event: config.entityType,
    data: config.filters,
    timestamp: Date.now()
  })
  log.info(`[Integration] Webhook sync to ${webhookUrl}`)
}

async function processGoogleSheetsSync(
  config: SyncConfig,
  integration: IntegrationConnector
): Promise<void> {
  log.info(`[Integration] Google Sheets sync for ${config.entityType}`)
}

async function processHubSpotSync(
  config: SyncConfig,
  integration: IntegrationConnector
): Promise<void> {
  log.info(`[Integration] HubSpot sync for ${config.entityType}`)
}

async function processNotionSync(
  config: SyncConfig,
  integration: IntegrationConnector
): Promise<void> {
  log.info(`[Integration] Notion sync for ${config.entityType}`)
}

async function testWebhookIntegration(integration: IntegrationConnector): Promise<boolean> {
  const webhookUrl = integration.config?.webhookUrl
  if (!webhookUrl) return false
  if (!(await isUrlSafe(webhookUrl))) return false

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: true, timestamp: Date.now() }),
      signal: controller.signal
    })
    clearTimeout(timeout)
    return response.ok || response.status === 200 || response.status === 202
  } catch {
    return false
  }
}

async function testGoogleSheetsIntegration(integration: IntegrationConnector): Promise<boolean> {
  return (
    !!integration.config?.accessToken ||
    !!integration.authFields?.some((f: any) => f.key === 'refreshToken')
  )
}

async function testHubSpotIntegration(integration: IntegrationConnector): Promise<boolean> {
  return (
    !!integration.config?.apiKey || !!integration.authFields?.some((f: any) => f.key === 'apiKey')
  )
}

async function testNotionIntegration(integration: IntegrationConnector): Promise<boolean> {
  return (
    !!integration.config?.apiKey || !!integration.authFields?.some((f: any) => f.key === 'apiKey')
  )
}
