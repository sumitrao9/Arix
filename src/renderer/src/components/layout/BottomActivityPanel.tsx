import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import {
  X,
  GripVertical,
  Play,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  ChevronDown,
  Activity,
  Terminal,
  FileText,
  Square,
  Edit,
  Zap
} from 'lucide-react'
// This panel is part of the always-mounted shell chrome (rendered by
// PanelLayout unconditionally), so eagerly importing Monaco/xterm/tldraw here
// -- as opposed to via the lazily-loaded module registry -- pulled all three
// of the app's heaviest dependencies into the main bundle regardless of how
// module panels themselves were loaded. Lazy here too, same fallback.
const TerminalView = React.lazy(() =>
  import('../TerminalView').then((m) => ({ default: m.TerminalView }))
)
const WhiteboardView = React.lazy(() =>
  import('../WhiteboardView').then((m) => ({ default: m.WhiteboardView }))
)
const EditorView = React.lazy(() =>
  import('../EditorView').then((m) => ({ default: m.EditorView }))
)
import { NotesPanel } from '../../modules/notes/NotesPanel'
import { PerformanceDashboard } from '../../modules/professional/PerformanceDashboard'
import { ActionHistory } from '../../modules/professional/ActionHistory'
import { MacroRecorder } from '../../modules/professional/MacroRecorder'
import { SystemMonitors } from '../../modules/professional/SystemMonitors'
import { QuickActions } from '../../modules/premium/QuickActions'
import { FloatingDock } from '../../modules/premium/FloatingDock'
import { QuickScratchpad } from '../shared/QuickScratchpad'
import { EmailTemplateLibrary } from '../shared/EmailTemplateLibrary'
import { CampaignTimezoneScheduler } from '../shared/CampaignTimezoneScheduler'
import { DuplicateLeadMerge } from '../shared/DuplicateLeadMerge'
import { KeyboardMacroPlayground } from '../shared/KeyboardMacroPlayground'
import { ModuleUsageStats } from '../shared/ModuleUsageStats'
import { CustomAlertRules } from '../shared/CustomAlertRules'
import { ImportProgressTracker } from '../shared/ImportProgressTracker'
import { LeadInteractionTimeline } from '../shared/LeadInteractionTimeline'
import { QuickBulkTagManager } from '../shared/QuickBulkTagManager'
import { LeadSourceAttribution } from '../shared/LeadSourceAttribution'
import { EmptyState } from '../../components/shared/EmptyState'
import { BackgroundTaskTray } from '../../modules/feedback/BackgroundTaskTray'
import { MODULES } from '../../shell/module-registry'
import { ErrorBoundary } from '../shared/ErrorBoundary'
import { PanelLoadingFallback } from '../shared/PanelLoadingFallback'
import { useUIStore } from '../../stores/ui.store'

// visibleInSidebar also gates region pickers: modules folded into a merge
// keep their region for backward-compat but must not resurface here.
const BOTTOM_REGION_MODULES = MODULES.filter((m) => m.region === 'bottom' && m.visibleInSidebar)

type JobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'retrying'

interface Job {
  readonly id: string
  readonly type: string
  status: JobStatus
  progress: number
  message: string
  readonly timestamp: Date
}

const PANEL_MIN_HEIGHT = 120
const PANEL_MAX_HEIGHT = 400

interface BottomActivityPanelProps {
  activeModule: string
  onClose: () => void
  onResize: (height: number) => void
}

const STATUS_CONFIG: Record<
  JobStatus,
  {
    icon: React.ReactNode
    color: string
  }
> = {
  running: { icon: <Loader2 size={14} className="animate-spin" />, color: 'var(--arix-warning)' },
  completed: { icon: <CheckCircle size={14} />, color: 'var(--arix-success)' },
  failed: { icon: <XCircle size={14} />, color: 'var(--arix-danger)' },
  retrying: { icon: <AlertCircle size={14} />, color: 'var(--arix-warning)' },
  queued: { icon: <Play size={14} />, color: 'var(--arix-accent)' }
}

// Core tabs shown as tab buttons — the rest are in "More" dropdown
// Made context-aware: 3 base tabs + up to 4 module-specific tabs (max 7)
const BASE_TABS = [
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'terminal', label: 'Terminal', icon: Terminal },
  { id: 'notes', label: 'Notes', icon: FileText }
] as const

