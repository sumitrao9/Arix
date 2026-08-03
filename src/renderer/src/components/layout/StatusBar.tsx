import React, { useEffect, useState, useCallback } from 'react'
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
  transition: 'background 0.2s'
}

const activeItemStyle: React.CSSProperties = {
  ...itemStyle,
  background: 'rgba(255,255,255,0.1)',
  color: 'var(--arix-text-primary)'
}

export const StatusBar: React.FC<StatusBarProps> = ({
  rightPanelOpen,
  bottomPanelOpen,
  onToggleRightPanel,
  onToggleBottomPanel
}) => {
  const { status, lastSyncAt, pendingChanges, isOnline, triggerSync } = useSyncStore()
  const [time, setTime] = useState(new Date().toLocaleTimeString())
  const [showDetails, setShowDetails] = useState(false)
  const [queueSize, setQueueSize] = useState(0)
  const [stats, setStats] = useState({ leads: 0, sentToday: 0, unread: 0 })

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const [leadsList, jobsList, threadsList] = await Promise.all([
        (window as any).electron?.ipcRenderer.invoke('leads:list'),
        (window as any).electron?.ipcRenderer.invoke('jobs:list'),
        (window as any).electron?.ipcRenderer.invoke('threads:list')
      ])

      const todayStr = new Date().toISOString().slice(0, 10)
      const sentTodayCount = (jobsList || []).filter((j: any) => {
        if (j.jobType !== 'send_email' || j.status !== 'completed') return false
        const jobDate = new Date(j.runAt || j.updatedAt).toISOString().slice(0, 10)
        return jobDate === todayStr
      }).length

      setQueueSize(
        (jobsList || []).filter((j: any) => j.status === 'queued' || j.status === 'running').length
      )
      setStats({
        leads: (leadsList || []).length,
        sentToday: sentTodayCount,
        unread: (threadsList || []).filter((t: any) => !t.read).length
      })
    } catch {}
  }, [])

  useEffect(() => {
    fetchStats()
    const interval = setInterval(fetchStats, 60000)
    return () => clearInterval(interval)
  }, [fetchStats])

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
          <div style={{ ...itemStyle, color: '#60a5fa' }} title="Syncing…">
            <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
            <span>Syncing…</span>
          </div>
        )
      case 'offline':
        return (
          <div style={{ ...itemStyle, color: '#f59e0b' }} title="Offline — changes queued locally">
            <CloudOff size={12} />
            <span>{pendingChanges > 0 ? `${pendingChanges} queued` : 'Offline'}</span>
          </div>
        )
      case 'error':
        return (
          <div
            style={{ ...itemStyle, color: '#ef4444' }}
            title="Sync error — will retry"
            onClick={triggerSync}
          >
            <AlertCircle size={12} />
            <span>Sync Error</span>
          </div>
        )
      default:
        return (
          <div
            style={{ ...itemStyle, color: '#22c55e' }}
            title={
              lastSyncAt ? `Last synced: ${new Date(lastSyncAt).toLocaleTimeString()}` : 'Synced'
            }
            onClick={triggerSync}
          >
            <Cloud size={12} />
            <span>Synced</span>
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
          background: isOnline ? '#22c55e' : '#ef4444',
          boxShadow: isOnline ? '0 0 4px #22c55e' : 'none'
        }}
      />
      <span style={{ color: isOnline ? '#22c55e' : '#ef4444' }}>
        {isOnline ? 'Online' : 'Offline'}
      </span>
    </div>
  )

  return (
    <div
      style={{
        height: showDetails ? 80 : 26,
        background: 'var(--arix-bg)',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: 'Inter, sans-serif',
        transition: 'height 0.2s ease'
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
          <div style={itemStyle} title="Current Workspace">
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
            style={{
              ...itemStyle,
              color: showDetails ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
            }}
            title="Toggle system details"
          >
            <ChevronUp
              size={12}
              style={{
                transform: showDetails ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s'
              }}
            />
          </button>
        </div>

        {/* Right: Panel toggles only */}
        <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <div
            style={rightPanelOpen ? activeItemStyle : itemStyle}
            onClick={onToggleRightPanel}
            onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            onMouseOut={(e) =>
              (e.currentTarget.style.background = rightPanelOpen
                ? 'rgba(255,255,255,0.1)'
                : 'transparent')
            }
            title="Toggle right panel"
          >
            <PanelRight size={13} />
          </div>
          <div
            style={bottomPanelOpen ? activeItemStyle : itemStyle}
            onClick={onToggleBottomPanel}
            onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            onMouseOut={(e) =>
              (e.currentTarget.style.background = bottomPanelOpen
                ? 'rgba(255,255,255,0.1)'
                : 'transparent')
            }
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
            borderBottom: '1px solid rgba(255,255,255,0.05)'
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
            <span>{stats.leads} Leads</span>
          </div>
          <div style={itemStyle} title="Emails Sent Today">
            <Send size={12} />
            <span>{stats.sentToday} Sent</span>
          </div>
          <div style={itemStyle} title="Unread Inbound Thread Messages">
            <Inbox size={12} />
            <span>{stats.unread} Unread</span>
          </div>
          <div style={itemStyle} title="Active background jobs in queue">
            <Activity size={12} />
            <span>Jobs: {queueSize} Active</span>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
