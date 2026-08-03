import React, { useState, useEffect, useRef } from 'react'

interface SpotlightSearchProps {
  open: boolean
  onClose: () => void
  onSelect?: (item: SearchItem) => void
}

interface SearchItem {
  id: string
  title: string
  subtitle?: string
  type?: 'file' | 'action' | 'setting' | 'recent'
  icon?: React.ReactNode
}

export const SpotlightSearch: React.FC<SpotlightSearchProps> = ({ open, onClose, onSelect }) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchItem[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const demoItems: SearchItem[] = [
    { id: '1', title: 'Open Dashboard', type: 'action', subtitle: 'Navigate to main dashboard' },
    {
      id: '2',
      title: 'Create New Campaign',
      type: 'action',
      subtitle: 'Start a new email campaign'
    },
    { id: '3', title: 'View Reports', type: 'action', subtitle: 'See performance metrics' },
    { id: '4', title: 'Settings', type: 'setting', subtitle: 'Configure preferences' },
    { id: '5', title: 'recent-campaign.json', type: 'file', subtitle: 'Modified 2 min ago' },
    { id: '6', title: 'inbox.csv', type: 'file', subtitle: 'Modified 1 hour ago' }
  ]

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    if (!query.trim()) {
      setResults(demoItems.slice(0, 5))
      return
    }
    const q = query.toLowerCase()
    const filtered = demoItems.filter(
      (item) => item.title.toLowerCase().includes(q) || item.subtitle?.toLowerCase().includes(q)
    )
    setResults(filtered)
  }, [query])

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
        paddingTop: '20vh',
        background: 'rgba(0,0,0,0.45)',
        backdropFilter: 'blur(6px)'
      }}
      onClick={onClose}
    >
      <div
        className="arix-card arix-window-enter"
        style={{ width: 520, maxHeight: 480, overflow: 'hidden', padding: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--arix-accent)"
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
            placeholder="Search files, actions, settings..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-primary)',
              fontSize: 14,
              outline: 'none'
            }}
          />
        </div>
        <div
          style={{ borderTop: '1px solid var(--arix-border)', maxHeight: 380, overflowY: 'auto' }}
        >
          {results.map((item, idx) => (
            <div
              key={item.id}
              onClick={() => {
                onSelect?.(item)
                onClose()
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 16px',
                cursor: 'pointer',
                background: 'transparent',
                transition: 'background 0.1s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <span
                style={{
                  color: 'var(--arix-text-secondary)',
                  display: 'flex',
                  width: 20,
                  justifyContent: 'center'
                }}
              >
                {item.icon || (item.type === 'file' ? '📄' : item.type === 'action' ? '⚡' : '⚙️')}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                  {item.title}
                </div>
                {item.subtitle && (
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {item.subtitle}
                  </div>
                )}
              </div>
              {item.type && <span className="arix-badge arix-badge-neutral">{item.type}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
