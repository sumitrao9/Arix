import { ipcMain } from 'electron'
import { AppLockService } from '../services/app-lock'

export function setupAppLockHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'appLock:isEnabled',
    'appLock:setup',
    'appLock:validate',
    'appLock:disable'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('appLock:isEnabled', () => {
    return AppLockService.isEnabled()
  })

  ipcMain.handle('appLock:setup', (_, { pin }) => {
    return AppLockService.setup(pin)
  })

  ipcMain.handle('appLock:validate', (_, { pin }) => {
    return AppLockService.validate(pin)
  })

  ipcMain.handle('appLock:disable', (_, { pin }) => {
    return AppLockService.disable(pin)
  })
}
