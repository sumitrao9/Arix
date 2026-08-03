import React, { useState, useMemo, useCallback } from 'react'
import {
  HomeIcon,
  GlobeAltIcon,
  UsersIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  PaperAirplaneIcon,
  BoltIcon,
  QueueListIcon,
  ChartBarIcon,
  EnvelopeIcon,
  Cog6ToothIcon,
  FolderOpenIcon,
  PuzzlePieceIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  StarIcon,
  FolderIcon,
  ClipboardDocumentIcon,
  CodeBracketIcon,
  CursorArrowRaysIcon,
  Squares2X2Icon,
  PhoneIcon,
  CalendarIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  MapPinIcon,
  LanguageIcon,
  ChatBubbleLeftRightIcon,
  CurrencyDollarIcon,
  CommandLineIcon
} from '@heroicons/react/24/solid'
import { useUIStore } from '../../stores/ui.store'
import { ModuleName } from '../../../../shared/types'

// Custom GitMerge icon matching Heroicons style
const GitMergeIcon: React.FC<React.ComponentProps<'svg'>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path
      fillRule="evenodd"
      d="M18 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-6 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 7.5a.75.75 0 0 1 .75.75v7a.75.75 0 0 1-1.5 0v-7A.75.75 0 0 1 9 7.5Zm6 2.5a.75.75 0 0 1-.75.75H12v.75a.75.75 0 0 1-1.5 0V10a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75Z"
      clipRule="evenodd"
    />
  </svg>
)

interface SidebarItem {
  id: string
  label: string
  icon: React.ComponentType<any>
  module: ModuleName
}

interface SidebarGroup {
  id: string
  label: string
  icon: React.ComponentType<any>
  items: SidebarItem[]
  allItems?: SidebarItem[] // full list when expanded
}

const ALL_ITEMS: Record<string, SidebarItem> = {
  home: { id: 'home', label: 'Dashboard', icon: HomeIcon, module: 'home' },
  browser: { id: 'browser', label: 'Browser', icon: GlobeAltIcon, module: 'browser' },
  leads: { id: 'leads', label: 'Leads & CRM', icon: UsersIcon, module: 'leads' },
  discovery: { id: 'discovery', label: 'Discovery', icon: MagnifyingGlassIcon, module: 'discovery' },
  enrichment: { id: 'enrichment', label: 'Enrichment', icon: SparklesIcon, module: 'enrichment' },
  campaigns: { id: 'campaigns', label: 'Campaigns', icon: PaperAirplaneIcon, module: 'campaigns' },
  dedupe: { id: 'dedupe', label: 'Deduplication', icon: GitMergeIcon, module: 'dedupe' },
  automations: { id: 'automations', label: 'Workflows', icon: BoltIcon, module: 'automations' },
  jobs: { id: 'jobs', label: 'Job Queue', icon: QueueListIcon, module: 'jobs' },
  reports: { id: 'reports', label: 'Analytics', icon: ChartBarIcon, module: 'reports' },
  'email-accounts': { id: 'email-accounts', label: 'Inbox', icon: EnvelopeIcon, module: 'email-accounts' },
  settings: { id: 'settings', label: 'Settings', icon: Cog6ToothIcon, module: 'settings' },
  files: { id: 'files', label: 'Files', icon: FolderOpenIcon, module: 'files' },
  projects: { id: 'projects', label: 'Projects', icon: FolderIcon, module: 'projects' },
  assets: { id: 'assets', label: 'Assets', icon: FolderOpenIcon, module: 'assets' },
  notes: { id: 'notes', label: 'Notes', icon: DocumentTextIcon, module: 'notes' },
  terminal: { id: 'terminal', label: 'Terminal', icon: CommandLineIcon, module: 'terminal' },
  editor: { id: 'editor', label: 'Editor', icon: CodeBracketIcon, module: 'editor' },
  whiteboard: { id: 'whiteboard', label: 'Whiteboard', icon: Squares2X2Icon, module: 'whiteboard' },
  git: { id: 'git', label: 'Git', icon: GitMergeIcon, module: 'git' },
  plugins: { id: 'plugins', label: 'Plugins', icon: PuzzlePieceIcon, module: 'plugins' },
  favorites: { id: 'favorites', label: 'Favorites', icon: StarIcon, module: 'favorites' },
  clipboard: { id: 'clipboard', label: 'Clipboard', icon: ClipboardDocumentIcon, module: 'clipboard' },
  snippets: { id: 'snippets', label: 'Snippets', icon: CodeBracketIcon, module: 'snippets' },
  widgets: { id: 'widgets', label: 'Widgets', icon: Squares2X2Icon, module: 'widgets' },
  activity: { id: 'activity', label: 'Activity', icon: CursorArrowRaysIcon, module: 'activity' },
  calendar: { id: 'calendar', label: 'Calendar', icon: CalendarIcon, module: 'calendar' },
  campaignsAnalytics: { id: 'campaigns-analytics', label: 'Campaign Analytics', icon: ChartBarIcon, module: 'campaigns-analytics' },
  knowledge: { id: 'knowledge', label: 'Knowledge', icon: DocumentTextIcon, module: 'knowledge' },
  quotes: { id: 'quotes', label: 'Quotes', icon: CurrencyDollarIcon, module: 'quotes' },
  deliverability: { id: 'deliverability', label: 'Deliverability', icon: ShieldCheckIcon, module: 'deliverability' },
  territories: { id: 'territories', label: 'Territories', icon: MapPinIcon, module: 'territories' },
  localization: { id: 'localization', label: 'Localization', icon: LanguageIcon, module: 'localization' },
  social: { id: 'social', label: 'Social', icon: ChatBubbleLeftRightIcon, module: 'social' },
  contracts: { id: 'contracts', label: 'Contracts', icon: DocumentTextIcon, module: 'contracts' },
  calls: { id: 'calls', label: 'Calls', icon: PhoneIcon, module: 'calls' }
}

