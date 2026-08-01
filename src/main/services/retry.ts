export const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504])
export const RETRYABLE_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'EAI_AGAIN',
  'EPIPE',
  'ENOTFOUND',
  'ENETUNREACH',
  'ERR_NETWORK_CHANGED'
])

export interface RetryableError extends Error {
  status?: number
  code?: string
  retryAfterMs?: number
}

interface WithRetryOptions {
  retries?: number
  baseDelayMs?: number
  maxDelayMs?: number
  signal?: AbortSignal
  onRetry?: (ctx: { attempt: number; delay: number; error: RetryableError }) => void
  shouldRetry?: (error: RetryableError) => boolean
  random?: () => number
  sleepFn?: (ms: number, signal?: AbortSignal) => Promise<void>
}

const defaultSleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer)
          reject(new Error('Retry aborted'))
        },
        { once: true }
      )
    }
  })

export function isRetryableError(error: any): boolean {
  if (!error) return false
  if (error.status && RETRYABLE_STATUS.has(error.status)) return true
  if (error.code && RETRYABLE_CODES.has(error.code)) return true
  return false
}

export function parseRetryAfter(value: string | undefined): number {
  if (!value) return 0
  const seconds = Number(value)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000)
  const when = Date.parse(value)
  if (Number.isNaN(when)) return 0
  return Math.max(0, when - Date.now())
}

export function backoffDelay(
  attempt: number,
  opts: { baseDelayMs: number; maxDelayMs: number; random?: () => number }
): number {
  const exponential = Math.min(opts.maxDelayMs, opts.baseDelayMs * 2 ** attempt)
  return Math.floor((opts.random || Math.random)() * exponential)
}

export async function withRetry<T>(
  fn: (ctx: { attempt: number }) => Promise<T>,
  opts: WithRetryOptions = {}
): Promise<T> {
  const {
    retries = 3,
    baseDelayMs = 500,
    maxDelayMs = 30000,
    signal,
    onRetry,
    shouldRetry = isRetryableError,
    random = Math.random,
    sleepFn = defaultSleep
  } = opts

  let lastError: any
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new Error('Retry aborted')
    try {
      return await fn({ attempt })
    } catch (error: any) {
      lastError = error
      if (attempt === retries || !shouldRetry(error)) throw error

      const serverDelay = error.retryAfterMs || 0
      const delay =
        serverDelay > 0 ? serverDelay : backoffDelay(attempt, { baseDelayMs, maxDelayMs, random })

      if (onRetry) onRetry({ attempt, delay, error })
      await sleepFn(delay, signal)
    }
  }
  throw lastError
}

export interface CircuitBreakerSnapshot {
  state: string
  failures: number
}

export interface CircuitBreakerOptions {
  failureThreshold?: number
  resetTimeoutMs?: number
  now?: () => number
}

export class CircuitBreaker {
  failureThreshold: number
  resetTimeoutMs: number
  private _now: () => number
  failures: number
  state: 'closed' | 'open' | 'half-open'
  openedAt: number

  constructor({ failureThreshold = 5, resetTimeoutMs = 60000, now }: CircuitBreakerOptions = {}) {
    this.failureThreshold = failureThreshold
    this.resetTimeoutMs = resetTimeoutMs
    this._now = now || (() => Date.now())
    this.failures = 0
    this.state = 'closed'
    this.openedAt = 0
  }

  get isOpen(): boolean {
    if (this.state !== 'open') return false
    if (this._now() - this.openedAt >= this.resetTimeoutMs) {
      this.state = 'half-open'
      return false
    }
    return true
  }

  recordSuccess(): void {
    this.failures = 0
    this.state = 'closed'
  }

  recordFailure(): void {
    this.failures++
    if (this.failures >= this.failureThreshold) {
      this.state = 'open'
      this.openedAt = this._now()
    }
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.isOpen) {
      const error: RetryableError = new Error(
        'Circuit is open — service is failing, not sending request'
      )
      error.code = 'ECIRCUITOPEN'
      throw error
    }
    try {
      const result = await fn()
      this.recordSuccess()
      return result
    } catch (error: any) {
      this.recordFailure()
      throw error
    }
  }

  snapshot(): CircuitBreakerSnapshot {
    return { state: this.isOpen ? 'open' : this.state, failures: this.failures }
  }
}
