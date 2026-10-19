import { ipcMain } from 'electron'
import { getContainer } from './container'
import { RateLimitError } from './errors'
import { ForbiddenError } from './errors'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const RATE_LIMITS = new Map<string, RateLimitEntry>()

export interface RateLimitOptions {
  maxRequests: number
  windowMs: number
  keyGenerator?: (...args: any[]) => string
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  maxRequests: 100,
  windowMs: 60 * 1000 // 1 minute
}

export function rateLimit(options: RateLimitOptions = DEFAULT_OPTIONS) {
  return async (ctx: any, next: () => Promise<any>) => {
    const key = options.keyGenerator ? options.keyGenerator(ctx) : 'default'
    const now = Date.now()
    const entry = RATE_LIMITS.get(key)

    if (entry && now > entry.resetAt) {
      RATE_LIMITS.delete(key)
    }

    const current = RATE_LIMITS.get(key) || { count: 0, resetAt: now + options.windowMs }
    current.count++
    RATE_LIMITS.set(key, current)

    if (current.count > options.maxRequests) {
      throw new RateLimitError(options.windowMs)
    }

    return next()
  }
}

export function cleanupRateLimits() {
  const now = Date.now()
  for (const [key, entry] of RATE_LIMITS.entries()) {
    if (now > entry.resetAt) {
      RATE_LIMITS.delete(key)
    }
  }
}

setInterval(cleanupRateLimits, 60 * 1000)
