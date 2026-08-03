import React, { useState, useEffect, useRef } from 'react'

interface CommandItem {
  id: string
  label: string
  shortcut?: string
  icon?: React.ReactNode
  category?: string
  action?: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  commands: CommandItem[]
  placeholder?: string
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  commands,
  placeholder = 'Type a command...'
}) => {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const filtered = commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!open) return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((i) => Math.max(i - 1, 0))
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        filtered[selectedIndex]?.action?.()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, filtered, selectedIndex, onClose])

  if (!open) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '15vh',
        background: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}
    >
      <div
        className="arix-card arix-window-enter"
        style={{
          width: 560,
          maxHeight: 420,
          overflow: 'hidden',
          padding: 0
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px' }}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--arix-text-secondary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-primary)',
              fontSize: 13,
              outline: 'none'
            }}
          />
          <span
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              background: 'var(--arix-bg-hover)',
              padding: '2px 6px',
              borderRadius: 4
            }}
          >
            ESC
          </span>
        </div>
        <div
          style={{ borderTop: '1px solid var(--arix-border)', maxHeight: 340, overflowY: 'auto' }}
        >
          {filtered.length === 0 && (
            <div
              style={{
                padding: 16,
                textAlign: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 12
              }}
            >
              No results for "{query}"
            </div>
          )}
          {filtered.map((cmd, idx) => (
            <div
              key={cmd.id}
              onClick={() => {
                cmd.action?.()
                onClose()
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 14px',
                cursor: 'pointer',
                background: idx === selectedIndex ? 'var(--arix-bg-hover)' : 'transparent',
                transition: 'background 0.1s ease'
              }}
              onMouseEnter={() => setSelectedIndex(idx)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {cmd.icon && <span style={{ display: 'flex' }}>{cmd.icon}</span>}
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--arix-text-primary)',
                      fontWeight: idx === selectedIndex ? 600 : 400
                    }}
                  >
                    {cmd.label}
                  </div>
                  {cmd.category && (
                    <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      {cmd.category}
                    </div>
                  )}
                </div>
              </div>
              {cmd.shortcut && (
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    background: 'var(--arix-bg-hover)',
                    padding: '2px 6px',
                    borderRadius: 4
                  }}
                >
                  {cmd.shortcut}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
