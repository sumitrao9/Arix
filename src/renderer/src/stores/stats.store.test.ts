import { describe, it, expect, beforeEach, vi } from 'vitest'

/**
 * The repo's vitest config runs in the node environment. The stats store only
 * touches `window` (the preload bridge), so we shim `globalThis.window` before
 * importing it — no jsdom dependency required.
 */

const bridge = {
  getSystemStats: vi.fn(),
  getStatsOverview: vi.fn(),
  eventOn: vi.fn(),
  onEmailNewMessages: vi.fn()
}

const systemStats = {
  totalMem: 16_000_000_000,
  freeMem: 8_000_000_000,
  cpus: [{ model: 'Test CPU' }],
  loadAvg: [0.5, 0.4, 0.3],
  uptime: 1234
}

const overview = {
  leads: { total: 10, qualified: 4, contacted: 6, replied: 2 },
  emailAccounts: 2,
  jobs: { total: 5, running: 1, queued: 2, failed: 0, recent: [] },
  sentToday: 3,
  threads: 7
}

;(globalThis as Record<string, unknown>).window = { arix: bridge }

const { useStatsStore } = await import('./stats.store')

beforeEach(() => {
  bridge.getSystemStats.mockReset().mockResolvedValue(systemStats)
  bridge.getStatsOverview.mockReset().mockResolvedValue(overview)
  useStatsStore.setState({
    systemStats: null,
    overview: null,
    lastUpdated: null,
    loading: false
  })
})

describe('stats store', () => {
  it('loads system stats and overview on refresh', async () => {
    await useStatsStore.getState().refresh()
    const s = useStatsStore.getState()
    expect(s.systemStats).toEqual(systemStats)
    expect(s.overview?.leads.total).toBe(10)
    expect(s.overview?.sentToday).toBe(3)
    expect(s.lastUpdated).toBeTypeOf('number')
    expect(s.loading).toBe(false)
  })

  it('coalesces concurrent refresh calls into a single IPC batch', async () => {
    const first = useStatsStore.getState().refresh()
    const second = useStatsStore.getState().refresh()
    await Promise.all([first, second])

    expect(bridge.getSystemStats).toHaveBeenCalledTimes(1)
    expect(bridge.getStatsOverview).toHaveBeenCalledTimes(1)
  })

  it('keeps last-known values when the overview fetch fails', async () => {
    // Seed known-good state first.
    await useStatsStore.getState().refresh()

    bridge.getStatsOverview.mockRejectedValueOnce(new Error('ipc unavailable'))

    await useStatsStore.getState().refresh()
    const s = useStatsStore.getState()
    // Values from the successful seed refresh are retained, not zeroed.
    expect(s.overview?.leads.total).toBe(10)
    expect(s.lastUpdated).toBeTypeOf('number')
  })

  it('invalidates by triggering a refresh', async () => {
    useStatsStore.getState().invalidate()
    await vi.waitFor(() => {
      expect(useStatsStore.getState().overview?.leads.total).toBe(10)
    })
  })
})
