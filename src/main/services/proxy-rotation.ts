import { SessionManager } from '../session-manager'

export interface ProxyConfig {
  id?: string
  host: string
  port: string
  username?: string
  password?: string
  protocol?: 'http' | 'socks5'
  enabled?: boolean
  label?: string
}

interface ProxyEntry {
  config: ProxyConfig
  failureCount: number
  cooldownUntil: number
  lastUsed: number
}

interface ProfileState {
  proxies: ProxyEntry[]
  currentIndex: number
}

export class ProxyRotationScheduler {
  private sessionManager: SessionManager
  private profiles = new Map<string, ProfileState>()
  private intervalMap = new Map<string, NodeJS.Timeout>()

  constructor(sessionManager: SessionManager) {
    this.sessionManager = sessionManager
  }

  registerProxy(profileId: string, proxy: ProxyConfig): void {
    const state = this.getOrCreateProfile(profileId)
    const entry: ProxyEntry = {
      config: { ...proxy, id: proxy.id || `px-${Date.now()}` },
      failureCount: 0,
      cooldownUntil: 0,
      lastUsed: 0
    }
    state.proxies.push(entry)
  }

  setProxies(profileId: string, proxies: ProxyConfig[]): void {
    const state: ProfileState = {
      proxies: proxies.map((p) => ({
        config: { ...p, id: p.id || `px-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
        failureCount: 0,
        cooldownUntil: 0,
        lastUsed: 0
      })),
      currentIndex: 0
    }
    this.profiles.set(profileId, state)
  }

  getProxies(profileId: string): ProxyConfig[] {
    const state = this.profiles.get(profileId)
    if (!state) return []
    return state.proxies.map((p) => p.config)
  }

  getNextProxy(profileId: string): ProxyConfig | null {
    const state = this.profiles.get(profileId)
    if (!state || state.proxies.length === 0) return null

    const now = Date.now()
    const cooldownMs = 60000

    for (let i = 0; i < state.proxies.length; i++) {
      const idx = (state.currentIndex + i) % state.proxies.length
      const entry = state.proxies[idx]
      if (entry.cooldownUntil <= now) {
        state.currentIndex = idx
        entry.lastUsed = now
        return entry.config
      }
    }

    const entry = state.proxies[state.currentIndex]
    entry.lastUsed = now
    return entry.config
  }

  async rotateProxy(profileId: string): Promise<ProxyConfig | null> {
    const next = this.getNextProxy(profileId)
    if (!next) return null

    try {
      await this.sessionManager.configureSession(profileId, {
        proxy: {
          enabled: true,
          host: next.host,
          port: next.port,
          username: next.username,
          password: next.password,
          protocol: next.protocol
        }
      })
      return next
    } catch (e: any) {
      console.error('ProxyRotation.rotateProxy error:', e)
      this.onProxyFailure(profileId, next)
      return this.rotateProxy(profileId)
    }
  }

  onProxyFailure(profileId: string, proxy: ProxyConfig): void {
    const state = this.profiles.get(profileId)
    if (!state) return

    const cooldownMs = 60000
    for (const entry of state.proxies) {
      if (entry.config.id === proxy.id || entry.config.host === proxy.host) {
        entry.failureCount++
        entry.cooldownUntil = Date.now() + cooldownMs * Math.min(entry.failureCount, 5)
      }
    }
  }

  markProxySuccess(profileId: string, proxy: ProxyConfig): void {
    const state = this.profiles.get(profileId)
    if (!state) return
    for (const entry of state.proxies) {
      if (entry.config.id === proxy.id || entry.config.host === proxy.host) {
        entry.failureCount = 0
        entry.cooldownUntil = 0
      }
    }
  }

  startRotationTimer(profileId: string, intervalMs: number = 300000): void {
    this.stopRotationTimer(profileId)
    const interval = setInterval(() => {
      this.rotateProxy(profileId).catch(console.error)
    }, intervalMs)
    this.intervalMap.set(profileId, interval)
  }

  stopRotationTimer(profileId: string): void {
    const existing = this.intervalMap.get(profileId)
    if (existing) {
      clearInterval(existing)
      this.intervalMap.delete(profileId)
    }
  }

  private getOrCreateProfile(profileId: string): ProfileState {
    let state = this.profiles.get(profileId)
    if (!state) {
      state = { proxies: [], currentIndex: 0 }
      this.profiles.set(profileId, state)
    }
    return state
  }
}
