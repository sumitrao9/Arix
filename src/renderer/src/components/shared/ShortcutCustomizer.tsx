import React, { useState, useEffect } from 'react'
import { Keyboard, Save, X, RefreshCw, Copy, AlertCircle } from 'lucide-react'

interface CustomShortcut {
  id: string
  key: string
  description: string
  enabled: boolean
}

const DEFAULT_SHORTCUTS: CustomShortcut[] = [
  { id: 'global-search', key: 'CmdOrCtrl+K', description: 'Open global search', enabled: true },
  { id: 'new-tab', key: 'CmdOrCtrl+T', description: 'Open new tab', enabled: true },
  { id: 'close-tab', key: 'CmdOrCtrl+W', description: 'Close current tab', enabled: true },
  { id: 'reload', key: 'CmdOrCtrl+R', description: 'Reload page', enabled: true },
  { id: 'toggle-sidebar', key: 'CmdOrCtrl+B', description: 'Toggle sidebar', enabled: true },
  {
    id: 'toggle-downloads',
    key: 'CmdOrCtrl+D',
    description: 'Toggle downloads panel',
    enabled: true
  },
  { id: 'toggle-terminal', key: 'Ctrl+`', description: 'Toggle terminal', enabled: true },
  { id: 'focus-mode', key: 'F9', description: 'Toggle focus mode', enabled: true },
  { id: 'screenshot', key: 'CmdOrCtrl+Shift+S', description: 'Capture screenshot', enabled: true },
  { id: 'quick-navigate', key: 'CmdOrCtrl+P', description: 'Quick navigate to URL', enabled: true }
]

const MODIFIERS = ['CmdOrCtrl', 'Alt', 'Shift', 'Ctrl', 'Cmd']
const SPECIAL_KEYS = [
  'Enter',
  'Escape',
  'Tab',
  'Space',
  'Backspace',
  'Delete',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12'
]

