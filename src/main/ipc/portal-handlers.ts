import { ipcMain } from 'electron'
import {
  getPortals,
  getPortalById,
  createPortal,
  updatePortal,
  deletePortal
} from '../services/client-portal'

export function setupPortalHandlers() {
  const CHANNELS = ['portal:list', 'portal:get', 'portal:create', 'portal:update', 'portal:delete']
  for (const ch of CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('portal:list', async (_, filters) => {
    try {
      return { success: true, portals: getPortals(filters) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('portal:get', async (_, { id }) => {
    try {
      return { success: true, portal: getPortalById(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('portal:create', async (_, portal) => {
    try {
      return { success: true, portal: createPortal(portal) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('portal:update', async (_, { id, updates }) => {
    try {
      return { success: true, portal: updatePortal(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
  ipcMain.handle('portal:delete', async (_, { id }) => {
    try {
      return { success: deletePortal(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
