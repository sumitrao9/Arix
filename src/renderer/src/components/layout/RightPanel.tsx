import React, { useCallback, useRef } from 'react'
import { X, GripHorizontal, Bell, Pin, Clipboard, Download, PlayCircle } from 'lucide-react'

// Panel configuration constants
const PANEL_MIN_WIDTH = 280
const PANEL_MAX_WIDTH = 500

interface RightPanelProps {
  activeModule: string
  onClose: () => void
  onResize: (width: number) => void
}

export const RightPanel: React.FC<RightPanelProps> = ({ activeModule, onClose, onResize }) => {
  // Ref to track if component is mounted
  const isMountedRef = useRef(true)

  const [downloadsList, setDownloadsList] = React.useState<any[]>([])

  React.useEffect(() => {
    if (activeModule !== 'home') return
    const fetchDownloads = async () => {
      try {
        const list = await (window as any).electron?.ipcRenderer.invoke('downloads:list') || []
        setDownloadsList(list)
      } catch (e) {}
    }
    fetchDownloads()
    const interval = setInterval(fetchDownloads, 2000)
    return () => clearInterval(interval)
  }, [activeModule])

  // Handle resizing with proper cleanup and boundary checks
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()

      const startX = e.clientX
      const panelElement = e.currentTarget.parentElement

      if (!panelElement) return

      const startWidth = parseInt(getComputedStyle(panelElement).width, 10)

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!isMountedRef.current) return

        const deltaX = moveEvent.clientX - startX
        const newWidth = startWidth - deltaX

        // Clamp values to min/max constraints
        const clampedWidth = Math.max(PANEL_MIN_WIDTH, Math.min(PANEL_MAX_WIDTH, newWidth))
        onResize(clampedWidth)
      }

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    },
    [onResize]
  )

  // Render module-specific content
  const renderContextualContent = () => {
    switch (activeModule) {
      case 'home':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Operations Control
            </h3>
            
            {/* Pinned Items */}
            <div style={{ background: 'var(--arix-bg-surface)', borderRadius: 'var(--arix-radius)', padding: 16, border: '1px solid var(--arix-border)' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Pin size={12} /> Pinned Items
              </h4>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                • Outreach Campaign Template
              </p>
            </div>

            {/* Notifications */}
            <div style={{ background: 'var(--arix-bg-surface)', borderRadius: 'var(--arix-radius)', padding: 16, border: '1px solid var(--arix-border)' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Bell size={12} /> Notifications
              </h4>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                No unread alerts
              </p>
            </div>

            {/* Background Jobs */}
            <div style={{ background: 'var(--arix-bg-surface)', borderRadius: 'var(--arix-radius)', padding: 16, border: '1px solid var(--arix-border)' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <PlayCircle size={12} /> Background Jobs
              </h4>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                • Syncing outreach@test.local (Idle)
              </p>
            </div>

            {/* Clipboard History */}
            <div style={{ background: 'var(--arix-bg-surface)', borderRadius: 'var(--arix-radius)', padding: 16, border: '1px solid var(--arix-border)' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clipboard size={12} /> Clipboard History
              </h4>
              <p style={{ margin: 0, fontSize: 11, color: '#a09cbb', fontStyle: 'italic' }}>
                Clipboard is empty
              </p>
            </div>

            {/* Downloads */}
            <div style={{ background: 'var(--arix-bg-surface)', borderRadius: 'var(--arix-radius)', padding: 16, border: '1px solid var(--arix-border)' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Download size={12} /> Recent Downloads
              </h4>
              {downloadsList.length === 0 ? (
                <p style={{ margin: 0, fontSize: 11, color: '#a09cbb', fontStyle: 'italic' }}>
                  No active downloads
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {downloadsList.map((dl) => (
                    <div key={dl.id} style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
                      <div style={{ wordBreak: 'break-all' }}>{dl.filename}</div>
                      <div style={{ fontSize: 10, color: '#a09cbb', display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                        <span>Status: {dl.state}</span>
                        {dl.state === 'progressing' && <span>{dl.progress}%</span>}
                      </div>
                      {dl.state === 'progressing' && (
                        <div style={{ height: 3, background: 'rgba(255,255,255,0.1)', borderRadius: 1.5, overflow: 'hidden', marginTop: 4 }}>
                          <div style={{ height: '100%', width: `${dl.progress}%`, background: 'var(--arix-accent)' }} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )

      case 'browser':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Browser Tools
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Bookmarks
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                No bookmarks yet
              </p>
            </div>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                History
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                No recent pages
              </p>
            </div>
          </div>
        )

      case 'leads':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Lead Details
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Selected Lead
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Select a lead from the table to view details
              </p>
            </div>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Quick Actions
              </h4>
              <button
                style={{
                  width: '100%',
                  padding: '10px',
                  marginTop: 8,
                  background: 'var(--arix-accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 500,
                  transition: 'opacity 0.2s ease, transform 0.1s ease'
                }}
                onMouseOver={(e) => (e.currentTarget.style.opacity = '0.9')}
                onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
                onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.98)')}
                onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                Enrich Lead
              </button>
            </div>
          </div>
        )

      case 'discovery':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Crawler Settings
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Crawl Configuration
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Enter a domain to start crawling
              </p>
            </div>
          </div>
        )

      case 'campaigns':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Campaign Settings
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Schedule
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Set campaign schedule
              </p>
            </div>
          </div>
        )

      case 'jobs':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Job Details
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Selected Job
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Select a job to view detailed logs
              </p>
            </div>
          </div>
        )

      case 'settings':
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Account Details
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <h4
                style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--arix-text-secondary)' }}
              >
                Connected Accounts
              </h4>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Manage your integrations
              </p>
            </div>
          </div>
        )

      default:
        return (
          <div
            style={{
              padding: '16px 16px 24px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Inspector
            </h3>
            <div
              style={{
                background: 'var(--arix-bg-surface)',
                borderRadius: 8,
                padding: 14,
                border: '1px solid var(--arix-border)',
                transition: 'border-color 0.2s ease, background 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--arix-border)'
                e.currentTarget.style.background = 'var(--arix-bg-surface)'
              }}
            >
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                Contextual tools for {activeModule}
              </p>
            </div>
          </div>
        )
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        width: '100%',
        height: '100%',
        overflow: 'hidden'
      }}
    >
      {/* Resize handle - proper vertical resize strip with no absolute positioning */}
      <div
        style={{
          width: 24,
          height: '100%',
          cursor: 'ew-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          transition: 'background 0.2s ease',
          flexShrink: 0
        }}
        onMouseDown={handleMouseDown}
        onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
        onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
      >
        <div
          style={{
            width: 4,
            height: 36,
            background: 'var(--arix-border)',
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <GripHorizontal size={14} color="var(--arix-text-secondary)" />
        </div>
      </div>

      {/* Main panel content */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          overflow: 'hidden',
          minWidth: 0
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px 12px 8px',
            borderBottom: '1px solid var(--arix-border)',
            flexShrink: 0
          }}
        >
          <h2
            style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}
          >
            Inspector
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s ease'
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <X size={16} />
          </button>
        </div>

        {/* Content with custom scrollbar */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--arix-border) transparent'
          }}
        >
          <style>{`
            /* Webkit scrollbar styling for modern browsers */
            div::-webkit-scrollbar {
              width: 6px;
            }
            div::-webkit-scrollbar-track {
              background: transparent;
            }
            div::-webkit-scrollbar-thumb {
              background: var(--arix-border);
              border-radius: 3px;
            }
            div::-webkit-scrollbar-thumb:hover {
              background: rgba(255,255,255,0.3);
            }
          `}</style>
          {renderContextualContent()}
        </div>
      </div>
    </div>
  )
}
