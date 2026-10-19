import { ipcMain } from 'electron'
import { readSystemAccent } from '../services/system-accent'

export function setupThemeHandlers(): void {
  const ALL_CHANNELS = ['theme:getAccent']

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  // Initial read on renderer boot; live updates arrive via the
  // 'theme:accentChanged' push from watchSystemAccent().
  ipcMain.handle('theme:getAccent', async () => {
    try {
      return { success: true, ...readSystemAccent() }
    } catch (err: any) {
      return { success: false, error: err.message, accent: null, dark: true }
    }
  })
}
