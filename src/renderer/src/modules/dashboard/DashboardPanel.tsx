import React, { useState, useEffect } from 'react'
import {
  Search,
  Command,
  Mail,
  Briefcase,
  FileText,
  GitBranch,
  HardDrive,
  Plus,
  Folder,
  File,
  ArrowRight,
  Activity,
  Info,
  Globe,
  Users as UsersIcon,
  Search as SearchIcon,
  Sparkles,
  Copy,
  Mail as MailIcon,
  Play,
  LineChart,
  Settings,
  Link2,
  Server,
  ArrowUp,
  ArrowDown,
  Pin,
  ChevronDown,
  ChevronUp,
  Calendar,
  CloudLightning,
  CheckCircle,
  AlertTriangle,
  Clock,
  Download,
  UploadCloud,
  FileSpreadsheet,
  Zap,
  CheckSquare
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend
} from 'chart.js'
import { ProgressOverlay } from '../../modules/feedback/ProgressOverlay'
import { DiscoveryTips } from '../../modules/feedback/DiscoveryTips'
import { EmptyState } from '../../components/shared/EmptyState'
import { LiveProgressBar } from '../../modules/feedback/LiveProgressBar'
import { ContextTooltip } from '../../modules/feedback/ContextTooltip'

export const SystemMonitor: React.FC = () => {
  const [stats, setStats] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const s = await (window as any).electron?.ipcRenderer.invoke('sys:getStats')
        if (s) {
          setStats(s)
          setError(null)
        } else {
          setError('System stats not available')
        }
      } catch (e) {
        setError('System monitoring not implemented')
      }
    }
    fetchStats()
    const interval = setInterval(fetchStats, 10000)
    return () => clearInterval(interval)
  }, [])

  if (error) {
    return (
      <div style={{ padding: 10, textAlign: 'center', color: '#a09cbb' }}>
        <p style={{ margin: 0, fontSize: 12 }}>🛠️ System monitoring coming soon</p>
      </div>
    )
  }

  if (!stats)
    return (
      <div style={{ padding: 8, color: '#8b5cf6', fontSize: 11 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ animation: 'arix-spin 0.8s linear infinite' }}>⏳</span>
          Loading diagnostics...
        </div>
      </div>
    )

  const usedMem = stats.totalMem - stats.freeMem
  const memPercent = Math.round((usedMem / stats.totalMem) * 100)
  const cpuModel = stats.cpus[0]?.model || 'Unknown CPU'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Globe size={14} color="#f59e0b" />
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 2
            }}
          >
            <span style={{ color: '#e2e0ed' }}>CPU Usage</span>
            <span style={{ color: '#a09cbb' }}>{stats.loadAvg?.[0]?.toFixed(1) || '0'}%</span>
          </div>
          <LiveProgressBar
            value={Math.min((stats.loadAvg?.[0] || 0) * 10, 100)}
            color="#f59e0b"
            height={4}
            showValue={false}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Server size={14} color="#8b5cf6" />
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 2
            }}
          >
            <span style={{ color: '#e2e0ed' }}>Memory (RAM)</span>
            <span style={{ color: '#a09cbb' }}>{memPercent}%</span>
          </div>
          <LiveProgressBar value={memPercent} color="#8b5cf6" height={4} showValue={false} />
        </div>
      </div>
    </div>
  )
}

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, ChartTooltip, Legend)

