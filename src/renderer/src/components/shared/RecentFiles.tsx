import React, { useState, useEffect } from 'react'
import { FileText, Folder, Clock, Trash2, ChevronRight, Users, Mail } from 'lucide-react'
import { useGlobalSearchStore, RecentItem } from '../../stores/search.store'

interface RecentFilesProps {
  onSelect: (item: RecentItem) => void
}

/* eslint-disable no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues per item type */
const TYPE_ICONS: Record<string, React.ReactNode> = {
  leads: <Users size={10} color="#3b82f6" />,
  emails: <Mail size={10} color="#22c55e" />,
  templates: <FileText size={10} color="#fbbf24" />,
  files: <FileText size={10} color="#8b5cf6" />,
  notes: <FileText size={10} color="#ec4899" />,
  plugins: <Folder size={10} color="#f59e0b" />,
  folders: <Folder size={10} color="#6b7280" />,
  commands: <Clock size={10} color="#06b6d4" />,
  sections: <ChevronRight size={10} color="#a855f7" />,
  workspaces: <Folder size={10} color="#22c55e" />
}
/* eslint-enable no-restricted-syntax */

export const RecentFiles: React.FC<RecentFilesProps> = ({ onSelect }) => {
  const { recentItems, loadRecentItems, clearRecent } = useGlobalSearchStore()
  const [filter, setFilter] = useState<'all' | 'files' | 'folders' | 'commands'>('all')

  useEffect(() => {
    loadRecentItems()
  }, [])

  const filtered =
    filter === 'all'
      ? recentItems
      : recentItems.filter((item) => {
          if (filter === 'files')
            return item.type === 'files' || item.type === 'notes' || item.type === 'templates'
          if (filter === 'folders') return item.type === 'folders' || item.type === 'plugins'
          if (filter === 'commands') return item.type === 'commands' || item.type === 'sections'
          return true
        })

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
        <p>No recent files</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 4 }}>
      <div
        style={{
          padding: '4px 12px',
          display: 'flex',
          gap: 4,
          borderBottom: '1px solid var(--arix-border)',
          marginBottom: 4
        }}
      >
        {(['all', 'files', 'folders', 'commands'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '3px 8px',
              borderRadius: 4,
              fontSize: 9,
              cursor: 'pointer',
              background: filter === f ? 'rgba(59,130,238,0.15)' : 'transparent',
              color: filter === f ? 'var(--arix-text-primary)' : 'var(--arix-text-secondary)',
              border: 'none',
              textTransform: 'capitalize'
            }}
          >
            {f}
          </button>
        ))}
      </div>
      {filtered.map((item) => (
        <div
          key={item.id}
          onClick={() => onSelect(item)}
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
          <span>
            {TYPE_ICONS[item.type] || <FileText size={10} color="var(--arix-text-secondary)" />}
          </span>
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
          <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', whiteSpace: 'nowrap' }}>
            {new Date(item.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>
        </div>
      ))}
      <div
        onClick={clearRecent}
        style={{
          padding: '6px 12px',
          cursor: 'pointer',
          background: 'rgba(239,68,68,0.1)',
          color: 'var(--arix-danger)',
          fontSize: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          borderTop: '1px solid rgba(255,255,255,0.03)'
        }}
      >
        <Trash2 size={10} /> Clear all recent files
      </div>
    </div>
  )
}