// Module-specific tabs added on top of the base set (contextual disclosure)
const CONTEXT_TABS: Record<string, { id: string; label: string; icon: any }[]> = {
  editor: [{ id: 'editor', label: 'Editor', icon: Edit }],
  terminal: [{ id: 'editor', label: 'Editor', icon: Edit }],
  git: [{ id: 'editor', label: 'Editor', icon: Edit }],
  projects: [
    { id: 'editor', label: 'Editor', icon: Edit },
    { id: 'whiteboard', label: 'Whiteboard', icon: Square }
  ],
  files: [
    { id: 'editor', label: 'Editor', icon: Edit },
    { id: 'whiteboard', label: 'Whiteboard', icon: Square }
  ],
  whiteboard: [
    { id: 'editor', label: 'Editor', icon: Edit },
    { id: 'whiteboard', label: 'Whiteboard', icon: Square }
  ],
  leads: [{ id: 'quickActions', label: 'Quick Actions', icon: Zap }],
  campaigns: [{ id: 'quickActions', label: 'Quick Actions', icon: Zap }],
  'email-accounts': [{ id: 'quickActions', label: 'Quick Actions', icon: Zap }],
  quotes: [{ id: 'quickActions', label: 'Quick Actions', icon: Zap }],
  contracts: [{ id: 'quickActions', label: 'Quick Actions', icon: Zap }],
  reports: [{ id: 'performance', label: 'Performance', icon: Activity }]
}

// Advanced tabs hidden in "More" dropdown
const ADVANCED_TABS = [
  { id: 'performance', label: 'Performance' },
  { id: 'actionHistory', label: 'Action History' },
  { id: 'macroRecorder', label: 'Macro Recorder' },
  { id: 'systemMonitors', label: 'System Monitors' },
  { id: 'floatingDock', label: 'Floating Dock' },
  { id: 'scratchpad', label: 'Scratchpad' },
  { id: 'emailTemplates', label: 'Email Templates' },
  { id: 'timezoneScheduler', label: 'Timezone Scheduler' },
  { id: 'duplicateMerge', label: 'Duplicate Merge' },
  { id: 'macroPlayground', label: 'Macro Playground' },
  { id: 'usageStats', label: 'Usage Stats' },
  { id: 'alertRules', label: 'Alert Rules' },
  { id: 'importProgress', label: 'Import Progress' },
  { id: 'interactionTimeline', label: 'Timeline' },
  { id: 'bulkTagManager', label: 'Bulk Tags' },
  { id: 'leadSourceAttribution', label: 'Lead Sources' }
] as const

type TabId =
  | 'activity'
  | 'terminal'
  | 'notes'
  | 'whiteboard'
  | 'editor'
  | 'quickActions'
  | (typeof ADVANCED_TABS)[number]['id']

const tabStyle: React.CSSProperties = {
  padding: '10px 12px',
  background: 'transparent',
  border: 'none',
  color: 'var(--arix-text-secondary)',
  borderBottom: '2px solid transparent',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 400,
  outline: 'none',
  transition: 'all 0.2s',
  display: 'flex',
  alignItems: 'center',
  gap: 6
}

const activeTabStyle: React.CSSProperties = {
  ...tabStyle,
  color: 'var(--arix-accent)',
  borderBottom: '2px solid var(--arix-accent)',
  fontWeight: 600
}

interface TabContentProps {
  activeTab: TabId
  jobs: Job[]
  formatTimeAgo: (date: Date) => string
}

const TabContent: React.FC<TabContentProps> = ({ activeTab, jobs, formatTimeAgo }) => {
  switch (activeTab) {
    case 'activity':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {jobs.length === 0 ? (
            <EmptyState
              title="No background jobs running"
              description="Background tasks (scraping, syncs, sends) will appear here when active."
              icon={<Activity size={24} />}
            />
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 14px',
                  background: 'var(--arix-bg-surface)',
                  borderRadius: 'var(--arix-radius)',
                  border: '1px solid var(--arix-border)'
                }}
              >
                <div style={{ color: STATUS_CONFIG[job.status]?.color || 'var(--arix-accent)' }}>
                  {STATUS_CONFIG[job.status]?.icon || <Play size={14} />}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 600 }}>{job.type.toUpperCase()}</span>
                    <span style={{ color: 'var(--arix-text-secondary)' }}>
                      {formatTimeAgo(job.timestamp)}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                    {job.message}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )
    case 'terminal':
      return (
        <div style={{ height: '100%', minHeight: 120 }}>
          <ErrorBoundary compact label="Terminal">
            <React.Suspense fallback={<PanelLoadingFallback />}>
              <TerminalView />
            </React.Suspense>
          </ErrorBoundary>
        </div>
      )
    case 'notes':
      return <NotesPanel />
    case 'whiteboard':
      return (
        <ErrorBoundary compact label="Whiteboard">
          <React.Suspense fallback={<PanelLoadingFallback />}>
            <WhiteboardView />
          </React.Suspense>
        </ErrorBoundary>
      )
    case 'editor':
      return (
        <ErrorBoundary compact label="Editor">
          <React.Suspense fallback={<PanelLoadingFallback />}>
            <EditorView />
          </React.Suspense>
        </ErrorBoundary>
      )
    case 'quickActions':
      return <QuickActions actions={[]} />
    case 'performance':
      return <PerformanceDashboard />
    case 'actionHistory':
      return <ActionHistory />
    case 'macroRecorder':
      return <MacroRecorder />
    case 'systemMonitors':
      return <SystemMonitors />
    case 'floatingDock':
      return <FloatingDock items={[]} />
    case 'scratchpad':
      return <QuickScratchpad />
    case 'emailTemplates':
      return <EmailTemplateLibrary />
    case 'timezoneScheduler':
      return <CampaignTimezoneScheduler />
    case 'duplicateMerge':
      return <DuplicateLeadMerge leads={[]} onMerge={() => {}} />
    case 'macroPlayground':
      return <KeyboardMacroPlayground />
    case 'usageStats':
      return <ModuleUsageStats />
    case 'alertRules':
      return <CustomAlertRules />
    case 'importProgress':
      return <ImportProgressTracker />
    case 'interactionTimeline':
      return <LeadInteractionTimeline />
    case 'bulkTagManager':
      return <QuickBulkTagManager />
    case 'leadSourceAttribution':
      return <LeadSourceAttribution />
    default:
      return null
  }
}

