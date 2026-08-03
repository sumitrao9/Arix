import { app, BrowserWindow, ipcMain } from 'electron'
import {
  readdirSync,
  existsSync,
  readFileSync,
  rmSync,
  mkdirSync,
  copyFileSync,
  statSync
} from 'fs'
import { join, dirname } from 'path'
import { PluginManifest, PluginContext, LoadedPlugin, PluginCommand } from '../shared/plugin-api'

const PLUGIN_DIR = join(app.getPath('userData'), 'plugins')

export class PluginRegistry {
  private plugins: Map<string, LoadedPlugin> = new Map()
  private mainWindow: BrowserWindow | null = null

  setMainWindow(window: BrowserWindow) {
    this.mainWindow = window
  }

  getPluginDir(): string {
    return PLUGIN_DIR
  }

  discoverPlugins(): PluginManifest[] {
    if (!existsSync(PLUGIN_DIR)) return []
    const entries = readdirSync(PLUGIN_DIR, { withFileTypes: true })
    const manifests: PluginManifest[] = []
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const manifestPath = join(PLUGIN_DIR, entry.name, 'manifest.json')
        if (existsSync(manifestPath)) {
          try {
            const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
            manifests.push(manifest)
          } catch {}
        }
      }
    }
    return manifests
  }

  async installPlugin(
    manifest: PluginManifest,
    pluginDir: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const targetDir = join(PLUGIN_DIR, manifest.id)
      if (existsSync(targetDir)) {
        rmSync(targetDir, { recursive: true })
      }
      mkdirSync(targetDir, { recursive: true })

      const sourceDir = pluginDir
      if (existsSync(sourceDir)) {
        const entries = readdirSync(sourceDir, { withFileTypes: true })
        for (const entry of entries) {
          const src = join(sourceDir, entry.name)
          const dest = join(targetDir, entry.name)
          if (entry.isDirectory()) {
            this.copyDir(src, dest)
          } else {
            copyFileSync(src, dest)
          }
        }
      }

      const manifestPath = join(targetDir, 'manifest.json')
      if (!existsSync(manifestPath)) {
        writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
      }

      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  }

  private copyDir(src: string, dest: string) {
    mkdirSync(dest, { recursive: true })
    const entries = readdirSync(src, { withFileTypes: true })
    for (const entry of entries) {
      const srcPath = join(src, entry.name)
      const destPath = join(dest, entry.name)
      if (entry.isDirectory()) {
        this.copyDir(srcPath, destPath)
      } else {
        copyFileSync(srcPath, destPath)
      }
    }
  }

  async loadPlugin(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      if (this.plugins.has(id)) {
        return { success: false, error: 'Plugin already loaded' }
      }

      const pluginDir = join(PLUGIN_DIR, id)
      const manifestPath = join(pluginDir, 'manifest.json')
      if (!existsSync(manifestPath)) {
        return { success: false, error: 'Manifest not found' }
      }

      const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as PluginManifest

      const context: PluginContext = {
        pluginId: id,
        ipc: {
          invoke: (channel: string, ...args: any[]) => {
            if (!this.mainWindow) throw new Error('No main window')
            if (!/^[\w.:-]+$/.test(channel)) throw new Error('Invalid plugin channel name')
            const serializedArgs = args.map((a) => JSON.stringify(a)).join(',')
            return this.mainWindow.webContents.executeJavaScript(
              `window.api.invoke(${JSON.stringify(channel)}, ${serializedArgs})`
            )
          },
          on: (channel: string, listener: (...args: any[]) => void) => {
            ipcMain.on(channel, (_event, ...args) => listener(...args))
          }
        },
        logger: {
          info: (msg: string) => console.log(`[Plugin:${id}] ${msg}`),
          error: (msg: string) => console.error(`[Plugin:${id}] ${msg}`)
        }
      }

      const loadedPlugin: LoadedPlugin = {
        manifest,
        context,
        active: false,
        lastUpdated: Date.now()
      }

      this.plugins.set(id, loadedPlugin)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  }

  async activatePlugin(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const plugin = this.plugins.get(id)
      if (!plugin) {
        return { success: false, error: 'Plugin not loaded' }
      }

      const pluginDir = join(PLUGIN_DIR, id)
      const mainFile = join(pluginDir, plugin.manifest.main || 'index.js')

      if (!existsSync(mainFile)) {
        return { success: false, error: `Main file not found: ${mainFile}` }
      }

      const { activate, commands } = require(mainFile) as {
        activate?: (ctx: PluginContext) => Promise<void> | void
        commands?: PluginCommand[]
      }

      if (activate) {
        await activate(plugin.context)
      }

      plugin.active = true
      plugin.lastUpdated = Date.now()

      if (commands) {
        for (const cmd of commands) {
          this.registerPluginCommand(id, cmd)
        }
      }

      return { success: true }
    } catch (e: any) {
      const plugin = this.plugins.get(id)
      if (plugin) plugin.error = e.message
      return { success: false, error: e.message }
    }
  }

  async deactivatePlugin(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const plugin = this.plugins.get(id)
      if (!plugin) {
        return { success: false, error: 'Plugin not loaded' }
      }

      const pluginDir = join(PLUGIN_DIR, id)
      const mainFile = join(pluginDir, plugin.manifest.main || 'index.js')

      if (existsSync(mainFile)) {
        const { deactivate } = require(mainFile) as {
          deactivate?: (ctx: PluginContext) => Promise<void> | void
        }
        if (deactivate) {
          await deactivate(plugin.context)
        }
      }

      plugin.active = false
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  }

  async uninstallPlugin(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const plugin = this.plugins.get(id)
      if (plugin && plugin.active) {
        await this.deactivatePlugin(id)
      }

      const pluginDir = join(PLUGIN_DIR, id)
      if (existsSync(pluginDir)) {
        rmSync(pluginDir, { recursive: true })
      }

      this.plugins.delete(id)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  }

  getPlugin(id: string): LoadedPlugin | undefined {
    return this.plugins.get(id)
  }

  listPlugins(): LoadedPlugin[] {
    return Array.from(this.plugins.values())
  }

  private registerPluginCommand(pluginId: string, command: PluginCommand) {
    ipcMain.handle(`plugin:command:${pluginId}:${command.id}`, async (_, payload) => {
      const plugin = this.plugins.get(pluginId)
      if (!plugin || !plugin.active) {
        throw new Error('Plugin not active')
      }
      return await command.handler(plugin.context, payload)
    })
  }
}

function writeFileSync(path: string, content: string) {
  const { writeFileSync: ws } = require('fs')
  ws(path, content)
}
