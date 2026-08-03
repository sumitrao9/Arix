import React from 'react'
import { Keyboard } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface KeyboardShortcutHintsProps {
  shortcuts?: Record<string, string>
}

const DEFAULT_SHORTCUTS: Record<string, string> = {
  'Ctrl+K': 'Command palette',
  Space: 'Quick Look / Preview file',
  Tab: 'Cycle view mode',
  'Ctrl+F': 'Search files',
  'Ctrl+N': 'New folder',
  Delete: 'Delete selected',
  'Ctrl+Z': 'Undo',
  'Ctrl+Y': 'Redo',
  F2: 'Rename',
  'Ctrl+C': 'Copy',
  'Ctrl+V': 'Paste',
  'Ctrl+A': 'Select all',
  Escape: 'Close / Deselect'
}

export const KeyboardShortcutHints: React.FC<KeyboardShortcutHintsProps> = ({
  shortcuts = DEFAULT_SHORTCUTS
}) => {
  const customShortcuts = useUIStore((s) => s.customShortcuts)
  const mergedShortcuts = { ...DEFAULT_SHORTCUTS, ...customShortcuts }

  return (
    <div style={{ padding: '8px 12px' }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--arix-text-secondary)',
          marginBottom: 6,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          display: 'flex',
          alignItems: 'center',
          gap: 4
        }}
      >
        <Keyboard size={10} /> Keyboard Shortcuts
      </div>
      {Object.entries(mergedShortcuts).map(([key, desc]) => (
        <div
          key={key}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '2px 0',
            fontSize: 10
          }}
        >
          <span style={{ color: 'var(--arix-text-secondary)' }}>{String(desc)}</span>
          <kbd
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid var(--arix-border)',
              borderRadius: 3,
              padding: '1px 5px',
              fontSize: 9,
              fontFamily: 'monospace',
              color: 'var(--arix-text-primary)'
            }}
          >
            {key}
          </kbd>
        </div>
      ))}
    </div>
  )
}
