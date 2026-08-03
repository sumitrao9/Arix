import React, { useEffect, useState } from 'react'
import { useUIStore } from '../../stores/ui.store'

export const ZenMode: React.FC = () => {
  const { focusMode, setFocusMode } = useUIStore() as any
  const [isZen, setIsZen] = useState(false)

  useEffect(() => {
    const handler = () => {
      const zen = localStorage.getItem('arix-zen-mode') === 'true'
      setIsZen(zen)
      if (zen) {
        document.documentElement.setAttribute('data-zen-mode', 'true')
      } else {
        document.documentElement.removeAttribute('data-zen-mode')
      }
    }
    handler()
    window.addEventListener('arix:zen-toggle', handler)
    return () => window.removeEventListener('arix:zen-toggle', handler)
  }, [])

  const toggleZen = () => {
    const next = !isZen
    setIsZen(next)
    localStorage.setItem('arix-zen-mode', String(next))
    if (next) {
      document.documentElement.setAttribute('data-zen-mode', 'true')
    } else {
      document.documentElement.removeAttribute('data-zen-mode')
    }
    // Also activate focus mode when zen is on
    if (next && !focusMode) {
      setFocusMode(true)
    }
  }

  return (
    <>
      <button
        onClick={toggleZen}
        className={`arix-zen-btn ${isZen ? 'arix-zen-btn-active' : ''}`}
        title={isZen ? 'Exit Zen Mode (Ctrl+Shift+Z)' : 'Enter Zen Mode'}
        aria-label={isZen ? 'Exit Zen Mode' : 'Enter Zen Mode'}
        style={{
          position: 'fixed',
          bottom: 36,
          right: 16,
          zIndex: 9998,
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '1px solid var(--arix-border)',
          background: isZen ? 'var(--arix-accent)' : 'var(--arix-bg-elevated)',
          color: isZen ? '#fff' : 'var(--arix-text-secondary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isZen ? '0 4px 20px rgba(0,0,0,0.4)' : 'none',
          transition: 'all 0.2s ease',
          backdropFilter: 'blur(12px)'
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      </button>

      {/* Zen mode overlay - hides sidebar, right panel, bottom panel, status bar */}
      {isZen && (
        <div
          className="arix-zen-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9997,
            pointerEvents: 'none'
          }}
        />
      )}
    </>
  )
}
