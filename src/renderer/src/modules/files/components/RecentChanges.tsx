import React from 'react'
import { Clock, Folder, File } from 'lucide-react'
import { RecentChange } from '../../../../../shared/types'

interface RecentChangesProps {
  changes: RecentChange[]
  onSelect: (path: string) => void
}

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const formatTime = (ts: number): string => {
  const now = Date.now()
  const diff = now - ts
  if (diff < 60000) return 'Just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return new Date(ts).toLocaleDateString()
}

export const RecentChanges: React.FC<RecentChangesProps> = ({ changes, onSelect }) => {
  if (changes.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          textAlign: 'center',
          color: 'var(--arix-text-secondary)',
          fontSize: 12
        }}
      >
        No recent changes
      </div>
    )
  }

  return (
    <div style={{ padding: '8px 12px' }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--arix-text-secondary)',
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: 0.5
        }}
      >
        Recent Changes
      </div>
      {changes.map((change) => (
        <div
          key={change.path}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 8px',
            borderRadius: 4,
            cursor: 'pointer',
            transition: 'background 0.15s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          onClick={() => onSelect(change.path)}
        >
          {change.type === 'deleted' ? (
            <File size={10} color="var(--arix-danger)" />
          ) : (
            <Clock size={10} color="var(--arix-text-secondary)" />
          )}
          <span
            style={{
              flex: 1,
              fontSize: 11,
              color: 'var(--arix-text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {change.name}
          </span>
          <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
            {formatTime(change.timestamp)}
          </span>
        </div>
      ))}
    </div>
  )
}
