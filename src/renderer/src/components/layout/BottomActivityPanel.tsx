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
import { TerminalView } from '../TerminalView'
import { NotesPanel } from '../../modules/notes/NotesPanel'
import { WhiteboardView } from '../WhiteboardView'
import { EditorView } from '../EditorView'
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
    hexColor: string
  }
> = {
  running: { icon: <Loader2 size={14} className="animate-spin" />, hexColor: '#f59e0b' },
  completed: { icon: <CheckCircle size={14} />, hexColor: '#22c55e' },
  failed: { icon: <XCircle size={14} />, hexColor: '#ef4444' },
  retrying: { icon: <AlertCircle size={14} />, hexColor: '#f59e0b' },
  queued: { icon: <Play size={14} />, hexColor: '#8b5cf6' }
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
                  borderRadius: 8,
                  border: '1px solid var(--arix-border)'
                }}
              >
                <div style={{ color: STATUS_CONFIG[job.status]?.hexColor || '#8b5cf6' }}>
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
          <TerminalView />
        </div>
      )
    case 'notes':
      return <NotesPanel />
    case 'whiteboard':
      return <WhiteboardView />
    case 'editor':
      return <EditorView />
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

  return (
    <div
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
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {visibleTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabId)}
                style={isActive ? activeTabStyle : tabStyle}
              >
                <Icon size={12} />
                <span>{tab.label}</span>
                {tab.id === 'activity' && runningJobsCount > 0 && (
                  <span
                    style={{
                      fontSize: 9,
                      background: 'rgba(255,255,255,0.06)',
                      padding: '1px 6px',
                      borderRadius: 4
                    }}
                  >
                    {runningJobsCount}
                  </span>
                )}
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
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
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
                      borderRadius: 4,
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
