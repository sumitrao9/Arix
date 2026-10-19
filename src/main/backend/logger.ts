import log from 'electron-log'
import { metrics } from './metrics'

export interface LogContext {
  requestId?: string
  userId?: string
  module?: string
  action?: string
  durationMs?: number
  error?: Error
  [key: string]: any
}

class StructuredLogger {
  info(message: string, ctx?: LogContext) {
    const entry = { level: 'info', message, timestamp: Date.now(), ...ctx }
    log.info(JSON.stringify(entry))
    metrics.increment('log.info', { module: ctx?.module || 'unknown' })
  }

  warn(message: string, ctx?: LogContext) {
    const entry = { level: 'warn', message, timestamp: Date.now(), ...ctx }
    log.warn(JSON.stringify(entry))
    metrics.increment('log.warn', { module: ctx?.module || 'unknown' })
  }

  error(message: string, ctx?: LogContext) {
    const entry = { level: 'error', message, timestamp: Date.now(), ...ctx }
    log.error(JSON.stringify(entry))
    metrics.increment('log.error', { module: ctx?.module || 'unknown' })
  }

  debug(message: string, ctx?: LogContext) {
    if (process.env.NODE_ENV !== 'production') {
      const entry = { level: 'debug', message, timestamp: Date.now(), ...ctx }
      log.debug(JSON.stringify(entry))
    }
  }

  request(ctx: LogContext & { method: string; path: string; statusCode: number }) {
    const entry = { level: 'info', type: 'request', ...ctx, timestamp: Date.now() }
    log.info(JSON.stringify(entry))
    metrics.increment('http.request', { method: ctx.method, statusCode: String(ctx.statusCode) })
    metrics.histogram('http.duration', ctx.durationMs || 0, { method: ctx.method, path: ctx.path })
  }
}

export const logger = new StructuredLogger()
