import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { RateLimiter } from './rate-limiter'
import { withRetry, CircuitBreaker } from './retry'

export const STATUS = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DEGRADED: 'degraded',
  ERROR: 'error'
} as const

export type ConnectorStatus = (typeof STATUS)[keyof typeof STATUS]

export interface ConnectorLog {
  level: string
  message: string
  at: string
}

export interface ConnectorStatusSnapshot {
  id: string
  name: string
  category: string
  status: ConnectorStatus
  connectedAt: string | null
  lastError: { message: string; at: string } | null
  lastHealthCheck: { ok: boolean; latencyMs: number; detail: string; at: string } | null
  permissions: string[]
  queued: number
  rateLimit: any
  circuit: any
  configured: boolean
}

export interface ConnectorOptions {
  id: string
  name?: string
  category?: string
  permissions?: string[]
  rateLimit?: { tokensPerInterval: number; intervalMs: number; burst?: number }
  retry?: {
    retries?: number
    baseDelayMs?: number
    maxDelayMs?: number
    breaker?: CircuitBreakerOptions
  }
  logLimit?: number
}

interface CircuitBreakerOptions {
  failureThreshold?: number
  resetTimeoutMs?: number
}

export interface HealthCheckResult {
  ok: boolean
  latencyMs: number
  detail: string
  at: string
}

export abstract class Connector extends EventEmitter {
  id: string
  name: string
  category: string
  private _permissions: string[]
  limiter: RateLimiter
  breaker: CircuitBreaker
  retryOptions: { retries: number; baseDelayMs: number; maxDelayMs: number }
  status: ConnectorStatus
  lastError: { message: string; at: string } | null
  lastHealthCheck: HealthCheckResult | null
  connectedAt: string | null
  private _logs: ConnectorLog[]
  private _logLimit: number
  private _offlineQueue: { id: string; action: string; payload: any; queuedAt: string }[]

  constructor({
    id,
    name,
    category,
    permissions = [],
    rateLimit = { tokensPerInterval: 5, intervalMs: 1000 },
    retry = {},
    logLimit = 100
  }: ConnectorOptions) {
    super()
    if (!id) throw new Error('Connector requires an id')
    this.id = id
    this.name = name || id
    this.category = category || 'general'
    this._permissions = permissions

    this.limiter = new RateLimiter(rateLimit)
    this.breaker = new CircuitBreaker(retry.breaker || {})
    this.retryOptions = { retries: 3, baseDelayMs: 500, maxDelayMs: 30000, ...retry }

    this.status = STATUS.DISCONNECTED
    this.lastError = null
    this.lastHealthCheck = null
    this.connectedAt = null
    this._logs = []
    this._logLimit = logLimit
    this._offlineQueue = []
  }

  async connect(): Promise<ConnectorStatusSnapshot> {
    if (this.status === STATUS.CONNECTED) return this.getStatus()
    this._setStatus(STATUS.CONNECTING)
    try {
      await this._connect()
      this.connectedAt = new Date().toISOString()
      this._setStatus(STATUS.CONNECTED)
      this.log('info', 'Connected')
      await this.flushQueue()
    } catch (error: any) {
      this._fail('Connect failed', error)
      throw error
    }
    return this.getStatus()
  }

  async authenticate(credentials: any): Promise<any> {
    try {
      const result = await this._authenticate(credentials)
      this.log('info', 'Authenticated')
      return result
    } catch (error: any) {
      this._fail('Authentication failed', error)
      throw error
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this._disconnect()
    } finally {
      this.connectedAt = null
      this._setStatus(STATUS.DISCONNECTED)
      this.log('info', 'Disconnected')
    }
  }

  async reconnect(): Promise<ConnectorStatusSnapshot> {
    await this.disconnect().catch(() => {})
    return this.connect()
  }

  async revoke(): Promise<void> {
    await this.disconnect().catch(() => {})
    this.log('warn', 'Credentials revoked')
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const startedAt = Date.now()
    let result: HealthCheckResult
    try {
      const detail = await this._healthCheck()
      result = {
        ok: true,
        latencyMs: Date.now() - startedAt,
        detail: detail || 'OK',
        at: new Date().toISOString()
      }
      if (this.status === STATUS.ERROR || this.status === STATUS.DEGRADED) {
        this._setStatus(STATUS.CONNECTED)
      }
    } catch (error: any) {
      result = {
        ok: false,
        latencyMs: Date.now() - startedAt,
        detail: String(error.message || error),
        at: new Date().toISOString()
      }
      this._setStatus(STATUS.DEGRADED)
    }
    this.lastHealthCheck = result
    this.emit('health', result)
    eventBus.publish('connector:health', result)
    return result
  }

