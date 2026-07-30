import { app } from 'electron'
import { readdirSync, existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { PluginManifest } from '../shared/plugin-api'

export class PluginRegistry {
  discoverPlugins(): PluginManifest[] {
    const pluginDir = join(app.getPath('userData'), 'plugins')
    if (!existsSync(pluginDir)) return []
    const entries = readdirSync(pluginDir, { withFileTypes: true })
    const manifests: PluginManifest[] = []
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const manifestPath = join(pluginDir, entry.name, 'manifest.json')
        if (existsSync(manifestPath)) {
          try {
            manifests.push(JSON.parse(readFileSync(manifestPath, 'utf-8')))
          } catch {}
        }
      }
    }
    return manifests
  }
}
