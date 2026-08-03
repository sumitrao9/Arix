import React, { useState } from 'react'

interface SnapLayout {
  id: string
  label: string
  icon: React.ReactNode
  grid: string
}

interface SnapLayoutsProps {
  open: boolean
  onSelect: (layout: string) => void
  onClose: () => void
}

export const SnapLayouts: React.FC<SnapLayoutsProps> = ({ open, onSelect, onClose }) => {
  const [hovered, setHovered] = useState<string | null>(null)

  const layouts: SnapLayout[] = [
    { id: '1', label: 'Focus', icon: '⊞', grid: '1x1' },
    { id: '2', label: 'Split', icon: '⊟', grid: '2x1' },
    { id: '3', label: 'Grid 4', icon: '⊡', grid: '2x2' },
    { id: '4', label: 'Triple', icon: '⊡', grid: '3x1' },
    { id: '5', label: 'Sidebar', icon: '⊞', grid: '1x2' }
  ]

  if (!open) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}
    >
      <div
        className="arix-card arix-panel-enter"
        style={{ padding: '20px 24px', width: 360, textAlign: 'center' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--arix-text-primary)',
            marginBottom: 4
          }}
        >
          Snap Layouts
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 16 }}>
          Windows-style snap layouts
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {layouts.map((layout) => (
            <div
              key={layout.id}
              onClick={() => onSelect(layout.grid)}
              onMouseEnter={() => setHovered(layout.id)}
              onMouseLeave={() => setHovered(null)}
              style={{
                width: 80,
                height: 64,
                borderRadius: 8,
                border: `1px solid ${hovered === layout.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
                background: hovered === layout.id ? 'var(--arix-bg-hover)' : 'var(--arix-bg)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <span style={{ fontSize: 18, color: 'var(--arix-text-primary)' }}>{layout.icon}</span>
              <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', fontWeight: 500 }}>
                {layout.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
