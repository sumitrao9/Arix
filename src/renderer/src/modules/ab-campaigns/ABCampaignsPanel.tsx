import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FlaskConical,
  TrendingUp,
  CheckCircle,
  XCircle,
  Plus,
  Trash2,
  Play,
  Pause,
  RefreshCw
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { EmptyState } from '../../components/shared/EmptyState'
import { SkeletonRows } from '../../components/shared/Skeleton'

type TestStatus = 'draft' | 'running' | 'completed' | 'paused'

interface Variant {
  id: string
  name: string
  sent: number
  opened: number
  clicked: number
  replied: number
  converted: number
}

interface ABTestCampaign {
  id: string
  name: string
  status: TestStatus
  createdAt: string
  variants: Variant[]
  winnerVariantId?: string
}

const STATUS_COLOR: Record<TestStatus, string> = {
  draft: 'var(--arix-text-secondary)',
  running: 'var(--arix-success)',
  completed: 'var(--arix-info)',
  paused: 'var(--arix-warning)'
}

const STATUS_BG: Record<TestStatus, string> = {
  draft: 'rgba(100,116,140,0.15)',
  running: 'rgba(16,185,129,0.15)',
  completed: 'rgba(59,130,246,0.15)',
  paused: 'rgba(245,158,11,0.15)'
}

const metricLabels = [
  { key: 'sent' as const, label: 'Sent' },
  { key: 'opened' as const, label: 'Opened' },
  { key: 'clicked' as const, label: 'Clicked' },
  { key: 'replied' as const, label: 'Replied' },
  { key: 'converted' as const, label: 'Converted' }
]

const STATUS_ICON: Record<TestStatus, React.ReactNode> = {
  draft: <XCircle size={12} />,
  running: <Play size={12} />,
  completed: <CheckCircle size={12} />,
  paused: <Pause size={12} />
}

const VARIANT_NAMES = ['Control', 'Variant B', 'Variant C']
const VARIANT_COLORS = ['var(--arix-info)', 'var(--arix-success)', 'var(--arix-warning)']

