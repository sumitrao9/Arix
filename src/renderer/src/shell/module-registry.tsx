import React from 'react'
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
  FolderIcon,
  CodeBracketIcon,
  Squares2X2Icon,
  PhoneIcon,
  CalendarIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  MapPinIcon,
  LanguageIcon,
  ChatBubbleLeftRightIcon,
  CurrencyDollarIcon,
  CommandLineIcon,
  ClockIcon,
  ArrowPathRoundedSquareIcon,
  ChatBubbleLeftEllipsisIcon,
  LinkIcon,
  BeakerIcon,
  ArrowPathIcon,
  ArrowsRightLeftIcon
} from '@heroicons/react/24/solid'
import { ModuleName } from '../../../shared/types'

// ─── Panel Components ────────────────────────────────────────────────────────

import { DashboardPanel } from '../modules/dashboard/DashboardPanel'
import { BrowserPanel } from '../modules/browser/BrowserPanel'
import { SettingsPanel } from '../modules/settings/SettingsPanel'
import { FilesPanel } from '../modules/files/FilesPanel'
import { NotesPanel } from '../modules/notes/NotesPanel'
import { TerminalView } from '../components/TerminalView'
import { EditorView } from '../components/EditorView'
import { WhiteboardView } from '../components/WhiteboardView'
import { LiveWorkers, BackgroundJobs } from '../modules/dashboard/Widgets'
import { AutomationsPanel } from '../modules/automations/AutomationsPanel'
import { LeadsPanel } from '../modules/leads/LeadsPanel'
import { DiscoveryPanel } from '../modules/discovery/DiscoveryPanel'
import { EnrichmentPanel } from '../modules/enrichment/EnrichmentPanel'
import { CampaignsPanel } from '../modules/campaigns/CampaignsPanel'
import { DedupePanel } from '../modules/dedupe/DedupePanel'
import { JobsPanel } from '../modules/jobs/JobsPanel'
import { ReportsPanel } from '../modules/reports/ReportsPanel'
import { EmailAccountsPanel } from '../modules/email-accounts/EmailAccountsPanel'
import { AssetManagerPanel } from '../modules/assets/AssetManagerPanel'
import { PluginMarketplacePanel } from '../modules/plugins/PluginMarketplacePanel'
import { GitPanel } from '../modules/git/GitPanel'
import { CampaignsAnalyticsPanel } from '../modules/campaigns-analytics/CampaignsAnalyticsPanel'
import { CalendarPanel } from '../modules/calendar/CalendarPanel'
import { KnowledgePanel } from '../modules/knowledge/KnowledgePanel'
import { QuotesPanel } from '../modules/quotes/QuotesPanel'
import { DeliverabilityPanel } from '../modules/deliverability/DeliverabilityPanel'
import { TerritoriesPanel } from '../modules/territories/TerritoriesPanel'
import { LocalizationPanel } from '../modules/localization/LocalizationPanel'
import { SocialPanel } from '../modules/social/SocialPanel'
import { ContractsPanel } from '../modules/contracts/ContractsPanel'
import { CallsPanel } from '../modules/calls/CallsPanel'
import { ABCampaignsPanel } from '../modules/ab-campaigns/ABCampaignsPanel'
import { CRMSyncPanel } from '../modules/crm-sync/CRMSyncPanel'
import { EmailTrackingPanel } from '../modules/email-tracking/EmailTrackingPanel'
import { ExternalWebhooksPanel } from '../modules/external-webhooks/ExternalWebhooksPanel'
import { LeadRoutingPanel } from '../modules/lead-routing/LeadRoutingPanel'
import { RetryPoliciesPanel } from '../modules/retry-policies/RetryPoliciesPanel'
import { SLAPanel } from '../modules/sla-timers/SLAPanel'
import { SlackNotificationsPanel } from '../modules/slack-notifications/SlackNotificationsPanel'

// ─── Custom Icon ─────────────────────────────────────────────────────────────

