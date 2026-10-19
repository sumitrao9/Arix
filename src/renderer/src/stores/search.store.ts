import { create } from 'zustand'

export type SearchableType =
  | 'leads'
  | 'emails'
  | 'templates'
  | 'files'
  | 'notes'
  | 'plugins'
  | 'commands'
  | 'sections'
  | 'folders'
  | 'workspaces'

export interface SearchResult {
  id: string
  type: SearchableType
  title: string
  subtitle?: string
  path?: string
  preview?: string
  score?: number
}

export interface RecentItem {
  id: string
  type: SearchableType
  title: string
  subtitle?: string
  path?: string
  timestamp: number
}

export interface SavedSearch {
  id: string
  name: string
  query: string
  typeFilters: SearchableType[]
  createdAt: number
}

export interface SearchHistoryEntry {
  id: string
  query: string
  timestamp: number
  resultCount: number
}

export interface SearchPreview {
  id: string
  resultId: string
  title: string
  content: string
  type: SearchableType
}

export interface FavoriteFolder {
  id: string
  name: string
  path: string
  icon?: string
  createdAt: number
}

export interface NavigationEntry {
  id: string
  module: string
  label: string
  path?: string
  timestamp: number
  metadata?: Record<string, any>
}

export interface RecentCommand {
  id: string
  label: string
  category: string
  action: string
  timestamp: number
  usageCount: number
}

export interface SearchFilter {
  id: string
  field: string
  operator:
    | 'equals'
    | 'contains'
    | 'starts_with'
    | 'gt'
    | 'lt'
    | 'gte'
    | 'lte'
    | 'in'
    | 'not_in'
    | 'between'
  value: string | number | string[]
  type: SearchableType
}

export interface NLQueryIntent {
  type: 'search' | 'filter' | 'navigate' | 'command'
  query: string
  filters: SearchFilter[]
  targetModule?: string
  targetSection?: string
}

interface SearchState {
  query: string
  results: SearchResult[]
  isLoading: boolean
  selectedIndex: number
  showResults: boolean
  savedSearches: SavedSearch[]
  recentItems: RecentItem[]
  typeFilters: SearchableType[]
  searchHistory: SearchHistoryEntry[]
  searchPreviews: SearchPreview[]
  favoriteFolders: FavoriteFolder[]
  navigationHistory: NavigationEntry[]
  recentCommands: RecentCommand[]
  searchFilters: SearchFilter[]
  nlQueryIntent: NLQueryIntent | null
  liveIndexing: boolean
  indexProgress: number
  omniboxOpen: boolean
  quickOpenOpen: boolean
  setQuery: (q: string) => void
  search: () => Promise<void>
  setSelectedIndex: (i: number) => void
  setShowResults: (b: boolean) => void
  toggleTypeFilter: (t: SearchableType) => void
  loadSavedSearches: () => void
  loadRecentItems: () => void
  clearRecent: () => void
  deleteSavedSearch: (id: string) => void
  saveSearch: (query: string, name: string, typeFilters: SearchableType[]) => void
  addSearchHistory: (query: string, resultCount: number) => void
  clearSearchHistory: () => void
  addSearchPreview: (preview: SearchPreview) => void
  clearSearchPreviews: () => void
  addFavoriteFolder: (folder: FavoriteFolder) => void
  removeFavoriteFolder: (id: string) => void
  loadFavoriteFolders: () => void
  addNavigationEntry: (entry: NavigationEntry) => void
  clearNavigationHistory: () => void
  loadNavigationHistory: () => void
  addRecentCommand: (command: RecentCommand) => void
  loadRecentCommands: () => void
  setSearchFilters: (filters: SearchFilter[]) => void
  setNLQueryIntent: (intent: NLQueryIntent | null) => void
  setLiveIndexing: (enabled: boolean) => void
  setIndexProgress: (progress: number) => void
  setOmniboxOpen: (open: boolean) => void
  setQuickOpenOpen: (open: boolean) => void
}

const STORAGE_KEYS = {
  savedSearches: 'arix-saved-searches',
  recentItems: 'arix-recent-items',
  searchHistory: 'arix-search-history',
  favoriteFolders: 'arix-favorite-folders',
  navigationHistory: 'arix-navigation-history',
  recentCommands: 'arix-recent-commands',
  searchFilters: 'arix-search-filters'
}

