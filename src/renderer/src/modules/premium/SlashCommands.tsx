import React, { useState, useEffect, useRef } from 'react'

interface SlashCommand {
  id: string
  label: string
  description: string
  icon?: React.ReactNode
  shortcut?: string
  onSelect: () => void
}

interface SlashCommandsProps {
  open: boolean
  onClose: () => void
  commands: SlashCommand[]
  position?: { x: number; y: number }
}

export const SlashCommands: React.FC<SlashCommandsProps> = ({
  open,
  onClose,
  commands,
  position = { x: 0, y: 0 }
}) => {
  const [selected, setSelected] = useState(0)
  const [filter, setFilter] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const filtered = commands.filter((c) => c.label.toLowerCase().includes(filter.toLowerCase()))

  useEffect(() => {
    if (open) {
      setFilter('')
      setSelected(0)
    }
  }, [open])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!open) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected((i) => Math.min(i + 1, filtered.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected((i) => Math.max(i - 1, 0))
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        filtered[selected]?.onSelect()
      }
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, filtered, selected, onClose])

  if (!open) return null

  return (
    <div
      className="arix-card arix-panel-enter"
      style={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: 320,
        maxHeight: 360,
        zIndex: 9999,
        overflow: 'hidden',
        boxShadow: '0 12px 40px rgba(0,0,0,0.5)'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--arix-border)' }}>
        <input
          autoFocus
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter commands..."
          style={{
            width: '100%',
            background: 'var(--arix-bg-hover)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            fontSize: 12,
            padding: '6px 8px',
            outline: 'none'
          }}
        />
      </div>
      <div ref={listRef} style={{ maxHeight: 280, overflowY: 'auto' }}>
        {filtered.map((cmd, idx) => (
          <div
            key={cmd.id}
            onClick={() => {
              cmd.onSelect()
              onClose()
            }}
            onMouseEnter={() => setSelected(idx)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              cursor: 'pointer',
              background: idx === selected ? 'var(--arix-accent)' : 'transparent',
              color: idx === selected ? '#fff' : 'var(--arix-text-primary)',
              transition: 'background 0.1s ease'
            }}
          >
            <span
              style={{
                display: 'flex',
                width: 20,
                height: 20,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: idx === selected ? 1 : 0.7
              }}
            >
              {cmd.icon}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: idx === selected ? 600 : 400 }}>
                {cmd.label}
              </div>
              <div style={{ fontSize: 10, opacity: 0.7 }}>{cmd.description}</div>
            </div>
            {cmd.shortcut && <span style={{ fontSize: 10, opacity: 0.6 }}>{cmd.shortcut}</span>}
          </div>
        ))}
        {filtered.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            No matching commands
          </div>
        )}
      </div>
    </div>
  )
}
