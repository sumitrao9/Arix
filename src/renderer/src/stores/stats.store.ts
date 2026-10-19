import { create } from 'zustand'

/**
 * Central system/CRM stats store.
 *
 * Before this store existed, StatusBar (60s), DashboardPanel (two 10s
 * intervals) and other panels each polled the same IPC channels
 * independently, shipping full tables over IPC just to render a number.
 * This store is the single poller: components subscribe to slices, and data
 * refreshes happen
 *  1. on mount / explicit invalidate(),
 *  2. on a single 30s safety-net interval, and
 *  3. on push events from main (job:enqueued / job:completed / job:failed
 *     on the event bus, email:new-messages from the IMAP daemon).
 * Counts come from the cheap SQL `stats:overview` endpoint, not full-table
 * fetches.
 */

export interface SystemStats {
  totalMem: number
  freeMem: number
  cpus: Array<{ model: string }>
  loadAvg: number[]
  uptime: number
}

export interface JobRow {
  id: string
  type: string
  status: string
  runAt?: number | null
  updatedAt?: number | null
}

export interface StatsOverview {
  leads: {
    total: number
    qualified: number
    contacted: number
    replied: number
  }
  emailAccounts: number
  jobs: {
    total: number
    running: number
    queued: number
    failed: number
    recent: JobRow[]
  }
  sentToday: number
  threads: number
}

interface StatsState {
  systemStats: SystemStats | null
  overview: StatsOverview | null
  lastUpdated: number | null
  loading: boolean
  /** Fetch every slice once; concurrent calls coalesce into a single IPC batch. */
  refresh: () => Promise<void>
  /** Request an immediate refresh (call after local mutations). */
  invalidate: () => void
}

const REFRESH_INTERVAL_MS = 30_000

let inflight: Promise<void> | null = null
let pollTimer: ReturnType<typeof setInterval> | null = null

const EMPTY_OVERVIEW: StatsOverview = {
  leads: { total: 0, qualified: 0, contacted: 0, replied: 0 },
  emailAccounts: 0,
  jobs: { total: 0, running: 0, queued: 0, failed: 0, recent: [] },
  sentToday: 0,
  threads: 0
}

export const useStatsStore = create<StatsState>((set, get) => ({
  systemStats: null,
  overview: null,
  lastUpdated: null,
  loading: false,

  refresh: async () => {
    if (inflight) return inflight
    inflight = (async () => {
      set({ loading: true })
      try {
        const [systemStats, overview] = await Promise.all([
          window.arix?.getSystemStats() ?? null,
          window.arix?.getStatsOverview() ?? null
        ])
        set({
          systemStats: (systemStats as SystemStats) ?? null,
          overview: (overview as StatsOverview) ?? EMPTY_OVERVIEW,
          lastUpdated: Date.now()
        })
      } catch {
        // Keep last-known values on transient IPC failures; the poller retries.
      } finally {
        set({ loading: false })
        inflight = null
      }
    })()
    return inflight
  },

  invalidate: () => {
    void get().refresh()
  }
}))

function ensurePolling(): void {
  if (pollTimer) return
  pollTimer = setInterval(() => {
    void useStatsStore.getState().refresh()
  }, REFRESH_INTERVAL_MS)
}

// Wire push-based refresh in the browser context only (not SSR/tests).
if (typeof window !== 'undefined') {
  ensurePolling()

  // Job queue transitions (published by main's JobQueue on the event bus).
  ;['job:enqueued', 'job:completed', 'job:failed'].forEach((topic) => {
    window.arix?.eventOn(topic, () => void useStatsStore.getState().refresh())
  })

  // New inbound messages from the IMAP daemon.
  window.arix?.onEmailNewMessages(() => void useStatsStore.getState().refresh())
}
