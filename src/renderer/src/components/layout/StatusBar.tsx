import React, { useEffect } from 'react'
import {
  GitBranch,
  Radio,
  CheckCircle,
  PanelRight,
  PanelBottom,
  Cloud,
  CloudOff,
  Loader2,
  AlertCircle
} from 'lucide-react'
import { useSyncStore } from '../../stores/sync.store'

interface StatusBarProps {
  rightPanelOpen: boolean
  bottomPanelOpen: boolean
  onToggleRightPanel: () => void
  onToggleBottomPanel: () => void
}

export const StatusBar: React.FC<StatusBarProps> = ({
  rightPanelOpen,
  bottomPanelOpen,
  onToggleRightPanel,
  onToggleBottomPanel
}) => {
  const { status, lastSyncAt, pendingChanges, isOnline, triggerSync } = useSyncStore()

  useEffect(() => {
    // Simulate periodic background sync
    const interval = setInterval(() => {
      if (isOnline && pendingChanges > 0) triggerSync()
    }, 30000)
    return () => clearInterval(interval)
  }, [isOnline, pendingChanges])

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

  const activePanelStyle: React.CSSProperties = {
    ...itemStyle,
    background: 'rgba(255,255,255,0.1)',
    color: 'var(--arix-text-primary)'
  }

  const SyncIndicator = () => {
    switch (status) {
      case 'syncing':
        return (
          <div style={{ ...itemStyle, color: '#60a5fa' }} title="Syncing…">
            <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
            <span className="sync-syncing">Syncing…</span>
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

  return (
    <div
      style={{
        height: 26,
        background: '#09090b',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 8px',
        fontFamily: 'Inter, sans-serif'
      }}
    >
      {/* Left Side */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
        <div style={itemStyle}>
          <GitBranch size={13} />
          <span>main</span>
        </div>
        <div style={itemStyle}>
          <span>Arix v1.0</span>
        </div>
        <div style={itemStyle}>
          <Radio size={13} />
          <span>Live Share</span>
        </div>
        {/* Sync Status */}
        <SyncIndicator />
        {/* Online indicator */}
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
      </div>

      {/* Right Side */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
        <div style={itemStyle}>Spaces: 2</div>
        <div style={itemStyle}>UTF-8</div>
        <div style={{ ...itemStyle, color: '#e2e0ed' }}>
          <span>{'{ }'} TypeScript React</span>
        </div>
        <div style={itemStyle}>
          <CheckCircle size={12} color="#10b981" />
          <span>Prettier</span>
        </div>
        <div
          style={rightPanelOpen ? activePanelStyle : itemStyle}
          onClick={onToggleRightPanel}
          onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseOut={(e) =>
            (e.currentTarget.style.background = rightPanelOpen
              ? 'rgba(255,255,255,0.1)'
              : 'transparent')
          }
        >
          <PanelRight size={13} />
        </div>
        <div
          style={bottomPanelOpen ? activePanelStyle : itemStyle}
          onClick={onToggleBottomPanel}
          onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseOut={(e) =>
            (e.currentTarget.style.background = bottomPanelOpen
              ? 'rgba(255,255,255,0.1)'
              : 'transparent')
          }
        >
          <PanelBottom size={13} />
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
