import { performance } from 'perf_hooks'
import { isUrlSafe } from '../security'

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
    if (!(await isUrlSafe(httpsUrl))) {
      return {
        ok: false,
        status: 0,
        responseTime: 0,
        error: 'URL blocked by security policy',
        lastChecked: new Date().toISOString()
      }
    }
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
    const batches: Array<Array<{ id: string; website: string | null }>> = []
    const BATCH_SIZE = 10

    for (let i = 0; i < leads.length; i += BATCH_SIZE) {
      batches.push(leads.slice(i, i + BATCH_SIZE))
    }

    for (const batch of batches) {
      const batchResults = await Promise.all(
        batch.map(async (lead) => {
          if (lead.website) {
            return { id: lead.id, result: await this.checkWebsiteHealth(lead.website) }
          }
          return { id: lead.id, result: null as any }
        })
      )
      for (const item of batchResults) {
        if (item.result) {
          results[item.id] = item.result
        }
      }
    }

    return results
  }
}
