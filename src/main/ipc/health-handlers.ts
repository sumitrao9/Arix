import { ipcMain } from 'electron'
import { HealthService } from '../services/health'

export function setupHealthHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'health:checkWebsite',
    'health:checkMultipleLeads'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('health:checkWebsite', async (_, { url }) => {
    return await HealthService.checkWebsiteHealth(url)
  })

  ipcMain.handle('health:checkMultipleLeads', async (_, { leads }) => {
    return await HealthService.checkMultipleLeadsHealth(leads)
  })
}
