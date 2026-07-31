import React, { useEffect, useState } from 'react'

export const KeyboardShortcutsModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const handleToggle = () => {
      const state = localStorage.getItem('arix-shortcuts-modal') === 'true'
      setIsOpen(state)
    }
    window.addEventListener('arix-shortcuts-toggle', handleToggle)
    return () => window.removeEventListener('arix-shortcuts-toggle', handleToggle)
  }, [])

  if (!isOpen) return null

  const shortcuts = [
    { keys: 'Ctrl + K', action: 'Toggle Global Command Palette search' },
    { keys: '?', action: 'Toggle keyboard shortcuts help modal (this view)' },
    { keys: 'Ctrl + 1', action: 'Go to Dashboard / Workspace Home' },
    { keys: 'Ctrl + 2', action: 'Go to Outreach Email Inbox' },
    { keys: 'Ctrl + 3', action: 'Go to Leads & CRM list' },
    { keys: 'Ctrl + 4', action: 'Go to Outreach Campaigns' },
    { keys: 'Ctrl + 5', action: 'Go to Lead Discovery Google Maps crawler' },
    { keys: 'Ctrl + 6', action: 'Go to Lead Enrichment Engine panel' },
    { keys: 'Ctrl + 7', action: 'Go to Workflow Automation visual whiteboard' },
    { keys: 'Ctrl + 8', action: 'Go to Background Job Queue monitor' },
    { keys: 'Ctrl + 9', action: 'Go to Isolated Web Browser' },
    { keys: 'Ctrl + Shift + S', action: 'Force sync all connected IMAP accounts' },
    { keys: 'Ctrl + D', action: 'Bookmark current page in browser' },
    { keys: 'Ctrl + R', action: 'Reload active tab webpage in browser' },
    { keys: 'Ctrl + PageDown / PageUp', action: 'Switch to next or previous browser tab' },
    { keys: 'F12 / Ctrl+Shift+I', action: 'Toggle Chromium Inspector DevTools' }
  ]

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