interface WidgetConfig {
  id: string
  title: string
  collapsed: boolean
  pinned: boolean
  order: number
}

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'quickActions', title: '⚡ Quick Actions', collapsed: false, pinned: false, order: 0 },
  { id: 'pipeline', title: '📊 Pipeline Overview', collapsed: false, pinned: false, order: 1 },
  { id: 'runningJobs', title: '⚙️ Running Jobs Queue', collapsed: false, pinned: false, order: 2 },
  {
    id: 'recentActivity',
    title: '🕒 Recent Activity History',
    collapsed: false,
    pinned: false,
    order: 3
  },
  {
    id: 'browserWorkspace',
    title: '🌐 Browser Workspace & Bookmarks',
    collapsed: false,
    pinned: false,
    order: 4
  },
  { id: 'calendar', title: '📅 Operations Schedule', collapsed: false, pinned: false, order: 5 },
  { id: 'notes', title: '📝 Markdown Work Notes', collapsed: false, pinned: false, order: 6 },
  {
    id: 'fileCenter',
    title: '📁 File Center & Uploads',
    collapsed: false,
    pinned: false,
    order: 7
  },
  {
    id: 'integrationStatus',
    title: '🔗 Integration Sync Status',
    collapsed: false,
    pinned: false,
    order: 8
  },
  { id: 'systemHealth', title: '💻 System Diagnostics', collapsed: false, pinned: false, order: 9 }
]

const QUICK_ACTIONS = [
  {
    id: 'new_lead',
    title: 'New Lead',
    desc: 'Add manual lead',
    icon: UsersIcon,
    color: '#6366f1',
    bgColor: 'rgba(99,102,241,0.1)',
    borderColor: 'rgba(99, 102, 241, 0.2)',
    target: 'leads'
  },
  {
    id: 'new_campaign',
    title: 'New Campaign',
    desc: 'Email sequence',
    icon: MailIcon,
    color: '#10b981',
    bgColor: 'rgba(16,185,129,0.1)',
    borderColor: 'rgba(16, 185, 129, 0.2)',
    target: 'campaigns'
  },
  {
    id: 'start_workflow',
    title: 'Start Workflow',
    desc: 'Trigger layout',
    icon: Play,
    color: '#f59e0b',
    bgColor: 'rgba(245,158,11,0.1)',
    borderColor: 'rgba(245, 158, 11, 0.2)',
    target: 'automations'
  },
  {
    id: 'import_csv',
    title: 'Import CSV',
    desc: 'Load lead records',
    icon: UploadCloud,
    color: '#3b82f6',
    bgColor: 'rgba(59,130,246,0.1)',
    borderColor: 'rgba(59, 130, 246, 0.2)',
    target: 'leads'
  },
  {
    id: 'open_browser',
    title: 'Open Browser',
    desc: 'Isolated web session',
    icon: Globe,
    color: '#06b6d4',
    bgColor: 'rgba(6,182,212,0.1)',
    borderColor: 'rgba(6, 182, 212, 0.2)',
    target: 'browser'
  },
  {
    id: 'view_reports',
    title: 'View Reports',
    desc: 'Outreach metrics',
    icon: LineChart,
    color: '#ec4899',
    bgColor: 'rgba(236,72,153,0.1)',
    borderColor: 'rgba(236, 72, 153, 0.2)',
    target: 'reports'
  }
]

