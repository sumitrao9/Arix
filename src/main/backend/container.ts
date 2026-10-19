import { eventBus } from '../services/event-bus'
import { db } from '../db/client'
import { store } from './store'
import { TabManager } from '../tab-manager'
import { WorkspaceManager } from '../workspace-manager'
import { SessionManager } from '../session-manager'
import { PluginRegistry } from '../plugin-registry'
import { TerminalManager } from '../terminal-manager'
import { DirectoryWatcherService } from '../services/directory-watcher'
import { RestApiServer } from '../services/rest-api'
import { WebhookServer } from '../services/webhook-server'

export interface ServiceContainer {
  store: typeof store
  db: typeof db
  eventBus: typeof eventBus
  tabManager: TabManager | null
  workspaceManager: WorkspaceManager | null
  sessionManager: SessionManager | null
  pluginRegistry: PluginRegistry | null
  terminalManager: TerminalManager | null
  directoryWatcher: DirectoryWatcherService | null
  webhookServer: WebhookServer | null
  restApi: RestApiServer | null
  mainWindow: any | null
  tray: any | null
}

const container: ServiceContainer = {
  store,
  db,
  eventBus,
  tabManager: null,
  workspaceManager: null,
  sessionManager: null,
  pluginRegistry: null,
  terminalManager: null,
  directoryWatcher: null,
  webhookServer: null,
  restApi: null,
  mainWindow: null,
  tray: null
}

export function getContainer(): ServiceContainer {
  return container
}

export function setContainerValues(values: Partial<ServiceContainer>) {
  Object.assign(container, values)
}
