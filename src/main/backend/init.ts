import { getContainer } from './container'
import { registerRoutes } from './router'
import { runMigrations } from './migrations'
import { cache } from './cache'
import { audit } from './audit'
import { metrics } from './metrics'
import { logger } from './logger'
import { setupShutdownHandlers, registerShutdownHook } from './shutdown'
import { startAutomationScheduler, stopAutomationScheduler } from './automation-scheduler'
import './routes'
import log from 'electron-log'

export async function initializeBackend() {
  const container = getContainer()

  // Setup graceful shutdown
  setupShutdownHandlers()

  // Run database migrations
  await runMigrations()

  // Clear expired cache entries
  cache.clear()

  // Register all routes
  registerRoutes()

  // Register generic CRUD routes for common tables
  const { registerCRUDRoutes, getAllRoutes } = await import('./routes')
  registerCRUDRoutes('leads:', 'leads')
  registerCRUDRoutes('tasks:', 'tasks')
  registerCRUDRoutes('milestones:', 'milestones')
  registerCRUDRoutes('tickets:', 'tickets')
  registerCRUDRoutes('vendors:', 'vendors')
  registerCRUDRoutes('risks:', 'riskRegisters')

  // Start the Personal OS automation scheduler (brief, notifications, cleanup)
  startAutomationScheduler()

  // Register shutdown hooks for clean teardown
  registerShutdownHook(() => {
    return cache.clear()
  })
  registerShutdownHook(() => {
    return new Promise<void>((resolve) => {
      stopAutomationScheduler()
      resolve()
    })
  })

  logger.info('Backend initialized', {
    module: 'backend',
    action: 'init',
    metrics: {
      routes: getAllRoutes().length,
      cacheKeys: cache.stats().keys
    }
  })

  log.info(
    'Backend initialized: container, router, validation, health checks, migrations, cache, audit, metrics, auth, rate limiting, graceful shutdown, automation scheduler ready'
  )
  return container
}
