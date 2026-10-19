import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Plus,
  Trash2,
  RefreshCw
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { SkeletonRows } from '../../components/shared/Skeleton'
import { EmptyState } from '../../components/shared/EmptyState'

interface SLATemplate {
  id: string
  name: string
  description?: string
  targetDuration: number
  status: 'active' | 'paused' | 'inactive'
  complianceRate?: number
  createdAt?: string
}

interface SLATimer {
  id: string
  templateId: string
  templateName: string
  startedAt: number
  deadline: number
  status: 'active' | 'breached' | 'resolved'
  elapsed?: number
  duration?: number
}

interface SLAEscalation {
  id: string
  timerId: string
  templateName: string
  triggeredAt: number
  resolved: boolean
  reason?: string
  actions?: string[]
}

interface SLAStats {
  totalTimers: number
  activeTimers: number
  breachedTimers: number
  complianceRate: number
  totalTemplates: number
  totalEscalations: number
}

const REFRESH_INTERVAL = 30000

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'rgba(59,130,246,0.15)'
    case 'breached':
      return 'rgba(239,68,68,0.15)'
    case 'resolved':
      return 'rgba(34,197,94,0.15)'
    case 'paused':
      return 'rgba(245,158,11,0.15)'
    case 'inactive':
      return 'rgba(107,114,128,0.15)'
    default:
      return 'rgba(255,255,255,0.06)'
  }
}

const getStatusTextColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'var(--arix-info)'
    case 'breached':
      return 'var(--arix-danger)'
    case 'resolved':
      return 'var(--arix-success)'
    case 'paused':
      return 'var(--arix-warning)'
    case 'inactive':
      return '#6b7280'
    default:
      return 'var(--arix-text-secondary)'
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'active':
      return <Clock size={12} color="var(--arix-info)" />
    case 'breached':
      return <AlertTriangle size={12} color="var(--arix-danger)" />
    case 'resolved':
      return <CheckCircle size={12} color="var(--arix-success)" />
    case 'paused':
      return <Clock size={12} color="var(--arix-warning)" />
    default:
      return <XCircle size={12} color="#6b7280" />
  }
}

