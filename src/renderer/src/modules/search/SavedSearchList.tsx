import React, { useState, useEffect } from 'react'
import { Bookmark, Save, X, Search as SearchIcon, Plus, Tag } from 'lucide-react'
import { useGlobalSearchStore, SavedSearch } from '../../stores/search.store'

interface SavedSearchListProps {
  onSelect: (search: SavedSearch) => void
}

export const SavedSearchList: React.FC<SavedSearchListProps> = ({ onSelect }) => {
  const { savedSearches, loadSavedSearches, deleteSavedSearch } = useGlobalSearchStore()

  useEffect(() => {
    loadSavedSearches()
  }, [])

  if (savedSearches.length === 0) {
    return (
      <div
        style={{
          padding: 12,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 10
        }}
      >
        <Bookmark size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
        <p>No saved searches yet.</p>
        <p style={{ fontSize: 9, opacity: 0.6 }}>
          Save a search from the global search bar to see it here.
        </p>
      </div>
    )
  }

  return (
    <div style={{ padding: 8 }}>
      {savedSearches.map((s) => (
        <div
          key={s.id}
          style={{
            padding: '8px 10px',
            marginBottom: 4,
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onSelect(s)}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#fff',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {s.name}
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
              {s.query} · {s.typeFilters.length} filter{s.typeFilters.length > 1 ? 's' : ''}
            </div>
          </div>
          <button
            onClick={() => deleteSavedSearch(s.id)}
            title="Delete saved search"
            style={{
              padding: 2,
              background: 'transparent',
              border: '1px solid var(--arix-border)',
              borderRadius: 3,
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              fontSize: 9
            }}
          >
            <X size={10} />
          </button>
        </div>
      ))}
    </div>
  )
}
