import React, { useState, useEffect } from 'react'

interface Workspace {
  id: string
  name: string
  color: string
  icon?: React.ReactNode
}

interface WorkspaceSwitcherProps {
  workspaces: Workspace[]
  current: string
  onSwitch: (id: string) => void
}

export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({
  workspaces,
  current,
  onSwitch
}) => {
  const [open, setOpen] = useState(false)
  const [transitioning, setTransitioning] = useState(false)

  const handleSwitch = (id: string) => {
    setTransitioning(true)
    setTimeout(() => {
      onSwitch(id)
      setTransitioning(false)
      setOpen(false)
    }, 200)
  }

  const currentWs = workspaces.find((w) => w.id === current)

  return (
    <div style={{ position: 'relative' }}>
      <div
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 12px',
          borderRadius: 8,
          background: 'var(--arix-bg-hover)',
          border: '1px solid var(--arix-border)',
          cursor: 'pointer',
          color: 'var(--arix-text-primary)',
          transition: 'all 0.15s ease'
        }}
      >
        <span
          style={{
            width: 16,
            height: 16,
            borderRadius: 4,
            background: currentWs?.color || 'var(--arix-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 9,
            color: '#fff',
            fontWeight: 700
          }}
        >
          {currentWs?.icon || currentWs?.name?.[0]?.toUpperCase()}
        </span>
        <span style={{ fontSize: 12, fontWeight: 500 }}>{currentWs?.name || 'Workspace'}</span>
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--arix-text-secondary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
      {open && (
        <div
          className="arix-card arix-panel-enter"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            width: 220,
            zIndex: 9999,
            padding: 0,
            overflow: 'hidden'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--arix-border)' }}>
            <div
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}
            >
              Switch Workspace
            </div>
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                onClick={() => handleSwitch(ws.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  cursor: 'pointer',
                  background: ws.id === current ? 'var(--arix-bg-hover)' : 'transparent',
                  transition: 'background 0.1s ease'
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background =
                    ws.id === current ? 'var(--arix-bg-hover)' : 'var(--arix-bg-hover)')
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background =
                    ws.id === current ? 'var(--arix-bg-hover)' : 'transparent')
                }
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    background: ws.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 9,
                    color: '#fff',
                    fontWeight: 700
                  }}
                >
                  {ws.icon || ws.name[0]?.toUpperCase()}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: 'var(--arix-text-primary)',
                    fontWeight: ws.id === current ? 600 : 400
                  }}
                >
                  {ws.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {transitioning && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--arix-bg)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 8,
            animation: 'arix-app-enter 0.2s ease-out'
          }}
        />
      )}
    </div>
  )
}
