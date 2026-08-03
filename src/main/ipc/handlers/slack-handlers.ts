import { ipcMain } from 'electron'

function mapConfig(c: any) {
  const eventTypes: string[] = (() => {
    try {
      return JSON.parse(c.eventTypes || '[]')
    } catch {
      return []
    }
  })()
  return {
    id: c.id,
    eventType: eventTypes[0] || c.name || 'message',
    channel: c.channel || '',
    webhookUrl: '',
    isActive: c.active === 1 || c.active === true,
    createdAt: c.createdAt
  }
}

export function setupSlackHandlers(_container: any, _db: any) {
  ipcMain.handle('slack:listWebhooks', async () => {
    try {
      const { SlackNotifier } = await import('../../services/slack-notifier')
      const notifier = new SlackNotifier()
      const configs = await notifier.listConfigs()
      return { success: true, webhooks: configs.map(mapConfig), notifications: [] }
    } catch (err: any) {
      return { success: false, error: err.message, webhooks: [], notifications: [] }
    }
  })

  ipcMain.handle('slack:addWebhook', async (_, body) => {
    try {
      const { SlackNotifier } = await import('../../services/slack-notifier')
      const notifier = new SlackNotifier()
      const id = await notifier.saveConfig({
        name: body.eventType || 'message',
        webhookUrl: body.webhookUrl || '',
        channel: body.channel,
        eventTypes: body.eventType ? [body.eventType] : [],
        active: body.isActive !== false
      })
      return { success: true, id }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('slack:updateWebhook', async (_, { id, updateData }) => {
    try {
      const { SlackNotifier } = await import('../../services/slack-notifier')
      const notifier = new SlackNotifier()
      const configs = await notifier.listConfigs()
      const existing = configs.find((c: any) => c.id === id)
      if (!existing) return { success: false, error: 'Webhook not found' }
      await notifier.saveConfig({
        id,
        name: existing.name,
        webhookUrl: updateData.webhookUrl ?? '',
        channel: updateData.channel ?? existing.channel,
        eventTypes: (() => {
          try {
            return JSON.parse(existing.eventTypes || '[]')
          } catch {
            return []
          }
        })(),
        active: updateData.isActive ?? existing.active === 1
      })
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('slack:deleteWebhook', async (_, { id }) => {
    try {
      const { SlackNotifier } = await import('../../services/slack-notifier')
      const notifier = new SlackNotifier()
      await notifier.deleteConfig(id)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('slack:testNotification', async (_, body) => {
    try {
      const { SlackNotifier } = await import('../../services/slack-notifier')
      const notifier = new SlackNotifier()
      if (body?.webhookUrl) {
        const result = await notifier.testConnection(body.webhookUrl, body.channel)
        return { success: result.ok, error: result.error }
      }
      const configs = await notifier.listConfigs()
      if (configs.length === 0) {
        return { success: false, error: 'No Slack webhooks configured yet' }
      }
      const result = await notifier.testConnection(configs[0].webhookUrl, configs[0].channel)
      return { success: result.ok, error: result.error }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
