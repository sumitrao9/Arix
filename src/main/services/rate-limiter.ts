export interface RateLimiterSnapshot {
  tokens: number
  capacity: number
  tokensPerInterval: number
  intervalMs: number
  msUntilNext: number
}

export interface AcquireOptions {
  signal?: AbortSignal
}

export interface RateLimiterOptions {
  tokensPerInterval: number
  intervalMs: number
  burst?: number
  minSpacingMs?: number
  now?: () => number
}

export class RateLimiter {
  tokensPerInterval: number
  intervalMs: number
  burst: number
  minSpacingMs: number
  private _now: () => number
  tokens: number
  lastRefill: number
  lastGrant: number
  private _waiters: (() => void)[]

  constructor({ tokensPerInterval, intervalMs, burst, minSpacingMs = 0, now }: RateLimiterOptions) {
    if (!tokensPerInterval || tokensPerInterval <= 0)
      throw new Error('tokensPerInterval must be > 0')
    if (!intervalMs || intervalMs <= 0) throw new Error('intervalMs must be > 0')

    this.tokensPerInterval = tokensPerInterval
    this.intervalMs = intervalMs
    this.burst = burst || tokensPerInterval
    this.minSpacingMs = minSpacingMs
    this._now = now || (() => Date.now())

    this.tokens = this.burst
    this.lastRefill = this._now()
    this.lastGrant = 0
    this._waiters = []
  }

  private _refill(): void {
    const now = this._now()
    const elapsed = now - this.lastRefill
    if (elapsed <= 0) return
    const gained = (elapsed / this.intervalMs) * this.tokensPerInterval
    if (gained <= 0) return
    this.tokens = Math.min(this.burst, this.tokens + gained)
    this.lastRefill = now
  }

  msUntilAvailable(count = 1): number {
    this._refill()
    const now = this._now()

    const spacingWait =
      this.minSpacingMs > 0 ? Math.max(0, this.lastGrant + this.minSpacingMs - now) : 0

    const deficit = count - this.tokens
    const tokenWait =
      deficit <= 0 ? 0 : Math.ceil((deficit / this.tokensPerInterval) * this.intervalMs)

    return Math.max(spacingWait, tokenWait)
  }

  tryAcquire(count = 1): boolean {
    if (this.msUntilAvailable(count) > 0) return false
    this.tokens -= count
    this.lastGrant = this._now()
    return true
  }

  async acquire(count = 1, { signal }: AcquireOptions = {}): Promise<void> {
    if (count > this.burst) {
      throw new Error(`Cannot acquire ${count} tokens; bucket capacity is ${this.burst}`)
    }
    for (;;) {
      if (signal?.aborted) throw new Error('Rate limit wait aborted')
      const wait = this.msUntilAvailable(count)
      if (wait <= 0) {
        this.tokens -= count
        this.lastGrant = this._now()
        return
      }
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, wait)
        if (signal) {
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(timer)
              reject(new Error('Rate limit wait aborted'))
            },
            { once: true }
          )
        }
      })
    }
  }

  penalize(delayMs: number): void {
    if (!delayMs || delayMs <= 0) return
    this.tokens = 0
    this.lastRefill = this._now() + delayMs - this.intervalMs
    this.lastGrant = Math.max(this.lastGrant, this._now() + delayMs - this.minSpacingMs)
  }

  snapshot(): RateLimiterSnapshot {
    this._refill()
    return {
      tokens: Math.floor(this.tokens),
      capacity: this.burst,
      tokensPerInterval: this.tokensPerInterval,
      intervalMs: this.intervalMs,
      msUntilNext: this.msUntilAvailable(1)
    }
  }
}
