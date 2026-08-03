import { ipcMain } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync } from 'fs'
import { PluginRegistry } from '../plugin-registry'

export function setupPluginsHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'plugins:list',
    'plugins:install',
    'plugins:delete',
    'plugins:load',
    'plugins:unload',
    'plugins:reload'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  const pluginRegistry = container?.pluginRegistry || global.pluginRegistry || new PluginRegistry()

  ipcMain.handle('plugins:list', async () => {
    return pluginRegistry.discoverPlugins().map((m) => ({ ...m, id: m.id, name: m.name }))
  })

  ipcMain.handle('plugins:install', async (_, { path: sourcePath }) => {
    try {
      const manifestPath = join(sourcePath, 'manifest.json')
      if (!existsSync(manifestPath)) {
        return { success: false, error: 'No manifest.json in selected path' }
      }
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
      return await pluginRegistry.installPlugin(manifest, sourcePath)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('plugins:delete', async (_, { id }) => {
    return pluginRegistry.uninstallPlugin(id)
  })

  ipcMain.handle('plugins:load', async (_, { id }) => {
    return pluginRegistry.loadPlugin(id)
  })

  ipcMain.handle('plugins:unload', async (_, { id }) => {
    return pluginRegistry.deactivatePlugin(id)
  })

  ipcMain.handle('plugins:reload', async (_, { id }) => {
    await pluginRegistry.deactivatePlugin(id)
    return await pluginRegistry.loadPlugin(id)
  })
}
