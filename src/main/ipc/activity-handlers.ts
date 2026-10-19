import { ipcMain } from 'electron'
import { getActivityFeed, addActivityItem } from '../services/team-assignment'

export function setupActivityHandlers() {
  const ALL_CHANNELS = ['activity:list', 'activity:get']
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('activity:list', async (_, { leadId, limit } = {}) => {
    try {
      const items = getActivityFeed(leadId, limit || 100)
      return { success: true, items }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('activity:get', async (_, { id }) => {
    try {
      const feed = getActivityFeed(undefined, 1000)
      const item = feed.find((i: any) => i.id === id)
      return { success: true, item: item || null }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
