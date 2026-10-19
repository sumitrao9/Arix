import { ipcMain } from 'electron'

export function setupMessagingHandlers(container: any, db: any) {
  ipcMain.handle('messaging:sendSms', async (_, { to, body, from, templateId, leadId }) => {
    try {
      const { sendSms } = await import('../../services/messaging')
      const message = await sendSms(to, body, { from, templateId, leadId })
      return { success: message.status !== 'failed', message }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:sendWhatsApp', async (_, { to, body, from, templateId, leadId }) => {
    try {
      const { sendWhatsApp } = await import('../../services/messaging')
      const message = await sendWhatsApp(to, body, { from, templateId, leadId })
      return { success: message.status !== 'failed', message }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:listTemplates', async () => {
    try {
      const { getTemplates } = await import('../../services/messaging')
      const templates = getTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:createTemplate', async (_, body) => {
    try {
      const { createTemplate, saveTemplate } = await import('../../services/messaging')
      const template = createTemplate(body)
      await saveTemplate(template)
      return { success: true, template }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:deleteTemplate', async (_, { id }) => {
    try {
      const { deleteTemplate } = await import('../../services/messaging')
      const success = await deleteTemplate(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getMessage', async (_, { id }) => {
    try {
      const { getMessage } = await import('../../services/messaging')
      const message = await getMessage(id)
      return { success: true, message }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getMessagesByLead', async (_, { leadId }) => {
    try {
      const { getMessagesByLead } = await import('../../services/messaging')
      const messages = await getMessagesByLead(leadId)
      return { success: true, messages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getMessagesByPhone', async (_, { phone }) => {
    try {
      const { getMessagesByPhone } = await import('../../services/messaging')
      const messages = await getMessagesByPhone(phone)
      return { success: true, messages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:optIn', async (_, { phone, channel, source, ipAddress }) => {
    try {
      const { optIn } = await import('../../services/messaging')
      const status = await optIn(phone, channel, source, ipAddress)
      return { success: true, status }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:optOut', async (_, { phone, channel, reason }) => {
    try {
      const { optOut } = await import('../../services/messaging')
      const status = await optOut(phone, channel, reason)
      return { success: true, status }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:getOptedOut', async (_, { channel }) => {
    try {
      const { getOptedOutPhones } = await import('../../services/messaging')
      const phones = await getOptedOutPhones(channel || undefined)
      return { success: true, phones }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:checkOptIn', async (_, { phone, channel }) => {
    try {
      const { checkOptIn } = await import('../../services/messaging')
      const result = await checkOptIn(phone, channel || 'sms')
      return { success: true, optedIn: result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:saveSmsConfig', async (_, body) => {
    try {
      const { saveSmsConfig } = await import('../../services/messaging')
      await saveSmsConfig(body)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:saveWhatsAppConfig', async (_, body) => {
    try {
      const { saveWhatsAppConfig } = await import('../../services/messaging')
      await saveWhatsAppConfig(body)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('messaging:stats', async () => {
    try {
      const { getMessagingStats } = await import('../../services/messaging')
      const stats = await getMessagingStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
