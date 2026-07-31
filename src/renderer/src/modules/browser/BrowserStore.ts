import { create } from 'zustand'
import { ipc } from '../../lib/ipc'

export interface Tab {
  id: string
  url: string
  title: string
  loading?: boolean
  error?: string | null
  profileId?: string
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

export interface TabGroup {
  name: string
  tabs: Tab[]
}

interface BrowserState {
  tabs: Tab[]
  bookmarks: Bookmark[]
  history: HistoryEntry[]
  tabGroups: TabGroup[]
  activeTabId: string | null
  addTab: (url?: string, profileId?: string) => Promise<void>
  setActiveTab: (id: string) => void
  removeTab: (id: string) => void
  navigateTab: (url: string) => void
  addBookmark: (url: string, title: string) => void
  removeBookmark: (id: string) => void
  addHistory: (url: string, title: string) => void
  clearHistory: () => void
  saveTabGroup: (name: string) => void
  restoreTabGroup: (name: string) => Promise<void>
  loadPersistentState: () => void
}

export const useBrowserStore = create<BrowserState>((set, get) => ({
  tabs: [],
  bookmarks: [],
  history: [],
  tabGroups: [],
  activeTabId: null,

  addTab: async (url = 'https://google.com', profileId = 'default') => {
    const isIncognito = profileId === 'incognito'
    const actualProfile = isIncognito ? `incognito-${Date.now()}` : profileId
    const id = await ipc.createTab(url, actualProfile, isIncognito)
    const newTab = {
      id,
      url,
      title: isIncognito ? 'Incognito Tab' : 'New Tab',
      profileId: actualProfile
    }
    set((state) => {
      const nextTabs = [...state.tabs, newTab]
      localStorage.setItem('browser-tabs', JSON.stringify(nextTabs))
      return { tabs: nextTabs, activeTabId: id }
    })
    if (!isIncognito) get().addHistory(url, 'New Tab')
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

  addHistory: async (url, title) => {
    // @ts-ignore
    await window.electron?.ipcRenderer.invoke('history:add', { url, title })
    // Reload history list from DB
    // @ts-ignore
    const items = await window.electron?.ipcRenderer.invoke('history:list')
    set({ history: items || [] })
  },

  clearHistory: async () => {
    // @ts-ignore
    await window.electron?.ipcRenderer.invoke('history:clear')
    set({ history: [] })
  },

  saveTabGroup: (name) => {
    const currentTabs = get().tabs
    set((state) => {
      const next = [...state.tabGroups.filter((g) => g.name !== name), { name, tabs: currentTabs }]
      localStorage.setItem('browser-tab-groups', JSON.stringify(next))
      return { tabGroups: next }
    })
  },

  restoreTabGroup: async (name) => {
    const group = get().tabGroups.find((g) => g.name === name)
    if (!group) return

    // Close existing tabs
    get().tabs.forEach((t) => get().removeTab(t.id))

    // Open new ones
    for (const t of group.tabs) {
      await get().addTab(t.url, t.profileId)
    }
  },

  loadPersistentState: async () => {
    try {
      const savedBookmarks = localStorage.getItem('browser-bookmarks')
      if (savedBookmarks) set({ bookmarks: JSON.parse(savedBookmarks) })

      const savedGroups = localStorage.getItem('browser-tab-groups')
      if (savedGroups) set({ tabGroups: JSON.parse(savedGroups) })

      // @ts-ignore
      const items = await window.electron?.ipcRenderer.invoke('history:list')
      set({ history: items || [] })
    } catch (e) {
      console.error(e)
    }
  }
}))

// Listen to links intercepted by the main process and open them internally
if (typeof window !== 'undefined') {
  // @ts-ignore
  window.electron?.ipcRenderer.on('tab:created-by-main', (_, data: { id: string; url: string }) => {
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

  // @ts-ignore
  window.electron?.ipcRenderer.on('tab:titleUpdated', (_, data: { id: string; title: string }) => {
    useBrowserStore.setState((state) => {
      const nextTabs = state.tabs.map((t) => (t.id === data.id ? { ...t, title: data.title } : t))
      localStorage.setItem('browser-tabs', JSON.stringify(nextTabs))
      return { tabs: nextTabs }
    })
  })

  // @ts-ignore
  window.electron?.ipcRenderer.on('tab:urlUpdated', (_, data: { id: string; url: string }) => {
    useBrowserStore.setState((state) => {
      const nextTabs = state.tabs.map((t) => (t.id === data.id ? { ...t, url: data.url } : t))
      localStorage.setItem('browser-tabs', JSON.stringify(nextTabs))
      return { tabs: nextTabs }
    })
  })

  // @ts-ignore
  window.electron?.ipcRenderer.on(
    'tab:loadingUpdated',
    (_, data: { id: string; loading: boolean }) => {
      useBrowserStore.setState((state) => {
        const nextTabs = state.tabs.map((t) =>
          t.id === data.id ? { ...t, loading: data.loading } : t
        )
        return { tabs: nextTabs }
      })
    }
  )

  // @ts-ignore
  window.electron?.ipcRenderer.on(
    'tab:loadFailed',
    (_, data: { id: string; error: string | null }) => {
      useBrowserStore.setState((state) => {
        const nextTabs = state.tabs.map((t) => (t.id === data.id ? { ...t, error: data.error } : t))
        return { tabs: nextTabs }
      })
    }
  )
}
