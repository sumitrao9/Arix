import { setupLeadsHandlers } from './ipc/leads-handlers'
import { setupEmailHandlers } from './ipc/email-handlers'
import { setupFilesHandlers } from './ipc/files-handlers'
import { setupBrowserHandlers } from './ipc/browser-handlers'
import { setupSettingsHandlers } from './ipc/settings-handlers'
import { setupSystemHandlers } from './ipc/system-handlers'
import { setupGitHandlers } from './ipc/git-handlers'
import { setupAppLockHandlers } from './ipc/app-lock-handlers'
import { setupHealthHandlers } from './ipc/health-handlers'
import { setupBrowserConfigHandlers } from './ipc/browser-config-handlers'
import { setupWidgetsHandlers } from './ipc/widgets-handlers'
import { setupPluginsHandlers } from './ipc/plugins-handlers'
import { setupEventBusHandlers } from './ipc/event-bus-handlers'

export function setupIpcHandlers(container: any) {
  const { tabManager, workspaceManager, sessionManager, db, store } = container

  setupLeadsHandlers(container, db, store)
  setupEmailHandlers(container, db, store)
  setupFilesHandlers(container, db, store)
  setupBrowserHandlers(container, db, store)
  setupSettingsHandlers(container, db, store)
  setupSystemHandlers(container, db, store)
  setupGitHandlers(container, db, store)
  setupAppLockHandlers(container, db, store)
  setupHealthHandlers(container, db, store)
  setupBrowserConfigHandlers(container, db, store)
  setupWidgetsHandlers(container, db, store)
  setupPluginsHandlers(container, db, store)
  setupEventBusHandlers()
}
