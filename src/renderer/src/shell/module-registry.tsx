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
  ArrowsRightLeftIcon,
  UserGroupIcon,
  CheckCircleIcon,
  FlagIcon,
  ClipboardDocumentCheckIcon,
  DocumentDuplicateIcon,
  UserCircleIcon,
  CheckBadgeIcon,
  XCircleIcon,
  ShieldExclamationIcon,
  ArrowDownIcon,
  PlayIcon,
  BuildingOfficeIcon,
  TicketIcon,
  ClipboardDocumentListIcon,
  ArrowTrendingUpIcon,
  GiftIcon,
  KeyIcon,
  SunIcon,
  BellIcon,
  FireIcon,
  ArrowUpTrayIcon,
  ListBulletIcon,
  CubeIcon,
  VideoCameraIcon,
  CalendarDaysIcon,
  RectangleGroupIcon,
  EyeIcon,
  ScaleIcon,
  CpuChipIcon
} from '@heroicons/react/24/solid'
import { ModuleName } from '../../../shared/types'
import { ErrorBoundary } from '../components/shared/ErrorBoundary'
import { PanelLoadingFallback } from '../components/shared/PanelLoadingFallback'

// ─── Panel Components ────────────────────────────────────────────────────────

const DashboardPanel = React.lazy(() =>
  import('../modules/dashboard/DashboardPanel').then((m) => ({ default: m.DashboardPanel }))
)
const HomePanel = React.lazy(() =>
  import('../modules/home/HomePanel').then((m) => ({ default: m.HomePanel }))
)
const SettingsPanel = React.lazy(() =>
  import('../modules/settings/SettingsPanel').then((m) => ({ default: m.SettingsPanel }))
)
const FilesPanel = React.lazy(() =>
  import('../modules/files/FilesPanel').then((m) => ({ default: m.FilesPanel }))
)
const NotesPanel = React.lazy(() =>
  import('../modules/notes/NotesPanel').then((m) => ({ default: m.NotesPanel }))
)
const TerminalView = React.lazy(() =>
  import('../components/TerminalView').then((m) => ({ default: m.TerminalView }))
)
const EditorView = React.lazy(() =>
  import('../components/EditorView').then((m) => ({ default: m.EditorView }))
)
const WhiteboardView = React.lazy(() =>
  import('../components/WhiteboardView').then((m) => ({ default: m.WhiteboardView }))
)
import { LiveWorkers, BackgroundJobs } from '../modules/dashboard/Widgets'
const AutomationsPanel = React.lazy(() =>
  import('../modules/automations/AutomationsPanel').then((m) => ({ default: m.AutomationsPanel }))
)
const LeadsPanel = React.lazy(() =>
  import('../modules/leads/LeadsPanel').then((m) => ({ default: m.LeadsPanel }))
)
const DiscoveryPanel = React.lazy(() =>
  import('../modules/discovery/DiscoveryPanel').then((m) => ({ default: m.DiscoveryPanel }))
)
const EnrichmentPanel = React.lazy(() =>
  import('../modules/enrichment/EnrichmentPanel').then((m) => ({ default: m.EnrichmentPanel }))
)
const CampaignsPanel = React.lazy(() =>
  import('../modules/campaigns/CampaignsPanel').then((m) => ({ default: m.CampaignsPanel }))
)
const DedupePanel = React.lazy(() =>
  import('../modules/dedupe/DedupePanel').then((m) => ({ default: m.DedupePanel }))
)
const JobsPanel = React.lazy(() =>
  import('../modules/jobs/JobsPanel').then((m) => ({ default: m.JobsPanel }))
)
const ReportsPanel = React.lazy(() =>
  import('../modules/reports/ReportsPanel').then((m) => ({ default: m.ReportsPanel }))
)
const EmailAccountsPanel = React.lazy(() =>
  import('../modules/email-accounts/EmailAccountsPanel').then((m) => ({
    default: m.EmailAccountsPanel
  }))
)
const AssetManagerPanel = React.lazy(() =>
  import('../modules/assets/AssetManagerPanel').then((m) => ({ default: m.AssetManagerPanel }))
)
const PluginMarketplacePanel = React.lazy(() =>
  import('../modules/plugins/PluginMarketplacePanel').then((m) => ({
    default: m.PluginMarketplacePanel
  }))
)
const GitPanel = React.lazy(() =>
  import('../modules/git/GitPanel').then((m) => ({ default: m.GitPanel }))
)
const CampaignsAnalyticsPanel = React.lazy(() =>
  import('../modules/campaigns-analytics/CampaignsAnalyticsPanel').then((m) => ({
    default: m.CampaignsAnalyticsPanel
  }))
)
const CalendarPanel = React.lazy(() =>
  import('../modules/calendar/CalendarPanel').then((m) => ({ default: m.CalendarPanel }))
)
const SchedulePanel = React.lazy(() =>
  import('../modules/schedule/SchedulePanel').then((m) => ({ default: m.SchedulePanel }))
)
const WorkbenchPanel = React.lazy(() =>
  import('../modules/workbench/WorkbenchPanel').then((m) => ({ default: m.WorkbenchPanel }))
)
const AutomationHubPanel = React.lazy(() =>
  import('../modules/automation-hub/AutomationHubPanel').then((m) => ({
    default: m.AutomationHubPanel
  }))
)
const ProjectsHubPanel = React.lazy(() =>
  import('../modules/projects-hub/ProjectsHubPanel').then((m) => ({ default: m.ProjectsHubPanel }))
)
const ChannelsPanel = React.lazy(() =>
  import('../modules/channels/ChannelsPanel').then((m) => ({ default: m.ChannelsPanel }))
)
const AttentionPanel = React.lazy(() =>
  import('../modules/attention/AttentionPanel').then((m) => ({ default: m.AttentionPanel }))
)
const WorkPanel = React.lazy(() =>
  import('../modules/work/WorkPanel').then((m) => ({ default: m.WorkPanel }))
)
const DataOperationsPanel = React.lazy(() =>
  import('../modules/data-ops/DataOperationsPanel').then((m) => ({
    default: m.DataOperationsPanel
  }))
)
const OutreachPerformancePanel = React.lazy(() =>
  import('../modules/outreach-performance/OutreachPerformancePanel').then((m) => ({
    default: m.OutreachPerformancePanel
  }))
)
const KnowledgePanel = React.lazy(() =>
  import('../modules/knowledge/KnowledgePanel').then((m) => ({ default: m.KnowledgePanel }))
)
const QuotesPanel = React.lazy(() =>
  import('../modules/quotes/QuotesPanel').then((m) => ({ default: m.QuotesPanel }))
)
const DeliverabilityPanel = React.lazy(() =>
  import('../modules/deliverability/DeliverabilityPanel').then((m) => ({
    default: m.DeliverabilityPanel
  }))
)
const TerritoriesPanel = React.lazy(() =>
  import('../modules/territories/TerritoriesPanel').then((m) => ({ default: m.TerritoriesPanel }))
)
const LocalizationPanel = React.lazy(() =>
  import('../modules/localization/LocalizationPanel').then((m) => ({
    default: m.LocalizationPanel
  }))
)
const SocialPanel = React.lazy(() =>
  import('../modules/social/SocialPanel').then((m) => ({ default: m.SocialPanel }))
)
const ContractsPanel = React.lazy(() =>
  import('../modules/contracts/ContractsPanel').then((m) => ({ default: m.ContractsPanel }))
)
const CallsPanel = React.lazy(() =>
  import('../modules/calls/CallsPanel').then((m) => ({ default: m.CallsPanel }))
)
const ABCampaignsPanel = React.lazy(() =>
  import('../modules/ab-campaigns/ABCampaignsPanel').then((m) => ({ default: m.ABCampaignsPanel }))
)
const CRMSyncPanel = React.lazy(() =>
  import('../modules/crm-sync/CRMSyncPanel').then((m) => ({ default: m.CRMSyncPanel }))
)
const EmailTrackingPanel = React.lazy(() =>
  import('../modules/email-tracking/EmailTrackingPanel').then((m) => ({
    default: m.EmailTrackingPanel
  }))
)
const ExternalWebhooksPanel = React.lazy(() =>
  import('../modules/external-webhooks/ExternalWebhooksPanel').then((m) => ({
    default: m.ExternalWebhooksPanel
  }))
)
const LeadRoutingPanel = React.lazy(() =>
  import('../modules/lead-routing/LeadRoutingPanel').then((m) => ({ default: m.LeadRoutingPanel }))
)
const RetryPoliciesPanel = React.lazy(() =>
  import('../modules/retry-policies/RetryPoliciesPanel').then((m) => ({
    default: m.RetryPoliciesPanel
  }))
)
const SLAPanel = React.lazy(() =>
  import('../modules/sla-timers/SLAPanel').then((m) => ({ default: m.SLAPanel }))
)
const SlackNotificationsPanel = React.lazy(() =>
  import('../modules/slack-notifications/SlackNotificationsPanel').then((m) => ({
    default: m.SlackNotificationsPanel
  }))
)
const PipelinePanel = React.lazy(() =>
  import('../modules/pipeline/PipelinePanel').then((m) => ({ default: m.PipelinePanel }))
)
const InvoicingPanel = React.lazy(() =>
  import('../modules/invoicing/InvoicingPanel').then((m) => ({ default: m.InvoicingPanel }))
)
const Client360Panel = React.lazy(() =>
  import('../modules/client360/Client360Panel').then((m) => ({ default: m.Client360Panel }))
)
const TaskPanel = React.lazy(() =>
  import('../modules/tasks/TaskPanel').then((m) => ({ default: m.TaskPanel }))
)
const MilestonePanel = React.lazy(() =>
  import('../modules/milestones/MilestonePanel').then((m) => ({ default: m.MilestonePanel }))
)
const TimeTrackingPanel = React.lazy(() =>
  import('../modules/time-tracking/TimeTrackingPanel').then((m) => ({
    default: m.TimeTrackingPanel
  }))
)
const ProjectTemplatesPanel = React.lazy(() =>
  import('../modules/project-templates/ProjectTemplatesPanel').then((m) => ({
    default: m.ProjectTemplatesPanel
  }))
)
const ClientPortalPanel = React.lazy(() =>
  import('../modules/client-portal/ClientPortalPanel').then((m) => ({
    default: m.ClientPortalPanel
  }))
)
const QAPanel = React.lazy(() =>
  import('../modules/qa/QAPanel').then((m) => ({ default: m.QAPanel }))
)
const CICDPanel = React.lazy(() =>
  import('../modules/cicd/CICDPanel').then((m) => ({ default: m.CICDPanel }))
)
const RiskPanel = React.lazy(() =>
  import('../modules/risk/RiskPanel').then((m) => ({ default: m.RiskPanel }))
)
const RBACPanel = React.lazy(() =>
  import('../modules/rbac/RBACPanel').then((m) => ({ default: m.RBACPanel }))
)
const VendorsPanel = React.lazy(() =>
  import('../modules/vendors/VendorsPanel').then((m) => ({ default: m.VendorsPanel }))
)
const TicketsPanel = React.lazy(() =>
  import('../modules/tickets/TicketsPanel').then((m) => ({ default: m.TicketsPanel }))
)
const ChangeRequestsPanel = React.lazy(() =>
  import('../modules/change-requests/ChangeRequestsPanel').then((m) => ({
    default: m.ChangeRequestsPanel
  }))
)
const ReferralsPanel = React.lazy(() =>
  import('../modules/referrals/ReferralsPanel').then((m) => ({ default: m.ReferralsPanel }))
)
const SystemPanel = React.lazy(() =>
  import('../modules/system/SystemPanel').then((m) => ({ default: m.SystemPanel }))
)
const RenewalPanel = React.lazy(() =>
  import('../modules/renewals/RenewalPanel').then((m) => ({ default: m.RenewalPanel }))
)
const BrowserPanel = React.lazy(() =>
  import('../modules/browser/BrowserPanel').then((m) => ({ default: m.BrowserPanel }))
)
const ActivityTimelinePanel = React.lazy(() =>
  import('../modules/activity/ActivityTimelinePanel').then((m) => ({
    default: m.ActivityTimelinePanel
  }))
)
const ExecutiveBriefPanel = React.lazy(() =>
  import('../modules/brief/ExecutiveBriefPanel').then((m) => ({ default: m.ExecutiveBriefPanel }))
)
const NotificationsPanel = React.lazy(() =>
  import('../modules/notifications/NotificationsPanel').then((m) => ({
    default: m.NotificationsPanel
  }))
)
const LeadIntelligencePanel = React.lazy(() =>
  import('../modules/lead-intelligence/LeadIntelligencePanel').then((m) => ({
    default: m.LeadIntelligencePanel
  }))
)
const BulkOperationsPanel = React.lazy(() =>
  import('../modules/bulk-operations/BulkOperationsPanel').then((m) => ({
    default: m.BulkOperationsPanel
  }))
)
const CustomFieldsPanel = React.lazy(() =>
  import('../modules/custom-fields/CustomFieldsPanel').then((m) => ({
    default: m.CustomFieldsPanel
  }))
)
const IntegrationMarketplacePanel = React.lazy(() =>
  import('../modules/integration-marketplace/IntegrationMarketplacePanel').then((m) => ({
    default: m.IntegrationMarketplacePanel
  }))
)
const MeetingNotesPanel = React.lazy(() =>
  import('../modules/meetings/MeetingNotesPanel').then((m) => ({ default: m.MeetingNotesPanel }))
)
const BookingPanel = React.lazy(() =>
  import('../modules/booking/BookingPanel').then((m) => ({ default: m.BookingPanel }))
)
const SegmentsPanel = React.lazy(() =>
  import('../modules/segments/SegmentsPanel').then((m) => ({ default: m.SegmentsPanel }))
)
const CompetitorIntelligencePanel = React.lazy(() =>
  import('../modules/competitor-intelligence/CompetitorIntelligencePanel').then((m) => ({
    default: m.CompetitorIntelligencePanel
  }))
)
const ProposalBuilderPanel = React.lazy(() =>
  import('../modules/proposals/ProposalBuilderPanel').then((m) => ({
    default: m.ProposalBuilderPanel
  }))
)
const RevenueForecastingPanel = React.lazy(() =>
  import('../modules/revenue-forecasting/RevenueForecastingPanel').then((m) => ({
    default: m.RevenueForecastingPanel
  }))
)
const CompliancePanel = React.lazy(() =>
  import('../modules/compliance/CompliancePanel').then((m) => ({ default: m.CompliancePanel }))
)
const MemoryPanel = React.lazy(() =>
  import('../modules/memory/MemoryPanel').then((m) => ({ default: m.MemoryPanel }))
)
const AutomationConfigPanel = React.lazy(() =>
  import('../modules/automation-config/AutomationConfigPanel').then((m) => ({
    default: m.AutomationConfigPanel
  }))
)
const IntegrationsHubPanel = React.lazy(() =>
  import('../modules/integrations-hub/IntegrationsHubPanel').then((m) => ({
    default: m.IntegrationsHubPanel
  }))
)
const EngineeringOpsPanel = React.lazy(() =>
  import('../modules/engineering-ops/EngineeringOpsPanel').then((m) => ({
    default: m.EngineeringOpsPanel
  }))
)
const LeadAssignmentPanel = React.lazy(() =>
  import('../modules/lead-assignment/LeadAssignmentPanel').then((m) => ({
    default: m.LeadAssignmentPanel
  }))
)
const RevenueOpsPanel = React.lazy(() =>
  import('../modules/revenue-ops/RevenueOpsPanel').then((m) => ({ default: m.RevenueOpsPanel }))
)
const DealsPaperworkPanel = React.lazy(() =>
  import('../modules/deals-paperwork/DealsPaperworkPanel').then((m) => ({
    default: m.DealsPaperworkPanel
  }))
)
const RequestsPanel = React.lazy(() =>
  import('../modules/requests/RequestsPanel').then((m) => ({ default: m.RequestsPanel }))
)
const DocsPanel = React.lazy(() =>
  import('../modules/docs/DocsPanel').then((m) => ({ default: m.DocsPanel }))
)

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

