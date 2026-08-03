import { ipcMain } from 'electron'
import Store from 'electron-store'
import log from 'electron-log'
import {
  createIntegration,
  saveIntegration,
  getIntegrations,
  getIntegration,
  deleteIntegration,
  createSyncConfig,
  saveSyncConfig,
  getSyncConfigs,
  getSyncConfig,
  deleteSyncConfig,
  enqueueSync,
  getSyncQueue,
  processSyncQueue,
  addSyncLog,
  getSyncLogs,
  testIntegration,
  getIntegrationStats,
  runFullSync,
  BUILT_IN_INTEGRATIONS
} from '../services/integration-marketplace'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupIntegrationHandlers() {
  const ALL_CHANNELS = [
    'integrations:list',
    'integrations:save',
    'integrations:delete',
    'integrations:get',
    'integrations:getBuiltins',
    'integrations:test',
    'integrations:getStats',
    'integrations:syncConfigsList',
    'integrations:syncConfigsSave',
    'integrations:syncConfigsDelete',
    'integrations:syncStart',
    'integrations:syncQueue',
    'integrations:processQueue',
    'integrations:logs'
  ]

  for (const ch of ALL_CHANNELS) {
    try { ipcMain.removeHandler(ch) } catch { /* already removed */ }
  }

  ipcMain.handle('integrations:list', async () => {
    try {
      const integrations = getIntegrations()
      return { success: true, integrations }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:save', async (_, integration) => {
    try {
      const newIntegration = createIntegration(integration)
      await saveIntegration(newIntegration)
      return { success: true, integration: newIntegration }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:delete', async (_, { integrationId }) => {
    try {
      const success = await deleteIntegration(integrationId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:get', async (_, { integrationId }) => {
    try {
      const integration = getIntegration(integrationId)
      return { success: !!integration, integration }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:getBuiltins', async () => {
    try {
      return { success: true, integrations: BUILT_IN_INTEGRATIONS }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:test', async (_, { integrationId }) => {
    try {
      const result = await testIntegration(integrationId)
      return { success: result.success, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:getStats', async () => {
    try {
      const stats = await getIntegrationStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:syncConfigsList', async (_, { integrationId }) => {
    try {
      const configs = getSyncConfigs(integrationId)
      return { success: true, configs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:syncConfigsSave', async (_, config) => {
    try {
      const newConfig = createSyncConfig(config)
      await saveSyncConfig(newConfig)
      return { success: true, config: newConfig }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:syncConfigsDelete', async (_, { configId }) => {
    try {
      const success = await deleteSyncConfig(configId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:syncStart', async (_, { integrationId }) => {
    try {
      const logResult = await runFullSync(integrationId)
      return { success: true, log: logResult }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:syncQueue', async (_, { configId }) => {
    try {
      const queue = getSyncQueue(configId)
      return { success: true, queue }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:processQueue', async () => {
    try {
      const result = await processSyncQueue()
      return { success: true, ...result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('integrations:logs', async (_, { integrationId, configId }) => {
    try {
      const logs = getSyncLogs(integrationId, configId)
      return { success: true, logs }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}