export const ShortcutCustomizer: React.FC = () => {
  const [shortcuts, setShortcuts] = useState<CustomShortcut[]>(DEFAULT_SHORTCUTS)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [captureKey, setCaptureKey] = useState<string | null>(null)
  const [hasUnsaved, setHasUnsaved] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('arix-custom-shortcuts')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setShortcuts(parsed)
      } catch {}
    }

    const handleKeydown = (e: KeyboardEvent) => {
      if (editingId === null) return
      e.preventDefault()
      e.stopPropagation()

      const parts: string[] = []
      if (e.ctrlKey || e.metaKey)
        parts.push(e.ctrlKey && e.metaKey ? 'CmdOrCtrl' : e.metaKey ? 'Cmd' : 'Ctrl')
      if (e.altKey) parts.push('Alt')
      if (e.shiftKey) parts.push('Shift')

      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key
      if (key && !['Control', 'Alt', 'Shift', 'Meta'].includes(key)) {
        parts.push(key)
      }

      const combo = parts.join('+')
      if (combo) {
        setCaptureKey(combo)
      }
    }

    if (editingId !== null) {
      document.addEventListener('keydown', handleKeydown, true)
    }
    return () => document.removeEventListener('keydown', handleKeydown, true)
  }, [editingId])

  const startEditing = (id: string) => {
    setEditingId(id)
    setCaptureKey(null)
  }

  const confirmEdit = () => {
    if (editingId !== null && captureKey) {
      setShortcuts(shortcuts.map((s) => (s.id === editingId ? { ...s, key: captureKey } : s)))
      setHasUnsaved(true)
    }
    setEditingId(null)
    setCaptureKey(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setCaptureKey(null)
  }

  const saveChanges = () => {
    localStorage.setItem('arix-custom-shortcuts', JSON.stringify(shortcuts))
    setHasUnsaved(false)
  }

  const resetDefaults = () => {
    if (confirm('Reset all shortcuts to defaults?')) {
      setShortcuts(DEFAULT_SHORTCUTS)
      setHasUnsaved(true)
    }
  }

  const toggleEnabled = (id: string) => {
    setShortcuts(shortcuts.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)))
    setHasUnsaved(true)
  }

  return (
    <div
      style={{
        padding: 16,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div style={{ marginBottom: 12, flexShrink: 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4
          }}
        >
          <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
            <Keyboard size={13} style={{ marginRight: 6 }} /> Keyboard Shortcuts
          </h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={resetDefaults}
              style={{
                padding: '4px 8px',
                background: 'transparent',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: 'var(--arix-text-secondary)',
                fontSize: 10,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <RefreshCw size={10} /> Reset
            </button>
            <button
              onClick={saveChanges}
              disabled={!hasUnsaved}
              style={{
                padding: '4px 10px',
                background: 'var(--arix-accent)',
                border: 'none',
                borderRadius: 4,
                color: 'var(--arix-on-accent)',
                fontSize: 10,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                opacity: hasUnsaved ? 1 : 0.5
              }}
            >
              <Save size={10} /> Save
            </button>
          </div>
        </div>
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
          Customize keyboard shortcuts. Press any key combination in the input field to capture it.
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          overflow: 'hidden'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Action
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Shortcut
              </th>
              <th
                style={{
                  padding: '6px 8px',
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 600
                }}
              >
                Enabled
              </th>
            </tr>
          </thead>
          <tbody>
            {shortcuts.map((s) => (
              <tr key={s.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                <td
                  style={{
                    padding: '8px',
                    color: 'var(--arix-text-primary)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {s.description}
                </td>
                <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                  {editingId === s.id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <code
                        style={{
                          padding: '4px 8px',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 4,
                          color: 'var(--arix-text-primary)',
                          fontSize: 10,
                          minWidth: 120
                        }}
                      >
                        {captureKey || s.key}
                      </code>
                      <button
                        onClick={confirmEdit}
                        disabled={!captureKey}
                        style={{
                          padding: 2,
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 3,
                          color: 'var(--arix-success)',
                          cursor: 'pointer',
                          opacity: captureKey ? 1 : 0.5
                        }}
                        title="Confirm"
                      >
                        <Copy size={10} />
                      </button>
                      <button
                        onClick={cancelEdit}
                        style={{
                          padding: 2,
                          background: 'transparent',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 3,
                          color: 'var(--arix-text-secondary)',
                          cursor: 'pointer'
                        }}
                        title="Cancel"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <kbd
                        style={{
                          padding: '3px 8px',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--arix-border)',
                          borderRadius: 3,
                          color: 'var(--arix-text-secondary)',
                          fontSize: 9
                        }}
                      >
                        {s.key}
                      </kbd>
                      <button
                        onClick={() => startEditing(s.id)}
                        style={{
                          padding: 2,
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--arix-text-secondary)',
                          cursor: 'pointer',
                          fontSize: 9,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Edit shortcut"
                      >
                        <Keyboard size={10} />
                      </button>
                    </div>
                  )}
                </td>
                <td style={{ padding: '8px', textAlign: 'center' }}>
                  <button
                    onClick={() => toggleEnabled(s.id)}
                    style={{
                      width: 24,
                      height: 14,
                      borderRadius: 7,
                      border: 'none',
                      cursor: 'pointer',
                      background: s.enabled ? 'var(--arix-accent)' : 'var(--arix-border)',
                      position: 'relative'
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: 'var(--arix-on-accent)',
                        top: 2,
                        left: s.enabled ? 12 : 2,
                        transition: 'all 0.2s'
                      }}
                    />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hasUnsaved && (
        <div
          style={{
            marginTop: 8,
            padding: 6,
            background: 'rgba(251,191,36,0.1)',
            border: '1px solid rgba(251,191,36,0.3)',
            borderRadius: 6,
            fontSize: 10,
            color: 'var(--arix-warning)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            flexShrink: 0
          }}
        >
          <AlertCircle size={10} /> You have unsaved changes. Click Save to apply.
        </div>
      )}
    </div>
  )
}
