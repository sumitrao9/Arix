import { ipcMain } from 'electron'
import { GitService } from '../services/git'

export function setupGitHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'git:status',
    'git:log',
    'git:getCredentials',
    'git:saveCredentials',
    'git:commitAndPush'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('git:status', async () => {
    try {
      return await GitService.getStatus()
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('git:log', async () => {
    try {
      return await GitService.getLog()
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('git:getCredentials', () => {
    return GitService.getCredentials()
  })

  ipcMain.handle('git:saveCredentials', (_, { username, token }) => {
    GitService.saveCredentials(username, token)
    return { success: true }
  })

  ipcMain.handle('git:commitAndPush', async (_, { message }) => {
    try {
      return await GitService.commitAndPush(message)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })
}
