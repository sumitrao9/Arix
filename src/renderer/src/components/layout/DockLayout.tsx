import React, { useEffect, useRef, useState } from 'react'
import { DockviewReact, DockviewReadyEvent, DockviewApi } from 'dockview-react'
import 'dockview-react/dist/styles/dockview.css'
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
  discoveryPanel: () => <DiscoveryPanel />,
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
    dockApi.addPanel({ id: 'home', component: 'defaultPanel', title: 'Workspace' })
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
