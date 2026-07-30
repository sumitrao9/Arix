import { create } from 'zustand'

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error'

interface SyncState {
  status: SyncStatus
  lastSyncAt: number | null
  pendingChanges: number
  isOnline: boolean
  setSyncStatus: (status: SyncStatus) => void
  addPendingChange: () => void
  clearPendingChanges: () => void
  setOnline: (online: boolean) => void
  triggerSync: () => Promise<void>
}

export const useSyncStore = create<SyncState>((set, get) => ({
  status: 'synced',
  lastSyncAt: Date.now(),
  pendingChanges: 0,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,

  setSyncStatus: (status) => set({ status }),
  addPendingChange: () =>
    set((s) => ({ pendingChanges: s.pendingChanges + 1, status: 'syncing' })),
  clearPendingChanges: () =>
    set({ pendingChanges: 0, status: 'synced', lastSyncAt: Date.now() }),
  setOnline: (isOnline) => {
    set({ isOnline, status: isOnline ? 'synced' : 'offline' })
    if (isOnline && get().pendingChanges > 0) {
      get().triggerSync()
    }
  },

  triggerSync: async () => {
    const { isOnline, pendingChanges } = get()
    if (!isOnline || pendingChanges === 0) return
    set({ status: 'syncing' })
    try {
      // Simulate background sync to remote (real impl would call IPC)
      await new Promise((r) => setTimeout(r, 900))
      set({ status: 'synced', pendingChanges: 0, lastSyncAt: Date.now() })
    } catch {
      set({ status: 'error' })
    }
  }
}))

// Listen for online/offline events
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => useSyncStore.getState().setOnline(true))
  window.addEventListener('offline', () => useSyncStore.getState().setOnline(false))
}
