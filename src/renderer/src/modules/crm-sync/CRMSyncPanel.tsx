import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  GitBranch,
  Cloud,
  RefreshCw,
  Settings,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Activity
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { SkeletonRows } from '../../components/shared/Skeleton'
import { EmptyState } from '../../components/shared/EmptyState'

interface CRMProvider {
  id: string
  name: string
  connected: boolean
  lastSync?: string
}

interface SyncLog {
  id: string
  type: string
  status: 'success' | 'error' | 'pending'
  message: string
  timestamp: string
}

const DEFAULT_PROVIDERS: CRMProvider[] = [
  { id: 'hubspot', name: 'HubSpot', connected: false },
  { id: 'salesforce', name: 'Salesforce', connected: false },
  { id: 'pipedrive', name: 'Pipedrive', connected: false },
  { id: 'zoho', name: 'Zoho', connected: false },
  { id: 'erpnext', name: 'ERPNext', connected: false }
]

export const CRMSyncPanel: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<any>(null)
  const [jobs, setJobs] = useState<any[]>([])
  const [providers, setProviders] = useState<CRMProvider[]>(DEFAULT_PROVIDERS)
  const [isSyncing, setIsSyncing] = useState(false)

  const loadData = async () => {
    try {
      setError(null)
      const sysStats = await (window as any).electron?.ipcRenderer.invoke('sys:getStats')
      const jobsList = await (window as any).electron?.ipcRenderer.invoke('jobs:list')

      setStats(sysStats || {})
      setJobs(jobsList || [])

      const connectedProviders = (sysStats as any)?.connectedIntegrations || 0
      // "Last synced" used to be back-dated by a random slice of the last 24
      // hours, so a provider that had never synced still looked freshly synced.
      // Derive it from the newest completed CRM sync job instead, and leave it
      // undefined when there is nothing to point at.
      const lastCompletedSync = (jobsList as any[] | undefined)
        ?.filter((j) => (j?.type || '').toLowerCase().includes('crm') && j?.status === 'completed')
        .map((j) => j.completedAt ?? j.updatedAt ?? j.createdAt)
        .filter((t: number | undefined): t is number => typeof t === 'number')
        .sort((a: number, b: number) => b - a)[0]

      setProviders((prev) =>
        prev.map((p, idx) => ({
          ...p,
          connected: idx < connectedProviders,
          lastSync:
            idx < connectedProviders && lastCompletedSync
              ? new Date(lastCompletedSync).toISOString()
              : undefined
        }))
      )
    } catch (e: any) {
      setError(e.message || 'Failed to load CRM sync data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleSyncNow = async () => {
    if (isSyncing) return
    setIsSyncing(true)
    const loadId = toast.loading('Initiating CRM sync...')
    try {
      await (window as any).electron?.ipcRenderer.invoke('jobs:run', { type: 'crm:sync' })
      toast.success('CRM sync initiated successfully!', { id: loadId })
      setTimeout(loadData, 2000)
    } catch (e: any) {
      toast.error('Failed to initiate sync: ' + e.message, { id: loadId })
    } finally {
      setIsSyncing(false)
    }
  }

  const getProviderIcon = (providerId: string) => {
    /* eslint-disable no-restricted-syntax -- fixed multi-hue palette, each color is a third-party provider's own brand color */
    switch (providerId) {
      case 'hubspot':
        return <Cloud size={16} color="#ff7a59" />
      case 'salesforce':
        return <Cloud size={16} color="#00a1e0" />
      case 'pipedrive':
        return <Cloud size={16} color="#ff7000" />
      case 'zoho':
        return <Cloud size={16} color="#e42527" />
      case 'erpnext':
        return <GitBranch size={16} color="#9755c5" />
      default:
        return <Cloud size={16} />
    }
    /* eslint-enable no-restricted-syntax */
  }

  const getStatusIcon = (connected: boolean) => {
    if (connected) return <CheckCircle size={14} color="var(--arix-success)" />
    return <XCircle size={14} color="var(--arix-text-tertiary)" />
  }

  const getLogIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle size={12} color="var(--arix-success)" />
      case 'failed':
        return <AlertTriangle size={12} color="var(--arix-danger)" />
      default:
        return <AlertTriangle size={12} color="var(--arix-warning)" />
    }
  }

  const formatTimestamp = (iso?: string) => {
    if (!iso) return 'Never'
    const date = new Date(iso)
    return date.toLocaleString()
  }

  const connectedCount = providers.filter((p) => p.connected).length
  const errorCount = jobs.filter((j) => j.status === 'failed').length
  const lastSyncTime = jobs.length > 0 ? jobs[0].runAt : undefined

  if (error) {
    return (
      <div
        style={{
          padding: '24px',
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
        <XCircle size={32} color="var(--arix-danger)" />
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--arix-danger)' }}>
          Connection Error
        </h3>
        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            textAlign: 'center',
            maxWidth: 400
          }}
        >
          {error}
        </p>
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
            CRM Sync
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            {isLoading
              ? 'Loading sync status...'
              : `${connectedCount} providers connected · ${jobs.length} recent jobs`}
          </span>
        </div>

        <button
          onClick={handleSyncNow}
          disabled={isSyncing || isLoading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            background: isSyncing ? 'rgba(139,92,246,0.4)' : 'var(--arix-accent)',
            border: 'none',
            color: 'var(--arix-on-accent)',
            borderRadius: 8,
            cursor: isSyncing ? 'not-allowed' : 'pointer',
            fontSize: 12,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)'
          }}
        >
          <RefreshCw size={14} />
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </button>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 20,
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden' }}>
          <PanelCard gap={12}>
            <h4
              style={{
                margin: '0 0 8px 0',
                fontSize: 12,
                color: 'var(--arix-text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
            >
              <GitBranch size={14} /> Sync Summary
            </h4>
            {isLoading ? (
              <SkeletonRows count={3} height={16} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--arix-text-secondary)' }}>Last Sync</span>
                  <span style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {formatTimestamp(lastSyncTime)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--arix-text-secondary)' }}>Total Jobs</span>
                  <span style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {jobs.length}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--arix-text-secondary)' }}>Errors</span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: errorCount > 0 ? 'var(--arix-danger)' : 'var(--arix-success)'
                    }}
                  >
                    {errorCount}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--arix-text-secondary)' }}>Connected Providers</span>
                  <span
                    style={{
                      fontWeight: 600,
                      color:
                        connectedCount > 0 ? 'var(--arix-success)' : 'var(--arix-text-tertiary)'
                    }}
                  >
                    {connectedCount} / {providers.length}
                  </span>
                </div>
              </div>
            )}
          </PanelCard>

          <PanelSection
            title="CRM Providers"
            icon={<Settings size={14} />}
            marginBottom={false}
            style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
          >
            {isLoading ? (
              <SkeletonRows count={5} height={14} />
            ) : providers.length === 0 ? (
              <EmptyState
                icon={<Cloud size={32} />}
                title="No providers configured"
                description="Add CRM providers to start syncing data automatically."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {providers.map((provider) => (
                  <div
                    key={provider.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid rgba(255,255,255,0.04)',
                      borderRadius: 8,
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'
                      e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)'
                      e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: 'rgba(255,255,255,0.06)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        {getProviderIcon(provider.id)}
                      </div>
                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--arix-text-primary)'
                          }}
                        >
                          {provider.name}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          {provider.connected ? 'Connected' : 'Disconnected'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {provider.lastSync && (
                        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          {formatTimestamp(provider.lastSync)}
                        </span>
                      )}
                      {getStatusIcon(provider.connected)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PanelSection>
        </div>

        <PanelSection
          title="Sync Logs & Activity"
          icon={<Activity size={14} />}
          marginBottom={false}
          style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
        >
          {isLoading ? (
            <SkeletonRows count={6} height={14} />
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={<RefreshCw size={32} />}
              title="No sync activity"
              description="Recent CRM sync jobs and activities will appear here."
            />
          ) : (
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              {jobs.slice(0, 20).map((job) => (
                <div
                  key={job.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 12px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.04)',
                    borderRadius: 8,
                    fontSize: 11
                  }}
                >
                  <div style={{ marginTop: 2 }}>{getLogIcon(job.status)}</div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        color: 'var(--arix-text-primary)',
                        marginBottom: 2
                      }}
                    >
                      {job.type || 'CRM Sync'}
                    </div>
                    <div
                      style={{
                        color: 'var(--arix-text-secondary)',
                        lineHeight: 1.4
                      }}
                    >
                      Status:{' '}
                      <span
                        style={{
                          color:
                            job.status === 'failed'
                              ? 'var(--arix-danger)'
                              : job.status === 'completed'
                                ? 'var(--arix-success)'
                                : 'var(--arix-warning)'
                        }}
                      >
                        {job.status}
                      </span>
                    </div>
                    {job.error && (
                      <div style={{ color: 'var(--arix-danger)', fontSize: 10, marginTop: 2 }}>
                        {job.error}
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: 9,
                      color: 'var(--arix-text-secondary)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {job.runAt ? formatTimestamp(job.runAt) : '-'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PanelSection>
      </div>
    </div>
  )
}
