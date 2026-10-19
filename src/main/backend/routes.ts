import { addRoute, getAllRoutes } from './router'
export { getAllRoutes } from './router'
import { getContainer } from './container'
import { successResponse, errorResponse } from './responses'
import { BackendError } from './errors'
import { metrics } from './metrics'
import log from 'electron-log'

const container = getContainer()

// System info
addRoute({
  method: 'ipc',
  path: 'backend:info',
  handler: async () => {
    return successResponse({
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      electronVersion: process.versions.electron,
      chromeVersion: process.versions.chrome
    })
  }
})

// Health check
addRoute({
  method: 'ipc',
  path: 'backend:health',
  handler: async () => {
    const health = await import('./health')
    return successResponse(await health.runHealthChecks())
  }
})

// Metrics
addRoute({
  method: 'ipc',
  path: 'backend:metrics',
  handler: async () => {
    const counterEntries: Record<string, number> = {}
    for (const [key, value] of metrics.getCounterValues().entries()) {
      counterEntries[key] = value
    }
    return successResponse({
      counters: counterEntries,
      recent: metrics.getAllMetrics().slice(-50)
    })
  }
})

// Validated lead creation
addRoute({
  method: 'ipc',
  path: 'backend:createLead',
  validation: {
    name: { type: 'string', required: true, min: 1, max: 200 },
    email: { type: 'email', required: false },
    source: { type: 'string', required: false, max: 100 }
  },
  handler: async ({ payload }) => {
    const leads = (container.store.get('leads.list') as any[]) || []
    const lead = {
      id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: payload.name,
      email: payload.email || null,
      source: payload.source || null,
      status: 'new',
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    leads.push(lead)
    container.store.set('leads.list', leads)
    log.info(`Lead created via backend router: ${lead.id}`)
    return successResponse(lead)
  }
})

// Event bus publish
addRoute({
  method: 'ipc',
  path: 'backend:publishEvent',
  validation: {
    topic: { type: 'string', required: true, min: 1, max: 100 },
    data: { type: 'string', required: false }
  },
  handler: async ({ payload }) => {
    container.eventBus.publish(payload.topic, payload.data || {})
    return successResponse({ published: true, topic: payload.topic })
  }
})

// Cache stats
addRoute({
  method: 'ipc',
  path: 'backend:cacheStats',
  handler: async () => {
    const cache = await import('./cache')
    return successResponse(cache.cache.stats())
  }
})

// Audit logs
addRoute({
  method: 'ipc',
  path: 'backend:auditLogs',
  validation: {
    module: { type: 'string', required: false },
    limit: { type: 'number', required: false }
  },
  handler: async ({ payload }) => {
    const audit = await import('./audit')
    return successResponse(
      audit.audit.getLogs({
        module: payload.module,
        limit: payload.limit || 100
      })
    )
  }
})

// RBAC roles
addRoute({
  method: 'ipc',
  path: 'backend:listRoles',
  handler: async () => {
    const rbac = await import('./auth')
    const roles = (container.store.get('rbac.roles') as any[]) || []
    return successResponse(roles)
  }
})

// OS Status — overview for the Personal OS dashboard
addRoute({
  method: 'ipc',
  path: 'os:status',
  handler: async () => {
    const [brief, notifications, memory] = await Promise.all([
      import('../services/executive-brief').then((m) => m.getDailyBrief()),
      import('../services/notification-router').then((m) => m.getNotifications({ read: false })),
      import('../services/memory-context').then((m) => m.getMemories({ limit: 1 }))
    ])
    return successResponse({
      brief: {
        total: brief.summary.total,
        urgent: brief.summary.urgent,
        high: brief.summary.high,
        completed: brief.summary.completed
      },
      unreadNotifications: notifications.length,
      memoryEntries: memory.length
    })
  }
})

// OS Quick Brief — just the top 5 items for the sidebar notification dot
addRoute({
  method: 'ipc',
  path: 'os:quickBrief',
  handler: async () => {
    const { getBriefItems } = await import('../services/executive-brief')
    const items = getBriefItems({ dismissed: false, limit: 5 })
    return successResponse(items)
  }
})

// Generic CRUD base route pattern
export function registerCRUDRoutes(prefix: string, tableName: string) {
  addRoute({
    method: 'ipc',
    path: `${prefix}:list`,
    handler: async () => {
      const items = (container.store.get(`${tableName}.list`) as any[]) || []
      return successResponse(items)
    }
  })

  addRoute({
    method: 'ipc',
    path: `${prefix}:get`,
    validation: { id: { type: 'string', required: true } },
    handler: async ({ payload }) => {
      const items = (container.store.get(`${tableName}.list`) as any[]) || []
      const item = items.find((i: any) => i.id === payload.id)
      if (!item) throw new BackendError('NOT_FOUND', `${tableName} not found`, 404)
      return successResponse(item)
    }
  })

  addRoute({
    method: 'ipc',
    path: `${prefix}:create`,
    validation: { data: { type: 'string', required: true } },
    handler: async ({ payload }) => {
      const items = (container.store.get(`${tableName}.list`) as any[]) || []
      const now = Date.now()
      const item = {
        id: `${tableName}-${now}-${Math.random().toString(36).slice(2, 8)}`,
        ...JSON.parse(payload.data || '{}'),
        createdAt: now,
        updatedAt: now
      }
      items.push(item)
      container.store.set(`${tableName}.list`, items)
      return successResponse(item)
    }
  })

  addRoute({
    method: 'ipc',
    path: `${prefix}:update`,
    validation: {
      id: { type: 'string', required: true },
      data: { type: 'string', required: true }
    },
    handler: async ({ payload }) => {
      const items = (container.store.get(`${tableName}.list`) as any[]) || []
      const index = items.findIndex((i: any) => i.id === payload.id)
      if (index === -1) throw new BackendError('NOT_FOUND', `${tableName} not found`, 404)
      items[index] = { ...items[index], ...JSON.parse(payload.data || '{}'), updatedAt: Date.now() }
      container.store.set(`${tableName}.list`, items)
      return successResponse(items[index])
    }
  })

  addRoute({
    method: 'ipc',
    path: `${prefix}:delete`,
    validation: { id: { type: 'string', required: true } },
    handler: async ({ payload }) => {
      const items = (container.store.get(`${tableName}.list`) as any[]) || []
      const filtered = items.filter((i: any) => i.id !== payload.id)
      if (filtered.length === items.length)
        throw new BackendError('NOT_FOUND', `${tableName} not found`, 404)
      container.store.set(`${tableName}.list`, filtered)
      return successResponse({ deleted: true })
    }
  })
}
