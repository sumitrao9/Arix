import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  Mail,
  Eye,
  MousePointerClick,
  TrendingUp,
  BarChart3,
  Settings,
  RefreshCw
} from 'lucide-react'
import { PanelCard } from '../../components/shared/PanelCard'
import { PanelSection } from '../../components/shared/PanelSection'
import { EmptyState } from '../../components/shared/EmptyState'
import { SkeletonRows } from '../../components/shared/Skeleton'

interface TrackingEvent {
  id: string
  type: 'open' | 'click' | 'reply' | 'bounce'
  email: string
  subject?: string
  timestamp: number
  url?: string
}

interface TrackingStats {
  totalTracked: number
  openRate: number
  clickRate: number
  replyRate: number
  events: TrackingEvent[]
}

export const EmailTrackingPanel: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<TrackingStats | null>(null)
  const [trackingPixelUrl, setTrackingPixelUrl] = useState('')
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null)

  const loadTrackingData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // @ts-ignore
      const sysStats = (await window.electron?.ipcRenderer.invoke('sys:getStats')) || {}
      // @ts-ignore
      const jobsList = (await window.electron?.ipcRenderer.invoke('jobs:list')) || []

      const trackingJobs = jobsList.filter(
        (j: any) =>
          j.type?.toLowerCase().includes('track') || j.type?.toLowerCase().includes('email')
      )

      if (trackingJobs.length === 0 && !sysStats.emailTracking) {
        setStats(null)
        setTrackingPixelUrl('')
        setIsLoading(false)
        return
      }

      const events: TrackingEvent[] = trackingJobs.map((j: any) => ({
        id: j.id,
        type: j.status === 'completed' ? 'open' : 'click',
        email: j.meta?.email || 'unknown',
        subject: j.meta?.subject,
        timestamp: j.runAt || Date.now(),
        url: j.meta?.url
      }))

      const totalTracked = events.length
      const opens = events.filter((e) => e.type === 'open').length
      const clicks = events.filter((e) => e.type === 'click').length
      const replies = events.filter((e) => e.type === 'reply').length

      setStats({
        totalTracked,
        openRate: totalTracked > 0 ? Math.round((opens / totalTracked) * 100) : 0,
        clickRate: totalTracked > 0 ? Math.round((clicks / totalTracked) * 100) : 0,
        replyRate: totalTracked > 0 ? Math.round((replies / totalTracked) * 100) : 0,
        events
      })

      const baseUrl = sysStats.trackingPixelUrl || 'https://track.example.com/pixel.gif'
      setTrackingPixelUrl(`${baseUrl}?id={{lead_id}}&campaign={{campaign_id}}`)
    } catch (e) {
      setError('Failed to load email tracking data')
      console.error(e)
    } finally {
      setIsLoading(false)
      setLastRefreshed(new Date())
    }
  }

  useEffect(() => {
    loadTrackingData()
    const interval = setInterval(loadTrackingData, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    await loadTrackingData()
    toast.success('Tracking data refreshed')
  }

  const handleConfigureTracking = async () => {
    try {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('email:configureTracking', { enabled: true })
      toast.success('Tracking pixel configured')
      loadTrackingData()
    } catch (e) {
      toast.error('Failed to configure tracking')
    }
  }

  const getEventIcon = (type: TrackingEvent['type']) => {
    switch (type) {
      case 'open':
        return <Eye size={14} color="var(--arix-success)" />
      case 'click':
        return <MousePointerClick size={14} color="var(--arix-info)" />
      case 'reply':
        return <Mail size={14} color="var(--arix-warning)" />
      case 'bounce':
        return <TrendingUp size={14} color="var(--arix-danger)" />
    }
  }

  const getEventColor = (type: TrackingEvent['type']) => {
    switch (type) {
      case 'open':
        return 'var(--arix-success)'
      case 'click':
        return 'var(--arix-info)'
      case 'reply':
        return 'var(--arix-warning)'
      case 'bounce':
        return 'var(--arix-danger)'
    }
  }

  const formatTimeAgo = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  if (error) {
    return (
      <div
        style={{
          padding: 24,
          textAlign: 'center',
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)',
          fontFamily: 'var(--arix-font-sans)'
        }}
      >
        <p style={{ color: 'var(--arix-danger)', marginBottom: 12 }}>{error}</p>
        <button
          onClick={handleRefresh}
          style={{
            padding: '8px 16px',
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

  if (!isLoading && !stats) {
    return (
      <div
        style={{
          padding: 24,
          color: 'var(--arix-text-primary)',
          background: 'var(--arix-bg)',
          fontFamily: 'var(--arix-font-sans)'
        }}
      >
        <EmptyState
          icon={<Mail size={32} />}
          title="No tracking data yet"
          description="Email tracking is not configured or no emails have been tracked yet."
          actionLabel="Configure Tracking"
          onAction={handleConfigureTracking}
        />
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
              background:
                'linear-gradient(90deg, var(--arix-text-primary) 0%, var(--arix-text-secondary) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Email Tracking
          </h1>
          <span
            style={{
              fontSize: 12,
              color: 'var(--arix-text-secondary)',
              marginTop: 4,
              display: 'block'
            }}
          >
            {stats ? `${stats.totalTracked} emails tracked` : 'Track email engagement and delivery'}
            {lastRefreshed && ` · Last refreshed ${lastRefreshed.toLocaleTimeString()}`}
          </span>
        </div>

        <button
          onClick={handleRefresh}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            background: 'rgba(30, 26, 47, 0.6)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: 'var(--arix-text-primary)',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 500,
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
          onMouseOut={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <SkeletonRows count={4} height={60} />
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 16,
            minHeight: 0,
            overflow: 'auto'
          }}
        >
          {/* Summary Stats */}
          <div
            style={{
              gridColumn: 'span 2',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 12
            }}
          >
            <PanelCard gap={8}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={18} color="var(--arix-accent)" />
                <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                  Total Tracked
                </span>
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-text-primary)',
                  marginTop: 4
                }}
              >
                {stats?.totalTracked || 0}
              </div>
            </PanelCard>

            <PanelCard gap={8}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={18} color="var(--arix-success)" />
                <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>Open Rate</span>
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-text-primary)',
                  marginTop: 4
                }}
              >
                {stats?.openRate || 0}%
              </div>
            </PanelCard>

            <PanelCard gap={8}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MousePointerClick size={18} color="var(--arix-info)" />
                <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                  Click Rate
                </span>
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-text-primary)',
                  marginTop: 4
                }}
              >
                {stats?.clickRate || 0}%
              </div>
            </PanelCard>

            <PanelCard gap={8}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} color="var(--arix-warning)" />
                <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
                  Reply Rate
                </span>
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--arix-text-primary)',
                  marginTop: 4
                }}
              >
                {stats?.replyRate || 0}%
              </div>
            </PanelCard>
          </div>

          {/* Tracking Statistics Chart */}
          <PanelSection
            title="Engagement Overview"
            icon={<BarChart3 size={12} color="var(--arix-accent)" />}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              {['openRate', 'clickRate', 'replyRate'].map((metric) => {
                const value =
                  stats?.[
                    metric as keyof Pick<TrackingStats, 'openRate' | 'clickRate' | 'replyRate'>
                  ] || 0
                const labels: Record<string, string> = {
                  openRate: 'Open Rate',
                  clickRate: 'Click Rate',
                  replyRate: 'Reply Rate'
                }
                const colors: Record<string, string> = {
                  openRate: 'var(--arix-success)',
                  clickRate: 'var(--arix-info)',
                  replyRate: 'var(--arix-warning)'
                }
                return (
                  <div key={metric} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        color: 'var(--arix-text-secondary)'
                      }}
                    >
                      <span>{labels[metric]}</span>
                      <span style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                        {value}%
                      </span>
                    </div>
                    <div
                      style={{
                        height: 6,
                        background: 'rgba(255,255,255,0.08)',
                        borderRadius: 3,
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(value, 100)}%`,
                          background: colors[metric],
                          borderRadius: 3,
                          transition: 'width 0.3s ease'
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </PanelSection>

          {/* Tracking Pixel Configuration */}
          <PanelSection
            title="Tracking Pixel"
            icon={<Settings size={12} color="var(--arix-accent)" />}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--arix-text-secondary)',
                  wordBreak: 'break-all',
                  background: 'rgba(0,0,0,0.2)',
                  padding: 8,
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.06)'
                }}
              >
                {trackingPixelUrl || 'Not configured'}
              </div>
              <button
                onClick={handleConfigureTracking}
                style={{
                  padding: '6px 12px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  color: 'var(--arix-accent-2)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 600,
                  alignSelf: 'flex-start',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(99, 102, 241, 0.25)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'rgba(99, 102, 241, 0.15)')}
              >
                Configure Tracking
              </button>
            </div>
          </PanelSection>

          {/* Recent Tracking Events */}
          <PanelSection
            title="Recent Events"
            icon={<Mail size={12} color="var(--arix-accent)" />}
            marginBottom={false}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                maxHeight: 300,
                overflowY: 'auto'
              }}
            >
              {stats && stats.events.length > 0 ? (
                stats.events.slice(0, 10).map((event) => (
                  <div
                    key={event.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 11,
                      padding: '6px 8px',
                      background: 'rgba(255,255,255,0.02)',
                      borderRadius: 6,
                      border: '1px solid rgba(255,255,255,0.04)'
                    }}
                  >
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        background: `${getEventColor(event.type)}15`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {getEventIcon(event.type)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          color: 'var(--arix-text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 500
                        }}
                      >
                        {event.email}
                      </div>
                      {event.subject && (
                        <div
                          style={{
                            color: 'var(--arix-text-secondary)',
                            fontSize: 10,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {event.subject}
                        </div>
                      )}
                    </div>
                    <span
                      style={{ color: 'var(--arix-text-secondary)', fontSize: 10, flexShrink: 0 }}
                    >
                      {formatTimeAgo(event.timestamp)}
                    </span>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    color: 'var(--arix-text-secondary)',
                    fontSize: 11,
                    textAlign: 'center',
                    padding: 16
                  }}
                >
                  No recent tracking events
                </div>
              )}
            </div>
          </PanelSection>
        </div>
      )}
    </div>
  )
}
