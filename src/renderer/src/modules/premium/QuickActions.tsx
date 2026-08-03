import React, { useState } from 'react'

interface QuickAction {
  id: string
  title: string
  description: string
  icon?: React.ReactNode
  shortcut?: string
  onExecute: () => void
}

interface QuickActionsProps {
  actions: QuickAction[]
  title?: string
}

export const QuickActions: React.FC<QuickActionsProps> = ({ actions, title = 'Quick Actions' }) => {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div className="arix-card" style={{ width: 340, padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--arix-border)' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
          {title}
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
          Raycast-style actions
        </div>
      </div>
      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
        {actions.map((action) => (
          <div
            key={action.id}
            onClick={action.onExecute}
            onMouseEnter={() => setHovered(action.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 14px',
              cursor: 'pointer',
              background: hovered === action.id ? 'var(--arix-bg-hover)' : 'transparent',
              borderBottom: '1px solid var(--arix-border)',
              transition: 'background 0.1s ease'
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'var(--arix-bg-hover)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--arix-accent)',
                fontSize: 14
              }}
            >
              {action.icon || '→'}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--arix-text-primary)',
                  fontWeight: hovered === action.id ? 600 : 400
                }}
              >
                {action.title}
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {action.description}
              </div>
            </div>
            {action.shortcut && (
              <span
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)',
                  background: 'var(--arix-bg)',
                  padding: '2px 6px',
                  borderRadius: 4,
                  border: '1px solid var(--arix-border)'
                }}
              >
                {action.shortcut}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
