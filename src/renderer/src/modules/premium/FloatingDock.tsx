import React, { useState } from 'react'

interface DockItem {
  id: string
  label: string
  icon?: React.ReactNode
  badge?: number
  onClick?: () => void
}

interface FloatingDockProps {
  items: DockItem[]
  position?: 'bottom' | 'top'
}

export const FloatingDock: React.FC<FloatingDockProps> = ({ items, position = 'bottom' }) => {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div
      style={{
        position: 'absolute',
        [position]: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 10px',
        background: 'rgba(22, 22, 26, 0.75)',
        backdropFilter: 'blur(20px)',
        borderRadius: 14,
        border: '1px solid var(--arix-border)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
      }}
      onMouseEnter={() => {}}
      onMouseLeave={() => setHovered(null)}
    >
      {items.map((item) => (
        <div
          key={item.id}
          onClick={item.onClick}
          onMouseEnter={() => setHovered(item.id)}
          onMouseLeave={() => setHovered(null)}
          title={item.label}
          style={{
            position: 'relative',
            width: hovered === item.id ? 38 : 32,
            height: hovered === item.id ? 38 : 32,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            background: hovered === item.id ? 'var(--arix-bg-hover)' : 'transparent',
            color: 'var(--arix-text-primary)',
            transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
            transform: hovered === item.id ? 'translateY(-8px)' : 'translateY(0)'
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
                top: -2,
                right: -2,
                padding: '0 4px',
                fontSize: 8,
                minWidth: 14,
                justifyContent: 'center'
              }}
            >
              {item.badge}
            </span>
          )}
          {hovered === item.id && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.85)',
                color: '#fff',
                fontSize: 10,
                padding: '3px 8px',
                borderRadius: 5,
                whiteSpace: 'nowrap',
                pointerEvents: 'none'
              }}
            >
              {item.label}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
