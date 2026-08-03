import { ipcMain } from 'electron'
import Store from 'electron-store'
import log from 'electron-log'
import {
  createImportJob,
  previewImport,
  runImport,
  rollbackImport,
  runExport,
  getExportContent,
  getJob,
  getAllJobs,
  getImportHistory,
  getExportHistory,
  getFieldMappingsForHeaders,
  validateFieldMappings,
  getLeadExportFields,
  getSupportedFormats,
  cancelImport,
  pauseImport,
  resumeImport,
  clearJobHistory,
  getBulkStats,
  ImportJob,
  ExportJob
} from '../services/bulk-operations'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupBulkOperationsHandlers() {
  const ALL_CHANNELS = [
    'bulk:importPreview',
    'bulk:importRun',
    'bulk:importPause',
    'bulk:importResume',
    'bulk:importCancel',
    'bulk:importRollback',
    'bulk:exportRun',
    'bulk:getJob',
    'bulk:listJobs',
    'bulk:getHistory',
    'bulk:getStats',
    'bulk:getFields',
    'bulk:validateMappings',
    'bulk:getExportContent',
    'bulk:clearHistory'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('bulk:importPreview', async (_, { content, format }) => {
    try {
      const preview = previewImport(content, format || 'csv')
      return { success: true, preview }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:importRun', async (_, { job, content }) => {
    try {
      const importJob = job as ImportJob
      const onProgress = (j: ImportJob) => {
        ipcMain.emit('bulk:importProgress', null, j)
      }
      const result = await runImport(importJob, content, onProgress)
      return { success: true, job: result }
    } catch (err: any) {
      log.error('[BulkOps] Import run error:', err.message)
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:importPause', async (_, { jobId }) => {
    try {
      const success = await pauseImport(jobId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:importResume', async (_, { jobId }) => {
    try {
      const success = await resumeImport(jobId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:importCancel', async (_, { jobId }) => {
    try {
      const success = await cancelImport(jobId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:importRollback', async (_, { jobId }) => {
    try {
      const success = await rollbackImport(jobId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:exportRun', async (_, { job }) => {
    try {
      const exportJob = job as ExportJob
      const result = await runExport(exportJob)
      return { success: true, job: result }
    } catch (err: any) {
      log.error('[BulkOps] Export run error:', err.message)
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:getJob', async (_, { jobId }) => {
    try {
      const job = getJob(jobId)
      return { success: !!job, job }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:listJobs', async () => {
    try {
      const jobs = getAllJobs()
      return { success: true, jobs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:getHistory', async (_, { type, limit }) => {
    try {
      const importHistory = type === 'export' ? [] : getImportHistory(limit || 50)
      const exportHistory = type === 'import' ? [] : getExportHistory(limit || 50)
      return { success: true, imports: importHistory, exports: exportHistory }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:getStats', async () => {
    try {
      const stats = getBulkStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:getFields', async () => {
    try {
      const fields = getLeadExportFields()
      const formats = getSupportedFormats()
      return { success: true, fields, formats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:validateMappings', async (_, { mappings, headers }) => {
    try {
      const result = validateFieldMappings(mappings, headers)
      const autoMappings = getFieldMappingsForHeaders(headers)
      return { success: true, ...result, autoMappings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:getExportContent', async (_, { jobId }) => {
    try {
      const content = getExportContent(jobId)
      return { success: !!content, content }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('bulk:clearHistory', async () => {
    try {
      clearJobHistory()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
