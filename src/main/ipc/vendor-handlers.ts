import { ipcMain } from 'electron'
import {
  getVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor
} from '../services/vendors'

export function setupVendorHandlers() {
  const ALL_CHANNELS = [
    'vendor:list',
    'vendor:get',
    'vendor:create',
    'vendor:update',
    'vendor:delete'
  ]
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('vendor:list', async (_, filters) => {
    try {
      return { success: true, vendors: getVendors(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('vendor:get', async (_, { id }) => {
    try {
      return { success: true, vendor: getVendorById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('vendor:create', async (_, vendor) => {
    try {
      return { success: true, vendor: createVendor(vendor) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('vendor:update', async (_, { id, updates }) => {
    try {
      return { success: true, vendor: updateVendor(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('vendor:delete', async (_, { id }) => {
    try {
      return { success: deleteVendor(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
