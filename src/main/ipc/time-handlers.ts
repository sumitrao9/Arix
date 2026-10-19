import { ipcMain } from 'electron'
import {
  getTimeEntries,
  getTimeEntryById,
  getActiveEntry,
  startTimeEntry,
  stopTimeEntry,
  createTimeEntry,
  updateTimeEntry,
  deleteTimeEntry,
  getTimeStats
} from '../services/time-tracking'

export function setupTimeHandlers() {
  const ALL_CHANNELS = [
    'time:list',
    'time:get',
    'time:start',
    'time:stop',
    'time:create',
    'time:update',
    'time:delete',
    'time:stats'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('time:list', async (_, filters) => {
    try {
      const entries = getTimeEntries(filters)
      return { success: true, entries }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:get', async (_, { id }) => {
    try {
      const entry = getTimeEntryById(id)
      return { success: true, entry }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:start', async (_, options) => {
    try {
      const entry = startTimeEntry(options)
      return { success: true, entry }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:stop', async (_, { id }) => {
    try {
      const entry = stopTimeEntry(id)
      return { success: true, entry }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:create', async (_, options) => {
    try {
      const entry = createTimeEntry(options)
      return { success: true, entry }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:update', async (_, { id, updates }) => {
    try {
      const entry = updateTimeEntry(id, updates)
      return { success: true, entry }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:delete', async (_, { id }) => {
    try {
      const deleted = deleteTimeEntry(id)
      return { success: deleted }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('time:stats', async (_, filters) => {
    try {
      const stats = getTimeStats(filters)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
