import { ipcMain } from 'electron'
import log from 'electron-log'
import { getContainer } from './container'

export interface MiddlewareContext {
  channel: string
  args: any[]
  startTime: number
  requestId: string
}

export type NextFn = () => Promise<any>

const CONTAINER = getContainer()

export async function withLogging(ctx: MiddlewareContext, next: NextFn) {
  const { channel, args, startTime, requestId } = ctx
  log.info(`[${requestId}] IPC ${channel} args=${JSON.stringify(args)}`)
  try {
    const result = await next()
    const duration = Date.now() - startTime
    log.info(`[${requestId}] IPC ${channel} completed in ${duration}ms`)
    return result
  } catch (error: any) {
    const duration = Date.now() - startTime
    log.error(`[${requestId}] IPC ${channel} failed after ${duration}ms: ${error.message}`)
    throw error
  }
}

export async function withErrorHandling(_ctx: MiddlewareContext, next: NextFn) {
  try {
    return await next()
  } catch (error: any) {
    log.error('Unhandled backend error:', error)
    return {
      success: false as const,
      error: error?.message || 'Unknown backend error',
      code: 'INTERNAL_ERROR'
    }
  }
}

export async function withValidation<T extends Record<string, any>>(
  ctx: MiddlewareContext,
  schema: { required?: string[]; shape?: Partial<Record<keyof T, any>> },
  next: NextFn
) {
  const payload = ctx.args[0] || {}
  if (schema.required) {
    const missing = schema.required.filter(
      (key) => payload[key] === undefined || payload[key] === null
    )
    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`)
    }
  }
  return next()
}

export function wrapHandler(
  channel: string,
  handler: (...args: any[]) => Promise<any> | any,
  middlewares: Array<(ctx: MiddlewareContext, next: NextFn) => Promise<any>> = []
) {
  return async (...args: any[]) => {
    const ctx: MiddlewareContext = {
      channel,
      args,
      startTime: Date.now(),
      requestId: `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    }

    const chain = [...middlewares, async () => handler(...args)]
    let index = 0

    const dispatch = async (): Promise<any> => {
      if (index >= chain.length) return undefined
      const fn = chain[index++]
      return fn(ctx, dispatch)
    }

    return dispatch()
  }
}

export function registerWithMiddleware(
  channel: string,
  handler: (...args: any[]) => Promise<any> | any,
  middlewares: Array<(ctx: MiddlewareContext, next: NextFn) => Promise<any>> = []
) {
  ipcMain.handle(channel, wrapHandler(channel, handler, middlewares))
}

export function getMainWindow() {
  return CONTAINER.mainWindow
}

export function sendToRenderer(channel: string, ...args: any[]) {
  const win = CONTAINER.mainWindow
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel, ...args)
  }
}
