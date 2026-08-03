import { isUrlSafe } from '../security'

export interface ProxyConfig {
  id?: string
  host: string
  port: string
  username?: string
  password?: string
  protocol?: 'http' | 'socks5'
  label?: string
}

export interface HealthResult {
  latencyMs: number
  isOnline: boolean
  responseTime: number
  error?: string
}

export interface ProxyHealth {
  id: string
  host: string
  port: string
  avgLatency: number
  failureCount: number
  successCount: number
  lastChecked: number
  isHealthy: boolean
  history: Array<{ timestamp: number; latency: number; success: boolean }>
}

const MAX_CONCURRENT = 10
const CHECK_TIMEOUT_MS = 10000

export class ProxyHealthMonitor {
  private healthData = new Map<string, ProxyHealth>()
  private proxyList: ProxyConfig[] = []
  private monitorInterval: NodeJS.Timeout | null = null
  private isMonitoring = false

  setProxies(proxies: ProxyConfig[]): void {
    this.proxyList = proxies
    this.healthData.clear()
  }

  async checkProxy(proxy: ProxyConfig): Promise<HealthResult> {
    if (!(await isUrlSafe(`http://${proxy.host}:${proxy.port}/`))) {
      return {
        latencyMs: 0,
        isOnline: false,
        responseTime: 0,
        error: 'Proxy host blocked by security policy'
      }
    }
    const start = Date.now()
    const targetUrl = `http://${proxy.host}:${proxy.port}/`

    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS)

      const fetchStart = Date.now()
      try {
        await fetch(targetUrl, {
          method: 'GET',
          signal: controller.signal,
          redirect: 'manual'
        })
        const elapsed = Date.now() - fetchStart
        clearTimeout(timeout)
        return { latencyMs: elapsed, isOnline: true, responseTime: elapsed }
      } catch (fetchErr: any) {
        clearTimeout(timeout)
        const elapsed = Date.now() - fetchStart
        if (fetchErr.name === 'AbortError') {
          return {
            latencyMs: CHECK_TIMEOUT_MS,
            isOnline: false,
            responseTime: CHECK_TIMEOUT_MS,
            error: 'Timeout'
          }
        }
        return {
          latencyMs: elapsed,
          isOnline: false,
          responseTime: elapsed,
          error: fetchErr.message
        }
      }
    } catch (e: any) {
      const elapsed = Date.now() - start
      return { latencyMs: elapsed, isOnline: false, responseTime: elapsed, error: e.message }
    }
  }

  async checkAllProxies(proxies: ProxyConfig[]): Promise<Map<string, HealthResult>> {
    const results = new Map<string, HealthResult>()

    for (let i = 0; i < proxies.length; i += MAX_CONCURRENT) {
      const batch = proxies.slice(i, i + MAX_CONCURRENT)
      const batchResults = await Promise.all(
        batch.map(async (p) => {
          const result = await this.checkProxy(p)
          return { proxy: p, result }
        })
      )
      for (const { proxy, result } of batchResults) {
        const key = `${proxy.host}:${proxy.port}`
        results.set(key, result)
        this.updateHealth(key, proxy, result)
      }
    }

    return results
  }

  getHealthStats(proxyId: string): ProxyHealth | null {
    return this.healthData.get(proxyId) || null
  }

  getAllHealthStats(): ProxyHealth[] {
    return Array.from(this.healthData.values())
  }

  private updateHealth(key: string, proxy: ProxyConfig, result: HealthResult): void {
    let health = this.healthData.get(key)
    if (!health) {
      health = {
        id: proxy.id || key,
        host: proxy.host,
        port: proxy.port,
        avgLatency: 0,
        failureCount: 0,
        successCount: 0,
        lastChecked: Date.now(),
        isHealthy: result.isOnline,
        history: []
      }
      this.healthData.set(key, health)
    }

    health.lastChecked = Date.now()
    health.history.push({
      timestamp: Date.now(),
      latency: result.latencyMs,
      success: result.isOnline
    })

    if (health.history.length > 20) {
      health.history = health.history.slice(-20)
    }

    if (result.isOnline) {
      health.successCount++
      health.isHealthy = true
    } else {
      health.failureCount++
      if (health.failureCount >= 3) health.isHealthy = false
    }

    const recent = health.history.slice(-5)
    health.avgLatency = recent.reduce((sum, h) => sum + h.latency, 0) / recent.length
  }

  startMonitoring(intervalMs: number = 60000): void {
    if (this.isMonitoring) return
    this.isMonitoring = true

    const checkAll = async () => {
      if (this.proxyList.length > 0) {
        await this.checkAllProxies(this.proxyList)
      }
    }
    checkAll()

    this.monitorInterval = setInterval(checkAll, intervalMs)
  }

  stopMonitoring(): void {
    this.isMonitoring = false
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval)
      this.monitorInterval = null
    }
  }

  isMonitoringActive(): boolean {
    return this.isMonitoring
  }
}

export const proxyHealthMonitor = new ProxyHealthMonitor()
