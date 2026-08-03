import React, { useState } from 'react'

export interface ActivityBarItem {
  id: string
  icon: React.ReactNode
  title: string
  badge?: number
  active?: boolean
  onClick?: () => void
}

interface ActivityBarProps {
  items: ActivityBarItem[]
  bottomItems?: ActivityBarItem[]
}

export const ActivityBar: React.FC<ActivityBarProps> = ({ items, bottomItems = [] }) => {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div
      style={{
        width: 48,
        background: 'rgba(14, 14, 18, 0.98)',
        borderRight: '1px solid var(--arix-border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '8px 0',
        gap: 4,
        flexShrink: 0
      }}
    >
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 6,
          background: 'var(--arix-accent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontWeight: 800,
          fontSize: 12,
          marginBottom: 8
        }}
      >
        A
      </div>
      <div
        style={{
          flex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2
        }}
      >
        {items.map((item) => (
          <div
            key={item.id}
            onClick={item.onClick}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            title={item.title}
            style={{
              position: 'relative',
              width: 36,
              height: 36,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              background: item.active ? 'var(--arix-bg-hover)' : 'transparent',
              color: item.active
                ? 'var(--arix-accent)'
                : hovered === item.id
                  ? 'var(--arix-text-primary)'
                  : 'var(--arix-text-secondary)',
              transition: 'all 0.15s ease',
              borderLeft: item.active ? '2px solid var(--arix-accent)' : '2px solid transparent'
            }}
          >
            <span
              style={{
                display: 'flex',
                width: 18,
                height: 18,
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {item.icon}
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className="arix-badge arix-badge-danger"
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  padding: '0 4px',
                  fontSize: 8,
                  minWidth: 14,
                  justifyContent: 'center'
                }}
              >
                {item.badge}
              </span>
            )}
          </div>
        ))}
      </div>
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
          borderTop: '1px solid var(--arix-border)',
          paddingTop: 4
        }}
      >
        {bottomItems.map((item) => (
          <div
            key={item.id}
            onClick={item.onClick}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            title={item.title}
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color:
                hovered === item.id ? 'var(--arix-text-primary)' : 'var(--arix-text-secondary)',
              transition: 'all 0.15s ease'
            }}
          >
            <span
              style={{
                display: 'flex',
                width: 18,
                height: 18,
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {item.icon}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
