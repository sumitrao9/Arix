import React, { useState } from 'react'

interface SidePanel {
  id: string
  title: string
  width: number
  position: 'left' | 'right'
  pinned?: boolean
  content?: React.ReactNode
}

interface SidePanelsProps {
  panels: SidePanel[]
  onToggle?: (id: string) => void
  onResize?: (id: string, width: number) => void
  onClose?: (id: string) => void
}

export const SidePanels: React.FC<SidePanelsProps> = ({ panels, onToggle, onResize, onClose }) => {
  const [dragging, setDragging] = useState<string | null>(null)
  const [dragStartX, setDragStartX] = useState(0)
  const [dragStartWidth, setDragStartWidth] = useState(0)

  const handleMouseDown = (e: React.MouseEvent, panel: SidePanel) => {
    e.preventDefault()
    setDragging(panel.id)
    setDragStartX(e.clientX)
    setDragStartWidth(panel.width)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return
    const delta = e.clientX - dragStartX
    const newWidth = Math.max(200, Math.min(500, dragStartWidth + delta))
    onResize?.(dragging, newWidth)
  }

  const handleMouseUp = () => setDragging(null)

  return (
    <div
      style={{ display: 'flex', height: '100%', width: '100%' }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {panels
        .filter((p) => p.position === 'left')
        .map((panel) => (
          <div
            key={panel.id}
            style={{
              width: panel.width,
              background: 'var(--arix-bg-surface)',
              borderRight: '1px solid var(--arix-border)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              transition: dragging === panel.id ? 'none' : 'width 0.2s ease'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderBottom: '1px solid var(--arix-border)'
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                {panel.title}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {!panel.pinned && (
                  <span
                    onClick={() => onToggle?.(panel.id)}
                    style={{
                      fontSize: 9,
                      color: 'var(--arix-text-secondary)',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      borderRadius: 3,
                      background: 'var(--arix-bg-hover)'
                    }}
                  >
                    {panel.pinned ? '📌' : '📎'}
                  </span>
                )}
                <span
                  onClick={() => onClose?.(panel.id)}
                  style={{
                    fontSize: 9,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    padding: '2px 4px',
                    borderRadius: 3,
                    background: 'var(--arix-bg-hover)'
                  }}
                >
                  ✕
                </span>
              </div>
            </div>
            <div
              onMouseDown={(e) => handleMouseDown(e, panel)}
              style={{
                position: 'absolute',
                right: -2,
                top: 0,
                bottom: 0,
                width: 4,
                cursor: 'col-resize',
                zIndex: 10,
                background: dragging === panel.id ? 'var(--arix-accent)' : 'transparent',
                borderRadius: 2
              }}
            />
            <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>{panel.content}</div>
          </div>
        ))}
      {panels
        .filter((p) => p.position === 'left')
        .map((panel) => (
          <div key={`spacer-${panel.id}`} style={{ width: 0, flexShrink: 0 }} />
        ))}
      <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }} />
      {panels
        .filter((p) => p.position === 'right')
        .map((panel) => (
          <div
            key={panel.id}
            style={{
              width: panel.width,
              background: 'var(--arix-bg-surface)',
              borderLeft: '1px solid var(--arix-border)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              transition: dragging === panel.id ? 'none' : 'width 0.2s ease'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderBottom: '1px solid var(--arix-border)'
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                {panel.title}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <span
                  onClick={() => onClose?.(panel.id)}
                  style={{
                    fontSize: 9,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    padding: '2px 4px',
                    borderRadius: 3,
                    background: 'var(--arix-bg-hover)'
                  }}
                >
                  ✕
                </span>
              </div>
            </div>
            <div
              onMouseDown={(e) => handleMouseDown(e, panel)}
              style={{
                position: 'absolute',
                left: -2,
                top: 0,
                bottom: 0,
                width: 4,
                cursor: 'col-resize',
                zIndex: 10,
                background: dragging === panel.id ? 'var(--arix-accent)' : 'transparent',
                borderRadius: 2
              }}
            />
            <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>{panel.content}</div>
          </div>
        ))}
    </div>
  )
}
