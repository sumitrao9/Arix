import { ipcMain } from 'electron'
import Store from 'electron-store'
import { leads, emailAccounts } from '../../db/schema'
import { eq } from 'drizzle-orm'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupABTestHandlers(container: any, db: any) {
  ipcMain.handle('abtest:list', async () => {
    try {
      const { getABTests } = await import('../../services/ab-testing')
      const tests = getABTests()
      return { success: true, tests }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:create', async (_, body) => {
    try {
      const { createABTest, saveABTest } = await import('../../services/ab-testing')
      const test = createABTest(body)
      await saveABTest(test)
      return { success: true, test }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:get', async (_, { id }) => {
    try {
      const { getABTest } = await import('../../services/ab-testing')
      const test = getABTest(id)
      return { success: true, test }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:start', async (_, { id }) => {
    try {
      const { startABTest } = await import('../../services/ab-testing')
      const success = await startABTest(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:pause', async (_, { id }) => {
    try {
      const { pauseABTest } = await import('../../services/ab-testing')
      const success = await pauseABTest(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:complete', async (_, { id }) => {
    try {
      const { completeABTest } = await import('../../services/ab-testing')
      const success = await completeABTest(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:delete', async (_, { id }) => {
    try {
      const { deleteABTest } = await import('../../services/ab-testing')
      const success = await deleteABTest(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:getResults', async (_, { id }) => {
    try {
      const { getABTestResults } = await import('../../services/ab-testing')
      const results = getABTestResults(id)
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:getNextVariant', async (_, { id }) => {
    try {
      const { getABTest, getNextVariant } = await import('../../services/ab-testing')
      const test = getABTest(id)
      const variant = test ? getNextVariant(test) : undefined
      return { success: true, variant }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:recordEvent', async (_, { testId, variantId, event }) => {
    try {
      const { recordABTestEvent } = await import('../../services/ab-testing')
      recordABTestEvent(testId, variantId, event)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:stats', async () => {
    try {
      const { getABTestStats } = await import('../../services/ab-testing')
      const stats = await getABTestStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('abtest:history', async (_, { limit }) => {
    try {
      const { getABTestHistory } = await import('../../services/ab-testing')
      const history = await getABTestHistory(limit || 50)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
