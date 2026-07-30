import React, { useCallback, useRef } from 'react'
import { X, GripHorizontal } from 'lucide-react'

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
