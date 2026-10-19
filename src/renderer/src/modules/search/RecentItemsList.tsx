import React, { useState, useEffect } from 'react'
import {
  Clock,
  Trash2,
  Search as SearchIcon,
  Users,
  Mail,
  FileText,
  Tag,
  Bookmark,
  FolderOpen,
  LayoutGrid
} from 'lucide-react'
import { useGlobalSearchStore, RecentItem, SearchableType } from '../../stores/search.store'

const TYPE_ICONS: Record<SearchableType, React.ReactNode> = {
  leads: <Users size={10} color="var(--arix-info)" />,
  emails: <Mail size={10} color="var(--arix-success)" />,
  templates: <Bookmark size={10} color="var(--arix-warning)" />,
  // eslint-disable-next-line no-restricted-syntax -- distinct per-type icon color, no matching semantic token
  files: <FileText size={10} color="#8b5cf6" />,
  // eslint-disable-next-line no-restricted-syntax -- distinct per-type icon color, no matching semantic token
  notes: <Tag size={10} color="#ec4899" />,
  plugins: <Tag size={10} color="var(--arix-warning)" />,
  commands: <SearchIcon size={10} color="var(--arix-text-secondary)" />,
  sections: <FileText size={10} color="var(--arix-text-secondary)" />,
  folders: <FolderOpen size={10} color="var(--arix-text-secondary)" />,
  workspaces: <LayoutGrid size={10} color="var(--arix-text-secondary)" />
}

interface RecentItemsListProps {
  onSelect: (item: RecentItem) => void
}

export const RecentItemsList: React.FC<RecentItemsListProps> = ({ onSelect }) => {
  const { recentItems, loadRecentItems, clearRecent } = useGlobalSearchStore()

  useEffect(() => {
    loadRecentItems()
  }, [])

  if (recentItems.length === 0) {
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
        <p>No recent items.</p>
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
          letterSpacing: '0.05em'
        }}
      >
        Recent Activity
      </div>
      {recentItems.map((item) => (
        <div
          key={item.id}
          onClick={() => onSelect(item)}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            background: 'var(--arix-bg-surface)',
            borderBottom: '1px solid rgba(255,255,255,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--arix-bg-surface)')}
        >
          <div
            style={{
              minWidth: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {TYPE_ICONS[item.type]}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                color: 'var(--arix-text-primary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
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
          <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', whiteSpace: 'nowrap' }}>
            {new Date(item.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
        </div>
      ))}
      <div
        style={{
          padding: '6px 12px',
          cursor: 'pointer',
          background: 'rgba(239,68,68,0.1)',
          borderBottom: '1px solid rgba(255,255,255,0.03)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: 'var(--arix-danger)',
          fontSize: 10
        }}
        onClick={clearRecent}
      >
        <Trash2 size={10} /> Clear all recent items
      </div>
    </div>
  )
}
