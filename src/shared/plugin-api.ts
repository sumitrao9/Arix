export interface PluginManifest {
  id: string
  name: string
  displayName: string
  version: string
  description: string
  main: string
  panels?: { id: string; title: string; component: string }[]
  commands?: PluginCommand[]
  ui?: {
    toolbar?: { icon: string; title: string; action: string }[]
    sidebar?: { id: string; title: string; component: string }[]
  }
}

export interface PluginContext {
  pluginId: string
  ipc: {
    invoke: (channel: string, ...args: any[]) => Promise<any>
    on: (channel: string, listener: (...args: any[]) => void) => void
  }
  logger: {
    info: (msg: string) => void
    error: (msg: string) => void
  }
}

export interface PluginCommand {
  id: string
  name: string
  title: string
  handler: PluginCommandHandler
}

export type PluginCommandHandler = (ctx: PluginContext, payload: any) => Promise<any> | any

export interface LoadedPlugin {
  manifest: PluginManifest
  context: PluginContext
  active: boolean
  error?: string
  lastUpdated: number
}
