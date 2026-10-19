import React, { useState, useEffect, useRef } from 'react'
import {
  Search,
  Filter,
  Clock,
  Bookmark,
  X,
  ArrowRight,
  Mail,
  Users,
  FileText,
  Tag,
  History,
  Zap,
  Star,
  Folder,
  Settings,
  Command,
  ChevronRight,
  Sparkles,
  Loader
} from 'lucide-react'
import { useGlobalSearchStore, SearchableType, SearchResult } from '../../stores/search.store'
import { useUIStore } from '../../stores/ui.store'
import { SearchShortcuts } from '../../components/shared/SearchShortcuts'

interface GlobalSearchProps {
  onNavigate: (result: SearchResult) => void
}

/* eslint-disable no-restricted-syntax -- fixed multi-hue palette distinguishing 10 result types, more hues than semantic tokens provide */
const TYPE_CONFIG: Record<SearchableType, { icon: React.ReactNode; label: string; color: string }> =
  {
    leads: { icon: <Users size={12} />, label: 'Leads', color: 'var(--arix-info)' },
    emails: { icon: <Mail size={12} />, label: 'Emails', color: 'var(--arix-success)' },
    templates: { icon: <Bookmark size={12} />, label: 'Templates', color: '#fbbf24' },
    files: { icon: <FileText size={12} />, label: 'Files', color: '#8b5cf6' },
    notes: { icon: <Tag size={12} />, label: 'Notes', color: '#ec4899' },
    plugins: { icon: <Tag size={12} />, label: 'Plugins', color: 'var(--arix-warning)' },
    commands: { icon: <Command size={12} />, label: 'Commands', color: '#06b6d4' },
    sections: { icon: <ChevronRight size={12} />, label: 'Sections', color: '#a855f7' },
    folders: { icon: <Folder size={12} />, label: 'Folders', color: '#6b7280' },
    workspaces: { icon: <Settings size={12} />, label: 'Workspaces', color: 'var(--arix-success)' }
  }
/* eslint-enable no-restricted-syntax */

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ onNavigate }) => {
  const store = useGlobalSearchStore()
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
    addSearchHistory,
    addSearchPreview,
    clearSearchPreviews,
    omniboxOpen,
    setOmniboxOpen,
    quickOpenOpen,
    setQuickOpenOpen
  } = store

  const inputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)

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

  const displayResults = query.trim() === '' ? [] : results

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!showResults) return
      if (e.key === 'Escape') {
        setShowResults(false)
        setQuery('')
        clearSearchPreviews()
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
        addSearchHistory(query, results.length)
        onNavigate(results[selectedIndex])
        addSearchPreview({
          id: `preview-${Date.now()}`,
          resultId: results[selectedIndex].id,
          title: results[selectedIndex].title,
          content: results[selectedIndex].subtitle || '',
          type: results[selectedIndex].type
        })
        setShowResults(false)
        setQuery('')
      }
      if (e.key === '?' && !e.shiftKey) {
        e.preventDefault()
        setShowShortcuts(true)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [
    showResults,
    selectedIndex,
    results,
    onNavigate,
    addSearchHistory,
    addSearchPreview,
    clearSearchPreviews
  ])

  if (!showResults && !omniboxOpen && !quickOpenOpen) {
    const handleFocus = () => {
      setShowResults(true)
      loadSavedSearches()
      loadRecentItems()
    }

    return (
      <>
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
            placeholder="Search leads, emails, files... (Ctrl+K)"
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
      </>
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
        <button
          onClick={() => setShowShortcuts(true)}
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
          <span style={{ fontSize: 9 }}>?</span>
        </button>
      </div>

      {showFilters && (
        <div
          style={{
            padding: '6px 12px',
            borderBottom: '1px solid var(--arix-border)',
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            flexShrink: 0
          }}
        >
          {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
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

      {showShortcuts && (
        <div style={{ flexShrink: 0 }}>
          <SearchShortcuts onClose={() => setShowShortcuts(false)} />
        </div>
      )}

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
          <div
            style={{
              padding: '8px 12px',
              borderBottom: '1px solid var(--arix-border)',
              flexShrink: 0
            }}
          >
            <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginBottom: 4 }}>
              Recent
            </div>
            {recentItems.length === 0 ? (
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)',
                  opacity: 0.6,
                  padding: '4px 0'
                }}
              >
                No recent items
              </div>
            ) : (
              recentItems.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    onNavigate({
                      id: item.id,
                      type: item.type,
                      title: item.title,
                      subtitle: item.subtitle,
                      path: item.path
                    })
                    addSearchHistory(query, results.length)
                    setShowResults(false)
                    setQuery('')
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
                  {TYPE_CONFIG[item.type]?.icon}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontSize: 9,
                        color: 'var(--arix-text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {savedSearches.length > 0 && (
            <div
              style={{
                padding: '8px 12px',
                borderBottom: '1px solid var(--arix-border)',
                flexShrink: 0
              }}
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

          {searchHistory.length > 0 && (
            <div
              style={{
                padding: '8px 12px',
                borderBottom: '1px solid var(--arix-border)',
                flexShrink: 0
              }}
            >
              <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginBottom: 4 }}>
                Search History
              </div>
              {searchHistory.slice(0, 5).map((h) => (
                <div
                  key={h.id}
                  onClick={() => {
                    setQuery(h.query)
                    search()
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
                  <History size={9} color="var(--arix-text-secondary)" />
                  <span
                    style={{
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {h.query}
                  </span>
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {h.resultCount} results
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {query.trim() !== '' && displayResults.length === 0 && !isLoading && (
        <div
          style={{ padding: 12, fontSize: 10, color: 'var(--arix-text-secondary)', flexShrink: 0 }}
        >
          No results found for "{query}"
        </div>
      )}

      {query.trim() !== '' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
          {displayResults.map((result, idx) => {
            const cfg = TYPE_CONFIG[result.type] || {
              icon: <FileText size={12} />,
              label: result.type,
              // eslint-disable-next-line no-restricted-syntax -- matches the fixed multi-hue TYPE_CONFIG palette above
              color: '#6b7280'
            }
            const isHighlighted = idx === selectedIndex
            return (
              <div
                key={`${result.type}-${result.id}`}
                data-result-item
                onClick={() => {
                  addSearchHistory(query, results.length)
                  onNavigate(result)
                  addSearchPreview({
                    id: `preview-${Date.now()}`,
                    resultId: result.id,
                    title: result.title,
                    content: result.subtitle || '',
                    type: result.type
                  })
                  setShowResults(false)
                  setQuery('')
                }}
                style={{
                  padding: '6px 12px',
                  cursor: 'pointer',
                  background: isHighlighted ? 'rgba(59,130,238,0.15)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                <div
                  style={{
                    color: cfg.color,
                    minWidth: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {cfg.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--arix-text-primary)',
                      fontWeight: isHighlighted ? 600 : 400,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {result.title}
                  </div>
                  <div
                    style={{
                      fontSize: 9,
                      color: 'var(--arix-text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {result.subtitle} · {cfg.label}
                  </div>
                </div>
                {result.score !== undefined && (
                  <span style={{ fontSize: 8, color: 'var(--arix-text-secondary)' }}>
                    {Math.round(result.score * 100)}%
                  </span>
                )}
              </div>
            )
          })}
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