const GROUPS: SidebarGroup[] = [
  {
    id: 'command-center',
    label: 'COMMAND CENTER',
    icon: HomeIcon,
    items: [ALL_ITEMS.home, ALL_ITEMS.leads, ALL_ITEMS.campaigns, ALL_ITEMS['email-accounts'], ALL_ITEMS.calendar]
  },
  {
    id: 'workspace',
    label: 'WORKSPACE',
    icon: FolderIcon,
    items: [ALL_ITEMS.files, ALL_ITEMS.projects, ALL_ITEMS.assets, ALL_ITEMS.notes],
    allItems: [ALL_ITEMS.files, ALL_ITEMS.projects, ALL_ITEMS.assets, ALL_ITEMS.notes, ALL_ITEMS.terminal, ALL_ITEMS.editor, ALL_ITEMS.whiteboard]
  },
  {
    id: 'automation',
    label: 'AUTOMATION',
    icon: BoltIcon,
    items: [ALL_ITEMS.automations, ALL_ITEMS.jobs, ALL_ITEMS.discovery, ALL_ITEMS.enrichment],
    allItems: [ALL_ITEMS.automations, ALL_ITEMS.jobs, ALL_ITEMS.discovery, ALL_ITEMS.enrichment, ALL_ITEMS.dedupe, ALL_ITEMS.campaignsAnalytics]
  },
  {
    id: 'communication',
    label: 'COMMUNICATION',
    icon: EnvelopeIcon,
    items: [ALL_ITEMS.social, ALL_ITEMS.calls, ALL_ITEMS.quotes, ALL_ITEMS.contracts]
  },
  {
    id: 'tools',
    label: 'TOOLS',
    icon: PuzzlePieceIcon,
    items: [ALL_ITEMS.browser, ALL_ITEMS.reports, ALL_ITEMS.git, ALL_ITEMS.knowledge],
    allItems: [ALL_ITEMS.browser, ALL_ITEMS.reports, ALL_ITEMS.git, ALL_ITEMS.knowledge, ALL_ITEMS.deliverability, ALL_ITEMS.territories, ALL_ITEMS.localization, ALL_ITEMS.plugins]
  },
  {
    id: 'settings',
    label: 'SETTINGS',
    icon: Cog6ToothIcon,
    items: [ALL_ITEMS.settings]
  }
]

