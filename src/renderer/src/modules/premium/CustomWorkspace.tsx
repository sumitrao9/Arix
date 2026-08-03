import React, { useState } from 'react'

interface WorkspaceLayout {
  id: string
  name: string
  panels: Array<{ type: string; position: 'left' | 'right' | 'bottom'; width?: number }>
  theme?: string
  shortcuts?: Record<string, string>
}

interface CustomWorkspaceProps {
  layouts?: WorkspaceLayout[]
  onSave?: (layout: WorkspaceLayout) => void
  onApply?: (id: string) => void
}

export const CustomWorkspace: React.FC<CustomWorkspaceProps> = ({
  layouts = [],
  onSave,
  onApply
}) => {
  const [selected, setSelected] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [panels, setPanels] = useState<
    Array<{ type: string; position: 'left' | 'right' | 'bottom'; width?: number }>
  >([
    { type: 'sidebar', position: 'left', width: 220 },
    { type: 'main', position: 'right' },
    { type: 'panel', position: 'bottom', width: 200 }
  ])

  const addPanel = (position: 'left' | 'right' | 'bottom') => {
    setPanels((prev) => [...prev, { type: 'panel', position, width: 180 }])
  }

  const removePanel = (index: number) => {
    setPanels((prev) => prev.filter((_, i) => i !== index))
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
            Custom Workspace
          </div>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
            Fully customizable desktop-like workspace
          </div>
        </div>
        <span className="arix-badge arix-badge-primary">layout</span>
      </div>
      <div style={{ display: 'flex', height: 320 }}>
        <div
          style={{
            width: 200,
            borderRight: '1px solid var(--arix-border)',
            padding: 10,
            overflowY: 'auto'
          }}
        >
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 8,
              fontWeight: 600
            }}
          >
            Panels
          </div>
          {panels.map((panel, idx) => (
            <div
              key={idx}
              onClick={() => setSelected(`${idx}`)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                borderRadius: 5,
                background: selected === `${idx}` ? 'var(--arix-bg-hover)' : 'transparent',
                marginBottom: 2,
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    fontSize: 9,
                    color: 'var(--arix-accent)',
                    textTransform: 'uppercase',
                    fontWeight: 600,
                    minWidth: 28
                  }}
                >
                  {panel.position}
                </span>
                <span style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
                  {panel.type}
                </span>
              </div>
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  removePanel(idx)
                }}
                style={{ fontSize: 9, color: 'var(--arix-text-secondary)', cursor: 'pointer' }}
              >
                ✕
              </span>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
            {(['left', 'right', 'bottom'] as const).map((pos) => (
              <button
                key={pos}
                className="arix-btn arix-btn-sm arix-btn-ghost"
                onClick={() => addPanel(pos)}
                style={{ fontSize: 9 }}
              >
                +{pos}
              </button>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 10, gap: 8 }}>
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 4,
              fontWeight: 600
            }}
          >
            Layout Preview
          </div>
          <div
            style={{
              flex: 1,
              background: 'var(--arix-bg-hover)',
              borderRadius: 8,
              border: '1px dashed var(--arix-border)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: panels.find((p) => p.position === 'left')?.width || 60,
                background: 'var(--arix-bg-elevated)',
                borderRight: '1px solid var(--arix-border)',
                opacity: 0.6
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: panels.find((p) => p.position === 'right')?.width || 60,
                background: 'var(--arix-bg-elevated)',
                borderLeft: '1px solid var(--arix-border)',
                opacity: 0.6
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: panels.find((p) => p.position === 'bottom')?.width || 100,
                background: 'var(--arix-bg-elevated)',
                borderTop: '1px solid var(--arix-border)',
                opacity: 0.6
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 10
              }}
            >
              Desktop workspace preview
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Workspace name"
              style={{
                flex: 1,
                background: 'var(--arix-bg-hover)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 11,
                padding: '5px 8px',
                outline: 'none'
              }}
            />
            <button
              className="arix-btn arix-btn-primary arix-btn-sm"
              onClick={() => onSave?.({ id: `ws-${Date.now()}`, name: name || 'Untitled', panels })}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
