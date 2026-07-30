import React from 'react'
import { Command } from 'cmdk'
import { useUIStore } from '../../stores/ui.store'

export const CommandPalette: React.FC = () => {
  const { commandPaletteOpen, setCommandPaletteOpen, setActiveModule, setThemeMode, themeMode } =
    useUIStore() as any

  if (!commandPaletteOpen) return null

  const run = (action: () => void) => {
    action()
    setCommandPaletteOpen(false)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: 100,
        zIndex: 9999
      }}
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        style={{
          width: 520,
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Palette">
          <Command.Input
            placeholder="Type a command or search..."
            style={{
              width: '100%',
              padding: '14px 16px',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--arix-text-primary)',
              borderBottom: '1px solid var(--arix-border)',
              fontSize: 14
            }}
          />
          <Command.List style={{ padding: 8, maxHeight: 300, overflowY: 'auto' }}>
            <Command.Empty
              style={{ padding: 12, color: 'var(--arix-text-secondary)', fontSize: 13 }}
            >
              No results found.
            </Command.Empty>
            <Command.Item
              onSelect={() => run(() => setActiveModule('home'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Go to Home (Ctrl+1)
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => setActiveModule('browser'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Go to Browse (Ctrl+2)
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => setActiveModule('automations'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Go to Leads & Automations
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => setActiveModule('files'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Go to Files (Ctrl+3)
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => setActiveModule('notes'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Go to Notes (Ctrl+4)
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => setActiveModule('settings'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Open Mail Accounts & Settings (Ctrl+5)
            </Command.Item>
            <Command.Item
              onSelect={() =>
                run(() => {
                  setActiveModule('automations')
                  console.log('Triggered dedupe')
                })
              }
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Trigger Lead Deduplication
            </Command.Item>
            <Command.Item
              onSelect={() =>
                run(() => {
                  setActiveModule('automations')
                  console.log('Triggered enrichment')
                })
              }
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Trigger Lead Enrichment
            </Command.Item>
            <Command.Item
              onSelect={() => run(() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark'))}
              style={{
                padding: '10px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                color: 'var(--arix-text-primary)'
              }}
            >
              Toggle Theme
            </Command.Item>
          </Command.List>
        </Command>
      </div>
    </div>
  )
}
