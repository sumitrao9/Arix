import React, { useEffect, useState } from 'react'
import { useUIStore } from '../../stores/ui.store'
import { SHORTCUTS, comboLabel } from '../../lib/shortcuts'

export const KeyboardShortcutsModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const customShortcuts = useUIStore((s) => s.customShortcuts) as Record<string, string>

  useEffect(() => {
    const handleToggle = () => {
      const state = localStorage.getItem('arix-shortcuts-modal') === 'true'
      setIsOpen(state)
    }
    window.addEventListener('arix-shortcuts-toggle', handleToggle)
    return () => window.removeEventListener('arix-shortcuts-toggle', handleToggle)
  }, [])

  if (!isOpen) return null

  const shortcuts = SHORTCUTS.map((def) => ({
    keys: comboLabel(customShortcuts?.[def.id] || def.defaultCombo),
    action: def.label
  }))

  const handleClose = () => {
    localStorage.setItem('arix-shortcuts-modal', 'false')
    setIsOpen(false)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000
      }}
      onClick={handleClose}
    >
      <div
        style={{
          width: 480,
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          padding: 20
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16
          }}
        >
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff' }}>
            Keyboard Shortcuts Help Map
          </h3>
          <button
            onClick={handleClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              fontSize: 16
            }}
          >
            ✕
          </button>
        </div>
        <div
          style={{
            maxHeight: 320,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingRight: 4
          }}
        >
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.04)',
                borderRadius: 6
              }}
            >
              <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>{s.action}</span>
              <kbd
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 4,
                  padding: '2px 6px',
                  fontSize: 10,
                  color: '#fff',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  boxShadow: '0 1px 2px rgba(0,0,0,0.4)'
                }}
              >
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
