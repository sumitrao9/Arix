import { ipcMain } from 'electron'
import {
  getRetryPolicies,
  createRetryPolicy,
  updateRetryPolicy,
  deleteRetryPolicy
} from '../services/retry-policies'

export function setupRetryPoliciesHandlers() {
  const ALL_CHANNELS = [
    'retry-policies:list',
    'retry-policies:create',
    'retry-policies:update',
    'retry-policies:delete'
  ]
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('retry-policies:list', async () => {
    try {
      return { success: true, policies: getRetryPolicies() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('retry-policies:create', async (_, body) => {
    try {
      if (!body?.name) return { success: false, error: 'Policy name is required' }
      const policy = createRetryPolicy(body)
      return { success: true, policy }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('retry-policies:update', async (_, { policyId, updates }) => {
    try {
      const policy = updateRetryPolicy(policyId, updates)
      if (!policy) return { success: false, error: 'Policy not found' }
      return { success: true, policy }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('retry-policies:delete', async (_, { policyId }) => {
    try {
      const success = deleteRetryPolicy(policyId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