// eslint-disable-next-line react-refresh/only-export-components
const GitMergeIcon: React.FC<React.ComponentProps<'svg'>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path
      fillRule="evenodd"
      d="M18 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-6 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 7.5a.75.75 0 0 1 .75.75v7a.75.75 0 0 1-1.5 0v-7A.75.75 0 0 1 9 7.5Zm6 2.5a.75.75 0 0 1-.75.75H12v.75a.75.75 0 0 1-1.5 0V10a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75Z"
      clipRule="evenodd"
    />
  </svg>
)

// ─── Types ───────────────────────────────────────────────────────────────────

export type ModuleLayer = 'primary' | 'developer'

export interface ModuleDescriptor {
  id: ModuleName
  label: string
  icon: React.ComponentType<any>
  group: string
  layer: ModuleLayer
  panel: React.ComponentType<any> | null
  dockName: string
  ipcPrefix: string
  visibleInSidebar: boolean
  aliasOf: ModuleName | null
}

export interface SidebarItem {
  id: string
  label: string
  icon: React.ComponentType<any>
  module: ModuleName
}

export interface SidebarGroup {
  id: string
  label: string
  icon: React.ComponentType<any>
  items: SidebarItem[]
}

// ─── Module Registry ─────────────────────────────────────────────────────────

// Each entry defines a module's metadata, its dock panel component,
// its sidebar group, and whether it is a visible sidebar item or a legacy alias.
//
// Alias modules (favorites, explorer, activity, clipboard, snippets, widgets)
// have RightPanel inspector content but share a dockview panel with another
// module. They remain in PANEL_MAP for backward compatibility with IPC calls
// and RightPanel switch cases, but are hidden from the sidebar.
//
// `projects` is a legitimate sidebar item that reuses the FilesPanel canvas —
// it is NOT a phantom alias and remains visible.

