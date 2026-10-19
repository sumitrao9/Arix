import { app, BrowserWindow } from 'electron'
import log from 'electron-log'
import { getContainer } from './container'
import { cache } from './cache'
import { audit } from './audit'

const shutdownHooks: (() => Promise<void> | void)[] = []
let shutdownHandlersInstalled = false

export function registerShutdownHook(fn: () => Promise<void> | void) {
  shutdownHooks.push(fn)
}

export async function gracefulShutdown() {
  log.info('Starting graceful shutdown...')

  const container = getContainer()

  // Stop accepting new work
  if (container.directoryWatcher) {
    try {
      ;(container.directoryWatcher as any).stop?.()
    } catch (e) {
      log.warn('Directory watcher stop failed:', e)
    }
  }

  if (container.webhookServer) {
    try {
      ;(container.webhookServer as any).stop?.()
    } catch (e) {
      log.warn('Webhook server stop failed:', e)
    }
  }

  if (container.restApi) {
    try {
      ;(container.restApi as any).stop?.()
    } catch (e) {
      log.warn('REST API stop failed:', e)
    }
  }

  if (container.pluginRegistry) {
    try {
      const plugins = container.pluginRegistry.listPlugins()
      for (const plugin of plugins) {
        if (plugin.active) {
          try {
            await container.pluginRegistry.deactivatePlugin(plugin.manifest.id)
          } catch (e) {
            log.warn(`Plugin ${plugin.manifest.id} deactivation failed:`, e)
          }
        }
      }
    } catch (e) {
      log.warn('Plugin cleanup failed:', e)
    }
  }

  // Run shutdown hooks
  for (const hook of shutdownHooks) {
    try {
      await hook()
    } catch (e) {
      log.warn('Shutdown hook failed:', e)
    }
  }

  // Clear sensitive data
  cache.clear()

  // Flush audit logs
  try {
    await audit.getLogs({ limit: 1 })
  } catch (e) {
    // ignore
  }

  log.info('Graceful shutdown complete')
}

export function setupShutdownHandlers() {
  if (shutdownHandlersInstalled) return
  shutdownHandlersInstalled = true

  const shutdown = async () => {
    await gracefulShutdown()
    app.quit()
  }

  app.on('before-quit', async (e) => {
    e.preventDefault()
    await gracefulShutdown()
    app.exit(0)
  })

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
  process.on('SIGQUIT', shutdown)
}
