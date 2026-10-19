import React, { useState, useEffect } from 'react'
import {
  RefreshCw,
  Gauge,
  Shield,
  Clock,
  Play,
  Pause,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'

interface RateLimitConfig {
  tokensPerSecond: number
  burstCapacity: number
  cooldownMs: number
  backoffMultiplier: number
}

export const JobsPanel: React.FC = () => {
  const [jobs, setJobs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'queue' | 'ratelimit'>('queue')
  const [rateLimiter, setRateLimiter] = useState<RateLimitConfig>({
    tokensPerSecond: 2,
    burstCapacity: 10,
    cooldownMs: 500,
    backoffMultiplier: 2
  })
  const [engineRunning, setEngineRunning] = useState(true)
  const [tokens, setTokens] = useState(10)
  const [scheduledJobs, setScheduledJobs] = useState([
    {
      id: 'sj1',
      name: 'Google Maps Scrape Cycle',
      cron: 'Every 6 hours',
      nextRun: '14:30',
      status: 'scheduled',
      priority: 'high'
    },
    {
      id: 'sj2',
      name: 'Lead Enrichment Batch',
      cron: 'Daily 09:00',
      nextRun: '09:00 tomorrow',
      status: 'scheduled',
      priority: 'medium'
    },
    {
      id: 'sj3',
      name: 'IMAP Inbox Sync',
      cron: 'Every 15 min',
      nextRun: '5 min',
      status: 'running',
      priority: 'low'
    },
    {
      id: 'sj4',
      name: 'Outreach Campaign Delivery',
      cron: 'Mon-Fri 10:00 AM',
      nextRun: 'Tomorrow 10:00',
      status: 'paused',
      priority: 'high'
    }
  ])

  const loadJobs = async () => {
    setIsLoading(true)
    try {
      const list = ((await (window as any).electron?.ipcRenderer.invoke('jobs:list')) ||
        []) as any[]
      setJobs(list)
    } catch (e) {
      console.error(e)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    loadJobs()
    const pollInterval = setInterval(loadJobs, 5000)

    // Simulate token bucket refill
    const interval = setInterval(() => {
      if (engineRunning) {
        setTokens((t) => Math.min(rateLimiter.burstCapacity, t + rateLimiter.tokensPerSecond * 0.5))
      }
    }, 500)
    return () => {
      clearInterval(pollInterval)
      clearInterval(interval)
    }
  }, [engineRunning, rateLimiter])

  const handleRetryJob = async (jobId: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('jobs:retry', { jobId })
      loadJobs()
    } catch (e) {
      console.error(e)
    }
  }

  const statusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'var(--arix-success)'
      case 'scheduled':
        return 'var(--arix-info)'
      case 'paused':
        return 'var(--arix-warning)'
      case 'failed':
        return 'var(--arix-danger)'
      default:
        return 'var(--arix-text-secondary)'
    }
  }

  const priorityColor = (p: string) =>
    p === 'high'
      ? 'var(--arix-danger)'
      : p === 'medium'
        ? 'var(--arix-warning)'
        : 'var(--arix-info)'

  const tabStyle = (tab: string): React.CSSProperties => ({
    padding: '8px 16px',
    borderRadius: 8,
    border: activeTab === tab ? '1px solid var(--arix-accent)' : '1px solid rgba(255,255,255,0.08)',
    background: activeTab === tab ? 'var(--arix-accent)' : 'transparent',
    color: 'var(--arix-on-accent)',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 6
  })

  const tokenPercent = (tokens / rateLimiter.burstCapacity) * 100

  return (
    <div
      style={{
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 16,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background: 'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)'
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
              fontSize: 20,
              fontWeight: 700,
              background: 'linear-gradient(90deg, #fff 0%, #a09cbb 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Smart Job Scheduler
          </h1>
          <span style={{ fontSize: 12, color: 'var(--arix-text-secondary)' }}>
            Token-bucket rate limiting, auto back-off, and scheduled pipeline management
          </span>
        </div>
        <button
          onClick={loadJobs}
          disabled={isLoading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid var(--arix-border)',
            color: 'var(--arix-text-primary)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12
          }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button style={tabStyle('queue')} onClick={() => setActiveTab('queue')}>
          <Clock size={14} /> Job Queue
        </button>
        <button style={tabStyle('ratelimit')} onClick={() => setActiveTab('ratelimit')}>
          <Gauge size={14} /> Rate Limiter
        </button>
      </div>

      {/* JOB QUEUE TAB */}
      {activeTab === 'queue' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          {/* Scheduled Jobs */}
          <div
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            <div
              style={{
                padding: '10px 16px',
                borderBottom: '1px solid var(--arix-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-secondary)' }}>
                SCHEDULED JOBS
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: 'var(--arix-success)',
                  background: 'rgba(34,197,94,0.1)',
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontWeight: 600
                }}
              >
                {scheduledJobs.filter((j) => j.status === 'running').length} RUNNING
              </span>
            </div>
            {scheduledJobs.map((job) => (
              <div
                key={job.id}
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: statusColor(job.status),
                    flexShrink: 0,
                    boxShadow:
                      job.status === 'running' ? `0 0 6px ${statusColor(job.status)}` : 'none'
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {job.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                    {job.cron} · Next:{' '}
                    <span style={{ color: 'var(--arix-accent-2)' }}>{job.nextRun}</span>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 9,
                    padding: '2px 7px',
                    borderRadius: 4,
                    background: `${priorityColor(job.priority)}20`,
                    color: priorityColor(job.priority),
                    fontWeight: 700
                  }}
                >
                  {job.priority.toUpperCase()}
                </span>
                <button
                  onClick={() =>
                    setScheduledJobs((prev) =>
                      prev.map((j) =>
                        j.id === job.id
                          ? { ...j, status: j.status === 'paused' ? 'scheduled' : 'paused' }
                          : j
                      )
                    )
                  }
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    border: '1px solid var(--arix-border)',
                    background: 'transparent',
                    color: job.status === 'paused' ? 'var(--arix-success)' : 'var(--arix-warning)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {job.status === 'paused' ? <Play size={12} /> : <Pause size={12} />}
                </button>
              </div>
            ))}
          </div>

          {/* Job Queue DB */}
          <div
            style={{
              flex: 1,
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              overflow: 'hidden',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--arix-border)' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--arix-text-secondary)' }}>
                DB QUEUE ({jobs.length})
              </span>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {jobs.length === 0 ? (
                <div
                  style={{
                    padding: 32,
                    textAlign: 'center',
                    color: 'var(--arix-text-secondary)',
                    fontSize: 12
                  }}
                >
                  No background jobs in queue.
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: 'var(--arix-bg-elevated)' }}>
                      {['Type', 'Attempts', 'Status', 'Error', 'Actions'].map((h) => (
                        <th
                          key={h}
                          style={{
                            padding: '10px 12px',
                            textAlign: 'left',
                            color: 'var(--arix-text-secondary)',
                            fontWeight: 600
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.map((job: any) => (
                      <tr key={job.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '10px 12px', color: 'var(--arix-text-primary)' }}>
                          {job.type}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          {job.attempts}/{job.maxAttempts}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <span
                            style={{
                              fontSize: 9,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background: `${statusColor(job.status)}20`,
                              color: statusColor(job.status),
                              fontWeight: 700
                            }}
                          >
                            {job.status?.toUpperCase()}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: '10px 12px',
                            color: 'var(--arix-danger)',
                            maxWidth: 120,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {job.lastError || '—'}
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleRetryJob(job.id)}
                            style={{
                              padding: '4px 10px',
                              background: 'rgba(99,102,241,0.15)',
                              border: '1px solid rgba(99,102,241,0.3)',
                              color: 'var(--arix-accent-2)',
                              borderRadius: 6,
                              cursor: 'pointer',
                              fontSize: 10,
                              fontWeight: 600
                            }}
                          >
                            Retry
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RATE LIMITER TAB */}
      {activeTab === 'ratelimit' && (
        <div
          style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          {/* Token Bucket Viz */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
                  Token Bucket
                </div>
                <div style={{ fontSize: 11, color: 'var(--arix-text-secondary)', marginTop: 2 }}>
                  Live refill rate visualization
                </div>
              </div>
              <button
                onClick={() => setEngineRunning((r) => !r)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  background: engineRunning ? 'var(--arix-danger)20' : 'rgba(34,197,94,0.15)',
                  border: engineRunning
                    ? '1px solid rgba(239,68,68,0.3)'
                    : '1px solid rgba(34,197,94,0.3)',
                  color: engineRunning ? 'var(--arix-danger)' : 'var(--arix-success)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                {engineRunning ? (
                  <>
                    <Pause size={13} /> Pause Engine
                  </>
                ) : (
                  <>
                    <Play size={13} /> Start Engine
                  </>
                )}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    marginBottom: 6
                  }}
                >
                  <span>Available tokens</span>
                  <span
                    style={{
                      color:
                        tokens > rateLimiter.burstCapacity * 0.5
                          ? 'var(--arix-success)'
                          : 'var(--arix-warning)',
                      fontWeight: 700
                    }}
                  >
                    {Math.round(tokens)} / {rateLimiter.burstCapacity}
                  </span>
                </div>
                <div
                  style={{
                    height: 14,
                    background: 'rgba(255,255,255,0.06)',
                    borderRadius: 7,
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${tokenPercent}%`,
                      background:
                        tokenPercent > 50
                          ? 'linear-gradient(90deg, var(--arix-success), #34d399)'
                          : tokenPercent > 20
                            ? 'linear-gradient(90deg, var(--arix-warning), #fbbf24)'
                            : 'linear-gradient(90deg, var(--arix-danger), #f87171)',
                      borderRadius: 7,
                      transition: 'width 0.5s ease, background 0.5s ease'
                    }}
                  />
                </div>
              </div>
              <Shield size={20} color={tokens > 5 ? 'var(--arix-success)' : 'var(--arix-danger)'} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              {[
                {
                  label: 'Refill Rate',
                  value: `${rateLimiter.tokensPerSecond}/s`,
                  color: 'var(--arix-info)'
                },
                {
                  label: 'Burst Cap',
                  value: rateLimiter.burstCapacity,
                  color: 'var(--arix-accent-2)'
                },
                {
                  label: 'Cooldown',
                  value: `${rateLimiter.cooldownMs}ms`,
                  color: 'var(--arix-warning)'
                }
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 4 }}>
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Config sliders */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
              Rate Limit Configuration
            </div>
            {[
              {
                key: 'tokensPerSecond',
                label: 'Tokens Per Second',
                min: 0.5,
                max: 20,
                step: 0.5,
                unit: '/s',
                desc: 'How fast the bucket refills'
              },
              {
                key: 'burstCapacity',
                label: 'Burst Capacity',
                min: 5,
                max: 100,
                step: 5,
                unit: ' tokens',
                desc: 'Maximum simultaneous requests'
              },
              {
                key: 'cooldownMs',
                label: 'Error Cooldown',
                min: 100,
                max: 5000,
                step: 100,
                unit: 'ms',
                desc: 'Wait time after a failed request'
              },
              {
                key: 'backoffMultiplier',
                label: 'Back-off Multiplier',
                min: 1,
                max: 5,
                step: 0.5,
                unit: 'x',
                desc: 'Exponential back-off on consecutive failures'
              }
            ].map((cfg) => (
              <div key={cfg.key}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    marginBottom: 6
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--arix-text-primary)', fontWeight: 600 }}>
                      {cfg.label}
                    </span>
                    <span
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginLeft: 8 }}
                    >
                      {cfg.desc}
                    </span>
                  </div>
                  <span style={{ color: 'var(--arix-accent)', fontWeight: 700 }}>
                    {(rateLimiter as any)[cfg.key]}
                    {cfg.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={cfg.min}
                  max={cfg.max}
                  step={cfg.step}
                  value={(rateLimiter as any)[cfg.key]}
                  onChange={(e) =>
                    setRateLimiter((prev) => ({ ...prev, [cfg.key]: parseFloat(e.target.value) }))
                  }
                  style={{ width: '100%', accentColor: 'var(--arix-accent)', cursor: 'pointer' }}
                />
              </div>
            ))}
          </div>

          {/* Auto back-off rules */}
          <div
            style={{
              background: 'var(--arix-bg-elevated)',
              border: '1px solid var(--arix-border)',
              borderRadius: 12,
              padding: 20
            }}
          >
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: 'var(--arix-text-primary)',
                marginBottom: 12
              }}
            >
              Auto Back-off Rules
            </div>
            {[
              {
                rule: '429 Too Many Requests',
                action: `Wait ${rateLimiter.cooldownMs * rateLimiter.backoffMultiplier}ms, retry up to 3×`,
                icon: AlertCircle,
                color: 'var(--arix-warning)'
              },
              {
                rule: 'SMTP Rate Limit Hit',
                action: 'Pause campaign, notify, resume after 1hr',
                icon: Shield,
                color: 'var(--arix-danger)'
              },
              {
                rule: '3 Consecutive Failures',
                action: `Exponential back-off: ${rateLimiter.backoffMultiplier}x multiplier`,
                icon: AlertCircle,
                color: 'var(--arix-accent-2)'
              },
              {
                rule: 'Successful Recovery',
                action: 'Reset back-off counter, resume normal rate',
                icon: CheckCircle2,
                color: 'var(--arix-success)'
              }
            ].map((r) => {
              const Icon = r.icon
              return (
                <div
                  key={r.rule}
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start',
                    padding: '8px 0',
                    borderBottom: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <Icon size={14} color={r.color} style={{ marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <div
                      style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                    >
                      {r.rule}
                    </div>
                    <div
                      style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                    >
                      {r.action}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