  getStatus(): ConnectorStatusSnapshot {
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      status: this.status,
      connectedAt: this.connectedAt,
      lastError: this.lastError,
      lastHealthCheck: this.lastHealthCheck,
      permissions: [...this._permissions],
      queued: this._offlineQueue.length,
      rateLimit: this.limiter.snapshot(),
      circuit: this.breaker.snapshot(),
      configured: this.isConfigured()
    }
  }

  permissions(): string[] {
    return [...this._permissions]
  }

  isConfigured(): boolean {
    return true
  }

  async execute<T>(
    action: string,
    payload: any = {},
    { signal, idempotent = true }: { signal?: AbortSignal; idempotent?: boolean } = {}
  ): Promise<T> {
    const handler = (this as any).actions()[action]
    if (!handler) throw new Error(`${this.id}: unknown action "${action}"`)

    const run = async (): Promise<T> => {
      await this.limiter.acquire(1, { signal })
      return handler.call(this, payload, { signal })
    }

    try {
      const result = idempotent
        ? await this.breaker.run(() =>
            withRetry(run, {
              ...this.retryOptions,
              signal,
              onRetry: ({ attempt, delay, error }) => {
                this.log('warn', `Retry ${attempt + 1} in ${delay}ms: ${error.message || error}`)
              }
            })
          )
        : await this.breaker.run(run)
      this.emit('action', { action, ok: true })
      return result
    } catch (error: any) {
      this.log('error', `Action "${action}" failed: ${error.message || error}`)
      this.emit('action', { action, ok: false, error: String(error.message || error) })
      throw error
    }
  }

  actions(): Record<string, (payload: any, ctx: { signal?: AbortSignal }) => Promise<any>> {
    return {}
  }

  async sync(): Promise<any> {
    return this._sync()
  }

  enqueue(
    action: string,
    payload: any
  ): { id: string; action: string; payload: any; queuedAt: string } {
    const job = {
      id: `${this.id}-${Date.now()}-${this._offlineQueue.length}`,
      action,
      payload,
      queuedAt: new Date().toISOString()
    }
    this._offlineQueue.push(job)
    this.log('info', `Queued "${action}" for later (offline)`)
    this.emit('queued', job)
    return job
  }

  async flushQueue(): Promise<{ flushed: number; failed: number }> {
    if (!this._offlineQueue.length) return { flushed: 0, failed: 0 }
    const pending = [...this._offlineQueue]
    this._offlineQueue = []
    let flushed = 0
    const failed: any[] = []
    for (const job of pending) {
      try {
        await this.execute(job.action, job.payload)
        flushed++
      } catch {
        failed.push(job)
      }
    }
    this._offlineQueue.push(...failed)
    if (flushed) this.log('info', `Flushed ${flushed} queued action(s)`)
    return { flushed, failed: failed.length }
  }

  queue(): { id: string; action: string; payload: any; queuedAt: string }[] {
    return [...this._offlineQueue]
  }

  log(level: string, message: string): ConnectorLog {
    const entry = { level, message, at: new Date().toISOString() }
    this._logs.push(entry)
    if (this._logs.length > this._logLimit) this._logs.shift()
    this.emit('log', entry)
    return entry
  }

  logs(): ConnectorLog[] {
    return [...this._logs]
  }

  private _setStatus(status: ConnectorStatus): void {
    if (this.status === status) return
    this.status = status
    this.emit('status', this.getStatus())
  }

  private _fail(context: string, error: any): void {
    this.lastError = { message: String(error.message || error), at: new Date().toISOString() }
    this._setStatus(STATUS.ERROR)
    this.log('error', `${context}: ${this.lastError.message}`)
  }

  async _connect(): Promise<void> {}
  async _disconnect(): Promise<void> {}
  async _authenticate(_credentials: any): Promise<any> {
    return { ok: true }
  }
  async _healthCheck(): Promise<string> {
    return 'OK'
  }
  async _sync(): Promise<{ ok: boolean; changed: number }> {
    return { ok: true, changed: 0 }
  }
}
