import { ipcMain } from 'electron'
import {
  getRenewals,
  getRenewalById,
  createRenewal,
  updateRenewal,
  deleteRenewal
} from '../services/renewal-pipeline'

export function setupRenewalHandlers() {
  const ALL_CHANNELS = ['renewal:list', 'renewal:get', 'renewal:create', 'renewal:update']
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('renewal:list', async (_, filters) => {
    try {
      return { success: true, renewals: getRenewals(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('renewal:get', async (_, { id }) => {
    try {
      return { success: true, renewal: getRenewalById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('renewal:create', async (_, renewal) => {
    try {
      return { success: true, renewal: createRenewal(renewal) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('renewal:update', async (_, { id, updates }) => {
    try {
      return { success: true, renewal: updateRenewal(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
