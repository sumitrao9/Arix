import React, { useState } from 'react'
import { Palette, ShieldAlert, Database } from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { WorkspaceSwitcher } from '../premium/WorkspaceSwitcher'
import { ActivityBar } from '../premium/ActivityBar'
import { ArcSidebar } from '../premium/ArcSidebar'
import { ActivityCenter } from '../premium/ActivityCenter'
import { QuickActions } from '../premium/QuickActions'
import { FloatingDock } from '../premium/FloatingDock'
import { SnapLayouts } from '../premium/SnapLayouts'
import { SidePanels } from '../premium/SidePanels'
import { CustomWorkspace } from '../premium/CustomWorkspace'
import { DashboardBuilder } from '../premium/DashboardBuilder'
import { WindowSync } from '../premium/WindowSync'
import { Recommendations } from '../premium/Recommendations'
import { RecentItems } from '../premium/RecentItems'
import { AIReadyHooks } from '../premium/AIReadyHooks'
import { StartupWorkflows } from '../premium/StartupWorkflows'
import { KeyboardFirstUI } from '../premium/KeyboardFirstUI'
import { QuickLook } from '../premium/QuickLook'
import { SpotlightSearch } from '../premium/SpotlightSearch'
import { SlashCommands } from '../premium/SlashCommands'
import { GlobalCommandPalette } from '../../components/shared/GlobalCommandPalette'

/**
 * The "Workspace" tab of Settings -- a showcase of premium shell widgets
 * (dock, sidebar, snap layouts, command palette, ...) wired to demo data
 * rather than the rest of Settings' real state.
 *
 * Split out of SettingsPanel.tsx (previously ~360 lines inline in a
 * 3,100-line file) so this widget showcase only downloads when a user
 * actually opens the Workspace tab, not just because they opened Settings.
 * Every value used here was confirmed to be referenced nowhere else in
 * SettingsPanel before extraction; the two exceptions (activeTab,
 * setActiveTab) are passed in as props since they're Settings' own tab state.
 */
