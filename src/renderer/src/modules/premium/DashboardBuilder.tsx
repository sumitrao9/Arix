import React, { useState } from 'react'

interface DashboardWidget {
  id: string
  type: 'chart' | 'stats' | 'table' | 'activity'
  title: string
  x: number
  y: number
  w: number
  h: number
}

interface DashboardBuilderProps {
  widgets?: DashboardWidget[]
  onSave?: (widgets: DashboardWidget[]) => void
}

export const DashboardBuilder: React.FC<DashboardBuilderProps> = ({ widgets = [], onSave }) => {
  const [items, setItems] = useState<DashboardWidget[]>(widgets)
  const [selected, setSelected] = useState<string | null>(null)
  const [dragging, setDragging] = useState<{ id: string; offsetX: number; offsetY: number } | null>(
    null
  )

  const handleMouseDown = (e: React.MouseEvent, widget: DashboardWidget) => {
    e.preventDefault()
    setSelected(widget.id)
    setDragging({ id: widget.id, offsetX: e.clientX - widget.x, offsetY: e.clientY - widget.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return
    setItems((prev) =>
      prev.map((w) =>
        w.id === dragging.id
          ? { ...w, x: e.clientX - dragging.offsetX, y: e.clientY - dragging.offsetY }
          : w
      )
    )
  }

  const handleMouseUp = () => setDragging(null)

  const addWidget = (type: DashboardWidget['type']) => {
    const newWidget: DashboardWidget = {
      id: `widget-${Date.now()}`,
      type,
      title: `${type} widget`,
      x: 50 + items.length * 20,
      y: 50 + items.length * 20,
      w: 200,
      h: 140
    }
    setItems((prev) => [...prev, newWidget])
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: 'var(--arix-bg)',
        overflow: 'hidden',
        borderRadius: 'var(--arix-radius)'
      }}
    >
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 10, display: 'flex', gap: 6 }}>
        {(['chart', 'stats', 'table', 'activity'] as const).map((type) => (
          <button
            key={type}
            className="arix-btn arix-btn-sm arix-btn-ghost"
            onClick={() => addWidget(type)}
          >
            + {type}
          </button>
        ))}
        {onSave && (
          <button className="arix-btn arix-btn-primary arix-btn-sm" onClick={() => onSave(items)}>
            Save
          </button>
        )}
      </div>
      {items.map((widget) => (
        <div
          key={widget.id}
          onMouseDown={(e) => handleMouseDown(e, widget)}
          style={{
            position: 'absolute',
            left: widget.x,
            top: widget.y,
            width: widget.w,
            height: widget.h,
            background: 'var(--arix-bg-elevated)',
            border:
              selected === widget.id
                ? '1px solid var(--arix-accent)'
                : '1px solid var(--arix-border)',
            borderRadius: 'var(--arix-radius)',
            boxShadow: 'var(--arix-shadow-md)',
            cursor: 'move',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transition: dragging?.id === widget.id ? 'none' : 'box-shadow 0.2s ease'
          }}
        >
          <div
            style={{
              padding: '8px 10px',
              borderBottom: '1px solid var(--arix-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'move'
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
              {widget.title}
            </div>
            <span className="arix-badge arix-badge-neutral">{widget.type}</span>
          </div>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 10
            }}
          >
            {widget.type} preview
          </div>
        </div>
      ))}
    </div>
  )
}
