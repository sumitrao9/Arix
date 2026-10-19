import React, { useState, useEffect } from 'react'
import { Palette, Save, RotateCcw } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { useWorkspaceStore } from '../../stores/workspace.store'

export const PerWorkspaceThemes: React.FC = () => {
  const { activeModule, setThemeMode, themeMode } = useUIStore()
  const { activeWorkspaceId, workspaces } = useWorkspaceStore()
  const [workspaceThemes, setWorkspaceThemes] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('arix-workspace-themes') || '{}')
    } catch {
      return {}
    }
  })

  const currentTheme = workspaceThemes[activeWorkspaceId || 'default'] || themeMode

  const handleThemeChange = (theme: string) => {
    const workspaceId = activeWorkspaceId || 'default'
    const updated = { ...workspaceThemes, [workspaceId]: theme }
    setWorkspaceThemes(updated)
    localStorage.setItem('arix-workspace-themes', JSON.stringify(updated))
    setThemeMode(theme as any)
  }

  return (
    <div style={{ padding: 12 }}>
      <h3
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          marginBottom: 4,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Palette size={14} /> Per-Workspace Themes
      </h3>
      <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginBottom: 12 }}>
        Workspace: {workspaces.find((w) => w.id === activeWorkspaceId)?.name || 'Default'}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
        {(['dark', 'light', 'high-contrast', 'auto'] as const).map((theme) => (
          <button
            key={theme}
            onClick={() => handleThemeChange(theme)}
            style={{
              padding: 10,
              borderRadius: 6,
              cursor: 'pointer',
              background:
                currentTheme === theme ? 'rgba(59,130,238,0.15)' : 'var(--arix-bg-surface)',
              border: `2px solid ${currentTheme === theme ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
              color: 'var(--arix-text-primary)',
              fontSize: 11,
              fontWeight: currentTheme === theme ? 600 : 400,
              textTransform: 'capitalize',
              transition: 'all 0.2s'
            }}
          >
            {theme}
          </button>
        ))}
      </div>

      <div
        style={{
          marginTop: 12,
          padding: 8,
          background: 'var(--arix-bg-surface)',
          borderRadius: 6,
          border: '1px solid var(--arix-border)'
        }}
      >
        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginBottom: 4 }}>
          All Workspaces
        </div>
        {workspaces.map((ws) => {
          const wsTheme = workspaceThemes[ws.id] || 'default'
          return (
            <div
              key={ws.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '4px 0',
                borderBottom: '1px solid rgba(255,255,255,0.03)'
              }}
            >
              <span style={{ fontSize: 10, color: 'var(--arix-text-primary)', flex: 1 }}>
                {ws.name}
              </span>
              <span
                style={{
                  fontSize: 9,
                  color: 'var(--arix-text-secondary)',
                  textTransform: 'capitalize'
                }}
              >
                {wsTheme}
              </span>
              <select
                value={wsTheme}
                onChange={(e) => {
                  const updated = { ...workspaceThemes, [ws.id]: e.target.value }
                  setWorkspaceThemes(updated)
                  localStorage.setItem('arix-workspace-themes', JSON.stringify(updated))
                }}
                style={{
                  padding: '2px 4px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 3,
                  color: 'var(--arix-text-primary)',
                  fontSize: 9,
                  outline: 'none'
                }}
              >
                <option value="default">Default</option>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="high-contrast">High Contrast</option>
                <option value="auto">Auto</option>
              </select>
            </div>
          )
        })}
      </div>
    </div>
  )
}
