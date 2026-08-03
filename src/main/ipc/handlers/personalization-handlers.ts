import { ipcMain } from 'electron'

export function setupPersonalizationHandlers(container: any, db: any) {
  ipcMain.handle('personalization:getMergeTags', async () => {
    try {
      const { getMergeTags, getMergeTagCategories } = await import('../../services/personalization')
      return { success: true, tags: getMergeTags(), categories: getMergeTagCategories() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle(
    'personalization:personalize',
    async (_, { subject, body, leadData, senderData, customFields }) => {
      try {
        const { personalizeEmail } = await import('../../services/personalization')
        const result = personalizeEmail(
          subject || '',
          body || '',
          leadData || {},
          senderData || {},
          customFields || {}
        )
        return { success: true, result }
      } catch (err: any) {
        return { success: false, error: err.message }
      }
    }
  )

  ipcMain.handle('personalization:preview', async (_, { template, sampleData }) => {
    try {
      const { generatePersonalizationPreview } = await import('../../services/personalization')
      const preview = generatePersonalizationPreview(template || '', sampleData || {})
      return { success: true, preview }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:validate', async (_, { template }) => {
    try {
      const { validateTemplate } = await import('../../services/personalization')
      const result = validateTemplate(template || '')
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:getCustomFields', async () => {
    try {
      const { getCustomFields } = await import('../../services/personalization')
      const fields = getCustomFields()
      return { success: true, fields }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:saveCustomField', async (_, body) => {
    try {
      const { saveCustomField } = await import('../../services/personalization')
      saveCustomField(body)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('personalization:deleteCustomField', async (_, { key }) => {
    try {
      const { deleteCustomField } = await import('../../services/personalization')
      deleteCustomField(key)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
