import React, { useState, useEffect } from 'react'

interface WindowState {
  id: string
  title: string
  size: { width: number; height: number }
  position: { x: number; y: number }
  focused: boolean
  syncing?: boolean
}

interface WindowSyncProps {
  windows: WindowState[]
  onSync?: (id: string) => void
  onFocus?: (id: string) => void
}

export const WindowSync: React.FC<WindowSyncProps> = ({ windows, onSync, onFocus }) => {
  const [syncing, setSyncing] = useState<string | null>(null)

  const handleSync = (id: string) => {
    setSyncing(id)
    onSync?.(id)
    setTimeout(() => setSyncing(null), 1500)
  }

  return (
    <div className="arix-card" style={{ padding: 0, overflow: 'hidden' }}>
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
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            Window Sync
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            Multi-window synchronization
          </div>
        </div>
        <span
          className={`arix-badge ${syncing ? 'arix-badge-warning sync-syncing' : 'arix-badge-success'}`}
        >
          {syncing ? 'syncing' : 'synced'}
        </span>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
        {windows.map((win) => (
          <div
            key={win.id}
            onClick={() => onFocus?.(win.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              cursor: 'pointer',
              borderBottom: '1px solid var(--arix-border)',
              background: win.focused ? 'var(--arix-bg-hover)' : 'transparent',
              borderLeft: win.focused ? '2px solid var(--arix-accent)' : '2px solid transparent',
              transition: 'background 0.1s ease'
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = win.focused
                ? 'var(--arix-bg-hover)'
                : 'var(--arix-bg-hover)')
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = win.focused
                ? 'var(--arix-bg-hover)'
                : 'transparent')
            }
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: win.focused ? 'var(--arix-accent)' : 'var(--arix-bg-hover)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: win.focused ? '#fff' : 'var(--arix-text-secondary)',
                fontSize: 10,
                fontWeight: 600
              }}
            >
              {win.title[0]}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--arix-text-primary)',
                  fontWeight: win.focused ? 600 : 400
                }}
              >
                {win.title}
              </div>
              <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                {win.size.width}×{win.size.height} · {Math.round(win.position.x)},{' '}
                {Math.round(win.position.y)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                className="arix-btn arix-btn-sm arix-btn-ghost"
                onClick={(e) => {
                  e.stopPropagation()
                  handleSync(win.id)
                }}
              >
                Sync
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
