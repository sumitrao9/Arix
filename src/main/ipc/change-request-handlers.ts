import { ipcMain } from 'electron'
import {
  getChangeRequests,
  getChangeRequestById,
  createChangeRequest,
  updateChangeRequest,
  approveChangeRequest,
  rejectChangeRequest,
  deleteChangeRequest
} from '../services/change-requests'

export function setupChangeRequestHandlers() {
  const ALL_CHANNELS = [
    'change:list',
    'change:get',
    'change:create',
    'change:update',
    'change:approve',
    'change:reject'
  ]
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('change:list', async (_, filters) => {
    try {
      return { success: true, changes: getChangeRequests(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('change:get', async (_, { id }) => {
    try {
      return { success: true, change: getChangeRequestById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('change:create', async (_, cr) => {
    try {
      return { success: true, change: createChangeRequest(cr) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('change:update', async (_, { id, updates }) => {
    try {
      return { success: true, change: updateChangeRequest(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('change:approve', async (_, { id, approver }) => {
    try {
      return { success: true, change: approveChangeRequest(id, approver) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('change:reject', async (_, { id, approver, reason }) => {
    try {
      return { success: true, change: rejectChangeRequest(id, approver, reason) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
