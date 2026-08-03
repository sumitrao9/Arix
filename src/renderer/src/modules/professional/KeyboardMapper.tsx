import React, { useState } from 'react'

interface KeyBinding {
  action: string
  key: string
  accelerator: string
}

export const KeyboardMapper: React.FC = () => {
  const [bindings, setBindings] = useState<KeyBinding[]>([
    { action: 'Global Search', key: 'Cmd+K', accelerator: 'Command+K' },
    { action: 'Save', key: 'Cmd+S', accelerator: 'Command+S' },
    { action: 'New Email', key: 'Cmd+N', accelerator: 'Command+N' },
    { action: 'Toggle Sidebar', key: 'Cmd+B', accelerator: 'Command+B' }
  ])

  const updateBinding = (index: number, accelerator: string) => {
    setBindings((b) => b.map((item, i) => (i === index ? { ...item, accelerator } : item)))
  }

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--arix-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}
      >
        Keyboard Shortcuts
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {bindings.map((binding, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 0',
              borderBottom: '1px solid rgba(255,255,255,0.04)'
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--arix-text-primary)' }}>
              {binding.action}
            </span>
            <kbd
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                padding: '2px 8px',
                fontSize: 11,
                fontFamily: 'monospace',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer'
              }}
              onClick={() => updateBinding(i, 'Press keys...')}
            >
              {binding.accelerator}
            </kbd>
          </div>
        ))}
      </div>
    </div>
  )
}