/**
 * Which shell region a module's content should render into.
 * 'center' (default) — full workspace, opens as a dock tab.
 * 'right' — compact utility/monitor content, opens in the inspector rail instead
 * of eating a center dock tab. Only appropriate for small, low-interaction views
 * (status lists, config toggles, timelines) — not full CRUD workspaces.
 *
 * 'bottom' — ambient/status content (logs, queues, alerts) that belongs in the
 * console strip alongside Activity/Terminal, same size constraints as 'right'.
 *
 * 'top' — a full workspace that doesn't need a permanent sidebar row. Launched
 * from the quick-access bar instead; still opens as a real center dock tab.
 */
export type ModuleRegion = 'center' | 'right' | 'bottom' | 'top'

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
  region?: ModuleRegion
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
    label: 'Home',
    icon: HomeIcon,
    group: 'clients',
    layer: 'primary',
    panel: HomePanel,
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
    aliasOf: null,
    region: 'top'
  },
  {
    id: 'schedule',
    label: 'Schedule',
    icon: CalendarDaysIcon,
    group: 'clients',
    layer: 'primary',
    panel: SchedulePanel,
    dockName: 'schedulePanel',
    ipcPrefix: 'booking',
    visibleInSidebar: true,
    aliasOf: null
  },
  // Calendar, Meetings and Booking are merged into Schedule above. They stay
  // registered so existing dock layouts and deep links keep resolving, but
  // they no longer occupy their own sidebar entries.
  {
    id: 'calendar',
    label: 'Calendar (availability)',
    icon: CalendarIcon,
    group: 'clients',
    layer: 'primary',
    panel: CalendarPanel,
    dockName: 'calendarPanel',
    ipcPrefix: 'calendar',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'channels',
    label: 'Channels',
    icon: PhoneIcon,
    group: 'clients',
    layer: 'primary',
    panel: ChannelsPanel,
    dockName: 'channelsPanel',
    ipcPrefix: 'calls',
    visibleInSidebar: true,
    aliasOf: null
  },
  // Calls and Social are tabs inside Channels above.
  {
    id: 'calls',
    label: 'Calls',
    icon: PhoneIcon,
    group: 'clients',
    layer: 'primary',
    panel: CallsPanel,
    dockName: 'callsPanel',
    ipcPrefix: 'calls',
    visibleInSidebar: false,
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
    visibleInSidebar: false,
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'client360',
    label: 'Client 360°',
    icon: UserGroupIcon,
    group: 'clients',
    layer: 'primary',
    panel: Client360Panel,
    dockName: 'client360Panel',
    ipcPrefix: 'client360',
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
    id: 'outreach-performance',
    label: 'Performance',
    icon: ChartBarIcon,
    group: 'outreach',
    layer: 'primary',
    panel: OutreachPerformancePanel,
    dockName: 'outreachPerformancePanel',
    ipcPrefix: 'tracking',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },
  // Email Tracking, Campaign Analytics and Deliverability are merged into
  // Performance above. Kept registered so saved layouts still resolve.
  {
    id: 'email-tracking',
    label: 'Email Tracking',
    icon: ChartBarIcon,
    group: 'outreach',
    layer: 'primary',
    panel: EmailTrackingPanel,
    dockName: 'emailTrackingPanel',
    ipcPrefix: 'email-tracking',
    visibleInSidebar: false,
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
    aliasOf: null,
    region: 'top'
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
    visibleInSidebar: false,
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
    visibleInSidebar: false,
    aliasOf: null
  },

  // ── Domain: Automation ──────────────────────────────────────────────────
  {
    id: 'automation-hub',
    label: 'Automation',
    icon: BoltIcon,
    group: 'automation',
    layer: 'primary',
    panel: AutomationHubPanel,
    dockName: 'automationHubPanel',
    ipcPrefix: 'automation',
    visibleInSidebar: true,
    aliasOf: null
  },
  // Workflows, Queue and Policies are tabs inside Automation above. Kept
  // registered so saved layouts and deep links still resolve.
  {
    id: 'automations',
    label: 'Workflows',
    icon: BoltIcon,
    group: 'automation',
    layer: 'primary',
    panel: AutomationsPanel,
    dockName: 'automationsPanel',
    ipcPrefix: 'automations',
    visibleInSidebar: false,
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
    visibleInSidebar: false,
    aliasOf: null,
    region: 'bottom'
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'data-ops',
    label: 'Data Operations',
    icon: SparklesIcon,
    group: 'automation',
    layer: 'primary',
    panel: DataOperationsPanel,
    dockName: 'dataOperationsPanel',
    ipcPrefix: 'bulk',
    visibleInSidebar: true,
    aliasOf: null
  },
  // Enrichment, Dedupe and Bulk Operations are merged into Data Operations
  // above. Kept registered so saved layouts still resolve.
  {
    id: 'enrichment',
    label: 'Enrichment',
    icon: SparklesIcon,
    group: 'automation',
    layer: 'primary',
    panel: EnrichmentPanel,
    dockName: 'enrichmentPanel',
    ipcPrefix: 'enrichment',
    visibleInSidebar: false,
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
    visibleInSidebar: false,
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
    aliasOf: null,
    region: 'top'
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
    aliasOf: null,
    region: 'top'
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'workbench',
    label: 'Workbench',
    icon: CodeBracketIcon,
    group: 'projects',
    layer: 'primary',
    panel: WorkbenchPanel,
    dockName: 'workbenchPanel',
    ipcPrefix: 'git',
    visibleInSidebar: true,
    aliasOf: null
  },
  // Editor, Terminal and Source Control are tabs inside Workbench above.
  // Kept registered so saved layouts and deep links still resolve.
  {
    id: 'editor',
    label: 'Editor',
    icon: CodeBracketIcon,
    group: 'projects',
    layer: 'developer',
    panel: EditorView,
    dockName: 'editorPanel',
    ipcPrefix: 'editor',
    visibleInSidebar: false,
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
    visibleInSidebar: false,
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
    aliasOf: null,
    region: 'top'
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'work',
    label: 'Work',
    icon: CheckCircleIcon,
    group: 'projects',
    layer: 'primary',
    panel: WorkPanel,
    dockName: 'workPanel',
    ipcPrefix: 'tasks',
    visibleInSidebar: false,
    aliasOf: null
  },
  // Tasks, Milestones and Time Tracking are merged into Work above. Kept
  // registered so saved layouts still resolve.
  {
    id: 'tasks',
    label: 'Tasks',
    icon: CheckCircleIcon,
    group: 'projects',
    layer: 'primary',
    panel: TaskPanel,
    dockName: 'tasksPanel',
    ipcPrefix: 'tasks',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'milestones',
    label: 'Milestones',
    icon: FlagIcon,
    group: 'projects',
    layer: 'primary',
    panel: MilestonePanel,
    dockName: 'milestonesPanel',
    ipcPrefix: 'milestones',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'time-tracking',
    label: 'Time Tracking',
    icon: ClockIcon,
    group: 'projects',
    layer: 'primary',
    panel: TimeTrackingPanel,
    dockName: 'timeTrackingPanel',
    ipcPrefix: 'time',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'projects-hub',
    label: 'Delivery',
    icon: FolderIcon,
    group: 'projects',
    layer: 'primary',
    panel: ProjectsHubPanel,
    dockName: 'projectsHubPanel',
    ipcPrefix: 'tasks',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },
  // Work, Templates and Client Portal are tabs inside Delivery above.
  {
    id: 'project-templates',
    label: 'Project Templates',
    icon: ClipboardDocumentCheckIcon,
    group: 'projects',
    layer: 'primary',
    panel: ProjectTemplatesPanel,
    dockName: 'projectTemplatesPanel',
    ipcPrefix: 'templates',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'client-portal',
    label: 'Client Portal',
    icon: UserCircleIcon,
    group: 'projects',
    layer: 'primary',
    panel: ClientPortalPanel,
    dockName: 'clientPortalPanel',
    ipcPrefix: 'portal',
    visibleInSidebar: false,
    aliasOf: null
  },
  // qa, cicd, and risk are folded into the "Engineering Ops" hub below as
  // tabs — kept here (hidden from sidebar) so their ids/panels still work
  // for anything that references them directly.
  {
    id: 'qa',
    label: 'QA & Quality Gates',
    icon: ShieldCheckIcon,
    group: 'projects',
    layer: 'primary',
    panel: QAPanel,
    dockName: 'qaPanel',
    ipcPrefix: 'testcase',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'cicd',
    label: 'CI/CD Pipelines',
    icon: BoltIcon,
    group: 'projects',
    layer: 'primary',
    panel: CICDPanel,
    dockName: 'cicdPanel',
    ipcPrefix: 'cicd',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'risk',
    label: 'Risk & Dependencies',
    icon: ShieldExclamationIcon,
    group: 'projects',
    layer: 'primary',
    panel: RiskPanel,
    dockName: 'riskPanel',
    ipcPrefix: 'risk',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'engineering-ops',
    label: 'Engineering Ops',
    icon: ShieldExclamationIcon,
    group: 'projects',
    layer: 'primary',
    panel: EngineeringOpsPanel,
    dockName: 'engineeringOpsPanel',
    ipcPrefix: 'testcase',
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
    visibleInSidebar: false,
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
    visibleInSidebar: false,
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
    aliasOf: null,
    region: 'bottom'
  },
  {
    id: 'pipeline',
    label: 'Deal Pipeline',
    icon: ChartBarIcon,
    group: 'business',
    layer: 'primary',
    panel: PipelinePanel,
    dockName: 'pipelinePanel',
    ipcPrefix: 'pipeline',
    visibleInSidebar: true,
    aliasOf: null
  },
  {
    id: 'invoicing',
    label: 'Invoicing',
    icon: CurrencyDollarIcon,
    group: 'business',
    layer: 'primary',
    panel: InvoicingPanel,
    dockName: 'invoicingPanel',
    ipcPrefix: 'invoice',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'deals-paperwork',
    label: 'Deals & Paperwork',
    icon: CurrencyDollarIcon,
    group: 'business',
    layer: 'primary',
    panel: DealsPaperworkPanel,
    dockName: 'dealsPaperworkPanel',
    ipcPrefix: 'quotes',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },

  // ── Domain: Team ────────────────────────────────────────────────────────
  // notes and knowledge merge into "Docs" below as one master-detail view —
  // kept registered (hidden) so their ids/panels still resolve directly.
  {
    id: 'notes',
    label: 'Notes',
    icon: DocumentTextIcon,
    group: 'team',
    layer: 'primary',
    panel: NotesPanel,
    dockName: 'notesPanel',
    ipcPrefix: 'notes',
    visibleInSidebar: false,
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'docs',
    label: 'Docs',
    icon: DocumentTextIcon,
    group: 'team',
    layer: 'primary',
    panel: DocsPanel,
    dockName: 'docsPanel',
    ipcPrefix: 'notes',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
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
    // Surfaced as a tab inside Integrations; kept registered for saved layouts.
    visibleInSidebar: false,
    aliasOf: null
  },
  // crm-sync folds into "Integrations" (below, near integration-marketplace);
  // external-webhooks, slack-notifications, retry-policies fold into
  // "Automation Config". All four kept registered (hidden) for their ids.
  {
    id: 'crm-sync',
    label: 'CRM Sync',
    icon: ArrowsRightLeftIcon,
    group: 'team',
    layer: 'primary',
    panel: CRMSyncPanel,
    dockName: 'crmSyncPanel',
    ipcPrefix: 'crm-sync',
    visibleInSidebar: false,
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'lead-assignment',
    label: 'Lead Assignment',
    icon: ArrowPathRoundedSquareIcon,
    group: 'team',
    layer: 'primary',
    panel: LeadAssignmentPanel,
    dockName: 'leadAssignmentPanel',
    ipcPrefix: 'lead-routing',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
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
    visibleInSidebar: false,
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
    visibleInSidebar: false,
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
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'automation-config',
    label: 'Automation Config',
    icon: ArrowPathIcon,
    group: 'team',
    layer: 'primary',
    panel: AutomationConfigPanel,
    dockName: 'automationConfigPanel',
    ipcPrefix: 'retry-policies',
    visibleInSidebar: false,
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
    aliasOf: null,
    region: 'top'
  },
  {
    id: 'system',
    label: 'System',
    icon: CommandLineIcon,
    group: 'system',
    layer: 'primary',
    panel: SystemPanel,
    dockName: 'systemPanel',
    ipcPrefix: 'system',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'bottom'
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
    aliasOf: null,
    region: 'top'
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
    aliasOf: null,
    region: 'right'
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
  },
  {
    id: 'rbac',
    label: 'Roles & Permissions',
    icon: ShieldCheckIcon,
    group: 'team',
    layer: 'primary',
    panel: RBACPanel,
    dockName: 'rbacPanel',
    ipcPrefix: 'rbac',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },
  {
    id: 'vendors',
    label: 'Vendors',
    icon: BuildingOfficeIcon,
    group: 'team',
    layer: 'primary',
    panel: VendorsPanel,
    dockName: 'vendorsPanel',
    ipcPrefix: 'vendor',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
  },
  // tickets and change-requests merge into "Requests" below — kept
  // registered (hidden) so their ids/panels still resolve directly.
  {
    id: 'tickets',
    label: 'Tickets',
    icon: TicketIcon,
    group: 'team',
    layer: 'primary',
    panel: TicketsPanel,
    dockName: 'ticketsPanel',
    ipcPrefix: 'ticket',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'change-requests',
    label: 'Change Requests',
    icon: ClipboardDocumentListIcon,
    group: 'projects',
    layer: 'primary',
    panel: ChangeRequestsPanel,
    dockName: 'changeRequestsPanel',
    ipcPrefix: 'change',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'requests',
    label: 'Requests',
    icon: TicketIcon,
    group: 'team',
    layer: 'primary',
    panel: RequestsPanel,
    dockName: 'requestsPanel',
    ipcPrefix: 'ticket',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
  },
  {
    id: 'renewals',
    label: 'Renewals',
    icon: ArrowTrendingUpIcon,
    group: 'business',
    layer: 'primary',
    panel: RenewalPanel,
    dockName: 'renewalsPanel',
    ipcPrefix: 'renewal',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'referrals',
    label: 'Referrals',
    icon: GiftIcon,
    group: 'business',
    layer: 'primary',
    panel: ReferralsPanel,
    dockName: 'referralsPanel',
    ipcPrefix: 'referral',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'revenue-ops',
    label: 'Revenue Ops',
    icon: ArrowTrendingUpIcon,
    group: 'business',
    layer: 'primary',
    panel: RevenueOpsPanel,
    dockName: 'revenueOpsPanel',
    ipcPrefix: 'renewal',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },
  {
    id: 'activity',
    label: 'Activity',
    icon: ClockIcon,
    group: 'team',
    layer: 'primary',
    panel: ActivityTimelinePanel,
    dockName: 'activityPanel',
    ipcPrefix: 'activity',
    visibleInSidebar: false,
    aliasOf: null,
    region: 'right'
  },

  // ── Previously backend-only domains, now wired to real panels ──────────
  {
    id: 'brief',
    label: 'Executive Brief',
    icon: SunIcon,
    group: 'team',
    layer: 'primary',
    panel: ExecutiveBriefPanel,
    dockName: 'briefPanel',
    ipcPrefix: 'brief',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'attention',
    label: 'Attention',
    icon: BellIcon,
    group: 'team',
    layer: 'primary',
    panel: AttentionPanel,
    dockName: 'attentionPanel',
    ipcPrefix: 'notifications',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
  },
  // Notifications, Executive Brief and Activity are merged into Attention
  // above. Kept registered so saved layouts still resolve.
  {
    id: 'notifications',
    label: 'Notifications',
    icon: BellIcon,
    group: 'team',
    layer: 'primary',
    panel: NotificationsPanel,
    dockName: 'notificationsPanel',
    ipcPrefix: 'notifications',
    region: 'right',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'lead-intelligence',
    label: 'Lead Intelligence',
    icon: FireIcon,
    group: 'clients',
    layer: 'primary',
    panel: LeadIntelligencePanel,
    dockName: 'leadIntelligencePanel',
    ipcPrefix: 'predictive',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'bulk-operations',
    label: 'Bulk Operations',
    icon: ArrowUpTrayIcon,
    group: 'automation',
    layer: 'primary',
    panel: BulkOperationsPanel,
    dockName: 'bulkOperationsPanel',
    ipcPrefix: 'bulk',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'custom-fields',
    label: 'Custom Fields',
    icon: ListBulletIcon,
    group: 'system',
    layer: 'primary',
    panel: CustomFieldsPanel,
    dockName: 'customFieldsPanel',
    ipcPrefix: 'customFields',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
  },
  {
    id: 'integration-marketplace',
    label: 'Integration Marketplace',
    icon: CubeIcon,
    group: 'team',
    layer: 'primary',
    panel: IntegrationMarketplacePanel,
    dockName: 'integrationMarketplacePanel',
    ipcPrefix: 'integrations',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'integrations-hub',
    label: 'Integrations',
    icon: CubeIcon,
    group: 'team',
    layer: 'primary',
    panel: IntegrationsHubPanel,
    dockName: 'integrationsHubPanel',
    ipcPrefix: 'integrations',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },
  {
    id: 'meetings',
    label: 'Meeting Notes',
    icon: VideoCameraIcon,
    group: 'clients',
    layer: 'primary',
    panel: MeetingNotesPanel,
    dockName: 'meetingsPanel',
    ipcPrefix: 'meeting',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'booking',
    label: 'Booking & Scheduling',
    icon: CalendarDaysIcon,
    group: 'clients',
    layer: 'primary',
    panel: BookingPanel,
    dockName: 'bookingPanel',
    ipcPrefix: 'booking',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'segments',
    label: 'Segments & Smart Lists',
    icon: RectangleGroupIcon,
    group: 'outreach',
    layer: 'primary',
    panel: SegmentsPanel,
    dockName: 'segmentsPanel',
    ipcPrefix: 'segment',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'top'
  },
  {
    id: 'competitor-intelligence',
    label: 'Competitor Intelligence',
    icon: EyeIcon,
    group: 'business',
    layer: 'primary',
    panel: CompetitorIntelligencePanel,
    dockName: 'competitorIntelligencePanel',
    ipcPrefix: 'competitor',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
  },
  {
    id: 'proposals',
    label: 'Proposal Builder',
    icon: DocumentDuplicateIcon,
    group: 'business',
    layer: 'primary',
    panel: ProposalBuilderPanel,
    dockName: 'proposalsPanel',
    ipcPrefix: 'proposal',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'revenue-forecasting',
    label: 'Revenue Forecasting',
    icon: ArrowTrendingUpIcon,
    group: 'business',
    layer: 'primary',
    panel: RevenueForecastingPanel,
    dockName: 'revenueForecastingPanel',
    ipcPrefix: 'revenue',
    visibleInSidebar: false,
    aliasOf: null
  },
  {
    id: 'compliance',
    label: 'Compliance',
    icon: ScaleIcon,
    group: 'system',
    layer: 'primary',
    panel: CompliancePanel,
    dockName: 'compliancePanel',
    ipcPrefix: 'compliance',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'bottom'
  },
  {
    id: 'memory',
    label: 'Agent Memory',
    icon: CpuChipIcon,
    group: 'system',
    layer: 'developer',
    panel: MemoryPanel,
    dockName: 'memoryPanel',
    ipcPrefix: 'memory',
    visibleInSidebar: true,
    aliasOf: null,
    region: 'right'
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
  // Modules assigned a region (right/bottom/top) get their own launcher in
  // that region's chrome (inspector rail, console strip, or quick-access bar)
  // instead of a permanent sidebar row -- that's what keeps the tree short.
  // They're still reachable: search still finds them, and DockLayout/RightPanel/
  // BottomActivityPanel all key off the same MODULES list.
  const visible = MODULES.filter((m) => m.visibleInSidebar && !m.region)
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
      const Panel = m.panel
      components[m.dockName] = () =>
        React.createElement(
          ErrorBoundary,
          { compact: true, label: m.label },
          React.createElement(
            React.Suspense,
            { fallback: React.createElement(PanelLoadingFallback) },
            React.createElement(Panel)
          )
        )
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
