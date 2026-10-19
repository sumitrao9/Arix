import React, { useEffect, useRef, useState } from 'react'
import { DockviewReact, DockviewReadyEvent, DockviewApi } from 'dockview-react'
import 'dockview-react/dist/styles/dockview.css'
import { LayoutGrid } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { getPanelMap, getDockComponents, MODULES } from '../../shell/module-registry'

const panelMap = getPanelMap()
const components = getDockComponents()
const nonCenterModuleIds = new Set(
  MODULES.filter((m) => m.region === 'right' || m.region === 'bottom').map((m) => m.id)
)

export const DockLayout: React.FC = () => {
  const [api, setApi] = useState<DockviewApi | null>(null)
  const { activeModule, themeMode } = useUIStore()
  const skipInitialRef = useRef(true)

  const onReady = (event: DockviewReadyEvent) => {
    const dockApi = event.api
    setApi(dockApi)

    const saved = localStorage.getItem('arix-dockview-session')
    if (saved) {
      try {
        dockApi.fromJSON(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to restore dock layout session:', e)
        dockApi.addPanel({ id: 'home', component: 'defaultPanel', title: 'Workspace' })
      }
    } else {
      dockApi.addPanel({ id: 'home', component: 'defaultPanel', title: 'Workspace' })
    }

    dockApi.onDidLayoutChange(() => {
      try {
        const layout = dockApi.toJSON()
        localStorage.setItem('arix-dockview-session', JSON.stringify(layout))
      } catch (e) {
        console.error('Failed to save layout change:', e)
      }
    })

    dockApi.onDidActivePanelChange((event) => {
      if (event.panel?.id) {
        useUIStore.getState().setActiveModule(event.panel.id as any)
      }
    })
  }

  useEffect(() => {
    if (!api || !activeModule) return
    if (skipInitialRef.current) {
      skipInitialRef.current = false
      return
    }
    if (nonCenterModuleIds.has(activeModule)) return
    const existing = api.getPanel(activeModule)
    if (existing) {
      existing.api.setActive()
    } else {
      const def = panelMap[activeModule]
      if (!def) return
      api.addPanel({ id: activeModule, component: def.component, title: def.title })
    }
  }, [activeModule, api])

  const applyPreset = (preset: string) => {
    if (!api) return
    api.panels.forEach((p) => api.removePanel(p))

    if (preset === 'default') {
      api.addPanel({ id: 'home', component: 'defaultPanel', title: 'Workspace' })
      api.addPanel({
        id: 'browser',
        component: 'browserPanel',
        title: 'Browser',
        position: { direction: 'right' }
      })
    } else if (preset === 'sales') {
      api.addPanel({ id: 'leads', component: 'leadsPanel', title: 'Leads / CRM' })
      api.addPanel({
        id: 'campaigns',
        component: 'campaignsPanel',
        title: 'Campaigns',
        position: { direction: 'right' }
      })
      api.addPanel({
        id: 'email-accounts',
        component: 'emailAccountsPanel',
        title: 'Email Inbox',
        position: { direction: 'below' }
      })
    } else if (preset === 'automation') {
      api.addPanel({
        id: 'automations',
        component: 'automationsPanel',
        title: 'Workflows'
      })
      api.addPanel({
        id: 'jobs',
        component: 'jobsPanel',
        title: 'Job Queue',
        position: { direction: 'right' }
      })
    } else if (preset === 'research') {
      api.addPanel({ id: 'browser', component: 'browserPanel', title: 'Browser' })
      api.addPanel({
        id: 'notes',
        component: 'notesPanel',
        title: 'Notes',
        position: { direction: 'right' }
      })
    }
  }

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        position: 'relative',
        background: 'transparent',
        minWidth: 0,
        minHeight: 0
      }}
    >
      {/* Floating Layout Preset Toolbar */}
      <div
        style={{
          position: 'absolute',
          top: 16,
          right: 24,
          zIndex: 99,
          background: 'rgba(30, 26, 47, 0.75)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '8px',
          padding: '4px 10px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.3)'
        }}
      >
        <LayoutGrid size={13} color="var(--arix-text-secondary)" />
        <span style={{ fontSize: '11px', color: 'var(--arix-text-secondary)', fontWeight: 600 }}>
          Workspace Layout:
        </span>
        <select
          onChange={(e) => applyPreset(e.target.value)}
          defaultValue="default"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-primary)',
            fontSize: '11px',
            fontWeight: 500,
            outline: 'none',
            cursor: 'pointer'
          }}
        >
          <option
            value="default"
            style={{ background: 'var(--arix-elevated-solid)', color: 'var(--arix-text-primary)' }}
          >
            Default Layout
          </option>
          <option
            value="sales"
            style={{ background: 'var(--arix-elevated-solid)', color: 'var(--arix-text-primary)' }}
          >
            Sales CRM
          </option>
          <option
            value="automation"
            style={{ background: 'var(--arix-elevated-solid)', color: 'var(--arix-text-primary)' }}
          >
            Automations
          </option>
          <option
            value="research"
            style={{ background: 'var(--arix-elevated-solid)', color: 'var(--arix-text-primary)' }}
          >
            Research Workspace
          </option>
        </select>
      </div>

      <div
        style={{
          position: 'absolute',
          inset: 8,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          border: '1px solid var(--arix-border)',
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div style={{ flex: 1, minHeight: 0 }}>
          <DockviewReact
            components={components}
            onReady={onReady}
            className={themeMode === 'dark' ? 'dockview-theme-dark' : 'dockview-theme-light'}
          />
        </div>
      </div>
    </div>
  )
}
