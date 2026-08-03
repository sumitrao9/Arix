import { ipcMain } from 'electron'

export function setupWebhookHandlers(container: any, db: any) {
  ipcMain.handle('webhooks:list', async () => {
    try {
      const { getWebhookEndpoints } = await import('../../services/webhooks')
      const endpoints = getWebhookEndpoints()
      return { success: true, endpoints }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:create', async (_, body) => {
    try {
      const { createWebhookEndpoint, saveWebhookEndpoint } = await import('../../services/webhooks')
      const endpoint = createWebhookEndpoint(body)
      await saveWebhookEndpoint(endpoint)
      return { success: true, endpoint }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:get', async (_, { id }) => {
    try {
      const { getWebhookEndpoint } = await import('../../services/webhooks')
      const endpoint = getWebhookEndpoint(id)
      return { success: true, endpoint }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:update', async (_, body) => {
    try {
      const { getWebhookEndpoint, saveWebhookEndpoint } = await import('../../services/webhooks')
      const endpoint = getWebhookEndpoint(body.id)
      if (!endpoint) return { success: false, error: 'Webhook not found' }
      const updated = { ...endpoint, ...body, updatedAt: Date.now() }
      const success = await saveWebhookEndpoint(updated)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:delete', async (_, { id }) => {
    try {
      const { deleteWebhookEndpoint } = await import('../../services/webhooks')
      const success = await deleteWebhookEndpoint(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:test', async (_, { id }) => {
    try {
      const { testWebhook } = await import('../../services/webhooks')
      const log = await testWebhook(id)
      return { success: log.success, log }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:trigger', async (_, { endpointId, payload }) => {
    try {
      const { triggerWebhook } = await import('../../services/webhooks')
      const result = await triggerWebhook(endpointId, payload)
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:logs', async (_, { endpointId, limit }) => {
    try {
      const { getWebhookLogs } = await import('../../services/webhooks')
      const logs = await getWebhookLogs(endpointId || undefined, limit || 100)
      return { success: true, logs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:stats', async () => {
    try {
      const { getWebhookStats } = await import('../../services/webhooks')
      const stats = await getWebhookStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:events', async () => {
    try {
      const { getWebhookEventCategories } = await import('../../services/webhooks')
      const categories = getWebhookEventCategories()
      return { success: true, categories }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:zapierTemplates', async () => {
    try {
      const { getZapierTemplates } = await import('../../services/webhooks')
      const templates = getZapierTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('webhooks:createZapier', async (_, { zapierHookId, events }) => {
    try {
      const { createZapierWebhook } = await import('../../services/webhooks')
      const endpoint = await createZapierWebhook(zapierHookId, events)
      return { success: true, endpoint }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
