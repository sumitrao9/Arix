import { performance } from 'perf_hooks'

interface HealthResult {
  ok: boolean
  status: number
  responseTime: number
  lastChecked: string
  error?: string
}

const cache = new Map<string, { result: HealthResult; timestamp: number }>()
const CACHE_TTL = 3600000 // 1 hour

async function fetchWithRetry(url: string, options: RequestInit, retries = 3): Promise<Response> {
  try {
    return await fetch(url, options)
  } catch (err) {
    if (retries <= 1) throw err
    return await fetchWithRetry(url, options, retries - 1)
  }
}

export class HealthService {
  static async checkWebsiteHealth(url: string): Promise<HealthResult> {
    if (!url || typeof url !== 'string') {
      return {
        ok: false,
        status: 0,
        responseTime: 0,
        error: 'Invalid URL',
        lastChecked: new Date().toISOString()
      }
    }

    // Check cache
    const cached = cache.get(`health:${url}`)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.result
    }

    const httpsUrl = url.startsWith('http') ? url : `https://${url}`
    const startTime = performance.now()

    try {
      const response = await fetchWithRetry(httpsUrl, {
        method: 'HEAD',
        redirect: 'follow'
      })

      const responseTime = Math.round(performance.now() - startTime)
      const result: HealthResult = {
        ok: response.ok,
        status: response.status,
        responseTime,
        lastChecked: new Date().toISOString()
      }

      cache.set(`health:${url}`, { result, timestamp: Date.now() })
      return result
    } catch (err: any) {
      // Fallback with GET
      try {
        const fallbackResponse = await fetchWithRetry(httpsUrl, {
          method: 'GET',
          redirect: 'follow'
        })

        const responseTime = Math.round(performance.now() - startTime)
        const result: HealthResult = {
          ok: fallbackResponse.ok,
          status: fallbackResponse.status,
          responseTime,
          lastChecked: new Date().toISOString()
        }

        cache.set(`health:${url}`, { result, timestamp: Date.now() })
        return result
      } catch (fallbackErr: any) {
        const result: HealthResult = {
          ok: false,
          status: 0,
          responseTime: 0,
          error: fallbackErr.message || 'Network error',
          lastChecked: new Date().toISOString()
        }

        // Cache error for 5 mins
        cache.set(`health:${url}`, { result, timestamp: Date.now() - (CACHE_TTL - 300000) })
        return result
      }
    }
  }

  static async checkMultipleLeadsHealth(
    leads: Array<{ id: string; website: string | null }>
  ): Promise<Record<string, HealthResult>> {
    const results: Record<string, HealthResult> = {}
    for (const lead of leads) {
      if (lead.website) {
        results[lead.id] = await this.checkWebsiteHealth(lead.website)
      }
    }
    return results
  }
}
