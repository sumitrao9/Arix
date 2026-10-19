import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  RefreshCw,
  Settings,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Plus,
  Trash2,
  Shield
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { EmptyState } from '../../components/shared/EmptyState'
import { SkeletonRows } from '../../components/shared/Skeleton'

interface RetryPolicy {
  id: string
  name: string
  maxRetries: number
  baseDelay: number
  maxDelay: number
  backoffStrategy: 'linear' | 'exponential' | 'fixed'
  circuitBreakerEnabled: boolean
  circuitBreakerThreshold: number
  status: 'active' | 'paused' | 'error'
  createdAt: number
}

interface PolicyStats {
  totalPolicies: number
  activePolicies: number
  averageRetryAttempts: number
}

const BACKOFF_LABELS: Record<string, string> = {
  linear: 'Linear',
  exponential: 'Exponential',
  fixed: 'Fixed'
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  active: { bg: 'rgba(34, 197, 94, 0.1)', color: 'var(--arix-success)' },
  paused: { bg: 'rgba(245, 158, 11, 0.1)', color: 'var(--arix-warning)' },
  error: { bg: 'rgba(239, 68, 68, 0.1)', color: 'var(--arix-danger)' }
}

const RetryPoliciesPanel: React.FC = () => {
  const [policies, setPolicies] = useState<RetryPolicy[]>([])
  const [stats, setStats] = useState<PolicyStats>({
    totalPolicies: 0,
    activePolicies: 0,
    averageRetryAttempts: 0
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [systemStats, jobsList] = await Promise.all([
        // @ts-ignore
        window.electron?.ipcRenderer.invoke('sys:getStats'),
        // @ts-ignore
        window.electron?.ipcRenderer.invoke('jobs:list')
      ])

      let policyList: RetryPolicy[] = []
      try {
        // @ts-ignore
        policyList = (await window.electron?.ipcRenderer.invoke('retry-policies:list')) || []
      } catch {
        policyList = []
      }

      if (!Array.isArray(policyList)) {
        policyList = []
      }

      const activePolicies = policyList.filter((p) => p.status === 'active').length
      const avgRetries =
        policyList.length > 0
          ? Math.round(policyList.reduce((sum, p) => sum + p.maxRetries, 0) / policyList.length)
          : 0

      setPolicies(policyList)
      setStats({
        totalPolicies: policyList.length,
        activePolicies,
        averageRetryAttempts: avgRetries
      })
    } catch (err: any) {
      setError(err.message || 'Failed to load retry policies')
      toast.error('Failed to load retry policies')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadData()
    toast.success('Retry policies refreshed')
  }

  const handleCreatePolicy = async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('retry-policies:create', {
        name: `Policy ${policies.length + 1}`,
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 30000,
        backoffStrategy: 'exponential',
        circuitBreakerEnabled: true,
        circuitBreakerThreshold: 5
      })
      if (res.success) {
        toast.success('Retry policy created successfully')
        loadData()
      } else {
        toast.error(res.error || 'Failed to create policy')
      }
    } catch (err: any) {
      toast.error('Failed to create policy: ' + err.message)
    }
  }

  const handleDeletePolicy = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('retry-policies:delete', {
        policyId: id
      })
      if (res.success) {
        toast.success('Policy deleted')
        loadData()
      } else {
        toast.error(res.error || 'Failed to delete policy')
      }
    } catch (err: any) {
      toast.error('Failed to delete policy: ' + err.message)
    }
  }

  const handleTogglePolicy = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'paused' : 'active'
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('retry-policies:update', {
        policyId: id,
        updates: { status: nextStatus }
      })
      if (res.success) {
        toast.success(`Policy ${nextStatus === 'active' ? 'activated' : 'paused'}`)
        loadData()
      } else {
        toast.error(res.error || 'Failed to update policy')
      }
    } catch (err: any) {
      toast.error('Failed to update policy: ' + err.message)
    }
  }

  if (error && policies.length === 0) {
    return (
      <div
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          gap: 16,
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)'
        }}
      >
        <XCircle size={48} color="var(--arix-danger)" />
        <div style={{ textAlign: 'center' }}>
          <h3
            style={{
              margin: '0 0 8px 0',
              fontSize: 16,
              fontWeight: 600,
              color: 'var(--arix-text-primary)'
            }}
          >
            Connection Error
          </h3>
          <p
            style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-secondary)', maxWidth: 360 }}
          >
            {error}
          </p>
        </div>
        <button
          onClick={loadData}
          style={{
            padding: '8px 18px',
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
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    )
  }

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
            Retry Policies
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            Configure automatic retry logic and circuit breaker thresholds for failed operations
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
              padding: '8px 14px',
              background: 'rgba(30, 26, 47, 0.6)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: 'var(--arix-text-primary)',
              borderRadius: 8,
              cursor: isRefreshing ? 'not-allowed' : 'pointer',
              fontSize: 12,
              fontWeight: 500,
              opacity: isRefreshing ? 0.7 : 1,
              transition: 'all 0.2s'
            }}
          >
            <RefreshCw
              size={14}
              style={isRefreshing ? { animation: 'spin 1s linear infinite' } : {}}
            />
            Refresh
          </button>
          <button
            onClick={handleCreatePolicy}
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
            <Plus size={14} /> Create Policy
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16,
          flexShrink: 0
        }}
      >
        <PanelCard gap={12}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                Total Policies
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-text-primary)',
                  marginTop: 4,
                  lineHeight: 1
                }}
              >
                {isLoading ? <SkeletonRows count={1} height={28} /> : stats.totalPolicies}
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Shield size={20} color="var(--arix-accent)" />
            </div>
          </div>
        </PanelCard>

        <PanelCard gap={12}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                Active Policies
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-success)',
                  marginTop: 4,
                  lineHeight: 1
                }}
              >
                {isLoading ? <SkeletonRows count={1} height={28} /> : stats.activePolicies}
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(34, 197, 94, 0.1)',
                border: '1px solid rgba(34, 197, 94, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <CheckCircle size={20} color="var(--arix-success)" />
            </div>
          </div>
        </PanelCard>

        <PanelCard gap={12}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--arix-text-secondary)',
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                Avg Retry Attempts
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-warning)',
                  marginTop: 4,
                  lineHeight: 1
                }}
              >
                {isLoading ? <SkeletonRows count={1} height={28} /> : stats.averageRetryAttempts}
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <RefreshCw size={20} color="var(--arix-warning)" />
            </div>
          </div>
        </PanelCard>
      </div>

      {/* Policy List */}
      <PanelSection
        title="Configured Policies"
        icon={<Settings size={14} color="var(--arix-accent)" />}
        marginBottom={false}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          {isLoading ? (
            <div style={{ padding: '8px 0' }}>
              <SkeletonRows count={4} height={72} />
            </div>
          ) : policies.length === 0 ? (
            <EmptyState
              icon={<Shield size={32} />}
              title="No retry policies configured"
              description="Create retry policies to automatically handle transient failures with configurable backoff strategies and circuit breaker protection."
              actionLabel="Create Policy"
              onAction={handleCreatePolicy}
            />
          ) : (
            policies.map((policy) => {
              const statusColor = STATUS_COLORS[policy.status] || STATUS_COLORS.active
              const StatusIcon =
                policy.status === 'active'
                  ? CheckCircle
                  : policy.status === 'paused'
                    ? AlertTriangle
                    : XCircle

              return (
                <div
                  key={policy.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 10,
                    padding: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    transition: 'border-color 0.2s ease'
                  }}
                  onMouseOver={(e) =>
                    (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)')
                  }
                  onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: `${statusColor.bg}`,
                        border: `1px solid ${statusColor.color}33`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <StatusIcon size={18} color={statusColor.color} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          marginBottom: 4
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: 'var(--arix-text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {policy.name}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: statusColor.bg,
                            color: statusColor.color,
                            textTransform: 'capitalize',
                            flexShrink: 0
                          }}
                        >
                          {policy.status}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 16,
                          flexWrap: 'wrap'
                        }}
                      >
                        <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                          Max Retries:{' '}
                          <span style={{ color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                            {policy.maxRetries}
                          </span>
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                          Base Delay:{' '}
                          <span style={{ color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                            {policy.baseDelay}ms
                          </span>
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                          Max Delay:{' '}
                          <span style={{ color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                            {policy.maxDelay}ms
                          </span>
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                          Backoff:{' '}
                          <span style={{ color: 'var(--arix-text-primary)', fontWeight: 500 }}>
                            {BACKOFF_LABELS[policy.backoffStrategy] || policy.backoffStrategy}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Circuit Breaker Indicator */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      gap: 4,
                      flexShrink: 0
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 10,
                        fontWeight: 500,
                        color: policy.circuitBreakerEnabled
                          ? 'var(--arix-success)'
                          : 'var(--arix-text-tertiary)'
                      }}
                    >
                      <Shield size={12} />
                      {policy.circuitBreakerEnabled ? 'CB Enabled' : 'CB Disabled'}
                    </div>
                    {policy.circuitBreakerEnabled && (
                      <span
                        style={{
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        Threshold: {policy.circuitBreakerThreshold}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 6,
                      flexShrink: 0
                    }}
                  >
                    <button
                      onClick={() => handleTogglePolicy(policy.id, policy.status)}
                      style={{
                        padding: '6px 10px',
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: 'var(--arix-text-primary)',
                        borderRadius: 6,
                        cursor: 'pointer',
                        fontSize: 10,
                        fontWeight: 500,
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) =>
                        (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')
                      }
                      onMouseOut={(e) =>
                        (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')
                      }
                    >
                      {policy.status === 'active' ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleDeletePolicy(policy.id)}
                      style={{
                        padding: '6px 10px',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        color: 'var(--arix-danger)',
                        borderRadius: 6,
                        cursor: 'pointer',
                        fontSize: 10,
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) =>
                        (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)')
                      }
                      onMouseOut={(e) =>
                        (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)')
                      }
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </PanelSection>
    </div>
  )
}

export { RetryPoliciesPanel }
