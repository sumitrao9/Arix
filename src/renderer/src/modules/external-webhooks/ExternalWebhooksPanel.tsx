import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Globe, Link, Settings, CheckCircle, AlertTriangle, Plus, Trash2, Code } from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { EmptyState } from '../../components/shared/EmptyState'

interface WebhookEndpoint {
  id: string
  name: string
  url: string
  method: 'GET' | 'POST' | 'PUT'
  events: string[]
  active: boolean
  successCount: number
  failureCount: number
  lastTriggeredAt?: number
  lastFailureReason?: string
}

interface WebhookLog {
  id: string
  endpointId: string
  event: string
  success: boolean
  responseStatus?: number
  error?: string
  durationMs: number
  triggeredAt: number
}

interface WebhookStats {
  totalEndpoints: number
  activeEndpoints: number
  totalTriggers: number
  successRate: number
  avgResponseTime: number
  recentFailures: WebhookLog[]
}

export const ExternalWebhooksPanel: React.FC = () => {
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([])
  const [logs, setLogs] = useState<WebhookLog[]>([])
  const [stats, setStats] = useState<WebhookStats | null>(null)
  const [systemStats, setSystemStats] = useState<any>(null)
  const [jobs, setJobs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // @ts-ignore
      const [webhooksRes, logsRes, statsRes, sysRes, jobsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('webhooks:list'),
        window.electron?.ipcRenderer.invoke('webhooks:logs', { endpointId: undefined, limit: 50 }),
        window.electron?.ipcRenderer.invoke('webhooks:stats'),
        window.electron?.ipcRenderer.invoke('sys:getStats'),
        window.electron?.ipcRenderer.invoke('jobs:list')
      ])

      if (webhooksRes?.success) {
        setWebhooks(webhooksRes.endpoints || [])
      }
      if (logsRes?.success) {
        setLogs(logsRes.logs || [])
      }
      if (statsRes?.success) {
        setStats(statsRes.stats)
      }
      if (sysRes) {
        setSystemStats(sysRes)
      }
      if (jobsRes) {
        setJobs(jobsRes)
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load external webhook data')
      toast.error('Failed to load webhook data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleAddWebhook = async () => {
    const name = prompt('Webhook name:')
    if (!name) return
    const url = prompt('Target URL:')
    if (!url) return
    const eventsStr = prompt(
      'Event types (comma-separated, e.g. lead.created,email.sent):',
      'lead.created'
    )
    if (!eventsStr) return
    const events = eventsStr
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean)

    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('webhooks:create', {
        name,
        url,
        events,
        method: 'POST'
      })
      if (res?.success) {
        toast.success('Webhook created successfully')
        loadData()
      } else {
        toast.error(res?.error || 'Failed to create webhook')
      }
    } catch (err: any) {
      toast.error('Failed to create webhook: ' + err.message)
    }
  }

  const handleDeleteWebhook = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('webhooks:delete', { endpointId: id })
      if (res?.success) {
        toast.success('Webhook deleted')
        loadData()
      } else {
        toast.error('Failed to delete webhook')
      }
    } catch (err: any) {
      toast.error('Failed to delete webhook: ' + err.message)
    }
  }

  const handleTestWebhook = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('webhooks:test', { endpointId: id })
      if (res?.success) {
        toast.success('Test webhook sent successfully')
        loadData()
      } else {
        toast.error(res?.log?.error || 'Test webhook failed')
      }
    } catch (err: any) {
      toast.error('Failed to test webhook: ' + err.message)
    }
  }

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return 'Never'
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    return date.toLocaleDateString()
  }

  const statusColor = (active: boolean) =>
    active ? 'var(--arix-success)' : 'var(--arix-text-tertiary)'
  const methodColor = (method: string) =>
    method === 'POST'
      ? 'var(--arix-info)'
      : method === 'PUT'
        ? 'var(--arix-warning)'
        : 'var(--arix-text-secondary)'

  if (error) {
    return (
      <div
        style={{
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          gap: 12,
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)'
        }}
      >
        <AlertTriangle size={40} color="var(--arix-danger)" />
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          Connection Error
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            textAlign: 'center'
          }}
        >
          {error}
        </p>
        <button
          onClick={loadData}
          style={{
            marginTop: 8,
            padding: '8px 18px',
            background: 'var(--arix-accent)',
            border: 'none',
            color: 'var(--arix-on-accent)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600
          }}
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: 24,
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
      {/* Header */}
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
            External Webhooks
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            {webhooks.length} webhook{webhooks.length !== 1 ? 's' : ''} configured
            {stats && ` · ${stats.successRate}% delivery success`}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            onClick={loadData}
            disabled={isLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500
            }}
          >
            <Settings size={13} /> Refresh
          </button>
          <button
            onClick={handleAddWebhook}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: 'var(--arix-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)'
            }}
          >
            <Plus size={14} /> Add Webhook
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12,
          flexShrink: 0
        }}
      >
        <PanelCard gap={10}>
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}
          >
            Total Webhooks
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            {stats?.totalEndpoints ?? webhooks.length}
          </div>
        </PanelCard>
        <PanelCard gap={10}>
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}
          >
            Active
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-success)' }}>
            {stats?.activeEndpoints ?? webhooks.filter((w) => w.active).length}
          </div>
        </PanelCard>
        <PanelCard gap={10}>
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}
          >
            Success Rate
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color:
                (stats?.successRate ?? 0) >= 90
                  ? 'var(--arix-success)'
                  : (stats?.successRate ?? 0) >= 70
                    ? 'var(--arix-warning)'
                    : 'var(--arix-danger)'
            }}
          >
            {stats?.successRate ?? 0}%
          </div>
        </PanelCard>
        <PanelCard gap={10}>
          <div
            style={{
              fontSize: 10,
              color: 'var(--arix-text-secondary)',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}
          >
            Total Deliveries
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-info)' }}>
            {stats?.totalTriggers ?? 0}
          </div>
        </PanelCard>
      </div>

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 20,
          minHeight: 0
        }}
      >
        {/* Left: Webhook List */}
        <PanelSection
          title="Configured Webhooks"
          icon={<Link size={13} color="var(--arix-accent)" />}
          marginBottom={false}
        >
          {isLoading ? (
            <div
              style={{
                padding: 20,
                textAlign: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 12
              }}
            >
              <Code size={20} style={{ marginBottom: 8, opacity: 0.5 }} />
              Loading webhook configurations...
            </div>
          ) : webhooks.length === 0 ? (
            <EmptyState
              icon={<Globe size={32} />}
              title="No webhooks configured"
              description="Add an external webhook to start receiving real-time event notifications."
              actionLabel="Add Webhook"
              onAction={handleAddWebhook}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                maxHeight: 320,
                overflowY: 'auto'
              }}
            >
              {webhooks.map((wh) => (
                <div
                  key={wh.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 8,
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'
                    e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'
                    e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
                  }}
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: statusColor(wh.active),
                      boxShadow: wh.active ? `0 0 6px ${statusColor(wh.active)}` : 'none',
                      flexShrink: 0
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {wh.name}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: 'var(--arix-text-secondary)',
                        marginTop: 2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {wh.url}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: 9,
                          padding: '1px 5px',
                          borderRadius: 3,
                          background: `${methodColor(wh.method)}20`,
                          color: methodColor(wh.method),
                          fontWeight: 700
                        }}
                      >
                        {wh.method}
                      </span>
                      {wh.events.slice(0, 3).map((evt) => (
                        <span
                          key={evt}
                          style={{
                            fontSize: 9,
                            padding: '1px 5px',
                            borderRadius: 3,
                            background: 'rgba(255,255,255,0.06)',
                            color: 'var(--arix-text-secondary)'
                          }}
                        >
                          {evt}
                        </span>
                      ))}
                      {wh.events.length > 3 && (
                        <span
                          style={{
                            fontSize: 9,
                            padding: '1px 5px',
                            borderRadius: 3,
                            background: 'rgba(255,255,255,0.06)',
                            color: 'var(--arix-text-secondary)'
                          }}
                        >
                          +{wh.events.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      onClick={() => handleTestWebhook(wh.id)}
                      title="Test webhook"
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: '1px solid var(--arix-border)',
                        background: 'transparent',
                        color: 'var(--arix-text-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Code size={12} />
                    </button>
                    <button
                      onClick={() => handleDeleteWebhook(wh.id)}
                      title="Delete webhook"
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: '1px solid rgba(239,68,68,0.2)',
                        background: 'rgba(239,68,68,0.08)',
                        color: 'var(--arix-danger)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        {/* Right: Recent Delivery Logs */}
        <PanelSection
          title="Recent Delivery Logs"
          icon={<CheckCircle size={13} color="var(--arix-accent)" />}
          marginBottom={false}
        >
          {isLoading ? (
            <div
              style={{
                padding: 20,
                textAlign: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 12
              }}
            >
              Loading delivery logs...
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Code size={32} />}
              title="No delivery logs"
              description="Delivery logs will appear here after webhooks are triggered."
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                maxHeight: 320,
                overflowY: 'auto'
              }}
            >
              {logs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.04)',
                    borderRadius: 6,
                    fontSize: 11
                  }}
                >
                  <div
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: log.success ? 'var(--arix-success)' : 'var(--arix-danger)',
                      flexShrink: 0
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        color: 'var(--arix-text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {log.event}
                    </div>
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                    >
                      {log.responseStatus
                        ? `HTTP ${log.responseStatus}`
                        : log.error || 'No response'}
                      {log.durationMs ? ` · ${log.durationMs}ms` : ''}
                    </div>
                  </div>
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', flexShrink: 0 }}>
                    {formatTime(log.triggeredAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PanelSection>
      </div>

      {/* Recent Failures */}
      {stats?.recentFailures && stats.recentFailures.length > 0 && (
        <PanelSection
          title="Recent Failures"
          icon={<AlertTriangle size={13} color="var(--arix-danger)" />}
          marginBottom={false}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              maxHeight: 180,
              overflowY: 'auto'
            }}
          >
            {stats.recentFailures.slice(0, 5).map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  background: 'rgba(239,68,68,0.04)',
                  border: '1px solid rgba(239,68,68,0.1)',
                  borderRadius: 6,
                  fontSize: 11
                }}
              >
                <AlertTriangle size={12} color="var(--arix-danger)" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      color: 'var(--arix-text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {log.event}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                    {log.error || 'Unknown error'}
                  </div>
                </div>
                <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)', flexShrink: 0 }}>
                  {formatTime(log.triggeredAt)}
                </span>
              </div>
            ))}
          </div>
        </PanelSection>
      )}
    </div>
  )
}
