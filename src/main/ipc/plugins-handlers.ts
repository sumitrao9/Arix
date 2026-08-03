import { ipcMain } from 'electron'
import { PluginRegistry } from '../plugin-registry'

export function setupPluginsHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'plugin:install',
    'plugin:list',
    'plugin:uninstall'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  const pluginRegistry = new PluginRegistry()

  ipcMain.handle('plugin:install', async (_, { manifest, pluginDir }) => {
    return pluginRegistry.installPlugin(manifest, pluginDir)
  })

  ipcMain.handle('plugin:list', async () => {
    return pluginRegistry.discoverPlugins()
  })

  ipcMain.handle('plugin:uninstall', async (_, { id }) => {
    return pluginRegistry.uninstallPlugin(id)
  })
}
