import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface CacheEntry<T> {
  data: T
  expiresAt: number
  hits: number
}

export class CacheService {
  private prefix = 'cache.'
  private defaultTtl = 5 * 60 * 1000 // 5 minutes

  get<T>(key: string): T | null {
    const entry = store.get(`${this.prefix}${key}`) as CacheEntry<T> | undefined
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.delete(key)
      return null
    }
    entry.hits++
    store.set(`${this.prefix}${key}`, entry)
    return entry.data
  }

  set<T>(key: string, data: T, ttlMs = this.defaultTtl): void {
    const entry: CacheEntry<T> = {
      data,
      expiresAt: Date.now() + ttlMs,
      hits: 0
    }
    store.set(`${this.prefix}${key}`, entry)
  }

  delete(key: string): void {
    store.delete(`${this.prefix}${key}`)
  }

  clear(): void {
    const keys = Object.keys(store.store).filter((k) => k.startsWith(this.prefix))
    for (const key of keys) {
      store.delete(key)
    }
  }

  stats(): { keys: number; hits: number } {
    const keys = Object.keys(store.store).filter((k) => k.startsWith(this.prefix))
    let hits = 0
    for (const key of keys) {
      const entry = store.get(key) as CacheEntry<any> | undefined
      if (entry) hits += entry.hits || 0
    }
    return { keys: keys.length, hits }
  }
}

export const cache = new CacheService()
