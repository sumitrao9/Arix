import React, { useEffect, useRef, useState } from 'react'
import { DockviewReact, DockviewReadyEvent, DockviewApi } from 'dockview-react'
import 'dockview-react/dist/styles/dockview.css'
import { LayoutGrid } from 'lucide-react'
import { BrowserPanel } from '../../modules/browser/BrowserPanel'
import { SettingsPanel } from '../../modules/settings/SettingsPanel'
import { DashboardPanel } from '../../modules/dashboard/DashboardPanel'
import { FilesPanel } from '../../modules/files/FilesPanel'
import { NotesPanel } from '../../modules/notes/NotesPanel'
import { TerminalView } from '../TerminalView'
import { EditorView } from '../EditorView'
import { WhiteboardView } from '../WhiteboardView'
import { LiveWorkers, BackgroundJobs } from '../../modules/dashboard/Widgets'
import { AutomationsPanel } from '../../modules/automations/AutomationsPanel'
import { LeadsPanel } from '../../modules/leads/LeadsPanel'
import { DiscoveryPanel } from '../../modules/discovery/DiscoveryPanel'
import { EnrichmentPanel } from '../../modules/enrichment/EnrichmentPanel'
import { CampaignsPanel } from '../../modules/campaigns/CampaignsPanel'
import { DedupePanel } from '../../modules/dedupe/DedupePanel'
import { JobsPanel } from '../../modules/jobs/JobsPanel'
import { ReportsPanel } from '../../modules/reports/ReportsPanel'
import { EmailAccountsPanel } from '../../modules/email-accounts/EmailAccountsPanel'
import { AssetManagerPanel } from '../../modules/assets/AssetManagerPanel'
import { PluginMarketplacePanel } from '../../modules/plugins/PluginMarketplacePanel'
import { GitPanel } from '../../modules/git/GitPanel'
import { useUIStore } from '../../stores/ui.store'

const PANEL_MAP: Record<string, { component: string; title: string }> = {
  home: { component: 'defaultPanel', title: 'Workspace' },
  browser: { component: 'browserPanel', title: '🌐 Browser' },
  leads: { component: 'leadsPanel', title: '👥 Leads / CRM' },
  discovery: { component: 'discoveryPanel', title: '🔍 Discovery & Crawler' },
  enrichment: { component: 'enrichmentPanel', title: '✨ Enrichment' },
  campaigns: { component: 'campaignsPanel', title: '📨 Outreach Campaigns' },
  dedupe: { component: 'dedupePanel', title: '🔀 AI Deduplication' },
  automations: { component: 'automationsPanel', title: '⚡ Visual Automations' },
  jobs: { component: 'jobsPanel', title: '⏰ Job Scheduler' },
  reports: { component: 'reportsPanel', title: '📊 Analytics' },
  'email-accounts': { component: 'emailAccountsPanel', title: '📧 Smart Inbox' },
  settings: { component: 'settingsPanel', title: '⚙️ Settings' },
  files: { component: 'filesPanel', title: '📁 Files' },
  notes: { component: 'notesPanel', title: '📝 Notes' },
  terminal: { component: 'terminalPanel', title: '> Terminal' },
  editor: { component: 'editorPanel', title: '{ } Editor' },
  whiteboard: { component: 'whiteboardPanel', title: '🎨 Whiteboard' },
  assets: { component: 'assetsPanel', title: '🗂️ Asset Manager' },
  plugins: { component: 'pluginsPanel', title: '🔌 Plugin Marketplace' },
  git: { component: 'gitPanel', title: '🌿 Git' }
}

const components = {
  defaultPanel: () => <DashboardPanel />,
  browserPanel: () => <BrowserPanel />,
  settingsPanel: () => <SettingsPanel />,
  filesPanel: () => <FilesPanel />,
  notesPanel: () => <NotesPanel />,
  terminalPanel: () => <TerminalView />,
  editorPanel: () => <EditorView />,
  whiteboardPanel: () => <WhiteboardView />,
  liveWorkersPanel: () => <LiveWorkers />,
  bgJobsPanel: () => <BackgroundJobs />,
  automationsPanel: () => <AutomationsPanel />,
  leadsPanel: () => <LeadsPanel />,
  enrichmentPanel: () => <EnrichmentPanel />,
  campaignsPanel: () => <CampaignsPanel />,
  dedupePanel: () => <DedupePanel />,
  jobsPanel: () => <JobsPanel />,
  reportsPanel: () => <ReportsPanel />,
  emailAccountsPanel: () => <EmailAccountsPanel />,
  assetsPanel: () => <AssetManagerPanel />,
  pluginsPanel: () => <PluginMarketplacePanel />,
  gitPanel: () => <GitPanel />
}

export const DockLayout: React.FC = () => {
  const [api, setApi] = useState<DockviewApi | null>(null)
  const { activeModule, themeMode } = useUIStore()
  const skipInitialRef = useRef(true)

  const onReady = (event: DockviewReadyEvent) => {
    const dockApi = event.api
    setApi(dockApi)

    // Restore layout session state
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

    // Auto-save changes on layout updates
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
    const existing = api.getPanel(activeModule)
    if (existing) {
      existing.api.setActive()
    } else {
      const def = PANEL_MAP[activeModule]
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
        title: '🌐 Browser',
        position: { direction: 'right' }
      })
    } else if (preset === 'sales') {
      api.addPanel({ id: 'leads', component: 'leadsPanel', title: '👥 Leads / CRM' })
      api.addPanel({
        id: 'campaigns',
        component: 'campaignsPanel',
        title: '📨 Outreach Campaigns',
        position: { direction: 'right' }
      })
      api.addPanel({
        id: 'email-accounts',
        component: 'emailAccountsPanel',
        title: '📧 Smart Inbox',
        position: { direction: 'below' }
      })
    } else if (preset === 'automation') {
      api.addPanel({
        id: 'automations',
        component: 'automationsPanel',
        title: '⚡ Visual Automations'
      })
      api.addPanel({
        id: 'jobs',
        component: 'jobsPanel',
        title: '⏰ Job Scheduler',
        position: { direction: 'right' }
      })
    } else if (preset === 'research') {
      api.addPanel({ id: 'browser', component: 'browserPanel', title: '🌐 Browser' })
      api.addPanel({
        id: 'notes',
        component: 'notesPanel',
        title: '📝 Notes',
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
        <LayoutGrid size={13} color="#a09cbb" />
        <span style={{ fontSize: '11px', color: '#a09cbb', fontWeight: 600 }}>
          Workspace Layout:
        </span>
        <select
          onChange={(e) => applyPreset(e.target.value)}
          defaultValue="default"
          style={{
            background: 'transparent',
            border: 'none',
            color: '#fff',
            fontSize: '11px',
            fontWeight: 500,
            outline: 'none',
            cursor: 'pointer'
          }}
        >
          <option value="default" style={{ background: '#1e1a2f', color: '#fff' }}>
            Default Layout
          </option>
          <option value="sales" style={{ background: '#1e1a2f', color: '#fff' }}>
            Sales CRM
          </option>
          <option value="automation" style={{ background: '#1e1a2f', color: '#fff' }}>
            Automations
          </option>
          <option value="research" style={{ background: '#1e1a2f', color: '#fff' }}>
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
          minHeight: 0
        }}
      >
        <DockviewReact
          components={components}
          onReady={onReady}
          className={themeMode === 'dark' ? 'dockview-theme-dark' : 'dockview-theme-light'}
        />
      </div>
    </div>
  )
}