export const MODULES: ModuleDescriptor[] = [
  // ── Domain: Clients ──────────────────────────────────────────────────────
  {
    id: 'home',
    label: 'Dashboard',
    icon: HomeIcon,
    group: 'clients',
    layer: 'primary',
    panel: DashboardPanel,
    dockName: 'defaultPanel',
    ipcPrefix: 'home',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'leads',
    label: 'Leads & CRM',
    icon: UsersIcon,
    group: 'clients',
    layer: 'primary',
    panel: LeadsPanel,
    dockName: 'leadsPanel',
    ipcPrefix: 'leads',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'email-accounts',
    label: 'Inbox',
    icon: EnvelopeIcon,
    group: 'clients',
    layer: 'primary',
    panel: EmailAccountsPanel,
    dockName: 'emailAccountsPanel',
    ipcPrefix: 'email-accounts',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: CalendarIcon,
    group: 'clients',
    layer: 'primary',
    panel: CalendarPanel,
    dockName: 'calendarPanel',
    ipcPrefix: 'calendar',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'calls',
    label: 'Calls',
    icon: PhoneIcon,
    group: 'clients',
    layer: 'primary',
    panel: CallsPanel,
    dockName: 'callsPanel',
    ipcPrefix: 'calls',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'social',
    label: 'Social',
    icon: ChatBubbleLeftRightIcon,
    group: 'clients',
    layer: 'primary',
    panel: SocialPanel,
    dockName: 'socialPanel',
    ipcPrefix: 'social',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'territories',
    label: 'Territories',
    icon: MapPinIcon,
    group: 'clients',
    layer: 'primary',
    panel: TerritoriesPanel,
    dockName: 'territoriesPanel',
    ipcPrefix: 'territories',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Domain: Outreach ────────────────────────────────────────────────────
  {
    id: 'campaigns',
    label: 'Campaigns',
    icon: PaperAirplaneIcon,
    group: 'outreach',
    layer: 'primary',
    panel: CampaignsPanel,
    dockName: 'campaignsPanel',
    ipcPrefix: 'campaigns',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'email-tracking',
    label: 'Email Tracking',
    icon: ChartBarIcon,
    group: 'outreach',
    layer: 'primary',
    panel: EmailTrackingPanel,
    dockName: 'emailTrackingPanel',
    ipcPrefix: 'email-tracking',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'ab-campaigns',
    label: 'A/B Campaigns',
    icon: BeakerIcon,
    group: 'outreach',
    layer: 'primary',
    panel: ABCampaignsPanel,
    dockName: 'abCampaignsPanel',
    ipcPrefix: 'ab-campaigns',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'deliverability',
    label: 'Deliverability',
    icon: ShieldCheckIcon,
    group: 'outreach',
    layer: 'primary',
    panel: DeliverabilityPanel,
    dockName: 'deliverabilityPanel',
    ipcPrefix: 'deliverability',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'campaigns-analytics',
    label: 'Campaign Analytics',
    icon: ChartBarIcon,
    group: 'outreach',
    layer: 'primary',
    panel: CampaignsAnalyticsPanel,
    dockName: 'campaignsAnalyticsPanel',
    ipcPrefix: 'campaigns-analytics',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Domain: Automation ──────────────────────────────────────────────────
  {
    id: 'automations',
    label: 'Workflows',
    icon: BoltIcon,
    group: 'automation',
    layer: 'primary',
    panel: AutomationsPanel,
    dockName: 'automationsPanel',
    ipcPrefix: 'automations',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'jobs',
    label: 'Job Queue',
    icon: QueueListIcon,
    group: 'automation',
    layer: 'primary',
    panel: JobsPanel,
    dockName: 'jobsPanel',
    ipcPrefix: 'jobs',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'discovery',
    label: 'Discovery',
    icon: MagnifyingGlassIcon,
    group: 'automation',
    layer: 'primary',
    panel: DiscoveryPanel,
    dockName: 'discoveryPanel',
    ipcPrefix: 'discovery',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'enrichment',
    label: 'Enrichment',
    icon: SparklesIcon,
    group: 'automation',
    layer: 'primary',
    panel: EnrichmentPanel,
    dockName: 'enrichmentPanel',
    ipcPrefix: 'enrichment',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'dedupe',
    label: 'Deduplication',
    icon: GitMergeIcon,
    group: 'automation',
    layer: 'primary',
    panel: DedupePanel,
    dockName: 'dedupePanel',
    ipcPrefix: 'dedupe',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Domain: Projects ────────────────────────────────────────────────────
  {
    id: 'projects',
    label: 'Projects',
    icon: FolderIcon,
    group: 'projects',
    layer: 'primary',
    panel: FilesPanel,
    dockName: 'filesPanel',
    ipcPrefix: 'projects',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'files',
    label: 'Files',
    icon: FolderOpenIcon,
    group: 'projects',
    layer: 'primary',
    panel: FilesPanel,
    dockName: 'filesPanel',
    ipcPrefix: 'files',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'assets',
    label: 'Assets',
    icon: FolderOpenIcon,
    group: 'projects',
    layer: 'primary',
    panel: AssetManagerPanel,
    dockName: 'assetsPanel',
    ipcPrefix: 'assets',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'git',
    label: 'Git',
    icon: GitMergeIcon,
    group: 'projects',
    layer: 'developer',
    panel: GitPanel,
    dockName: 'gitPanel',
    ipcPrefix: 'git',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'editor',
    label: 'Editor',
    icon: CodeBracketIcon,
    group: 'projects',
    layer: 'developer',
    panel: EditorView,
    dockName: 'editorPanel',
    ipcPrefix: 'editor',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'terminal',
    label: 'Terminal',
    icon: CommandLineIcon,
    group: 'projects',
    layer: 'developer',
    panel: TerminalView,
    dockName: 'terminalPanel',
    ipcPrefix: 'terminal',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'whiteboard',
    label: 'Whiteboard',
    icon: Squares2X2Icon,
    group: 'projects',
    layer: 'developer',
    panel: WhiteboardView,
    dockName: 'whiteboardPanel',
    ipcPrefix: 'whiteboard',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'browser',
    label: 'Browser',
    icon: GlobeAltIcon,
    group: 'projects',
    layer: 'primary',
    panel: BrowserPanel,
    dockName: 'browserPanel',
    ipcPrefix: 'browser',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Domain: Business ────────────────────────────────────────────────────
  {
    id: 'quotes',
    label: 'Quotes & Orders',
    icon: CurrencyDollarIcon,
    group: 'business',
    layer: 'primary',
    panel: QuotesPanel,
    dockName: 'quotesPanel',
    ipcPrefix: 'quotes',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'contracts',
    label: 'Contracts',
    icon: DocumentTextIcon,
    group: 'business',
    layer: 'primary',
    panel: ContractsPanel,
    dockName: 'contractsPanel',
    ipcPrefix: 'contracts',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'sla-timers',
    label: 'SLA Timers',
    icon: ClockIcon,
    group: 'business',
    layer: 'primary',
    panel: SLAPanel,
    dockName: 'slaTimersPanel',
    ipcPrefix: 'sla-timers',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Domain: Team ────────────────────────────────────────────────────────
  {
    id: 'notes',
    label: 'Notes',
    icon: DocumentTextIcon,
    group: 'team',
    layer: 'primary',
    panel: NotesPanel,
    dockName: 'notesPanel',
    ipcPrefix: 'notes',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    icon: DocumentTextIcon,
    group: 'team',
    layer: 'primary',
    panel: KnowledgePanel,
    dockName: 'knowledgePanel',
    ipcPrefix: 'knowledge',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'plugins',
    label: 'Plugins',
    icon: PuzzlePieceIcon,
    group: 'team',
    layer: 'developer',
    panel: PluginMarketplacePanel,
    dockName: 'pluginsPanel',
    ipcPrefix: 'plugins',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'crm-sync',
    label: 'CRM Sync',
    icon: ArrowsRightLeftIcon,
    group: 'team',
    layer: 'primary',
    panel: CRMSyncPanel,
    dockName: 'crmSyncPanel',
    ipcPrefix: 'crm-sync',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'lead-routing',
    label: 'Lead Routing',
    icon: ArrowPathRoundedSquareIcon,
    group: 'team',
    layer: 'primary',
    panel: LeadRoutingPanel,
    dockName: 'leadRoutingPanel',
    ipcPrefix: 'lead-routing',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'external-webhooks',
    label: 'Webhooks',
    icon: LinkIcon,
    group: 'team',
    layer: 'primary',
    panel: ExternalWebhooksPanel,
    dockName: 'externalWebhooksPanel',
    ipcPrefix: 'external-webhooks',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'slack-notifications',
    label: 'Slack Notifications',
    icon: ChatBubbleLeftEllipsisIcon,
    group: 'team',
    layer: 'primary',
    panel: SlackNotificationsPanel,
    dockName: 'slackNotificationsPanel',
    ipcPrefix: 'slack-notifications',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'retry-policies',
    label: 'Retry Policies',
    icon: ArrowPathIcon,
    group: 'team',
    layer: 'primary',
    panel: RetryPoliciesPanel,
    dockName: 'retryPoliciesPanel',
    ipcPrefix: 'retry-policies',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Domain: System ──────────────────────────────────────────────────────
  {
    id: 'settings',
    label: 'Settings',
    icon: Cog6ToothIcon,
    group: 'system',
    layer: 'primary',
    panel: SettingsPanel,
    dockName: 'settingsPanel',
    ipcPrefix: 'settings',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'reports',
    label: 'Analytics',
    icon: ChartBarIcon,
    group: 'system',
    layer: 'primary',
    panel: ReportsPanel,
    dockName: 'reportsPanel',
    ipcPrefix: 'reports',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'localization',
    label: 'Localization',
    icon: LanguageIcon,
    group: 'system',
    layer: 'developer',
    panel: LocalizationPanel,
    dockName: 'localizationPanel',
    ipcPrefix: 'localization',
    visibleInSidebar: true,
    aliasOf: null
  },

  // ── Legacy Aliases (hidden from sidebar, retained for backward compat) ──
  // These modules have RightPanel inspector content but share a dockview
  // panel with another module. They remain in PANEL_MAP for backward
  // compatibility with IPC calls and RightPanel switch cases.
  {
    id: 'favorites',
    label: 'Favorites',
    icon: FolderIcon,
    group: 'projects',
    layer: 'primary',
    panel: FilesPanel,
    dockName: 'filesPanel',
    ipcPrefix: 'favorites',
    visibleInSidebar: false,
    aliasOf: 'files'
  },
  {
    id: 'explorer',
    label: 'Explorer',
    icon: FolderOpenIcon,
    group: 'projects',
    layer: 'primary',
    panel: FilesPanel,
    dockName: 'filesPanel',
    ipcPrefix: 'explorer',
    visibleInSidebar: false,
    aliasOf: 'files'
  },
  {
    id: 'activity',
    label: 'Activity',
    icon: ChartBarIcon,
    group: 'team',
    layer: 'primary',
    panel: NotesPanel,
    dockName: 'notesPanel',
    ipcPrefix: 'activity',
    visibleInSidebar: false,
    aliasOf: 'notes'
  },
  {
    id: 'clipboard',
    label: 'Clipboard',
    icon: DocumentTextIcon,
    group: 'clients',
    layer: 'primary',
    panel: DashboardPanel,
    dockName: 'defaultPanel',
    ipcPrefix: 'clipboard',
    visibleInSidebar: false,
    aliasOf: 'home'
  },
  {
    id: 'snippets',
    label: 'Snippets',
    icon: DocumentTextIcon,
    group: 'team',
    layer: 'primary',
    panel: NotesPanel,
    dockName: 'notesPanel',
    ipcPrefix: 'snippets',
    visibleInSidebar: false,
    aliasOf: 'notes'
  },
  {
    id: 'widgets',
    label: 'Widgets',
    icon: PuzzlePieceIcon,
    group: 'system',
    layer: 'primary',
    panel: DashboardPanel,
    dockName: 'defaultPanel',
    ipcPrefix: 'widgets',
    visibleInSidebar: false,
    aliasOf: 'home'
  }
]

// ─── Derived Exports ────────────────────────────────────────────────────────

const GROUP_ORDER = ['clients', 'outreach', 'automation', 'projects', 'business', 'team', 'system']

const GROUP_ICONS: Record<string, React.ComponentType<any>> = {
  clients: UsersIcon,
  outreach: PaperAirplaneIcon,
  automation: BoltIcon,
  projects: FolderIcon,
  business: CurrencyDollarIcon,
  team: SparklesIcon,
  system: Cog6ToothIcon
}

const GROUP_LABELS: Record<string, string> = {
  clients: 'CLIENTS',
  outreach: 'OUTREACH',
  automation: 'AUTOMATION',
  projects: 'PROJECTS',
  business: 'BUSINESS',
  team: 'TEAM',
  system: 'SYSTEM'
}

/** Return sidebar groups derived from module descriptors. */
export function getSidebarGroups(): SidebarGroup[] {
  const visible = MODULES.filter((m) => m.visibleInSidebar)
  const grouped = new Map<string, SidebarItem[]>()

  for (const m of visible) {
    const items = grouped.get(m.group) ?? []
    items.push({ id: m.id, label: m.label, icon: m.icon, module: m.id })
    grouped.set(m.group, items)
  }

  return GROUP_ORDER.map((groupId) => {
    const items = grouped.get(groupId) ?? []
    return {
      id: groupId,
      label: GROUP_LABELS[groupId] ?? groupId.toUpperCase(),
      icon: GROUP_ICONS[groupId] ?? UsersIcon,
      items
    }
  })
}

/** Return the dock components map for DockviewReact. */
export function getDockComponents(): Record<string, React.FC> {
  const components: Record<string, React.FC> = {}

  for (const m of MODULES) {
    if (m.panel && !components[m.dockName]) {
      components[m.dockName] = () => React.createElement(m.panel!)
    }
  }

  // Widget sub-panels are dockview components not tied to any ModuleName.
  components.liveWorkersPanel = () => React.createElement(LiveWorkers)
  components.bgJobsPanel = () => React.createElement(BackgroundJobs)

  return components
}

/** Return the panel map (module name → dock component + title) for DockLayout. */
export function getPanelMap(): Record<string, { component: string; title: string }> {
  const map: Record<string, { component: string; title: string }> = {}

  for (const m of MODULES) {
    map[m.id] = { component: m.dockName, title: m.label }
  }

  return map
}
