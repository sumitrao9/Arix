import React, { useState, useEffect } from 'react'

interface RecentItem {
  id: string
  title: string
  subtitle?: string
  timestamp: Date
  type?: 'file' | 'url' | 'command' | 'workspace'
  icon?: React.ReactNode
}

interface RecentItemsProps {
  items: RecentItem[]
  onSelect?: (item: RecentItem) => void
  maxItems?: number
}

export const RecentItems: React.FC<RecentItemsProps> = ({ items, onSelect, maxItems = 8 }) => {
  const [hovered, setHovered] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const filtered = filter
    ? items.filter((i) => i.title.toLowerCase().includes(filter.toLowerCase()))
    : items.slice(0, maxItems)

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  const typeIcon = (type?: string) => {
    if (type === 'file') return '📄'
    if (type === 'url') return '🔗'
    if (type === 'command') return '⚡'
    if (type === 'workspace') return '⊞'
    return '·'
  }

  return (
    <div className="arix-card" style={{ width: 320, padding: 0, overflow: 'hidden' }}>
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
          Recent Items
        </div>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter..."
          style={{
            width: 100,
            background: 'var(--arix-bg-hover)',
            border: '1px solid var(--arix-border)',
            borderRadius: 5,
            color: 'var(--arix-text-primary)',
            fontSize: 10,
            padding: '3px 6px',
            outline: 'none'
          }}
        />
      </div>
      <div style={{ maxHeight: 280, overflowY: 'auto' }}>
        {filtered.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect?.(item)}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              cursor: 'pointer',
              background: hovered === item.id ? 'var(--arix-bg-hover)' : 'transparent',
              transition: 'background 0.1s ease'
            }}
          >
            <span style={{ fontSize: 12 }}>{item.icon || typeIcon(item.type)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--arix-text-primary)',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {item.title}
              </div>
              {item.subtitle && (
                <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                  {item.subtitle}
                </div>
              )}
            </div>
            <span
              style={{ fontSize: 9, color: 'var(--arix-text-secondary)', whiteSpace: 'nowrap' }}
            >
              {formatTime(item.timestamp)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
