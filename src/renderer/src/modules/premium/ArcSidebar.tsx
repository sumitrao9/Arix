import React, { useState } from 'react'

export interface SidebarItem {
  id: string
  label: string
  icon?: React.ReactNode
  active?: boolean
  onClick?: () => void
}

interface ArcSidebarProps {
  items: SidebarItem[]
  collapsed?: boolean
  onToggle?: () => void
}

export const ArcSidebar: React.FC<ArcSidebarProps> = ({ items, collapsed = false, onToggle }) => {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div
      style={{
        width: collapsed ? 48 : 200,
        background: 'rgba(18, 18, 22, 0.98)',
        borderRight: '1px solid var(--arix-border)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden',
        flexShrink: 0
      }}
      onMouseEnter={() => onToggle?.()}
    >
      <div
        style={{
          padding: collapsed ? '12px 10px' : '14px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          borderBottom: '1px solid var(--arix-border)'
        }}
      >
        {!collapsed && (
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
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                background: 'var(--arix-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: 11,
                fontWeight: 800
              }}
            >
              A
            </span>
            Arix
          </div>
        )}
        <div
          onClick={onToggle}
          style={{
            width: 22,
            height: 22,
            borderRadius: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--arix-text-secondary)',
            fontSize: 10,
            background: 'transparent',
            border: 'none',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          {collapsed ? '→' : '←'}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 6px' }}>
        {items.map((item) => (
          <div
            key={item.id}
            onClick={item.onClick}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: collapsed ? '8px 0' : '8px 10px',
              marginBottom: 2,
              borderRadius: 6,
              cursor: 'pointer',
              background: item.active
                ? 'var(--arix-accent)'
                : hovered === item.id
                  ? 'var(--arix-bg-hover)'
                  : 'transparent',
              color: item.active ? '#fff' : 'var(--arix-text-secondary)',
              justifyContent: collapsed ? 'center' : 'flex-start',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              overflow: 'hidden'
            }}
          >
            <span
              style={{
                display: 'flex',
                width: 18,
                height: 18,
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {item.icon}
            </span>
            {!collapsed && (
              <span style={{ fontSize: 12, fontWeight: item.active ? 600 : 400 }}>
                {item.label}
              </span>
            )}
          </div>
        ))}
      </div>
      {!collapsed && (
        <div style={{ padding: '8px 12px', borderTop: '1px solid var(--arix-border)' }}>
          <div
            style={{
              fontSize: 9,
              color: 'var(--arix-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: 6
            }}
          >
            Favorites
          </div>
          {['Dashboard', 'Campaigns', 'Reports'].map((fav) => (
            <div
              key={fav}
              style={{
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                padding: '3px 0',
                cursor: 'pointer'
              }}
            >
              {fav}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
