import React from 'react'
import { Clock, Trash2, Search, ArrowRight } from 'lucide-react'
import { useGlobalSearchStore, SearchHistoryEntry } from '../../stores/search.store'

interface SearchHistoryProps {
  onSelect: (query: string) => void
}

export const SearchHistory: React.FC<SearchHistoryProps> = ({ onSelect }) => {
  const { searchHistory, clearSearchHistory } = useGlobalSearchStore()

  if (searchHistory.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 10
        }}
      >
        <Clock size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>No search history yet.</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 4 }}>
      <div
        style={{
          padding: '4px 12px',
          fontSize: 9,
          fontWeight: 600,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <span>Search History</span>
        <button
          onClick={clearSearchHistory}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 9,
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Trash2 size={9} /> Clear
        </button>
      </div>
      {searchHistory.map((entry) => (
        <div
          key={entry.id}
          onClick={() => onSelect(entry.query)}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--arix-bg-surface)',
            borderBottom: '1px solid rgba(255,255,255,0.03)',
            transition: 'background 0.1s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--arix-bg-surface)')}
        >
          <Search size={10} color="var(--arix-text-secondary)" />
          <span
            style={{
              flex: 1,
              fontSize: 11,
              color: '#fff',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {entry.query}
          </span>
          <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
            {entry.resultCount} results
          </span>
          <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', whiteSpace: 'nowrap' }}>
            {new Date(entry.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
        </div>
      ))}
    </div>
  )
}
