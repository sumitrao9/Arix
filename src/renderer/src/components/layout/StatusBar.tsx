import React, { useEffect, useState } from 'react'
import {
  GitBranch,
  Cloud,
  CloudOff,
  Loader2,
  AlertCircle,
  Folder,
  Clock,
  PanelRight,
  PanelBottom,
  ChevronUp,
  Users,
  Send,
  Inbox,
  Activity
} from 'lucide-react'
import { useSyncStore } from '../../stores/sync.store'
import { useStatsStore } from '../../stores/stats.store'
import { useTranslation } from '../../i18n'

interface StatusBarProps {
  rightPanelOpen: boolean
  bottomPanelOpen: boolean
  onToggleRightPanel: () => void
  onToggleBottomPanel: () => void
}

const itemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 11,
  padding: '0 8px',
  cursor: 'pointer',
  height: '100%',
  color: 'var(--arix-text-secondary)',
  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
}

const activeItemStyle: React.CSSProperties = {
  ...itemStyle,
  background: 'var(--arix-hover-strong)',
  color: 'var(--arix-text-primary)'
}

export const StatusBar: React.FC<StatusBarProps> = ({
  rightPanelOpen,
  bottomPanelOpen,
  onToggleRightPanel,
  onToggleBottomPanel
}) => {
  const { status, lastSyncAt, pendingChanges, isOnline, triggerSync } = useSyncStore()
  const { t } = useTranslation()
  const [time, setTime] = useState(new Date().toLocaleTimeString())
  const [showDetails, setShowDetails] = useState(false)
  const overview = useStatsStore((s) => s.overview)
  const refreshStats = useStatsStore((s) => s.refresh)

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Single-shot refresh on mount; the stats store owns all further refreshes
  // (30s poller + event-bus push on job/email changes).
  useEffect(() => {
    void refreshStats()
  }, [refreshStats])

  useEffect(() => {
    const interval = setInterval(() => {
      if (isOnline && pendingChanges > 0) triggerSync()
    }, 30000)
    return () => clearInterval(interval)
  }, [isOnline, pendingChanges])

  const SyncIndicator = () => {
    switch (status) {
      case 'syncing':
        return (
          <div style={{ ...itemStyle, color: 'var(--arix-info)' }} title={t('statusbar.syncing')}>
            <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
            <span>{t('statusbar.syncing')}</span>
          </div>
        )
      case 'offline':
        return (
          <div
            style={{ ...itemStyle, color: 'var(--arix-warning)' }}
            title="Offline — changes queued locally"
          >
            <CloudOff size={12} />
            <span>{pendingChanges > 0 ? `${pendingChanges} queued` : t('statusbar.offline')}</span>
          </div>
        )
      case 'error':
        return (
          <div
            style={{ ...itemStyle, color: 'var(--arix-danger)' }}
            title="Sync error — will retry"
            onClick={triggerSync}
          >
            <AlertCircle size={12} />
            <span>{t('statusbar.sync-error')}</span>
          </div>
        )
      default:
        return (
          <div
            style={{ ...itemStyle, color: 'var(--arix-success)' }}
            title={
              lastSyncAt
                ? `Last synced: ${new Date(lastSyncAt).toLocaleTimeString()}`
                : t('statusbar.synced')
            }
            onClick={triggerSync}
          >
            <Cloud size={12} />
            <span>{t('statusbar.synced')}</span>
          </div>
        )
    }
  }

  const OnlineIndicator = () => (
    <div style={{ ...itemStyle, gap: 4 }}>
      <div
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: isOnline ? 'var(--arix-success)' : 'var(--arix-danger)',
          boxShadow: isOnline ? '0 0 4px var(--arix-success)' : 'none'
        }}
      />
      <span style={{ color: isOnline ? 'var(--arix-success)' : 'var(--arix-danger)' }}>
        {isOnline ? t('statusbar.online') : t('statusbar.offline')}
      </span>
    </div>
  )

  return (
    <div
      role="contentinfo"
      style={{
        height: showDetails ? 80 : 26,
        background: 'var(--arix-bg-2)',
        borderTop: '1px solid var(--arix-border)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: 'var(--arix-font-sans)',
        transition: 'height 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      {/* Main status bar — essentials only */}
      <div
        style={{
          height: 26,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px'
        }}
      >
        {/* Left: Workspace + Git + Sync + Online */}
        <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <div style={itemStyle} title={t('sidebar.workspace')}>
            <Folder size={12} />
            <span>sumitrao9/Arix</span>
          </div>
          <SyncIndicator />
          <OnlineIndicator />
          <div style={itemStyle} title="Local System Time">
            <Clock size={12} />
            <span>{time}</span>
          </div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="arix-btn-press arix-hover-persist arix-hue-shift"
            style={{
              ...itemStyle,
              color: showDetails ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
            }}
            title="Toggle system details"
            aria-label="Toggle system details"
            aria-expanded={showDetails}
          >
            <ChevronUp
              size={12}
              style={{
                transform: showDetails ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            />
          </button>
        </div>

        {/* Right: Panel toggles only */}
        <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <div
            className={`${rightPanelOpen ? 'arix-active-bar' : 'arix-hover-persist arix-hue-shift'}`}
            onClick={onToggleRightPanel}
            onMouseOver={(e) => {
              if (!rightPanelOpen) e.currentTarget.style.background = 'var(--arix-hover-strong)'
            }}
            onMouseOut={(e) => {
              if (!rightPanelOpen) e.currentTarget.style.background = 'transparent'
            }}
            title="Toggle right panel"
          >
            <PanelRight size={13} />
          </div>
          <div
            className={`${bottomPanelOpen ? 'arix-active-bar' : 'arix-hover-persist arix-hue-shift'}`}
            onClick={onToggleBottomPanel}
            onMouseOver={(e) => {
              if (!bottomPanelOpen) e.currentTarget.style.background = 'var(--arix-hover-strong)'
            }}
            onMouseOut={(e) => {
              if (!bottomPanelOpen) e.currentTarget.style.background = 'transparent'
            }}
            title="Toggle bottom panel"
          >
            <PanelBottom size={13} />
          </div>
        </div>
      </div>

      {/* Expandable system details panel */}
      {showDetails && (
        <div
          style={{
            height: 54,
            padding: '8px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            overflowX: 'auto',
            borderBottom: '1px solid var(--arix-border)'
          }}
        >
          <div style={itemStyle} title="Git branch">
            <GitBranch size={13} />
            <span>main</span>
          </div>
          <div style={itemStyle}>
            <span>Arix v1.0.0</span>
          </div>
          <div style={itemStyle} title="CRM Total Leads">
            <Users size={12} />
            <span>{overview?.leads.total ?? 0} Leads</span>
          </div>
          <div style={itemStyle} title="Emails Sent Today">
            <Send size={12} />
            <span>{overview?.sentToday ?? 0} Sent</span>
          </div>
          <div style={itemStyle} title="Inbound conversation threads">
            <Inbox size={12} />
            <span>{overview?.threads ?? 0} Threads</span>
          </div>
          <div style={itemStyle} title="Active background jobs in queue">
            <Activity size={12} />
            <span>Jobs: {(overview?.jobs.running ?? 0) + (overview?.jobs.queued ?? 0)} Active</span>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