export function SettingsWorkspaceTab({
  activeTab,
  setActiveTab
}: {
  activeTab: string
  setActiveTab: (tab: any) => void
}): React.ReactElement {
  const setActiveModule = useUIStore((s) => s.setActiveModule)

  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [snapOpen, setSnapOpen] = useState(false)
  const [slashOpen, setSlashOpen] = useState(false)
  const [quickLookOpen, setQuickLookOpen] = useState(false)
  const [premiumPaletteOpen, setPremiumPaletteOpen] = useState(false)

  const noop = () => {}

  const demoQuickActions = [
    {
      id: '1',
      title: 'New Lead',
      description: 'Create a new lead entry',
      shortcut: '⌘N',
      onExecute: noop
    },
    {
      id: '2',
      title: 'Run Scraper',
      description: 'Execute a crawl job',
      shortcut: '⌘R',
      onExecute: noop
    },
    {
      id: '3',
      title: 'Export Data',
      description: 'Export table to CSV',
      shortcut: '⌘E',
      onExecute: noop
    }
  ]
  const demoActivityEvents = [
    {
      id: '1',
      type: 'notification' as const,
      title: 'Crawl complete',
      description: 'Finished 42 pages',
      timestamp: new Date()
    },
    {
      id: '2',
      type: 'error' as const,
      title: 'IMAP timeout',
      description: 'Retry scheduled',
      timestamp: new Date(),
      read: false
    }
  ] as any
  const demoDockItems = [
    { id: '1', label: 'Dashboard', onClick: () => setActiveModule('home') },
    { id: '2', label: 'Browser', onClick: () => setActiveModule('browser') },
    { id: '3', label: 'Leads', onClick: () => setActiveModule('leads') }
  ]
  const demoSidebarItems = [
    { id: 'dashboard', label: 'Dashboard', onClick: () => setActiveModule('home') },
    { id: 'browser', label: 'Browser', onClick: () => setActiveModule('browser') },
    { id: 'leads', label: 'Leads', onClick: () => setActiveModule('leads') }
  ]
  const demoActivityBarItems = [
    {
      id: 'home',
      title: 'Dashboard',
      icon: <Palette size={12} />,
      active: activeTab === 'appearance',
      onClick: () => setActiveTab('appearance')
    },
    {
      id: 'rules',
      title: 'Rules',
      icon: <ShieldAlert size={12} />,
      onClick: () => setActiveTab('rules')
    },
    {
      id: 'db',
      title: 'Database',
      icon: <Database size={12} />,
      onClick: () => setActiveTab('database')
    }
  ] as any
  const demoRecommendations = [
    {
      id: '1',
      title: 'Add Phone Enrichment',
      description: 'Enrich 12 leads missing phone numbers',
      score: 92,
      reason: 'High impact'
    },
    {
      id: '2',
      title: 'Start Warm-up',
      description: 'Begin domain warm-up sequence',
      score: 76,
      reason: 'Recommended'
    }
  ]
  const demoRecentItems = [
    {
      id: '1',
      title: 'Dashboard View',
      subtitle: 'Home module',
      timestamp: new Date(),
      type: 'command' as const
    },
    { id: '2', title: 'leads.csv', subtitle: 'File', timestamp: new Date(), type: 'file' as const }
  ]
  const demoAIHooks = [
    {
      id: '1',
      label: 'Enrich Selected Lead',
      description: 'Run AI enrichment',
      status: 'ready' as const,
      onExecute: noop
    },
    {
      id: '2',
      label: 'Write Campaign Copy',
      description: 'Generate email copy',
      status: 'idle' as const,
      onExecute: noop
    }
  ]
  const demoWindows = [
    {
      id: 'main',
      title: 'Arix',
      size: { width: 1280, height: 800 },
      position: { x: 100, y: 100 },
      focused: true,
      syncing: false
    },
    {
      id: 'browser',
      title: 'Browser Window',
      size: { width: 800, height: 600 },
      position: { x: 400, y: 200 },
      focused: false,
      syncing: false
    }
  ]
  const demoSidePanels = []
  const demoCustomLayouts = [
    {
      id: '1',
      name: 'Focus',
      panels: [{ type: 'browser', position: 'right', width: 400 }],
      theme: 'dark'
    },
    {
      id: '2',
      name: 'CRM',
      panels: [{ type: 'leads', position: 'left', width: 320 }],
      theme: 'dark'
    }
  ] as any
  const demoDashboardWidgets = [
    { id: '1', type: 'chart' as const, title: 'Revenue', x: 0, y: 0, w: 4, h: 2 },
    { id: '2', type: 'stats' as const, title: 'Leads', x: 4, y: 0, w: 2, h: 2 }
  ]
  const demoWorkspaces = [
    { id: '1', name: 'Default', color: 'var(--arix-info)' },
    { id: '2', name: 'Sales', color: 'var(--arix-success)' },
    { id: '3', name: 'Data', color: '#a855f7' }
  ]
  const demoWorkflows = [
    {
      id: '1',
      name: 'Daily Crawl',
      enabled: true,
      steps: [{ id: 's1', label: 'Start Crawler', type: 'trigger' as const }]
    },
    {
      id: '2',
      name: 'Lead Enrich',
      enabled: false,
      steps: [{ id: 's1', label: 'Enrich', type: 'action' as const }]
    }
  ]
  const demoSlashCommands = [
    { id: '1', label: '/lead', description: 'Create new lead', onSelect: noop },
    { id: '2', label: '/campaign', description: 'New campaign', onSelect: noop },
    { id: '3', label: '/scrape', description: 'Run scraper', onSelect: noop }
  ]
  const demoPaletteCommands = [
    { id: '1', label: 'Open Settings', shortcut: '⌘,', action: () => setActiveTab('appearance') },
    { id: '2', label: 'Toggle Sidebar', shortcut: '⌘B', action: noop },
    { id: '3', label: 'Focus Search', shortcut: '⌘K', action: noop }
  ]

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            background: 'var(--arix-bg-elevated)',
            border: '1px solid var(--arix-border)',
            borderRadius: 12,
            padding: 12
          }}
        >
          <WorkspaceSwitcher workspaces={demoWorkspaces} current="1" onSwitch={noop} />
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 240
            }}
          >
            <ActivityBar items={demoActivityBarItems} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 2,
              minWidth: 320
            }}
          >
            <CustomWorkspace layouts={demoCustomLayouts} onSave={noop} onApply={noop} />
          </div>
        </div>

        <div
          style={{
            background: 'var(--arix-bg-elevated)',
            border: '1px solid var(--arix-border)',
            borderRadius: 12,
            padding: 12
          }}
        >
          <DashboardBuilder widgets={demoDashboardWidgets} onSave={noop} />
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <WindowSync windows={demoWindows} onSync={noop} onFocus={noop} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <SidePanels panels={demoSidePanels} onToggle={noop} onResize={noop} onClose={noop} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <SnapLayouts open={snapOpen} onSelect={noop} onClose={() => setSnapOpen(false)} />
            <button
              onClick={() => setSnapOpen(!snapOpen)}
              style={{
                marginTop: 8,
                padding: '4px 10px',
                fontSize: 10,
                cursor: 'pointer',
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {snapOpen ? 'Close' : 'Open'} Snap Layouts
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <ActivityCenter events={demoActivityEvents} onMarkRead={noop} onClearAll={noop} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <QuickActions actions={demoQuickActions} title="Quick Actions" />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <FloatingDock items={demoDockItems} position="bottom" />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <Recommendations items={demoRecommendations} onAccept={noop} onDismiss={noop} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <RecentItems items={demoRecentItems} onSelect={noop} maxItems={8} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <AIReadyHooks actions={demoAIHooks} onActionStatusChange={noop} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <ArcSidebar items={demoSidebarItems} collapsed={false} onToggle={noop} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <StartupWorkflows workflows={demoWorkflows} onToggle={noop} onSave={noop} />
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <SlashCommands
              open={slashOpen}
              onClose={() => setSlashOpen(false)}
              commands={demoSlashCommands}
            />
            <button
              onClick={() => setSlashOpen(!slashOpen)}
              style={{
                marginTop: 8,
                padding: '4px 10px',
                fontSize: 10,
                cursor: 'pointer',
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {slashOpen ? 'Close' : 'Open'} Slash Commands
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <QuickLook open={quickLookOpen} onClose={() => setQuickLookOpen(false)} />
            <button
              onClick={() => setQuickLookOpen(!quickLookOpen)}
              style={{
                marginTop: 8,
                padding: '4px 10px',
                fontSize: 10,
                cursor: 'pointer',
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {quickLookOpen ? 'Close' : 'Open'} Quick Look
            </button>
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <SpotlightSearch open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
            <button
              onClick={() => setSpotlightOpen(!spotlightOpen)}
              style={{
                marginTop: 8,
                padding: '4px 10px',
                fontSize: 10,
                cursor: 'pointer',
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {spotlightOpen ? 'Close' : 'Open'} Spotlight
            </button>
          </div>
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 12,
              flex: 1,
              minWidth: 200
            }}
          >
            <GlobalCommandPalette
              open={premiumPaletteOpen}
              onClose={() => setPremiumPaletteOpen(false)}
              commands={demoPaletteCommands}
            />
            <button
              onClick={() => setPremiumPaletteOpen(!premiumPaletteOpen)}
              style={{
                marginTop: 8,
                padding: '4px 10px',
                fontSize: 10,
                cursor: 'pointer',
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-secondary)'
              }}
            >
              {premiumPaletteOpen ? 'Close' : 'Open'} Premium Palette
            </button>
          </div>
        </div>

        <div
          style={{
            background: 'var(--arix-bg-elevated)',
            border: '1px solid var(--arix-border)',
            borderRadius: 12,
            padding: 12
          }}
        >
          <KeyboardFirstUI
            shortcuts={[
              { key: '⌘K', label: 'Search', action: noop },
              { key: '⌘P', label: 'Quick Open', action: noop },
              { key: '⌘B', label: 'Toggle Sidebar', action: noop }
            ]}
          >
            <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
              Keyboard-first navigation wrapper connected
            </span>
          </KeyboardFirstUI>
        </div>
      </div>
    </div>
  )
}

export default SettingsWorkspaceTab
