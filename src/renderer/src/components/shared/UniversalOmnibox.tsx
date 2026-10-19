import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Search,
  ArrowRight,
  Clock,
  FileText,
  Folder,
  Command,
  X,
  Filter,
  Zap,
  History,
  Bookmark,
  FolderOpen,
  Settings,
  Users,
  Mail,
  Tag,
  Terminal,
  Code,
  Home,
  Compass,
  Sparkles,
  Loader
} from 'lucide-react'
import { useGlobalSearchStore, SearchableType, SearchResult } from '../../stores/search.store'
import { useUIStore } from '../../stores/ui.store'

interface OmniboxResult {
  id: string
  type: 'nav' | 'search' | 'command' | 'file' | 'folder' | 'setting'
  title: string
  subtitle?: string
  icon: React.ReactNode
  action: () => void
  score?: number
}

interface UniversalOmniboxProps {
  onNavigate?: (result: SearchResult) => void
}

const MODULE_ICONS: Record<string, React.ReactNode> = {
  home: <Home size={12} />,
  browser: <Compass size={12} />,
  leads: <Users size={12} />,
  discovery: <Search size={12} />,
  enrichment: <Sparkles size={12} />,
  campaigns: <Mail size={12} />,
  dedupe: <Filter size={12} />,
  automations: <Settings size={12} />,
  jobs: <Terminal size={12} />,
  reports: <FileText size={12} />,
  'email-accounts': <Mail size={12} />,
  settings: <Settings size={12} />,
  files: <FolderOpen size={12} />,
  notes: <FileText size={12} />,
  terminal: <Terminal size={12} />,
  editor: <Code size={12} />,
  whiteboard: <Compass size={12} />,
  assets: <Folder size={12} />,
  plugins: <Settings size={12} />,
  git: <Code size={12} />,
  'ab-campaigns': <Mail size={12} />,
  'retry-policies': <Settings size={12} />,
  'lead-routing': <Users size={12} />,
  'sla-timers': <Clock size={12} />,
  'crm-sync': <Settings size={12} />,
  'slack-notifications': <Settings size={12} />,
  'external-webhooks': <Settings size={12} />,
  'email-tracking': <Mail size={12} />,
  widgets: <Settings size={12} />,
  clipboard: <Settings size={12} />,
  snippets: <Settings size={12} />,
  favorites: <Bookmark size={12} />,
  projects: <Folder size={12} />,
  explorer: <FolderOpen size={12} />,
  activity: <History size={12} />
}

