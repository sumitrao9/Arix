export interface PluginManifest {
  name: string
  displayName: string
  version: string
  description: string
  panels?: { id: string; title: string; component: string }[]
}
