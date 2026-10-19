import { ipcMain } from 'electron'
import { getContainer } from './container'
import {
  wrapHandler,
  registerWithMiddleware,
  withLogging,
  withErrorHandling,
  withValidation,
  MiddlewareContext,
  NextFn
} from './middleware'
import { validateSchema } from './validation'
import { successResponse, errorResponse, ApiResponse } from './responses'
import { rateLimit } from './rate-limiter'
import { withTimeout } from './timeout'
import { authMiddleware, rbacMiddleware } from './auth'
import { logger, LogContext } from './logger'
import { runHealthChecks } from './health'

export interface RouteDefinition {
  method: 'ipc' | 'rest'
  path: string
  handler: (ctx: RouteContext) => Promise<any> | any
  middleware?: Array<(ctx: MiddlewareContext, next: NextFn) => Promise<any>>
  validation?: Record<string, any>
  auth?: boolean
  permission?: string
  rateLimit?: { maxRequests: number; windowMs: number }
  timeout?: number
}

export interface RouteContext {
  payload: any
  user?: { userId: string; permissions: string[] }
  params?: Record<string, string>
  query?: Record<string, string>
}

const routes = new Map<string, RouteDefinition>()

export function addRoute(route: RouteDefinition) {
  const key = `${route.method}:${route.path}`
  routes.set(key, route)
}

export function getRoute(key: string): RouteDefinition | undefined {
  return routes.get(key)
}

export function getAllRoutes(): RouteDefinition[] {
  return Array.from(routes.values())
}

export function registerRoutes() {
  for (const [key, route] of routes.entries()) {
    const wrapped = async (rawPayload: any) => {
      const startTime = Date.now()
      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

      let ctx: RouteContext = { payload: rawPayload }

      try {
        if (route.validation) {
          const result = validateSchema(rawPayload, route.validation)
          if (!result.valid) {
            const res = errorResponse(
              new (await import('./errors')).ValidationError(result.error, { field: result.field }),
              { requestId, durationMs: Date.now() - startTime }
            )
            logger.warn('Validation failed', {
              requestId,
              module: route.path,
              action: 'validate',
              error: new Error(result.error)
            })
            return res
          }
        }

        const response = await route.handler(ctx)

        const durationMs = Date.now() - startTime
        logger.request({
          requestId,
          method: route.method.toUpperCase(),
          path: route.path,
          statusCode: response?.success ? 200 : 400,
          durationMs,
          module: route.path.split(':')[0]
        })

        return response
      } catch (error: any) {
        const durationMs = Date.now() - startTime
        const err = error instanceof Error ? error : new Error(String(error))
        logger.error('Route handler failed', {
          requestId,
          module: route.path,
          action: 'handle',
          error: err,
          durationMs
        })
        return errorResponse(err, { requestId, durationMs })
      }
    }

    const middlewares: any[] = [withLogging, withErrorHandling]

    if (route.timeout) {
      middlewares.push(withTimeout(route.timeout))
    }

    if (route.rateLimit) {
      middlewares.push(rateLimit(route.rateLimit))
    }

    if (route.auth || route.permission) {
      middlewares.push(authMiddleware(route.permission))
    }

    if (route.permission) {
      middlewares.push(rbacMiddleware(route.permission))
    }

    ipcMain.handle(key, wrapHandler(key, wrapped, middlewares))
  }

  // Health check
  ipcMain.handle('backend:health', async () => {
    return await runHealthChecks()
  })
}

export function registerParameterizedRoute(
  method: 'ipc' | 'rest',
  pattern: string,
  handler: (ctx: RouteContext, params: Record<string, string>) => Promise<any> | any,
  options?: Omit<RouteDefinition, 'method' | 'path' | 'handler'>
) {
  const paramNames: string[] = []
  const regexPath = pattern.replace(/:(\w+)/g, (_, name) => {
    paramNames.push(name)
    return '([^/]+)'
  })

  addRoute({
    method,
    path: pattern,
    handler: async (ctx) => {
      const payload = ctx.payload as any
      const paramValues = payload?.params || payload?.pathParams || []
      const params: Record<string, string> = {}
      paramNames.forEach((name, index) => {
        params[name] = paramValues[index]
      })
      return handler(ctx, params)
    },
    ...options
  })
}
