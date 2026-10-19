import React, { useState } from 'react'

interface ActivityEvent {
  id: string
  type: 'notification' | 'message' | 'update' | 'error'
  title: string
  description?: string
  timestamp: Date
  read?: boolean
}

interface ActivityCenterProps {
  events: ActivityEvent[]
  onMarkRead?: (id: string) => void
  onClearAll?: () => void
}

export const ActivityCenter: React.FC<ActivityCenterProps> = ({
  events,
  onMarkRead,
  onClearAll
}) => {
  const [filter, setFilter] = useState<string>('all')
  const [hovered, setHovered] = useState<string | null>(null)

  const filtered = filter === 'all' ? events : events.filter((e) => e.type === filter)

  const typeColor = (type: string) => {
    if (type === 'notification') return '#0a84ff'
    if (type === 'message') return 'var(--arix-success)'
    if (type === 'update') return 'var(--arix-warning)'
    if (type === 'error') return 'var(--arix-danger)'
    return 'var(--arix-text-secondary)'
  }

  const typeIcon = (type: string) => {
    if (type === 'notification') return '🔔'
    if (type === 'message') return '💬'
    if (type === 'update') return '🔄'
    if (type === 'error') return '⚠️'
    return '•'
  }

  const formatTime = (date: Date) => {
    const diff = Date.now() - date.getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h`
    return `${Math.floor(hours / 24)}d`
  }

  return (
    <div className="arix-card" style={{ width: 360, padding: 0, overflow: 'hidden' }}>
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--arix-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--arix-text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            Activity Center
            {events.filter((e) => !e.read).length > 0 && (
              <span
                className="arix-badge arix-badge-danger"
                style={{ fontSize: 8, padding: '1px 5px' }}
              >
                {events.filter((e) => !e.read).length}
              </span>
            )}
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            Unified activity center
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {['all', 'notification', 'message', 'update', 'error'].map((f) => (
            <span
              key={f}
              onClick={() => setFilter(f)}
              style={{
                fontSize: 9,
                padding: '2px 6px',
                borderRadius: 4,
                background: filter === f ? 'var(--arix-accent)' : 'var(--arix-bg-hover)',
                color: filter === f ? '#fff' : 'var(--arix-text-secondary)',
                cursor: 'pointer',
                border: 'none'
              }}
            >
              {f}
            </span>
          ))}
        </div>
      </div>
      <div style={{ maxHeight: 360, overflowY: 'auto' }}>
        {filtered.map((evt) => (
          <div
            key={evt.id}
            onMouseEnter={() => setHovered(evt.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onMarkRead?.(evt.id)}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              padding: '10px 14px',
              cursor: 'pointer',
              background: evt.read ? 'transparent' : 'var(--arix-bg-hover)',
              borderBottom: '1px solid var(--arix-border)',
              borderLeft: !evt.read ? `2px solid ${typeColor(evt.type)}` : '2px solid transparent',
              transition: 'background 0.1s ease'
            }}
          >
            <span style={{ fontSize: 12, display: 'flex', marginTop: 1 }}>
              {typeIcon(evt.type)}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--arix-text-primary)',
                  fontWeight: !evt.read ? 600 : 400
                }}
              >
                {evt.title}
              </div>
              {evt.description && (
                <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 1 }}>
                  {evt.description}
                </div>
              )}
              <div
                style={{
                  fontSize: 9,
                  color: typeColor(evt.type),
                  marginTop: 2,
                  textTransform: 'uppercase',
                  fontWeight: 600,
                  letterSpacing: '0.04em'
                }}
              >
                {evt.type}
              </div>
            </div>
            <span
              style={{
                fontSize: 9,
                color: 'var(--arix-text-secondary)',
                whiteSpace: 'nowrap',
                marginTop: 2
              }}
            >
              {formatTime(evt.timestamp)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
