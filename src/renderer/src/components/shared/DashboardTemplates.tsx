import React, { useState } from 'react'
import { LayoutGrid, Save, RotateCcw, Copy, Trash2 } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface DashboardTemplate {
  id: string
  name: string
  description: string
  layout: { panels: string[]; ratio: number }
}

const TEMPLATES: DashboardTemplate[] = [
  {
    id: 'default',
    name: 'Default',
    description: 'Standard single-panel layout',
    layout: { panels: ['home'], ratio: 1 }
  },
  {
    id: 'split-vertical',
    name: 'Split Vertical',
    description: 'Two panels side by side',
    layout: { panels: ['home', 'browser'], ratio: 0.5 }
  },
  {
    id: 'split-horizontal',
    name: 'Split Horizontal',
    description: 'Two panels stacked',
    layout: { panels: ['home', 'leads'], ratio: 0.5 }
  },
  {
    id: 'triple',
    name: 'Triple Panel',
    description: 'Three panels with main focus',
    layout: { panels: ['home', 'browser', 'leads'], ratio: 0.6 }
  },
  {
    id: 'fullscreen',
    name: 'Fullscreen',
    description: 'Single panel full screen',
    layout: { panels: ['home'], ratio: 1 }
  },
  {
    id: 'crm-focus',
    name: 'CRM Focus',
    description: 'Leads and browser side by side',
    layout: { panels: ['leads', 'browser'], ratio: 0.5 }
  },
  {
    id: 'automation',
    name: 'Automation',
    description: 'Workflow and job queue layout',
    layout: { panels: ['automations', 'jobs'], ratio: 0.5 }
  },
  {
    id: 'research',
    name: 'Research',
    description: 'Discovery and enrichment layout',
    layout: { panels: ['discovery', 'enrichment'], ratio: 0.5 }
  }
]

export const DashboardTemplates: React.FC = () => {
  const [savedLayouts, setSavedLayouts] = useState<Record<string, any>>(() => {
    try {
      return JSON.parse(localStorage.getItem('arix-dashboard-templates') || '{}')
    } catch {
      return {}
    }
  })
  const [customName, setCustomName] = useState('')

  const saveTemplate = () => {
    if (!customName.trim()) return
    const currentLayout = {
      panels: ['home', 'browser'],
      ratio: 0.5
    }
    setSavedLayouts({ ...savedLayouts, [customName.trim()]: currentLayout })
    localStorage.setItem('arix-dashboard-templates', JSON.stringify(savedLayouts))
    setCustomName('')
  }

  const deleteTemplate = (name: string) => {
    const newLayouts = { ...savedLayouts }
    delete newLayouts[name]
    setSavedLayouts(newLayouts)
    localStorage.setItem('arix-dashboard-templates', JSON.stringify(newLayouts))
  }

  const applyTemplate = (template: DashboardTemplate) => {
    window.dispatchEvent(new CustomEvent('arix:apply-layout', { detail: template.layout }))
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
        <LayoutGrid size={14} /> Dashboard Templates
      </h3>

      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Template name..."
            style={{
              flex: 1,
              padding: '6px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 4,
              color: '#fff',
              fontSize: 11,
              outline: 'none'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveTemplate()
            }}
          />
          <button
            onClick={saveTemplate}
            style={{
              padding: '6px 10px',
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
            <Save size={10} /> Save Current
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: 6
        }}
      >
        {TEMPLATES.map((template) => (
          <div
            key={template.id}
            onClick={() => applyTemplate(template)}
            style={{
              padding: 10,
              borderRadius: 6,
              cursor: 'pointer',
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              transition: 'border-color 0.2s'
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff', marginBottom: 2 }}>
              {template.name}
            </div>
            <div style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
              {template.description}
            </div>
          </div>
        ))}

        {Object.entries(savedLayouts).map(([name, layout]) => (
          <div
            key={name}
            style={{
              padding: 10,
              borderRadius: 6,
              cursor: 'pointer',
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff' }}>{name}</div>
            <div style={{ display: 'flex', gap: 4, marginTop: 'auto' }}>
              <button
                onClick={() =>
                  applyTemplate({
                    id: name,
                    name,
                    description: 'Custom',
                    layout
                  } as DashboardTemplate)
                }
                style={{
                  flex: 1,
                  padding: '3px 6px',
                  borderRadius: 3,
                  fontSize: 9,
                  cursor: 'pointer',
                  background: 'rgba(59,130,238,0.15)',
                  border: 'none',
                  color: '#3b82f6'
                }}
              >
                Apply
              </button>
              <button
                onClick={() => deleteTemplate(name)}
                style={{
                  padding: '3px 6px',
                  borderRadius: 3,
                  fontSize: 9,
                  cursor: 'pointer',
                  background: 'rgba(239,68,68,0.15)',
                  border: 'none',
                  color: '#ef4444'
                }}
              >
                <Trash2 size={8} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
