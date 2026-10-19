import log from 'electron-log'

export interface MetricEntry {
  name: string
  value: number
  tags: Record<string, string>
  timestamp: number
}

class MetricsCollector {
  private metrics: MetricEntry[] = []
  private counters = new Map<string, number>()
  private histograms = new Map<string, number[]>()

  increment(name: string, tags: Record<string, string> = {}, value = 1) {
    const key = `${name}:${JSON.stringify(tags)}`
    this.counters.set(key, (this.counters.get(key) || 0) + value)
    this.record({ name, value: this.counters.get(key) || 0, tags, timestamp: Date.now() })
  }

  histogram(name: string, value: number, tags: Record<string, string> = {}) {
    const key = `${name}:${JSON.stringify(tags)}`
    const values = this.histograms.get(key) || []
    values.push(value)
    this.histograms.set(key, values)
    this.record({ name, value, tags, timestamp: Date.now() })
  }

  record(entry: MetricEntry) {
    this.metrics.push({ ...entry, timestamp: Date.now() })
    if (this.metrics.length > 10000) {
      this.metrics = this.metrics.slice(-5000)
    }
  }

  getMetrics(filters?: { name?: string; limit?: number }) {
    let result = this.metrics
    if (filters?.name) {
      result = result.filter((m) => m.name === filters.name)
    }
    return result.slice(-(filters?.limit || 100))
  }

  getCounterValues(): Map<string, number> {
    return new Map(this.counters)
  }

  getAllMetrics(): MetricEntry[] {
    return [...this.metrics]
  }

  getCounter(name: string, tags: Record<string, string> = {}): number {
    const key = `${name}:${JSON.stringify(tags)}`
    return this.counters.get(key) || 0
  }

  getHistogramStats(name: string, tags: Record<string, string> = {}) {
    const key = `${name}:${JSON.stringify(tags)}`
    const values = this.histograms.get(key) || []
    if (values.length === 0) return null
    const sorted = [...values].sort((a, b) => a - b)
    return {
      count: values.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)]
    }
  }

  reset() {
    this.metrics = []
    this.counters.clear()
    this.histograms.clear()
  }
}

export const metrics = new MetricsCollector()