const formatTimeRemaining = (ms: number) => {
  if (ms <= 0) return 'Expired'
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

const formatDate = (ts: number) => {
  return new Date(ts).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const SLAPanel: React.FC = () => {
  const [templates, setTemplates] = useState<SLATemplate[]>([])
  const [timers, setTimers] = useState<SLATimer[]>([])
  const [escalations, setEscalations] = useState<SLAEscalation[]>([])
  const [stats, setStats] = useState<SLAStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [checkingId, setCheckingId] = useState<string | null>(null)

  const loadSLAData = async () => {
    try {
      // @ts-ignore
      const templatesRes = await window.electron?.ipcRenderer.invoke('sla:templates')
      // @ts-ignore
      const statsRes = await window.electron?.ipcRenderer.invoke('sla:stats')
      // @ts-ignore
      const timersRes = await window.electron?.ipcRenderer.invoke('sla:getTimers')
      // @ts-ignore
      const escalationsRes = await window.electron?.ipcRenderer.invoke('sla:getEscalations')

      // Every sla: handler wraps its payload in { success, <field> } -- these
      // were previously assigned the whole response object instead of the
      // array/value inside it, so templates.map()/timers.filter() etc threw
      // as soon as the panel actually rendered a non-empty state.
      setTemplates(templatesRes?.templates || [])
      setTimers(timersRes?.timers || [])
      setEscalations(escalationsRes?.escalations || [])
      setStats(statsRes?.stats || null)
      setError(null)
    } catch (err: any) {
      console.error(err)
      setError(err?.message || 'Failed to load SLA data')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadSLAData()
    const interval = setInterval(loadSLAData, REFRESH_INTERVAL)
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadSLAData()
    toast.success('SLA data refreshed')
  }

  const handleCheckSLA = async (templateId: string) => {
    setCheckingId(templateId)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('sla:check', { templateId })
      if (res?.success) {
        toast.success(`SLA "${res.templateName || 'check'}" evaluated successfully`)
        await loadSLAData()
      } else {
        toast.error(res?.error || 'SLA check failed')
      }
    } catch (err: any) {
      toast.error('SLA check failed: ' + err.message)
    } finally {
      setCheckingId(null)
    }
  }

  const handleDeleteTemplate = async (templateId: string) => {
    const template = templates.find((t) => t.id === templateId)
    if (!template) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('sla:deleteTemplate', {
        templateId
      })
      if (res?.success) {
        toast.success(`Template "${template.name}" deleted`)
        await loadSLAData()
      } else {
        toast.error(res?.error || 'Failed to delete template')
      }
    } catch (err: any) {
      toast.error('Failed to delete template: ' + err.message)
    }
  }

  const handleResolveEscalation = async (escalationId: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('sla:resolveEscalation', {
        escalationId
      })
      if (res?.success) {
        toast.success('Escalation resolved')
        await loadSLAData()
      } else {
        toast.error(res?.error || 'Failed to resolve escalation')
      }
    } catch (err: any) {
      toast.error('Failed to resolve escalation: ' + err.message)
    }
  }

  if (isLoading) {
    return (
      <div
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          gap: 20,
          overflow: 'hidden',
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)',
          fontFamily: 'var(--arix-font-sans)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '-0.5px',
                background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              SLA Timers
            </h1>
            <span
              style={{
                fontSize: 12,
                color: 'var(--arix-text-secondary)',
                marginTop: 4,
                display: 'block'
              }}
            >
              Loading SLA configuration and active timers...
            </span>
          </div>
        </div>
        <SkeletonRows count={8} height={18} />
      </div>
    )
  }

  if (error) {
    return (
      <div
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          gap: 20,
          overflow: 'hidden',
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)',
          fontFamily: 'var(--arix-font-sans)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '-0.5px',
                background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              SLA Timers
            </h1>
            <span
              style={{
                fontSize: 12,
                color: 'var(--arix-text-secondary)',
                marginTop: 4,
                display: 'block'
              }}
            >
              {error}
            </span>
          </div>
          <button
            onClick={loadSLAData}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: '#fff',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600
            }}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
        <PanelSection>
          <EmptyState
            icon={<AlertTriangle size={32} />}
            title="Unable to load SLA data"
            description="The SLA timers service could not be reached. Verify the Arix phantom is running and try again."
            actionLabel="Retry"
            onAction={loadSLAData}
          />
        </PanelSection>
      </div>
    )
  }

  const activeTimers = timers.filter((t) => t.status === 'active')
  const breachedTimers = timers.filter((t) => t.status === 'breached')

  const summaryCards = [
    {
      label: 'Total Timers',
      value: stats?.totalTimers ?? timers.length,
      icon: <ShieldCheck size={18} color="var(--arix-accent)" />,
      bg: 'rgba(139, 92, 246, 0.1)'
    },
    {
      label: 'Active',
      value: stats?.activeTimers ?? activeTimers.length,
      icon: <Clock size={18} color="var(--arix-info)" />,
      bg: 'rgba(59, 130, 246, 0.1)'
    },
    {
      label: 'Breached',
      value: stats?.breachedTimers ?? breachedTimers.length,
      icon: <XCircle size={18} color="var(--arix-danger)" />,
      bg: 'rgba(239, 68, 68, 0.1)'
    },
    {
      label: 'Compliance',
      value: `${stats?.complianceRate ?? 0}%`,
      icon: <CheckCircle size={18} color="var(--arix-success)" />,
      bg: 'rgba(34, 197, 94, 0.1)'
    }
  ]

  return (
    <div
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 20,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background: 'var(--arix-bg)',
        fontFamily: 'var(--arix-font-sans)'
      }}
    >
      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.5px',
              background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            SLA Timers
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            {templates.length} templates · {activeTimers.length} active timers ·{' '}
            {breachedTimers.length} breached · Next refresh in 30s
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#fff',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all 0.2s',
              opacity: isRefreshing ? 0.6 : 1
            }}
            onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
            onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
          >
            <RefreshCw
              size={14}
              style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            onClick={() => toast('Use the SLA phantom UI to add new templates')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: '#fff',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)'
            }}
          >
            <Plus size={14} /> Add Template
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {summaryCards.map((card) => (
          <PanelCard key={card.label} gap={6}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div style={{ background: card.bg, borderRadius: 8, padding: 6 }}>{card.icon}</div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: 'var(--arix-text-primary)'
                  }}
                >
                  {card.value}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    fontWeight: 500
                  }}
                >
                  {card.label}
                </div>
              </div>
            </div>
          </PanelCard>
        ))}
      </div>

      {/* Main Content Grid */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr 0.7fr',
          gap: 20,
          minHeight: 0
        }}
      >
        {/* SLA Templates */}
        <PanelSection title="SLA Templates" icon={<ShieldCheck size={14} />}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflow: 'auto',
              maxHeight: 'calc(100% - 32px)'
            }}
          >
            {templates.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck size={32} />}
                title="No SLA templates configured"
                description="Define SLA templates via the phantom settings to start tracking service level objectives."
                actionLabel="Add Template"
                onAction={() => toast('Use the SLA phantom config to add templates')}
              />
            ) : (
              templates.map((template) => (
                <div
                  key={template.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: 12,
                    borderRadius: 8,
                    background: 'rgba(0,0,0,0.1)',
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 13,
                          fontWeight: 600
                        }}
                      >
                        {template.name}
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: getStatusColor(template.status),
                            color: getStatusTextColor(template.status),
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                          }}
                        >
                          {template.status}
                        </span>
                      </div>
                      {template.description && (
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--arix-text-secondary)',
                            marginTop: 2,
                            wordBreak: 'break-all'
                          }}
                        >
                          {template.description}
                        </div>
                      )}
                      <div
                        style={{
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)',
                          marginTop: 4
                        }}
                      >
                        Target: {template.targetDuration}ms · Created:{' '}
                        {template.createdAt
                          ? formatDate(new Date(template.createdAt).getTime())
                          : '—'}
                      </div>
                      {template.complianceRate !== undefined && (
                        <div
                          style={{
                            marginTop: 4,
                            height: 4,
                            width: '60%',
                            background: 'rgba(0,0,0,0.2)',
                            borderRadius: 2,
                            overflow: 'hidden'
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${template.complianceRate}%`,
                              background:
                                template.complianceRate >= 90
                                  ? 'var(--arix-success)'
                                  : template.complianceRate >= 70
                                    ? 'var(--arix-warning)'
                                    : 'var(--arix-danger)',
                              borderRadius: 2,
                              transition: 'width 0.3s ease'
                            }}
                          />
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginLeft: 8 }}>
                      <button
                        onClick={() => handleCheckSLA(template.id)}
                        disabled={checkingId === template.id || template.status !== 'active'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '5px 10px',
                          background: 'rgba(59, 130, 246, 0.15)',
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          color: 'var(--arix-info)',
                          borderRadius: 6,
                          cursor:
                            checkingId === template.id || template.status !== 'active'
                              ? 'default'
                              : 'pointer',
                          fontSize: 10,
                          fontWeight: 600,
                          opacity:
                            checkingId === template.id || template.status !== 'active' ? 0.6 : 1
                        }}
                      >
                        <RefreshCw size={10} /> Check
                      </button>
                      <button
                        onClick={() => handleDeleteTemplate(template.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '5px 10px',
                          background: 'rgba(239, 68, 68, 0.15)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: 'var(--arix-danger)',
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontSize: 10,
                          fontWeight: 600
                        }}
                      >
                        <Trash2 size={10} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </PanelSection>

        {/* Active Timers */}
        <PanelSection title="Active Timers" icon={<Clock size={14} />}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflow: 'auto'
            }}
          >
            {activeTimers.length === 0 ? (
              <EmptyState
                icon={<Clock size={32} />}
                title="No active timers"
                description="All SLA timers have either completed or not been started yet."
              />
            ) : (
              activeTimers.map((timer) => {
                const now = Date.now()
                const remaining = timer.deadline - now
                const total = timer.deadline - (timer.startedAt || timer.elapsed || 0)
                const progressPercent = Math.max(
                  0,
                  Math.min(100, ((total - remaining) / total) * 100)
                )
                const breached = remaining <= 0
                const timeLabel = breached ? 'Breached' : formatTimeRemaining(remaining)

                return (
                  <div
                    key={timer.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: 12,
                      borderRadius: 8,
                      background: 'rgba(0,0,0,0.1)',
                      border: '1px solid rgba(255,255,255,0.04)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: 'var(--arix-text-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        {getStatusIcon(timer.status)}
                        {timer.templateName || `Timer ${timer.id}`}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: breached ? 'var(--arix-danger)' : 'var(--arix-text-secondary)',
                          fontWeight: breached ? 600 : 400
                        }}
                      >
                        {timeLabel}
                      </div>
                    </div>

                    <div
                      style={{
                        height: 6,
                        width: '100%',
                        background: 'rgba(0,0,0,0.2)',
                        borderRadius: 3,
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${breached ? 100 : progressPercent}%`,
                          background: breached
                            ? 'var(--arix-danger)'
                            : progressPercent < 50
                              ? 'var(--arix-success)'
                              : progressPercent < 80
                                ? 'var(--arix-warning)'
                                : 'var(--arix-danger)',
                          borderRadius: 3,
                          transition: 'width 0.3s ease, background 0.3s ease'
                        }}
                      />
                    </div>

                    <div
                      style={{
                        fontSize: 9,
                        color: 'var(--arix-text-secondary)',
                        display: 'flex',
                        justifyContent: 'space-between'
                      }}
                    >
                      <span>Started: {formatDate(timer.startedAt)}</span>
                      <span>Deadline: {formatDate(timer.deadline)}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </PanelSection>

        {/* Escalations */}
        <PanelSection title="Escalations" icon={<AlertTriangle size={14} />}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflow: 'auto'
            }}
          >
            {escalations.length === 0 ? (
              <EmptyState
                icon={<CheckCircle size={32} />}
                title="No escalations triggered"
                description="No SLA breaches have triggered escalations. Good standing."
              />
            ) : (
              escalations.map((esc) => (
                <div
                  key={esc.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: 12,
                    borderRadius: 8,
                    background: 'rgba(0,0,0,0.1)',
                    border:
                      esc.resolved === false
                        ? '1px solid rgba(239, 68, 68, 0.3)'
                        : '1px solid rgba(34, 197, 94, 0.3)',
                    opacity: esc.resolved ? 0.7 : 1
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        fontWeight: 600
                      }}
                    >
                      <AlertTriangle size={12} color="var(--arix-danger)" />
                      {esc.templateName || `Timer ${esc.timerId}`}
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: esc.resolved
                            ? 'rgba(34, 197, 94, 0.15)'
                            : 'rgba(239, 68, 68, 0.15)',
                          color: esc.resolved ? 'var(--arix-success)' : 'var(--arix-danger)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}
                      >
                        {esc.resolved ? 'Resolved' : 'Active'}
                      </span>
                    </div>
                    {!esc.resolved && (
                      <button
                        onClick={() => handleResolveEscalation(esc.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '4px 10px',
                          background: 'rgba(34, 197, 94, 0.15)',
                          border: '1px solid rgba(34, 197, 94, 0.3)',
                          color: 'var(--arix-success)',
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontSize: 10,
                          fontWeight: 600
                        }}
                      >
                        <CheckCircle size={10} /> Resolve
                      </button>
                    )}
                  </div>

                  {esc.reason && (
                    <div
                      style={{
                        fontSize: 10,
                        color: 'var(--arix-text-secondary)'
                      }}
                    >
                      {esc.reason}
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: 9,
                      color: 'var(--arix-text-secondary)',
                      display: 'flex',
                      justifyContent: 'space-between'
                    }}
                  >
                    <span>Triggered: {formatDate(esc.triggeredAt)}</span>
                    <span>ID: {esc.id}</span>
                  </div>

                  {esc.actions && esc.actions.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 4,
                        marginTop: 4
                      }}
                    >
                      {esc.actions.map((action, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: 9,
                            color: 'var(--arix-info)',
                            padding: '1px 6px',
                            borderRadius: 3,
                            background: 'rgba(59, 130, 246, 0.1)'
                          }}
                        >
                          {action}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </PanelSection>
      </div>
    </div>
  )
}
