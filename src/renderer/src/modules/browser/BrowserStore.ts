import { create } from 'zustand'
import { ipc } from '../../lib/ipc'

export interface Tab {
  id: string
  url: string
  title: string
}
export interface Bookmark {
  id: string
  url: string
  title: string
}
export interface HistoryEntry {
  id: string
  url: string
  title: string
  visitedAt: number
}

interface BrowserState {
  tabs: Tab[]
  bookmarks: Bookmark[]
  history: HistoryEntry[]
  activeTabId: string | null
  addTab: (url?: string) => Promise<void>
  setActiveTab: (id: string) => void
  removeTab: (id: string) => void
  navigateTab: (url: string) => void
  addBookmark: (url: string, title: string) => void
  removeBookmark: (id: string) => void
  addHistory: (url: string, title: string) => void
  clearHistory: () => void
  loadPersistentState: () => void
}

export const useBrowserStore = create<BrowserState>((set, get) => ({
  tabs: [],
  bookmarks: [],
  history: [],
  activeTabId: null,

  addTab: async (url = 'https://google.com') => {
    const id = await ipc.createTab(url)
    const newTab = { id, url, title: 'New Tab' }
    set((state) => {
      const nextTabs = [...state.tabs, newTab]
      localStorage.setItem('browser-tabs', JSON.stringify(nextTabs))
      return { tabs: nextTabs, activeTabId: id }
    })
    get().addHistory(url, 'New Tab')
  },

  setActiveTab: (id) => {
    ipc.activateTab(id)
    set({ activeTabId: id })
  },

  removeTab: (id) => {
    ipc.destroyTab(id)
    set((state) => {
      const remaining = state.tabs.filter((t) => t.id !== id)
      const nextActive = remaining.length ? remaining[remaining.length - 1].id : null
      if (nextActive) ipc.activateTab(nextActive)
      localStorage.setItem('browser-tabs', JSON.stringify(remaining))
      return { tabs: remaining, activeTabId: nextActive }
    })
  },

  navigateTab: (url) => {
    const { activeTabId } = get()
    if (activeTabId) {
      ipc.navigateTab(activeTabId, url)
      set((state) => {
        const nextTabs = state.tabs.map((t) => (t.id === activeTabId ? { ...t, url } : t))
        localStorage.setItem('browser-tabs', JSON.stringify(nextTabs))
        return { tabs: nextTabs }
      })
      get().addHistory(url, url)
    }
  },

  addBookmark: (url, title) => {
    set((state) => {
      const next = [...state.bookmarks, { id: `b-${Date.now()}`, url, title }]
      localStorage.setItem('browser-bookmarks', JSON.stringify(next))
      return { bookmarks: next }
    })
  },

  removeBookmark: (id) => {
    set((state) => {
      const next = state.bookmarks.filter((b) => b.id !== id)
      localStorage.setItem('browser-bookmarks', JSON.stringify(next))
      return { bookmarks: next }
    })
  },

  addHistory: (url, title) => {
    set((state) => {
      const next = [
        { id: `h-${Date.now()}`, url, title, visitedAt: Date.now() },
        ...state.history
      ].slice(0, 100)
      localStorage.setItem('browser-history', JSON.stringify(next))
      return { history: next }
    })
  },

  clearHistory: () => {
    set({ history: [] })
    localStorage.removeItem('browser-history')
  },

  loadPersistentState: () => {
    try {
      const savedBookmarks = localStorage.getItem('browser-bookmarks')
      if (savedBookmarks) set({ bookmarks: JSON.parse(savedBookmarks) })

      const savedHistory = localStorage.getItem('browser-history')
      if (savedHistory) set({ history: JSON.parse(savedHistory) })
    } catch (e) {
      console.error(e)
    }
  }
}))

// Listen to links intercepted by the main process and open them internally
if (typeof window !== 'undefined' && (window as any).arix?.onTabCreatedByMain) {
  ;(window as any).arix.onTabCreatedByMain((data: { id: string; url: string }) => {
    const newTab = { id: data.id, url: data.url, title: 'New Tab' }
    useBrowserStore.setState((state) => {
      if (state.tabs.some((t) => t.id === data.id)) return state
      const nextTabs = [...state.tabs, newTab]
      localStorage.setItem('browser-tabs', JSON.stringify(nextTabs))
      return {
        tabs: nextTabs,
        activeTabId: data.id
      }
    })
  })
}