// Helper: check if a module belongs to a group's "primary" set
const moduleToGroupPrimary = new Map<string, string>()
GROUPS.forEach((g) => {
  g.items.forEach((item) => moduleToGroupPrimary.set(item.module, g.id))
})

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule } = useUIStore() as any
  const [expanded, setExpanded] = useState(
    () => localStorage.getItem('sidebar-expanded') === 'true'
  )
  // Track which groups are expanded
  const [expandedGroups, setExpandedGroups] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('arix-sidebar-expanded-groups') || '{}')
      return saved
    } catch {
      return {} as Record<string, boolean>
    }
  })

  const toggleSidebar = () => {
    const next = !expanded
    setExpanded(next)
    localStorage.setItem('sidebar-expanded', String(next))
  }

  const toggleGroup = useCallback((groupId: string) => {
    const next = !expandedGroups[groupId]
    const updated = { ...expandedGroups, [groupId]: next }
    setExpandedGroups(updated)
    try {
      localStorage.setItem('arix-sidebar-expanded-groups', JSON.stringify(updated))
    } catch {}
  }, [expandedGroups])

  return (
    <div
      className="arix-sidebar"
      style={{
        width: expanded ? 200 : 56,
        display: 'flex',
        flexDirection: 'column',
        padding: '8px 6px',
        gap: 0,
        background: 'var(--arix-bg-surface)',
        borderRight: '1px solid var(--arix-border)',
        height: '100%',
        boxSizing: 'border-box',
        overflowX: 'hidden',
        overflowY: 'auto',
        transition: 'width 0.2s ease',
        flexShrink: 0
      }}
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0 }}>
        {GROUPS.map((group) => {
          const isExpanded = expandedGroups[group.id]
          const allItems = group.allItems || group.items
          const visibleItems = isExpanded ? allItems : group.items

          return (
            <div key={group.id} style={{ marginBottom: 4 }}>
              {/* Group header with chevron for progressive disclosure */}
              {expanded && (
                <button
                  onClick={() => toggleGroup(group.id)}
                  style={{
                    width: '100%',
                    padding: '8px 8px 4px 8px',
                    background: 'transparent',
                    border: 'none',
                    color: 'rgba(255,255,255,0.25)',
                    fontSize: 9,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    opacity: group.items.length >= (group.allItems?.length || group.items.length) ? 0.5 : 1
                  }}
                  title={group.label}
                >
                  <span>{group.label}</span>
                  {allItems.length > visibleItems.length && (
                    <ChevronDownIcon
                      style={{
                        width: 10,
                        height: 10,
                        color: 'var(--arix-text-secondary)',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease'
                      }}
                    />
                  )}
                </button>
              )}
              {!expanded && (
                <div style={{ height: 1, background: 'var(--arix-border)', margin: '6px 4px' }} />
              )}

              {/* Items */}
              {visibleItems.map((item) => {
                const Icon = item.icon
                const active = activeModule === item.module
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveModule(item.module)}
                    title={item.label}
                    aria-label={item.label}
                    style={{
                      height: 34,
                      width: '100%',
                      borderRadius: 7,
                      border: 'none',
                      background: active ? 'var(--arix-accent)' : 'transparent',
                      color: active ? '#ffffff' : 'var(--arix-text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: expanded ? 'flex-start' : 'center',
                      gap: expanded ? 10 : 0,
                      padding: expanded ? '0 10px' : '0 10px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: active ? '0 2px 8px rgba(0, 0, 0, 0.4)' : 'none',
                      marginBottom: 2,
                      flexShrink: 0
                    }}
                    onMouseEnter={(e) => {
                      if (!active) e.currentTarget.style.background = 'var(--arix-bg-hover)'
                    }}
                    onMouseLeave={(e) => {
                      if (!active) e.currentTarget.style.background = 'transparent'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 20,
                        height: 20,
                        flexShrink: 0
                      }}
                    >
                      <Icon style={{ width: 16, height: 16 }} />
                    </div>
                    {expanded && (
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {item.label}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      {/* Expand/Collapse toggle at the bottom */}
      <div style={{ marginTop: 'auto', paddingTop: 8, flexShrink: 0 }}>
        <button
          onClick={toggleSidebar}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          style={{
            height: 30,
            width: '100%',
            borderRadius: 7,
            border: 'none',
            background: 'transparent',
            color: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          {expanded ? (
            <ChevronLeftIcon style={{ width: 16, height: 16 }} />
          ) : (
            <ChevronRightIcon style={{ width: 16, height: 16 }} />
          )}
        </button>
      </div>
    </div>
  )
}