export const UniversalOmnibox: React.FC<UniversalOmniboxProps> = ({ onNavigate }) => {
  const store = useGlobalSearchStore()
  const uiStore = useUIStore()
  const {
    query,
    results,
    isLoading,
    selectedIndex,
    showResults,
    savedSearches,
    recentItems,
    searchHistory,
    searchPreviews,
    typeFilters,
    setQuery,
    search,
    setSelectedIndex,
    setShowResults,
    toggleTypeFilter,
    loadSavedSearches,
    loadRecentItems,
    addSearchHistory
  } = store

  const inputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [activeTab, setActiveTab] = useState<'search' | 'history' | 'commands' | 'files'>('search')

  useEffect(() => {
    const handler = setTimeout(() => {
      if (query.trim().length > 0) {
        search()
      }
    }, 80)
    return () => clearTimeout(handler)
  }, [query, typeFilters])

  useEffect(() => {
    if (showResults && inputRef.current) {
      inputRef.current.focus()
    }
  }, [showResults])

  useEffect(() => {
    if (showResults && resultsRef.current && selectedIndex < results.length) {
      const items = resultsRef.current.querySelectorAll('[data-result-item]')
      if (items[selectedIndex]) {
        items[selectedIndex].scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
  }, [selectedIndex, results, showResults])

  const handleSaveSearch = async () => {
    if (!saveName || !query.trim()) return
    await store.saveSearch(query, saveName, typeFilters)
    setShowSaveDialog(false)
    setSaveName('')
  }

  const handleKeyDownSave = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSaveSearch()
    if (e.key === 'Escape') setShowSaveDialog(false)
  }

  const handleNavigate = useCallback(
    (result: SearchResult) => {
      addSearchHistory(query, results.length)
      onNavigate?.(result)
      setShowResults(false)
      setQuery('')
    },
    [addSearchHistory, onNavigate, query, results, setShowResults, setQuery]
  )

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!showResults) return
      if (e.key === 'Escape') {
        setShowResults(false)
        setQuery('')
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(
          Math.min(
            selectedIndex + 1,
            results.length - 1 + (query.trim() === '' ? recentItems.length : 0)
          )
        )
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(Math.max(selectedIndex - 1, 0))
      }
      if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault()
        handleNavigate(results[selectedIndex])
      }
    },
    [
      showResults,
      selectedIndex,
      results,
      query,
      recentItems,
      setSelectedIndex,
      setQuery,
      handleNavigate
    ]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const handleFocus = () => {
    setShowResults(true)
    loadSavedSearches()
    loadRecentItems()
  }

  const buildOmniboxResults = (): OmniboxResult[] => {
    const results: OmniboxResult[] = []

    if (query.trim() === '') {
      savedSearches.slice(0, 5).forEach((s) => {
        results.push({
          id: `saved-${s.id}`,
          type: 'search',
          title: s.name,
          subtitle: s.query,
          icon: <Bookmark size={12} color="var(--arix-warning)" />,
          action: () => {
            setQuery(s.query)
            setShowSaveDialog(false)
          }
        })
      })

      recentItems.slice(0, 5).forEach((item) => {
        results.push({
          id: `recent-${item.id}`,
          type: 'file',
          title: item.title,
          subtitle: item.subtitle,
          icon: <FileText size={12} color="var(--arix-accent-2)" />,
          action: () =>
            handleNavigate({
              id: item.id,
              type: item.type,
              title: item.title,
              subtitle: item.subtitle,
              path: item.path
            })
        })
      })

      searchHistory.slice(0, 5).forEach((h) => {
        results.push({
          id: `history-${h.id}`,
          type: 'search',
          title: h.query,
          subtitle: `${h.resultCount} results`,
          icon: <History size={12} color="var(--arix-text-secondary)" />,
          action: () => {
            setQuery(h.query)
            search()
          }
        })
      })

      return results
    }

    results.push(
      ...results.map((r, idx) => ({
        id: `result-${r.type}-${r.id}`,
        type: 'search' as const,
        title: r.title,
        subtitle: r.subtitle,
        icon: <Search size={12} color="var(--arix-info)" />,
        action: () =>
          handleNavigate({
            id: r.id,
            type: 'leads',
            title: r.title,
            subtitle: r.subtitle,
            path: r.id
          }),
        score: r.score
      }))
    )

    return results
  }

  const omniboxResults = buildOmniboxResults()

  if (!showResults) {
    return (
      <div style={{ position: 'relative' }}>
        <Search
          size={12}
          style={{
            position: 'absolute',
            left: 6,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--arix-text-secondary)'
          }}
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={handleFocus}
          placeholder="Search Arix or type a command... (Ctrl+K)"
          style={{
            width: 100,
            minWidth: '200px',
            padding: '6px 8px 6px 26px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            fontSize: 11,
            outline: 'none'
          }}
        />
        {query.trim() && (
          <button
            onClick={() => {
              setQuery('')
              setShowResults(false)
            }}
            style={{
              position: 'absolute',
              right: 4,
              top: '50%',
              transform: 'translateY(-50%)',
              padding: 2,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer'
            }}
          >
            <X size={10} />
          </button>
        )}
      </div>
    )
  }

  return (
    <div
      ref={resultsRef}
      style={{
        position: 'fixed',
        top: 48,
        left: 200,
        right: 200,
        background: 'var(--arix-bg-surface)',
        border: '1px solid var(--arix-border)',
        borderRadius: 8,
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'calc(100vh - 80px)'
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div
        style={{
          padding: '8px 12px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexShrink: 0
        }}
      >
        <Zap size={12} color="var(--arix-accent)" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search anywhere or type a command..."
          style={{
            flex: 1,
            padding: '6px 8px',
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-primary)',
            fontSize: 12,
            outline: 'none'
          }}
          autoFocus
        />
        <button
          onClick={() => setShowFilters(!showFilters)}
          style={{
            padding: 3,
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 9
          }}
        >
          <Filter size={10} />
        </button>
        {showFilters && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              background: 'var(--arix-bg-surface)',
              borderBottom: '1px solid var(--arix-border)',
              padding: '6px 12px',
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              zIndex: 10
            }}
          >
            {/* eslint-disable no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per filter type */}
            {Object.entries({
              leads: { icon: <Users size={10} />, label: 'Leads', color: '#3b82f6' },
              emails: { icon: <Mail size={10} />, label: 'Emails', color: '#22c55e' },
              templates: { icon: <FileText size={10} />, label: 'Templates', color: '#fbbf24' },
              files: { icon: <FileText size={10} />, label: 'Files', color: '#8b5cf6' },
              notes: { icon: <Tag size={10} />, label: 'Notes', color: '#ec4899' },
              plugins: { icon: <Settings size={10} />, label: 'Plugins', color: '#f59e0b' }
            }) /* eslint-enable no-restricted-syntax */
              .map(([type, cfg]) => {
                const active = typeFilters.includes(type as SearchableType)
                return (
                  <button
                    key={type}
                    onClick={() => toggleTypeFilter(type as SearchableType)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 4,
                      fontSize: 9,
                      cursor: 'pointer',
                      background: active ? `${cfg.color}20` : 'transparent',
                      color: active ? cfg.color : 'var(--arix-text-secondary)',
                      border: `1px solid ${active ? cfg.color : 'var(--arix-border)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    {cfg.icon} {cfg.label}
                  </button>
                )
              })}
          </div>
        )}
      </div>

      {isLoading && (
        <div
          style={{
            padding: 12,
            fontSize: 10,
            color: 'var(--arix-text-secondary)',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Loader size={10} className="arix-spin" /> Searching...
        </div>
      )}

      {query.trim() === '' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
          {omniboxResults.length === 0 && (
            <div
              style={{
                padding: 12,
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                textAlign: 'center'
              }}
            >
              Start typing to search across all modules
            </div>
          )}
          {omniboxResults.map((result, idx) => (
            <div
              key={result.id}
              data-result-item
              onClick={() => result.action()}
              onMouseEnter={() => setSelectedIndex(idx)}
              style={{
                padding: '6px 12px',
                cursor: 'pointer',
                background: idx === selectedIndex ? 'rgba(59,130,238,0.15)' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <div
                style={{
                  color: 'var(--arix-text-secondary)',
                  minWidth: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {result.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--arix-text-primary)',
                    fontWeight: idx === selectedIndex ? 600 : 400,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {result.title}
                </div>
                {result.subtitle && (
                  <div
                    style={{
                      fontSize: 9,
                      color: 'var(--arix-text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {result.subtitle}
                  </div>
                )}
              </div>
              <span
                style={{
                  fontSize: 9,
                  color: 'var(--arix-text-secondary)',
                  background: 'rgba(255,255,255,0.04)',
                  padding: '1px 4px',
                  borderRadius: 3
                }}
              >
                {result.type}
              </span>
            </div>
          ))}
        </div>
      )}

      {query.trim() !== '' && omniboxResults.length === 0 && !isLoading && (
        <div
          style={{ padding: 12, fontSize: 10, color: 'var(--arix-text-secondary)', flexShrink: 0 }}
        >
          No results for "{query}"
        </div>
      )}

      {savedSearches.length > 0 && query.trim() === '' && (
        <div
          style={{ padding: '8px 12px', borderTop: '1px solid var(--arix-border)', flexShrink: 0 }}
        >
          <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginBottom: 4 }}>
            Saved Searches
          </div>
          {savedSearches.slice(0, 3).map((s) => (
            <div
              key={s.id}
              onClick={() => {
                setQuery(s.query)
                setSelectedIndex(0)
              }}
              style={{
                padding: '4px 6px',
                borderRadius: 4,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 10
              }}
            >
              <Bookmark size={9} color="var(--arix-text-secondary)" />
              <span
                style={{
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {s.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {query.trim() && (
        <div
          style={{
            padding: '6px 12px',
            borderTop: '1px solid var(--arix-border)',
            flexShrink: 0,
            display: 'flex',
            gap: 8,
            alignItems: 'center'
          }}
        >
          <button
            onClick={() => setShowSaveDialog(true)}
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              fontSize: 9,
              cursor: 'pointer',
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              color: 'var(--arix-text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Bookmark size={9} /> Save search
          </button>
          {showSaveDialog && (
            <input
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={handleKeyDownSave}
              placeholder="Name this search..."
              autoFocus
              style={{
                flex: 1,
                padding: '3px 6px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-primary)',
                fontSize: 10,
                outline: 'none'
              }}
            />
          )}
        </div>
      )}
    </div>
  )
}