export const BottomActivityPanel: React.FC<BottomActivityPanelProps> = ({
  onClose,
  onResize,
  activeModule
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('activity')
  const [jobs, setJobs] = useState<Job[]>([])
  const [showMoreDropdown, setShowMoreDropdown] = useState(false)
  const isMountedRef = useRef(true)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const setActiveModule = useUIStore((s) => s.setActiveModule)

  // Context-aware tab bar: 3 base tabs + up to 4 module-specific (max 7)
  const visibleTabs = useMemo(() => {
    const ctx = CONTEXT_TABS[activeModule || ''] || []
    // Deduplicate by id, cap at 7 total tabs
    const merged = [...BASE_TABS, ...ctx]
    const seen = new Set<string>()
    const result: { id: string; label: string; icon: any }[] = []
    for (const t of merged) {
      if (seen.has(t.id)) continue
      seen.add(t.id)
      result.push(t)
      if (result.length >= 7) break
    }
    return result
  }, [activeModule])

  useEffect(() => {
    isMountedRef.current = true

    const loadJobs = async () => {
      try {
        const dbJobs = (await (window as any).electron?.ipcRenderer.invoke('jobs:list')) || []
        if (isMountedRef.current) {
          setJobs(
            dbJobs.map((j: any) => ({
              id: j.id,
              type: j.type,
              status: j.status as JobStatus,
              progress: j.status === 'completed' ? 100 : 0,
              message: j.lastError ? `Failed: ${j.lastError}` : `Job enqueued`,
              timestamp: new Date(j.createdAt || Date.now())
            }))
          )
        }
      } catch (e) {
        console.error(e)
      }
    }
    loadJobs()

    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowMoreDropdown(false)
      }
    }
    if (showMoreDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMoreDropdown])

  const formatTimeAgo = useCallback((date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    return `${hours}h ago`
  }, [])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      const startY = e.clientY
      const panelElement = e.currentTarget.parentElement
      if (!panelElement) return
      const startHeight = parseInt(getComputedStyle(panelElement).height, 10)

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!isMountedRef.current) return
        const deltaY = moveEvent.clientY - startY
        const newHeight = startHeight - deltaY
        const clampedHeight = Math.max(PANEL_MIN_HEIGHT, Math.min(PANEL_MAX_HEIGHT, newHeight))
        onResize(clampedHeight)
      }

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    },
    [onResize]
  )

  const runningJobsCount = jobs.filter(
    (job) => job.status === 'running' || job.status === 'queued'
  ).length

  // Modules registered with region: 'bottom' render their real panel directly
  // in the console strip instead of the generic activity/terminal tab set —
  // same generic escape hatch as RightPanel uses for region: 'right'.
  const regionModule = MODULES.find((m) => m.id === activeModule && m.region === 'bottom')
  if (regionModule && regionModule.panel) {
    const Panel = regionModule.panel
    return (
      <div
        role="region"
        aria-label={regionModule.label}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose()
        }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
          color: 'var(--arix-text-primary)'
        }}
      >
        <div
          style={{
            width: '100%',
            height: 18,
            cursor: 'ns-resize',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            flexShrink: 0
          }}
          onMouseDown={handleMouseDown}
        >
          <GripVertical size={14} style={{ transform: 'rotate(90deg)', opacity: 0.3 }} />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 16px',
            borderBottom: '1px solid var(--arix-border)',
            flexShrink: 0,
            height: 32
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span style={{ fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
              {regionModule.label}
            </span>
            {BOTTOM_REGION_MODULES.length > 1 && (
              <div role="tablist" aria-label="Console panels" style={{ display: 'flex', gap: 2 }}>
                {BOTTOM_REGION_MODULES.map((m) => {
                  const Icon = m.icon
                  const active = activeModule === m.id
                  return (
                    <button
                      key={m.id}
                      role="tab"
                      aria-selected={active}
                      title={m.label}
                      onClick={() => setActiveModule(m.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 22,
                        height: 22,
                        borderRadius: 4,
                        border: 'none',
                        cursor: 'pointer',
                        background: active ? 'var(--arix-accent-soft)' : 'transparent',
                        color: active ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
                      }}
                    >
                      <Icon style={{ width: 13, height: 13 }} />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <X size={16} />
          </button>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <ErrorBoundary compact label={regionModule.label}>
            <React.Suspense fallback={<PanelLoadingFallback />}>
              <Panel />
            </React.Suspense>
          </ErrorBoundary>
        </div>
      </div>
    )
  }

  return (
    <div
      role="region"
      aria-label="Console"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        color: 'var(--arix-text-primary)'
      }}
    >
      <div
        style={{
          width: '100%',
          height: 18,
          cursor: 'ns-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent'
        }}
        onMouseDown={handleMouseDown}
      >
        <GripVertical size={14} style={{ transform: 'rotate(90deg)', opacity: 0.3 }} />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 16px',
          borderBottom: '1px solid var(--arix-border)',
          flexShrink: 0
        }}
      >
        <div
          role="tablist"
          aria-label="Activity panel tabs"
          style={{ display: 'flex', gap: 8, alignItems: 'center' }}
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id as TabId)}
                style={isActive ? activeTabStyle : tabStyle}
              >
                <Icon size={12} />
                <span>{tab.label}</span>
                {tab.id === 'activity' && runningJobsCount > 0 && (
                  <span
                    style={{
                      fontSize: 9,
                      background: 'var(--arix-hover-strong)',
                      padding: '1px 6px',
                      borderRadius: 'var(--arix-radius-xs)'
                    }}
                  >
                    {runningJobsCount}
                  </span>
                )}
              </button>
            )
          })}

          {BOTTOM_REGION_MODULES.length > 0 && (
            <div
              style={{
                width: 1,
                alignSelf: 'stretch',
                background: 'var(--arix-border)',
                margin: '6px 2px'
              }}
            />
          )}
          {BOTTOM_REGION_MODULES.map((m) => {
            const Icon = m.icon
            const isActive = activeModule === m.id
            return (
              <button
                key={m.id}
                role="tab"
                aria-selected={isActive}
                title={m.label}
                onClick={() => setActiveModule(m.id)}
                style={isActive ? activeTabStyle : tabStyle}
              >
                <Icon style={{ width: 12, height: 12 }} />
                <span>{m.label}</span>
              </button>
            )
          })}

          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button
              onClick={() => setShowMoreDropdown(!showMoreDropdown)}
              style={{
                ...tabStyle,
                padding: '10px 8px'
              }}
            >
              <ChevronDown size={12} style={{ transition: 'transform 0.2s' }} />
            </button>

            {showMoreDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  zIndex: 100,
                  background: 'var(--arix-elevated-solid)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 'var(--arix-radius)',
                  boxShadow: 'var(--arix-shadow-lg)',
                  padding: 4,
                  minWidth: 160,
                  maxHeight: 240,
                  overflowY: 'auto'
                }}
              >
                {ADVANCED_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id)
                      setShowMoreDropdown(false)
                    }}
                    style={{
                      width: '100%',
                      padding: '6px 12px',
                      background: 'transparent',
                      border: 'none',
                      color:
                        activeTab === tab.id ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
                      fontSize: 12,
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderRadius: 'var(--arix-radius-xs)',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.background = 'var(--arix-bg-hover)')}
                    onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        <TabContent activeTab={activeTab} jobs={jobs} formatTimeAgo={formatTimeAgo} />
      </div>

      {/* Floating BackgroundTaskTray — companion view when panel is collapsed or as overlay */}
      {jobs.some((j) => j.status === 'running' || j.status === 'queued') && (
        <BackgroundTaskTray
          tasks={jobs
            .filter((j) => j.status === 'running' || j.status === 'queued' || j.status === 'failed')
            .slice(0, 10)
            .map((j) => ({
              id: j.id,
              name: j.type,
              status: j.status === 'retrying' ? 'queued' : j.status,
              progress: j.progress,
              details: j.message,
              startedAt: j.timestamp.toISOString()
            }))}
          expanded={false}
        />
      )}
    </div>
  )
}
