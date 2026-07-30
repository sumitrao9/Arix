import { create } from 'zustand'

interface DashboardState {
  recentItems: string[]
  addRecentItem: (item: string) => void
}

export const useDashboardStore = create<DashboardState>((set) => ({
  recentItems: [],
  addRecentItem: (item) =>
    set((state) => ({ recentItems: [item, ...state.recentItems].slice(0, 10) }))
}))