export const useGlobalSearchStore = create<SearchState>((set, get) => ({
  query: '',
  results: [],
  isLoading: false,
  selectedIndex: 0,
  showResults: false,
  savedSearches: [],
  recentItems: [],
  typeFilters: ['leads', 'emails', 'templates', 'files', 'notes', 'plugins'],
  searchHistory: [],
  searchPreviews: [],
  favoriteFolders: [],
  navigationHistory: [],
  recentCommands: [],
  searchFilters: [],
  nlQueryIntent: null,
  liveIndexing: false,
  indexProgress: 0,
  omniboxOpen: false,
  quickOpenOpen: false,

  setQuery: (q) => set({ query: q, selectedIndex: 0 }),
  setShowResults: (b) => set({ showResults: b }),
  setSelectedIndex: (i) => set({ selectedIndex: i }),
  toggleTypeFilter: (t) =>
    set((state) => ({
      typeFilters: state.typeFilters.includes(t)
        ? state.typeFilters.filter((f) => f !== t)
        : [...state.typeFilters, t]
    })),

  search: async () => {
    const { query, typeFilters } = get()
    if (!query.trim()) {
      set({ isLoading: false, results: [] })
      return
    }
    set({ isLoading: true, results: [] })
    try {
      // Map frontend SearchableType to backend entity type
      const typeMap: Record<string, string> = {
        leads: 'lead',
        emails: 'message',
        templates: 'note',
        files: 'note',
        notes: 'note'
      }
      const entityTypes = typeFilters.map((t) => typeMap[t] || t).filter(Boolean)

      // @ts-ignore
      const response = await window.electron?.ipcRenderer.invoke('search:fullText', {
        query,
        options: { entityTypes, limit: 50 }
      })

      if (response?.success) {
        const results: SearchResult[] = response.results.map((r: any) => ({
          id: r.id,
          type: (r.type === 'lead'
            ? 'leads'
            : r.type === 'message'
              ? 'emails'
              : 'notes') as SearchableType,
          title: r.title,
          subtitle: r.subtitle,
          path: r.data?.path || r.data?.website || '',
          preview: r.matchHighlights?.[0] || r.data?.preview || r.subtitle || '',
          score: r.score
        }))
        set({ isLoading: false, results })
        get().addSearchHistory(query, results.length)
      } else {
        set({ isLoading: false, results: [] })
      }
    } catch (e) {
      console.error('Search failed:', e)
      set({ isLoading: false, results: [] })
    }
  },

  loadSavedSearches: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.savedSearches)
      if (stored) set({ savedSearches: JSON.parse(stored) })
    } catch {}
  },

  loadRecentItems: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.recentItems)
      if (stored) set({ recentItems: JSON.parse(stored) })
    } catch {}
  },

  clearRecent: () => {
    localStorage.removeItem(STORAGE_KEYS.recentItems)
    set({ recentItems: [] })
  },

  deleteSavedSearch: (id) => {
    set((state) => {
      const savedSearches = state.savedSearches.filter((s) => s.id !== id)
      localStorage.setItem(STORAGE_KEYS.savedSearches, JSON.stringify(savedSearches))
      return { savedSearches }
    })
  },

  saveSearch: (query, name, typeFilters) => {
    set((state) => {
      const savedSearch: SavedSearch = {
        id: `ss-${Date.now()}`,
        name,
        query,
        typeFilters,
        createdAt: Date.now()
      }
      const savedSearches = [...state.savedSearches, savedSearch]
      localStorage.setItem(STORAGE_KEYS.savedSearches, JSON.stringify(savedSearches))
      return { savedSearches, query: '' }
    })
  },

  addSearchHistory: (query, resultCount) => {
    if (!query.trim()) return
    set((state) => {
      const entry: SearchHistoryEntry = {
        id: `sh-${Date.now()}`,
        query,
        timestamp: Date.now(),
        resultCount
      }
      const history = [entry, ...state.searchHistory].slice(0, 50)
      localStorage.setItem(STORAGE_KEYS.searchHistory, JSON.stringify(history))
      return { searchHistory: history }
    })
  },

  clearSearchHistory: () => {
    localStorage.removeItem(STORAGE_KEYS.searchHistory)
    set({ searchHistory: [] })
  },

  addSearchPreview: (preview) => {
    set((state) => {
      const previews = [preview, ...state.searchPreviews].slice(0, 20)
      return { searchPreviews: previews }
    })
  },

  clearSearchPreviews: () => {
    set({ searchPreviews: [] })
  },

  addFavoriteFolder: (folder) => {
    set((state) => {
      const folders = [...state.favoriteFolders, folder]
      localStorage.setItem(STORAGE_KEYS.favoriteFolders, JSON.stringify(folders))
      return { favoriteFolders: folders }
    })
  },

  removeFavoriteFolder: (id) => {
    set((state) => {
      const folders = state.favoriteFolders.filter((f) => f.id !== id)
      localStorage.setItem(STORAGE_KEYS.favoriteFolders, JSON.stringify(folders))
      return { favoriteFolders: folders }
    })
  },

  loadFavoriteFolders: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.favoriteFolders)
      if (stored) set({ favoriteFolders: JSON.parse(stored) })
    } catch {}
  },

  addNavigationEntry: (entry) => {
    set((state) => {
      const history = [entry, ...state.navigationHistory].slice(0, 100)
      localStorage.setItem(STORAGE_KEYS.navigationHistory, JSON.stringify(history))
      return { navigationHistory: history }
    })
  },

  clearNavigationHistory: () => {
    localStorage.removeItem(STORAGE_KEYS.navigationHistory)
    set({ navigationHistory: [] })
  },

  loadNavigationHistory: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.navigationHistory)
      if (stored) set({ navigationHistory: JSON.parse(stored) })
    } catch {}
  },

  addRecentCommand: (command) => {
    set((state) => {
      const existing = state.recentCommands.find((c) => c.action === command.action)
      let commands: RecentCommand[]
      if (existing) {
        commands = state.recentCommands.map((c) =>
          c.action === command.action
            ? { ...c, usageCount: c.usageCount + 1, timestamp: Date.now() }
            : c
        )
      } else {
        commands = [command, ...state.recentCommands].slice(0, 50)
      }
      localStorage.setItem(STORAGE_KEYS.recentCommands, JSON.stringify(commands))
      return { recentCommands: commands }
    })
  },

  loadRecentCommands: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.recentCommands)
      if (stored) set({ recentCommands: JSON.parse(stored) })
    } catch {}
  },

  setSearchFilters: (filters) => {
    localStorage.setItem(STORAGE_KEYS.searchFilters, JSON.stringify(filters))
    set({ searchFilters: filters })
  },

  setNLQueryIntent: (intent) => set({ nlQueryIntent: intent }),
  setLiveIndexing: (enabled) => set({ liveIndexing: enabled }),
  setIndexProgress: (progress) => set({ indexProgress: progress }),
  setOmniboxOpen: (open) => set({ omniboxOpen: open }),
  setQuickOpenOpen: (open) => set({ quickOpenOpen: open })
}))
