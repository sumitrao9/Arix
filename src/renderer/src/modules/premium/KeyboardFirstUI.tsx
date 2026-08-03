import React, { useState, useEffect, useCallback } from 'react'

interface KeyboardFirstUIProps {
  children: React.ReactNode
  shortcuts?: Array<{ key: string; label: string; action: () => void }>
}

export const KeyboardFirstUI: React.FC<KeyboardFirstUIProps> = ({ children, shortcuts = [] }) => {
  const [activeShortcut, setActiveShortcut] = useState<string | null>(null)
  const [focusedIndex, setFocusedIndex] = useState(0)

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveShortcut(null)
      if (e.key === 'Tab') {
        e.preventDefault()
        setFocusedIndex((i) => (i + 1) % 10)
      }
      shortcuts.forEach((s) => {
        if (s.key.toLowerCase() === e.key.toLowerCase() && (e.metaKey || e.ctrlKey)) {
          e.preventDefault()
          s.action()
          setActiveShortcut(s.key)
          setTimeout(() => setActiveShortcut(null), 1500)
        }
      })
    },
    [shortcuts]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  return (
    <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {children}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 6,
          padding: '6px 10px',
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(12px)',
          borderRadius: 10,
          border: '1px solid var(--arix-border)',
          zIndex: 100
        }}
      >
        {shortcuts.map((s) => (
          <div
            key={s.key}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 8px',
              borderRadius: 5,
              background: activeShortcut === s.key ? 'var(--arix-accent)' : 'var(--arix-bg-hover)',
              color: activeShortcut === s.key ? '#fff' : 'var(--arix-text-secondary)',
              fontSize: 10,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onClick={s.action}
          >
            <span style={{ fontSize: 8, fontWeight: 700, opacity: 0.8 }}>⌘</span>
            <span>{s.key}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
