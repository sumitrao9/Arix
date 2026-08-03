import { ipcMain } from 'electron'

export function setupComplianceHandlers(container: any, db: any) {
  ipcMain.handle('compliance:checkConsent', async (_, { email, phone, types }) => {
    try {
      const { checkConsent } = await import('../../services/compliance')
      const records = await checkConsent(email, phone || undefined, types || ['email_marketing'])
      const hasConsent = records.some(
        (r: any) => r.status === 'granted' && (!r.expiresAt || r.expiresAt > Date.now())
      )
      return { success: true, hasConsent, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:recordConsent', async (_, body) => {
    try {
      const { recordConsent } = await import('../../services/compliance')
      const record = recordConsent(body)
      return { success: true, record }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:withdrawConsent', async (_, { leadId, consentType }) => {
    try {
      const { withdrawConsent } = await import('../../services/compliance')
      const record = await withdrawConsent(leadId, consentType)
      return { success: !!record, record }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:runCheck', async (_, { framework }) => {
    try {
      const { runComplianceCheck } = await import('../../services/compliance')
      const report = await runComplianceCheck(framework || 'GDPR')
      return { success: true, report }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:generateConsentText', async (_, { type, framework }) => {
    try {
      const { generateConsentText } = await import('../../services/compliance')
      const text = generateConsentText(type || 'email_marketing', framework || 'GDPR')
      return { success: true, text }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:getConsentRecords', async () => {
    try {
      const { getConsentRecords } = await import('../../services/compliance')
      const records = await getConsentRecords()
      return { success: true, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:getDSRs', async (_, { leadId }) => {
    try {
      const { getDataSubjectRequests } = await import('../../services/compliance')
      const requests = await getDataSubjectRequests(leadId || undefined)
      return { success: true, requests }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:createDSR', async (_, body) => {
    try {
      const { createDataSubjectRequest } = await import('../../services/compliance')
      const request = await createDataSubjectRequest(body)
      return { success: true, request }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('compliance:processDSR', async (_, { requestId }) => {
    try {
      const { processDataSubjectRequest } = await import('../../services/compliance')
      const request = await processDataSubjectRequest(requestId)
      return { success: !!request, request }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
