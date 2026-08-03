import { ipcMain } from 'electron'
import {
  createDocumentTemplate,
  saveDocumentTemplate,
  getDocumentTemplates,
  getDocumentTemplate,
  deleteDocumentTemplate,
  generateDocument,
  getDocuments,
  getDocument,
  updateDocumentStatus,
  deleteDocument,
  createSignatureRequest,
  getSignatureRequests,
  recordSignature,
  getDefaultTemplates,
  initDefaultTemplates,
  getDocStats
} from '../services/document-generation'

export function setupDocumentHandlers() {
  const ALL_CHANNELS = [
    'doc:generate',
    'doc:getTemplates',
    'doc:saveTemplate',
    'doc:deleteTemplate',
    'doc:getById',
    'doc:list',
    'doc:delete',
    'doc:getStats'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('doc:generate', async (_, { templateId, leadId, options }) => {
    try {
      const doc = await generateDocument(templateId, leadId, options)
      return { success: true, document: doc }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:getTemplates', async (_, { category }) => {
    try {
      const templates = getDocumentTemplates(category)
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:saveTemplate', async (_, template) => {
    try {
      const newTemplate = createDocumentTemplate(template)
      await saveDocumentTemplate(newTemplate)
      return { success: true, template: newTemplate }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:deleteTemplate', async (_, { templateId }) => {
    try {
      const success = await deleteDocumentTemplate(templateId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:getById', async (_, { docId }) => {
    try {
      const doc = getDocument(docId)
      return { success: !!doc, document: doc }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:list', async (_, { leadId }) => {
    try {
      const docs = getDocuments(leadId)
      return { success: true, documents: docs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:delete', async (_, { docId }) => {
    try {
      const success = await deleteDocument(docId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:getStats', async () => {
    try {
      const stats = await getDocStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:initDefaults', async () => {
    try {
      await initDefaultTemplates()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle(
    'doc:sendForSignature',
    async (_, { documentId, signerEmail, signerName, options }) => {
      try {
        const request = await createSignatureRequest(documentId, signerEmail, signerName, options)
        return { success: true, request }
      } catch (err: any) {
        return { success: false, error: err.message }
      }
    }
  )

  ipcMain.handle('doc:recordSignature', async (_, { documentId, signerName }) => {
    try {
      const success = await recordSignature(documentId, signerName)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('doc:getSignatureRequests', async (_, { documentId }) => {
    try {
      const requests = getSignatureRequests(documentId)
      return { success: true, requests }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