export const DashboardPanel: React.FC = () => {
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const setActiveModule = useUIStore((s) => s.setActiveModule)
  const themeMode = useUIStore((s) => s.themeMode)

  const [accentColor, setAccentColor] = useState('#ff003c')

  useEffect(() => {
    const rootStyle = getComputedStyle(document.documentElement)
    const accent = rootStyle.getPropertyValue('--arix-accent').trim()
    if (accent) {
      setAccentColor(accent)
    }
  }, [themeMode])

  const getAlphaColor = (colorStr: string, opacity: number) => {
    if (colorStr.startsWith('#')) {
      const hex = colorStr.replace('#', '')
      const r = parseInt(hex.substring(0, 2), 16)
      const g = parseInt(hex.substring(2, 4), 16)
      const b = parseInt(hex.substring(4, 6), 16)
      return `rgba(${r}, ${g}, ${b}, ${opacity})`
    }
    if (colorStr.startsWith('rgb')) {
      return colorStr.replace('rgb', 'rgba').replace(')', `, ${opacity})`)
    }
    return `rgba(255, 0, 60, ${opacity})`
  }

  const [widgets, setWidgets] = useState<WidgetConfig[]>([])
  const [notes, setNotes] = useState('')
  const [leadsCount, setLeadsCount] = useState({ total: 0, qualified: 0, contacted: 0, replied: 0 })
  const [runningJobsList, setRunningJobsList] = useState<any[]>([])
  const [actionClicks, setActionClicks] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('quick-action-clicks') || '{}')
    } catch {
      return {}
    }
  })
  const [timeline, setTimeline] = useState<any[]>([])
  const [systemStats, setSystemStats] = useState({
    totalLeads: 0,
    activeCampaigns: 0,
    runningJobs: 0,
    connectedIntegrations: 0
  })

  // Load layout and data
  useEffect(() => {
    const saved = localStorage.getItem('arix-widgets-layout')
    if (saved) {
      try {
        setWidgets(JSON.parse(saved))
      } catch (e) {
        setWidgets(DEFAULT_WIDGETS)
      }
    } else {
      setWidgets(DEFAULT_WIDGETS)
    }

    const savedNotes = localStorage.getItem('arix-markdown-notes')
    if (savedNotes) {
      setNotes(savedNotes)
    }

    const loadStats = async () => {
      try {
        // @ts-ignore
        const leadsList = (await window.electron?.ipcRenderer.invoke('leads:list')) || []
        // @ts-ignore
        const emailsList = (await window.electron?.ipcRenderer.invoke('email-accounts:list')) || []
        // @ts-ignore
        const jobsList = (await window.electron?.ipcRenderer.invoke('jobs:list')) || []
        // @ts-ignore
        const automationStats = (await window.electron?.ipcRenderer.invoke('automation:stats')) || {
          success: false,
          stats: {}
        }

        setSystemStats({
          totalLeads: leadsList.length,
          activeCampaigns: emailsList.length > 0 ? 1 : 0,
          runningJobs: jobsList.filter((j: any) => j.status === 'running' || j.status === 'queued')
            .length,
          connectedIntegrations: emailsList.length
        })

        const qualified = leadsList.filter((l: any) => l.status === 'Qualified').length
        const replied = leadsList.filter((l: any) => l.status === 'Replied').length
        const contacted = leadsList.filter(
          (l: any) => l.status === 'Sent' || l.status === 'Contacted'
        ).length
        setLeadsCount({
          total: leadsList.length,
          qualified,
          contacted,
          replied
        })

        setRunningJobsList(jobsList)

        // Build real timeline from jobs
        if (jobsList.length > 0) {
          const now = Date.now()
          const timelineItems = jobsList
            .slice(-10)
            .reverse()
            .map((j: any) => {
              const elapsed = Math.floor((now - (j.runAt || 0)) / 1000)
              const timeAgo = elapsed < 60 ? `${elapsed}s ago` : `${Math.floor(elapsed / 60)}m ago`
              const statusIcons: Record<string, string> = {
                completed: '✓',
                running: '⚙',
                queued: '⋯',
                failed: '✗'
              }
              const statusColors: Record<string, string> = {
                completed: '#10b981',
                running: '#f59e0b',
                queued: '#3b82f6',
                failed: '#ef4444'
              }
              return {
                id: j.id,
                title: `Job '${j.type}' ${j.status.toUpperCase()}`,
                time: timeAgo,
                module: 'jobs',
                color: statusColors[j.status] || '#a09cbb'
              }
            })

          setTimeline([
            {
              id: 'automation-header',
              title: 'Automation Engine Active',
              time: '',
              module: 'automation',
              color: '#6366f1'
            },
            ...timelineItems
          ])
        }
      } catch (e) {
        console.error(e)
      }
    }
    loadStats()
    const interval = setInterval(loadStats, 10000)
    return () => clearInterval(interval)
  }, [])

  const saveLayout = (updated: WidgetConfig[]) => {
    setWidgets(updated)
    localStorage.setItem('arix-widgets-layout', JSON.stringify(updated))
  }

  const handleNotesChange = (text: string) => {
    setNotes(text)
    localStorage.setItem('arix-markdown-notes', text)
  }

  const toggleCollapse = (id: string) => {
    const updated = widgets.map((w) => (w.id === id ? { ...w, collapsed: !w.collapsed } : w))
    saveLayout(updated)
  }

  const togglePin = (id: string) => {
    const updated = widgets.map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w))
    saveLayout(updated)
  }

  const moveWidget = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= widgets.length) return
    const updated = [...widgets]
    const temp = updated[index]
    updated[index] = updated[targetIndex]
    updated[targetIndex] = temp
    saveLayout(updated)
  }

  const handleRetryJob = async (jobId: string) => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('jobs:retry', { jobId })
      const jobsList = (await (window as any).electron?.ipcRenderer.invoke('jobs:list')) || []
      setRunningJobsList(jobsList)
    } catch (e) {
      console.error(e)
    }
  }

  const sortedWidgets = [...widgets].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1
    if (!a.pinned && b.pinned) return 1
    return widgets.indexOf(a) - widgets.indexOf(b)
  })

  const chartData = {
    labels: ['Total', 'Qualified', 'Contacted', 'Meetings', 'Won'],
    datasets: [
      {
        label: 'CRM Funnel',
        data: [
          leadsCount.total || 0,
          leadsCount.qualified || 0,
          leadsCount.contacted || 0,
          leadsCount.replied || 0,
          Math.max(0, Math.round((leadsCount.replied || 0) * 0.5))
        ],
        backgroundColor: [
          getAlphaColor(accentColor, 0.85),
          getAlphaColor(accentColor, 0.7),
          getAlphaColor(accentColor, 0.55),
          getAlphaColor(accentColor, 0.4),
          getAlphaColor(accentColor, 0.25)
        ],
        borderColor: [
          getAlphaColor(accentColor, 1.0),
          getAlphaColor(accentColor, 0.85),
          getAlphaColor(accentColor, 0.7),
          getAlphaColor(accentColor, 0.55),
          getAlphaColor(accentColor, 0.4)
        ],
        borderWidth: 1.5,
        borderRadius: 4
      }
    ]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true }
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#a09cbb', font: { size: 10 } }
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#a09cbb', font: { size: 10 } }
      }
    }
  }

  return (
    <div
      className="arix-dashboard-bg"
      style={{
        height: '100%',
        width: '100%',
        overflowY: 'auto',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '16px 20px 24px 20px',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      {/* Top Header & Prominent Search Command Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '1280px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <h1
              style={{
                fontSize: '30px',
                fontWeight: 800,
                margin: 0,
                letterSpacing: '-1px',
                background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              Operations Workspace
            </h1>
            <ContextTooltip content="Central command, diagnostics, and workspace widgets for Arix">
              <Info size={14} color="#a09cbb" style={{ cursor: 'help' }} />
            </ContextTooltip>
          </div>
          <span style={{ fontSize: '12px', color: '#a09cbb' }}>
            Central command, diagnostics, and workspace widgets for Arix
          </span>
        </div>

        {/* Command Search Bar (Much more prominent, Raycast-style) */}
        <div
          onClick={() => setCommandPaletteOpen(true)}
          style={{
            background: 'var(--arix-bg-elevated)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            padding: '12px 18px',
            width: '420px',
            cursor: 'pointer',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255,255,255,0.02)',
            transition: 'border-color 0.2s'
          }}
          onMouseOver={(e) => (e.currentTarget.style.borderColor = 'var(--arix-accent)')}
          onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)')}
        >
          <Search size={16} color="#a09cbb" style={{ marginRight: '12px' }} />
          <span style={{ flex: 1, color: '#a09cbb', fontSize: '14px', fontWeight: 500 }}>
            Search leads or trigger commands...
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              background: 'rgba(255,255,255,0.08)',
              padding: '2px 8px',
              borderRadius: '6px',
              color: '#a09cbb',
              fontSize: '11px',
              fontWeight: 600
            }}
          >
            <Command size={10} /> K
          </div>
        </div>
      </div>

      {/* TODAY'S ACTIVITY STATUS BOARD */}
      <div
        style={{
          width: '100%',
          maxWidth: '1280px',
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: '12px',
          padding: '12px 16px',
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div
          style={{
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.05em',
            color: 'rgba(255,255,255,0.4)',
            textTransform: 'uppercase'
          }}
        >
          Today's Operations Status Board
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          <div
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.04)',
              padding: '10px 14px',
              borderRadius: '8px'
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--arix-accent)' }}>
              {systemStats.runningJobs}
            </div>
            <div style={{ fontSize: '11px', color: '#a09cbb', marginTop: 2 }}>
              Running & Queue Jobs
            </div>
          </div>
          <div
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.04)',
              padding: '10px 14px',
              borderRadius: '8px'
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#10b981' }}>
              {leadsCount.replied}
            </div>
            <div style={{ fontSize: '11px', color: '#a09cbb', marginTop: 2 }}>Replied Threads</div>
          </div>
          <div
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.04)',
              padding: '10px 14px',
              borderRadius: '8px'
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#f59e0b' }}>
              {leadsCount.contacted}
            </div>
            <div style={{ fontSize: '11px', color: '#a09cbb', marginTop: 2 }}>
              Emails Sent Today
            </div>
          </div>
          <div
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.04)',
              padding: '10px 14px',
              borderRadius: '8px'
            }}
          >
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#ec4899' }}>
              {leadsCount.total}
            </div>
            <div style={{ fontSize: '11px', color: '#a09cbb', marginTop: 2 }}>Active CRM Leads</div>
          </div>
        </div>
      </div>

      {/* DISCOVERY TIPS - shown when no jobs running */}
      {systemStats.runningJobs === 0 && (
        <div style={{ width: '100%', maxWidth: '1280px', marginBottom: '16px' }}>
          <DiscoveryTips
            tips={[
              {
                id: '1',
                title: 'Quick Actions',
                description: 'Click any quick action card below to jump directly to that module.',
                icon: <Zap size={16} />
              },
              {
                id: '2',
                title: 'Keyboard Shortcuts',
                description:
                  'Press Ctrl/Cmd+K anytime to open the command palette for quick navigation.',
                icon: <Command size={16} />
              },
              {
                id: '3',
                title: 'Pin Widgets',
                description:
                  'Click the pin icon on any widget to keep it at the top of your dashboard.'
              }
            ]}
            interval={8000}
          />
        </div>
      )}

      {/* 2-COLUMN DESKTOP DASHBOARD GRID LAYOUT */}
      <div
        style={{
          width: '100%',
          maxWidth: '1280px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px'
        }}
      >
        {sortedWidgets.map((widget, index) => {
          const isCollapsed = widget.collapsed
          const isPinned = widget.pinned

          return (
            <div
              key={widget.id}
              style={{
                background: 'var(--arix-bg-surface)',
                backdropFilter: 'blur(20px)',
                border: isPinned ? '1px solid var(--arix-accent)' : '1px solid var(--arix-border)',
                borderRadius: '8px',
                boxShadow: isPinned
                  ? '0 4px 16px rgba(10, 132, 255, 0.08)'
                  : 'var(--arix-shadow-md)',
                transition: 'all 0.25s ease',
                display: 'flex',
                flexDirection: 'column',
                gridColumn:
                  widget.id === 'quickActions' || widget.id === 'pipeline' ? 'span 2' : 'auto'
              }}
            >
              {/* Widget Header Controls */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  borderBottom: isCollapsed ? 'none' : '1px solid rgba(255, 255, 255, 0.05)',
                  background: 'rgba(255, 255, 255, 0.01)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#e2e0ed',
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em'
                    }}
                  >
                    {widget.title}
                  </span>
                  {isPinned && <Pin size={10} color="#6366f1" style={{ fill: '#6366f1' }} />}
                </div>

                {/* Control Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => moveWidget(index, 'up')}
                    disabled={index === 0}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#a09cbb',
                      cursor: 'pointer',
                      opacity: index === 0 ? 0.3 : 1
                    }}
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    onClick={() => moveWidget(index, 'down')}
                    disabled={index === widgets.length - 1}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#a09cbb',
                      cursor: 'pointer',
                      opacity: index === widgets.length - 1 ? 0.3 : 1
                    }}
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    onClick={() => togglePin(widget.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: isPinned ? '#6366f1' : '#a09cbb',
                      cursor: 'pointer'
                    }}
                  >
                    <Pin size={11} />
                  </button>
                  <button
                    onClick={() => toggleCollapse(widget.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#a09cbb',
                      cursor: 'pointer'
                    }}
                  >
                    {isCollapsed ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                  </button>
                </div>
              </div>

              {/* Widget Body Content */}
              {!isCollapsed && (
                <div style={{ padding: '12px' }}>
                  {/* QUICK ACTIONS */}
                  {widget.id === 'quickActions' && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(6, 1fr)',
                        gap: '8px'
                      }}
                    >
                      {[...QUICK_ACTIONS]
                        .sort((a, b) => {
                          const clicksA = actionClicks[a.id] || 0
                          const clicksB = actionClicks[b.id] || 0
                          return clicksB - clicksA
                        })
                        .map((item) => {
                          const IconComponent = item.icon
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                const updated = {
                                  ...actionClicks,
                                  [item.id]: (actionClicks[item.id] || 0) + 1
                                }
                                setActionClicks(updated)
                                localStorage.setItem('quick-action-clicks', JSON.stringify(updated))
                                setActiveModule(item.target as any)
                              }}
                              style={{
                                background: `linear-gradient(135deg, ${item.bgColor} 0%, rgba(255,255,255,0.01) 100%)`,
                                border: `1px solid ${item.borderColor}`,
                                borderRadius: '6px',
                                color: '#fff',
                                padding: '10px 8px',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.2s',
                                textAlign: 'center'
                              }}
                              onMouseOver={(e) => (e.currentTarget.style.borderColor = item.color)}
                              onMouseOut={(e) =>
                                (e.currentTarget.style.borderColor = item.borderColor)
                              }
                            >
                              <IconComponent size={14} color={item.color} />
                              <div>
                                <div
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '4px'
                                  }}
                                >
                                  <span>{item.title}</span>
                                </div>
                                <div style={{ fontSize: '9px', color: '#a09cbb', marginTop: 2 }}>
                                  {item.desc}
                                </div>
                              </div>
                            </button>
                          )
                        })}
                    </div>
                  )}

                  {/* PIPELINE OVERVIEW */}
                  {widget.id === 'pipeline' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: '16px' }}>
                      {/* Funnel Stats */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            background: 'rgba(255,255,255,0.02)',
                            borderRadius: '4px'
                          }}
                        >
                          <span style={{ fontSize: '11px', color: '#a09cbb' }}>Leads</span>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#6366f1' }}>
                            {leadsCount.total}
                          </span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            background: 'rgba(255,255,255,0.02)',
                            borderRadius: '4px'
                          }}
                        >
                          <span style={{ fontSize: '11px', color: '#a09cbb' }}>Qualified</span>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#10b981' }}>
                            {leadsCount.qualified}
                          </span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            background: 'rgba(255,255,255,0.02)',
                            borderRadius: '4px'
                          }}
                        >
                          <span style={{ fontSize: '11px', color: '#a09cbb' }}>Contacted</span>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#3b82f6' }}>
                            {leadsCount.contacted}
                          </span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            background: 'rgba(255,255,255,0.02)',
                            borderRadius: '4px'
                          }}
                        >
                          <span style={{ fontSize: '11px', color: '#a09cbb' }}>Replies</span>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>
                            {leadsCount.replied}
                          </span>
                        </div>
                      </div>

                      {/* Funnel Chart */}
                      <div style={{ height: '100px', position: 'relative' }}>
                        <Bar data={chartData} options={chartOptions} />
                      </div>
                    </div>
                  )}

                  {/* RUNNING JOBS QUEUE */}
                  {widget.id === 'runningJobs' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {runningJobsList.length === 0 ? (
                        <EmptyState
                          title="Queue is empty"
                          description="No background jobs currently running."
                          icon={<Activity size={24} />}
                        />
                      ) : (
                        runningJobsList.slice(0, 3).map((job) => (
                          <div
                            key={job.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: 'rgba(255,255,255,0.02)',
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: '1px solid rgba(255,255,255,0.04)'
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '11px', fontWeight: 500, color: '#e2e0ed' }}>
                                {job.type}
                              </div>
                              <div style={{ fontSize: '9px', color: '#a09cbb' }}>
                                Status:{' '}
                                <span
                                  style={{ color: job.status === 'failed' ? '#ef4444' : '#f59e0b' }}
                                >
                                  {job.status}
                                </span>
                              </div>
                            </div>
                            {job.status === 'failed' && (
                              <button
                                onClick={() => handleRetryJob(job.id)}
                                style={{
                                  background: 'var(--arix-accent)',
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: '4px',
                                  padding: '2px 8px',
                                  fontSize: '10px',
                                  cursor: 'pointer'
                                }}
                              >
                                Retry
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* RECENT ACTIVITY */}
                  {widget.id === 'recentActivity' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {timeline.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center',
                            fontSize: '11px'
                          }}
                        >
                          <span style={{ color: item.color, fontSize: '8px' }}>●</span>
                          <span
                            style={{
                              color: '#e2e0ed',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flex: 1
                            }}
                          >
                            {item.title}
                          </span>
                          <span style={{ color: '#a09cbb', fontSize: '9px' }}>{item.time}</span>
                          <button
                            onClick={() => setActiveModule(item.module)}
                            style={{
                              background: 'rgba(255,255,255,0.06)',
                              border: 'none',
                              color: '#a09cbb',
                              fontSize: '9px',
                              padding: '1px 6px',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              transition: 'all 0.2s'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.background = 'var(--arix-accent)'
                              e.currentTarget.style.color = '#fff'
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
                              e.currentTarget.style.color = '#a09cbb'
                            }}
                          >
                            Revisit
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* BROWSER WORKSPACE */}
                  {widget.id === 'browserWorkspace' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '11px',
                          padding: '4px 8px',
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: '4px'
                        }}
                      >
                        <span style={{ color: '#e2e0ed' }}>GitHub Repository</span>
                        <a
                          href="https://github.com"
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#3b82f6', textDecoration: 'none', fontSize: '10px' }}
                        >
                          Open
                        </a>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '11px',
                          padding: '4px 8px',
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: '4px'
                        }}
                      >
                        <span style={{ color: '#e2e0ed' }}>Lead Strategy Sheet</span>
                        <a
                          href="#"
                          style={{ color: '#3b82f6', textDecoration: 'none', fontSize: '10px' }}
                        >
                          Open
                        </a>
                      </div>
                    </div>
                  )}

                  {/* OPERATIONS SCHEDULE */}
                  {widget.id === 'calendar' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                          fontSize: '11px',
                          padding: '4px 6px',
                          background: 'rgba(255,255,255,0.01)',
                          borderRadius: '4px'
                        }}
                      >
                        <Clock size={11} color="#f59e0b" />
                        <span
                          style={{
                            color: '#e2e0ed',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1
                          }}
                        >
                          Follow-up campaign send
                        </span>
                        <span style={{ fontWeight: 600, fontSize: '10px' }}>10:00 AM</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                          fontSize: '11px',
                          padding: '4px 6px',
                          background: 'rgba(255,255,255,0.01)',
                          borderRadius: '4px'
                        }}
                      >
                        <Clock size={11} color="#f59e0b" />
                        <span
                          style={{
                            color: '#e2e0ed',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1
                          }}
                        >
                          Review dedupe blacklist records
                        </span>
                        <span style={{ fontWeight: 600, fontSize: '10px' }}>02:30 PM</span>
                      </div>
                    </div>
                  )}

                  {/* MARKDOWN NOTES */}
                  {widget.id === 'notes' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <textarea
                        value={notes}
                        onChange={(e) => handleNotesChange(e.target.value)}
                        placeholder="Write down any notes here (auto-saved)..."
                        style={{
                          width: '100%',
                          minHeight: '60px',
                          background: 'rgba(0,0,0,0.2)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          borderRadius: '6px',
                          color: '#fff',
                          padding: '6px 8px',
                          fontSize: '11px',
                          outline: 'none',
                          resize: 'vertical',
                          fontFamily: 'Inter, system-ui, sans-serif'
                        }}
                      />
                    </div>
                  )}

                  {/* FILE CENTER */}
                  {widget.id === 'fileCenter' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '11px',
                          padding: '6px',
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: '4px'
                        }}
                      >
                        <FileSpreadsheet size={12} color="#10b981" />
                        <span
                          style={{
                            color: '#e2e0ed',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1
                          }}
                        >
                          imported_outreach_leads.csv
                        </span>
                        <span style={{ color: '#a09cbb', fontSize: '10px' }}>4.2 KB</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '11px',
                          padding: '6px',
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: '4px'
                        }}
                      >
                        <FileSpreadsheet size={12} color="#3b82f6" />
                        <span
                          style={{
                            color: '#e2e0ed',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1
                          }}
                        >
                          campaign_performance_report.csv
                        </span>
                        <span style={{ color: '#a09cbb', fontSize: '10px' }}>18.1 KB</span>
                      </div>
                    </div>
                  )}

                  {/* INTEGRATION STATUS */}
                  {widget.id === 'integrationStatus' && (
                    <div
                      style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(255,255,255,0.02)',
                          padding: '6px 8px',
                          borderRadius: '4px'
                        }}
                      >
                        <Mail size={12} color="#EA4335" />
                        <span style={{ fontSize: '11px' }}>Gmail</span>
                        <span
                          style={{
                            marginLeft: 'auto',
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: '#10b981'
                          }}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(255,255,255,0.02)',
                          padding: '6px 8px',
                          borderRadius: '4px'
                        }}
                      >
                        <Briefcase size={12} color="#0A66C2" />
                        <span style={{ fontSize: '11px' }}>LinkedIn</span>
                        <span
                          style={{
                            marginLeft: 'auto',
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: '#6b7280'
                          }}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(255,255,255,0.02)',
                          padding: '6px 8px',
                          borderRadius: '4px'
                        }}
                      >
                        <GitBranch size={12} color="#6366f1" />
                        <span style={{ fontSize: '11px' }}>GitHub</span>
                        <span
                          style={{
                            marginLeft: 'auto',
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: '#10b981'
                          }}
                        />
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(255,255,255,0.02)',
                          padding: '6px 8px',
                          borderRadius: '4px'
                        }}
                      >
                        <FileText size={12} color="#e2e0ed" />
                        <span style={{ fontSize: '11px' }}>Notion</span>
                        <span
                          style={{
                            marginLeft: 'auto',
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: '#6b7280'
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* SYSTEM DIAGNOSTICS */}
                  {widget.id === 'systemHealth' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <SystemMonitor />
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '11px',
                          color: '#a09cbb',
                          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                          paddingTop: '6px',
                          marginTop: 4
                        }}
                      >
                        <span>Database: Connected</span>
                        <span style={{ color: '#10b981', fontWeight: 600 }}>Active</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '11px',
                          color: '#a09cbb',
                          paddingTop: '4px'
                        }}
                      >
                        <span>Automation Engine</span>
                        <span style={{ color: '#10b981', fontWeight: 600 }}>Running</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
