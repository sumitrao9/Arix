import React, { useState, useEffect } from 'react'
import { Monitor, Save, RotateCcw, LayoutGrid } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface StartupLayoutOption {
  id: string
  name: string
  description: string
  layout: any
}

const STARTUP_LAYOUTS: StartupLayoutOption[] = [
  { id: 'default', name: 'Default', description: 'Last used layout', layout: {} },
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Home workspace with sidebar',
    layout: { activeModule: 'home', rightPanelOpen: true, bottomPanelOpen: false }
  },
  {
    id: 'browser',
    name: 'Browser',
    description: 'Browser center focused',
    layout: { activeModule: 'browser', rightPanelOpen: true, bottomPanelOpen: false }
  },
  {
    id: 'crm',
    name: 'CRM',
    description: 'Leads and CRM focused',
    layout: { activeModule: 'leads', rightPanelOpen: true, bottomPanelOpen: false }
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean workspace, no panels',
    layout: { activeModule: 'home', rightPanelOpen: false, bottomPanelOpen: false }
  },
  {
    id: 'zen',
    name: 'Zen',
    description: 'Distraction-free mode',
    layout: { activeModule: 'home', rightPanelOpen: false, bottomPanelOpen: false, zenMode: 'zen' }
  }
]

export const StartupLayout: React.FC = () => {
  const [selectedLayout, setSelectedLayout] = useState(() => {
    try {
      return localStorage.getItem('arix-startup-layout') || 'default'
    } catch {
      return 'default'
    }
  })

  const handleSave = () => {
    localStorage.setItem('arix-startup-layout', selectedLayout)
  }

  const handleApply = (layout: StartupLayoutOption) => {
    setSelectedLayout(layout.id)
    if (layout.layout.activeModule) {
      useUIStore.getState().setActiveModule(layout.layout.activeModule as any)
    }
    if (layout.layout.rightPanelOpen !== undefined) {
      // Right panel state would be handled by the app
    }
  }

  return (
    <div style={{ padding: 12 }}>
      <h3
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: '#fff',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Monitor size={14} /> Custom Startup Layout
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {STARTUP_LAYOUTS.map((layout) => (
          <div
            key={layout.id}
            onClick={() => handleApply(layout)}
            style={{
              padding: 10,
              borderRadius: 6,
              cursor: 'pointer',
              background:
                selectedLayout === layout.id ? 'rgba(59,130,238,0.15)' : 'var(--arix-bg-surface)',
              border: `2px solid ${selectedLayout === layout.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <LayoutGrid
                size={12}
                color={
                  selectedLayout === layout.id ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
                }
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#fff' }}>{layout.name}</div>
                <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                  {layout.description}
                </div>
              </div>
              {selectedLayout === layout.id && (
                <span style={{ fontSize: 9, color: 'var(--arix-accent)' }}>Active</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleSave}
        style={{
          marginTop: 12,
          padding: '6px 12px',
          borderRadius: 4,
          fontSize: 10,
          cursor: 'pointer',
          background: '#3b82f6',
          border: 'none',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          gap: 4
        }}
      >
        <Save size={10} /> Save Startup Layout
      </button>
    </div>
  )
}