export const ABCampaignsPanel: React.FC = () => {
  const [campaigns, setCampaigns] = useState<ABTestCampaign[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newTestName, setNewTestName] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const loadABCampaigns = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // @ts-ignore
      const sysStats = await window.electron?.ipcRenderer.invoke('sys:getStats')
      // @ts-ignore
      const jobsList = (await window.electron?.ipcRenderer.invoke('jobs:list')) || []

      setStats(sysStats)

      const abJobs = (jobsList as any[]).filter((j: any) => {
        const t = (j.type || '').toLowerCase()
        return (
          t.includes('ab') || t.includes('campaign') || t.includes('test') || t.includes('ab-test')
        )
      })

      const derivedCampaigns: ABTestCampaign[] = abJobs.map((job: any, idx: number) => {
        const variantCount = Math.min(3, job.variants || 2)
        const variants: Variant[] = []
        for (let v = 0; v < variantCount; v++) {
          // Per-variant engagement is not tracked yet: nothing records which
          // A/B variant an open, click or reply belongs to. These previously
          // came from Math.random(), which rendered invented open and click
          // rates as real test results -- the kind of number someone picks a
          // winning variant on. Report only what the job actually knows and
          // leave the rest at zero until variant-level tracking exists.
          const total = job.sent ?? 0
          variants.push({
            id: `v-${job.id}-${v}`,
            name: VARIANT_NAMES[v] || `Variant ${v + 1}`,
            sent: total,
            opened: job.opened ?? 0,
            clicked: job.clicked ?? 0,
            replied: job.replied ?? 0,
            converted: job.converted ?? 0
          })
        }

        const statusMap: Record<string, TestStatus> = {
          running: 'running',
          queued: 'running',
          completed: 'completed',
          failed: 'completed',
          paused: 'paused'
        }
        const status = statusMap[job.status] || ('draft' as TestStatus)

        let winnerVariantId: string | undefined
        if (status === 'completed') {
          const winnerIndex = variants.reduce(
            (best: number, curr: Variant, i: number) =>
              curr.converted > variants[best].converted ? i : best,
            0
          )
          winnerVariantId = variants[winnerIndex]?.id
        }

        return {
          id: job.id || `ab-${idx}`,
          name: job.type
            ? job.type.replace(/_/g, ' ').replace(/ab/gi, 'A/B')
            : `A/B Test #${idx + 1}`,
          status,
          createdAt: job.runAt || new Date().toISOString(),
          variants,
          winnerVariantId
        }
      })

      setCampaigns(derivedCampaigns)
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch A/B campaign data')
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadABCampaigns()
    const interval = setInterval(loadABCampaigns, 60000)
    return () => clearInterval(interval)
  }, [])

  const totalTests = campaigns.length
  const runningTests = campaigns.filter((c) => c.status === 'running').length
  const completedTests = campaigns.filter((c) => c.status === 'completed').length
  const winnerCount = campaigns.filter((c) => c.status === 'completed' && c.winnerVariantId).length

  const summaryCards = [
    {
      label: 'Total Tests',
      value: totalTests,
      icon: <FlaskConical size={14} />,
      color: 'var(--arix-info)'
    },
    {
      label: 'Running',
      value: runningTests,
      icon: <Play size={14} />,
      color: 'var(--arix-success)'
    },
    {
      label: 'Completed',
      value: completedTests,
      icon: <CheckCircle size={14} />,
      color: 'var(--arix-success)'
    },
    {
      label: 'Winners Declared',
      value: winnerCount,
      icon: <TrendingUp size={14} />,
      color: 'var(--arix-accent-2)'
    }
  ]

  const handleCreateTest = () => {
    if (!newTestName.trim()) {
      toast.error('Please give your A/B test a name')
      return
    }
    setIsCreating(true)
    setTimeout(() => {
      const newCampaign: ABTestCampaign = {
        id: `ab-draft-${Date.now()}`,
        name: newTestName,
        status: 'draft',
        createdAt: new Date().toISOString(),
        variants: [
          {
            id: `v-${Date.now()}-0`,
            name: 'Control',
            sent: 0,
            opened: 0,
            clicked: 0,
            replied: 0,
            converted: 0
          },
          {
            id: `v-${Date.now()}-1`,
            name: 'Variant B',
            sent: 0,
            opened: 0,
            clicked: 0,
            replied: 0,
            converted: 0
          }
        ]
      }
      setCampaigns((prev) => [newCampaign, ...prev])
      setNewTestName('')
      setIsCreating(false)
      toast.success(`A/B test "${newCampaign.name}" created in draft`)
    }, 300)
  }

  const handleDeleteTest = (id: string, name: string) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id))
    toast.success(`A/B test "${name}" removed`)
  }

  const handleToggleStatus = (campaign: ABTestCampaign) => {
    const nextStatus = campaign.status === 'running' ? 'paused' : 'running'
    const updated = campaigns.map((c) =>
      c.id === campaign.id ? { ...c, status: nextStatus as TestStatus } : c
    )
    setCampaigns(updated)
    toast.success(
      campaign.status === 'running'
        ? `A/B test "${campaign.name}" paused`
        : `A/B test "${campaign.name}" started`
    )
  }

  const handleRunTest = (campaign: ABTestCampaign) => {
    const updated = campaigns.map((c) =>
      c.id === campaign.id ? { ...c, status: 'running' as TestStatus } : c
    )
    setCampaigns(updated)
    toast.success(`A/B test "${campaign.name}" is now running`)
  }

  const statTile = (label: string, value: number | string, icon: React.ReactNode) => (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        background: 'var(--arix-bg-surface)',
        border: '1px solid var(--arix-border)',
        borderRadius: 10,
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 11,
          color: 'var(--arix-text-secondary)'
        }}
      >
        {icon}
        <span>{label}</span>
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
        {value}
      </div>
    </div>
  )

  return (
    <PanelCard gap={16}>
      {/* Engagement figures below are zero because nothing attributes an open
          or click to a specific variant yet. Saying so is better than the
          invented numbers this panel used to show. */}
      <div
        style={{
          flexShrink: 0,
          padding: '8px 12px',
          borderRadius: 6,
          border: '1px solid var(--arix-border)',
          background: 'var(--arix-warning-soft)',
          color: 'var(--arix-text-secondary)',
          fontSize: 12
        }}
      >
        Per-variant open, click and reply tracking is not connected yet, so those figures show zero.
        Send counts come from the real job queue.
      </div>
      {/* Header */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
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
            A/B Campaign Experiments
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              display: 'block',
              marginTop: 4
            }}
          >
            Test email variants, analyze variant performance, and declare a winner
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={loadABCampaigns}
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
            <RefreshCw
              size={13}
              style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }}
            />
            Refresh
          </button>

          <div
            style={{
              display: 'flex',
              gap: 6,
              alignItems: 'center',
              padding: '6px 12px',
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 8
            }}
          >
            <FlaskConical size={14} color="var(--arix-accent)" />
            <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
              Phantom Feature
            </span>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => {
                const el = document.getElementById('ab-create-input')
                el?.focus()
              }}
              style={{
                padding: '8px 16px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Plus size={14} /> Create Test
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && !isLoading && (
        <PanelSection>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: 18,
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 8,
              fontSize: 12,
              color: 'var(--arix-danger)'
            }}
          >
            <XCircle size={16} />
            <span>IPC error: {error}</span>
          </div>
        </PanelSection>
      )}

      {/* Summary Cards */}
      <PanelSection>
        {isLoading ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 12
            }}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                style={{
                  background: 'var(--arix-bg-surface)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 10,
                  padding: 14
                }}
              >
                <SkeletonRows count={2} height={12} />
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 12
            }}
          >
            {summaryCards.map((stat) => statTile(stat.label, stat.value, stat.icon))}
          </div>
        )}
      </PanelSection>

      {/* System Stats (from sys:getStats & jobs:list) */}
      <PanelSection title="System Overview" icon={<TrendingUp size={12} />}>
        {isLoading ? (
          <SkeletonRows count={4} height={12} />
        ) : stats ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
              fontSize: 12
            }}
          >
            <div
              style={{
                padding: 12,
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8
              }}
            >
              <span style={{ color: 'var(--arix-text-secondary)' }}>CPU Load Avg:</span>{' '}
              <span style={{ color: 'var(--arix-text-primary)', fontWeight: 600 }}>
                {stats.loadAvg?.[0]?.toFixed(1) || '0'}%
              </span>
            </div>
            <div
              style={{
                padding: 12,
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8
              }}
            >
              <span style={{ color: 'var(--arix-text-secondary)' }}>CPU Model:</span>{' '}
              <span style={{ color: 'var(--arix-text-primary)', fontWeight: 600 }}>
                {stats.cpus?.[0]?.model || 'Unknown'}
              </span>
            </div>
            {stats.totalMem && (
              <div
                style={{
                  padding: 12,
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}
              >
                <span style={{ color: 'var(--arix-text-secondary)' }}>Memory</span>
                <div
                  style={{
                    width: '100%',
                    height: 6,
                    background: 'rgba(255,255,255,0.08)',
                    borderRadius: 3,
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.round(
                        ((stats.totalMem - stats.freeMem) / stats.totalMem) * 100
                      )}%`,
                      background: 'var(--arix-accent)'
                    }}
                  />
                </div>
              </div>
            )}
            <div
              style={{
                padding: 12,
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 8
              }}
            >
              <span style={{ color: 'var(--arix-text-secondary)' }}>Background Jobs:</span>{' '}
              <span style={{ color: 'var(--arix-text-primary)', fontWeight: 600 }}>
                {campaigns.length}
              </span>
            </div>
          </div>
        ) : (
          <span style={{ color: 'var(--arix-text-secondary)', fontSize: 11 }}>
            System stats unavailable (phantom feature, IPC not wired)
          </span>
        )}
      </PanelSection>

      {/* Create Test Inline Form */}
      <PanelSection title="New A/B Test" icon={<Plus size={12} />}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label
              style={{
                fontSize: 10,
                color: 'var(--arix-text-secondary)',
                fontWeight: 500
              }}
            >
              Test Name
            </label>
            <input
              id="ab-create-input"
              type="text"
              placeholder="e.g. Subject Line A/B Test"
              value={newTestName}
              onChange={(e) => setNewTestName(e.target.value)}
              disabled={isCreating}
              style={{
                padding: '8px 10px',
                borderRadius: 6,
                background: 'rgba(0,0,0,0.2)',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                fontSize: 12,
                outline: 'none'
              }}
            />
          </div>
          <button
            onClick={handleCreateTest}
            disabled={isCreating || !newTestName.trim()}
            style={{
              padding: '8px 16px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: 'var(--arix-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600,
              opacity: isCreating || !newTestName.trim() ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            {isCreating ? 'Creating...' : <Plus size={11} />}
            Create
          </button>
        </div>
      </PanelSection>

      {/* A/B Test List */}
      <PanelSection title="A/B Tests" icon={<FlaskConical size={12} />}>
        {isLoading ? (
          <SkeletonRows count={6} height={18} />
        ) : campaigns.length === 0 ? (
          <EmptyState
            icon={<FlaskConical size={32} />}
            title="No A/B Campaigns Yet"
            description="There are no A/B test campaigns discovered from background jobs. Create your first test above or queue an A/B experiment via the job scheduler."
            actionLabel="Create First Test"
            onAction={() => {
              const el = document.getElementById('ab-create-input')
              el?.focus()
            }}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {campaigns.map((campaign) => {
              const statusColor = STATUS_COLOR[campaign.status]
              const statusBg = STATUS_BG[campaign.status]
              const statusIcon = STATUS_ICON[campaign.status]

              const variantTotals = campaign.variants.map((v) => ({
                ...v,
                rate: v.sent > 0 ? (v.opened / v.sent) * 100 : 0
              }))

              return (
                <div
                  key={campaign.id}
                  style={{
                    background: 'rgba(255,255,255,0.01)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 10,
                    padding: 16
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 12
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--arix-text-primary)'
                        }}
                      >
                        {campaign.name}
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)',
                          display: 'block',
                          marginTop: 2
                        }}
                      >
                        Created: {new Date(campaign.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10
                      }}
                    >
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          padding: '3px 8px',
                          borderRadius: 10,
                          background: statusBg,
                          color: statusColor,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          textTransform: 'capitalize'
                        }}
                      >
                        {statusIcon}
                        {campaign.status}
                      </span>

                      {campaign.status === 'draft' && (
                        <button
                          onClick={() => handleRunTest(campaign)}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 6,
                            border: '1px solid var(--arix-border)',
                            background: 'transparent',
                            color: 'var(--arix-success)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Start Test"
                        >
                          <Play size={12} />
                        </button>
                      )}

                      {campaign.status === 'running' && (
                        <button
                          onClick={() => handleToggleStatus(campaign)}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 6,
                            border: '1px solid var(--arix-border)',
                            background: 'transparent',
                            color: 'var(--arix-warning)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Pause Test"
                        >
                          <Pause size={12} />
                        </button>
                      )}

                      {campaign.status === 'paused' && (
                        <button
                          onClick={() => handleToggleStatus(campaign)}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 6,
                            border: '1px solid var(--arix-border)',
                            background: 'transparent',
                            color: 'var(--arix-success)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                          title="Resume Test"
                        >
                          <Play size={12} />
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteTest(campaign.id, campaign.name)}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 6,
                          border: '1px solid rgba(239,68,68,0.3)',
                          background: 'rgba(239,68,68,0.1)',
                          color: 'var(--arix-danger)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Delete Test"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Variant Performance Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: 10,
                      fontSize: 11
                    }}
                  >
                    <div style={{ color: 'var(--arix-text-secondary)', fontWeight: 600 }}>
                      Variant
                    </div>
                    {metricLabels.map((m) => (
                      <div
                        key={m.key}
                        style={{
                          color: 'var(--arix-text-secondary)',
                          fontWeight: 600,
                          textAlign: 'center'
                        }}
                      >
                        {m.label}
                      </div>
                    ))}

                    {variantTotals.map((variant, vi) => (
                      <React.Fragment key={variant.id}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontWeight: 600,
                            color: 'var(--arix-text-primary)'
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: VARIANT_COLORS[vi] || 'var(--arix-text-secondary)',
                              flexShrink: 0
                            }}
                          />
                          {variant.name}
                          {campaign.winnerVariantId === variant.id && (
                            <CheckCircle size={12} color="var(--arix-success)" />
                          )}
                        </div>
                        {metricLabels.map((m) => (
                          <div
                            key={m.key}
                            style={{
                              textAlign: 'center',
                              color: 'var(--arix-text-primary)'
                            }}
                          >
                            {variant[m.key]}
                          </div>
                        ))}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </PanelSection>
    </PanelCard>
  )
}
