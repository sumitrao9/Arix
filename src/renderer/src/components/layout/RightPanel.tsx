import React, { useCallback, useRef } from 'react'
import { X, GripHorizontal, Bell, Pin, Clipboard, Download, PlayCircle } from 'lucide-react'
import { RecentFiles } from '../shared/RecentFiles'
import { FavoriteFolders } from '../shared/FavoriteFolders'
import { SmartNavigation } from '../shared/SmartNavigation'
import { Recommendations } from '../../modules/premium/Recommendations'
import { RecentItems } from '../../modules/premium/RecentItems'
import { ActivityCenter } from '../../modules/premium/ActivityCenter'
import { PanelCard } from '../shared/PanelCard'
import { PanelSection } from '../shared/PanelSection'
import { GXControl } from '../shared/GXControl'
import { DownloadsList } from '../shared/DownloadsList'

const PANEL_MIN_WIDTH = 280
const PANEL_MAX_WIDTH = 500

interface RightPanelProps {
  activeModule: string
  onClose: () => void
  onResize: (width: number) => void
}

export const RightPanel: React.FC<RightPanelProps> = ({ activeModule, onClose, onResize }) => {
  const isMountedRef = useRef(true)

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

  const renderContextualContent = () => {
    switch (activeModule) {
      case 'home':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Operations Control
            </h3>

            <GXControl />

            <PanelSection title="Pinned Items" icon={<Pin size={12} />}>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                • Outreach Campaign Template
              </p>
            </PanelSection>

            <PanelSection title="Notifications" icon={<Bell size={12} />}>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                No unread alerts
              </p>
            </PanelSection>

            <PanelSection title="Background Jobs" icon={<PlayCircle size={12} />}>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                • Syncing outreach@test.local (Idle)
              </p>
            </PanelSection>

            <PanelSection title="Clipboard History" icon={<Clipboard size={12} />}>
              <p style={{ margin: 0, fontSize: 11, color: '#a09cbb', fontStyle: 'italic' }}>
                Clipboard is empty
              </p>
            </PanelSection>

            <PanelSection title="Recent Downloads" icon={<Download size={12} />}>
              <DownloadsList />
            </PanelSection>
          </PanelCard>
        )

      case 'browser':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Browser Tools
            </h3>
            <PanelSection title="Bookmarks">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                No bookmarks yet
              </p>
            </PanelSection>
            <PanelSection title="History" marginBottom={false}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                No recent pages
              </p>
            </PanelSection>
          </PanelCard>
        )

      case 'leads':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Lead Details
            </h3>
            <PanelSection title="Selected Lead">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Select a lead from the table to view details
              </p>
            </PanelSection>
            <PanelSection title="Quick Actions" marginBottom={false}>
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
            </PanelSection>
          </PanelCard>
        )

      case 'discovery':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Crawler Settings
            </h3>
            <PanelSection title="Crawl Configuration">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Enter a domain to start crawling
              </p>
            </PanelSection>
          </PanelCard>
        )

      case 'campaigns':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Campaign Settings
            </h3>
            <PanelSection title="Schedule">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Set campaign schedule
              </p>
            </PanelSection>
          </PanelCard>
        )

      case 'jobs':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Job Details
            </h3>
            <PanelSection title="Selected Job">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Select a job to view detailed logs
              </p>
            </PanelSection>
          </PanelCard>
        )

      case 'settings':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Account Details
            </h3>
            <PanelSection title="Connected Accounts">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-primary)' }}>
                Manage your integrations
              </p>
            </PanelSection>
          </PanelCard>
        )

      case 'favorites':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Favorite Folders
            </h3>
            <FavoriteFolders onSelect={() => {}} />
          </PanelCard>
        )

      case 'projects':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Projects
            </h3>
            <SmartNavigation onNavigate={() => {}} />
          </PanelCard>
        )

      case 'explorer':
      case 'files':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Explorer
            </h3>
            <SmartNavigation onNavigate={() => {}} />
          </PanelCard>
        )

      case 'activity':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Activity Center
            </h3>
            <ActivityCenter events={[]} onMarkRead={() => {}} onClearAll={() => {}} />
          </PanelCard>
        )

      case 'clipboard':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Clipboard
            </h3>
            <RecentItems items={[]} onSelect={() => {}} />
          </PanelCard>
        )

      case 'snippets':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Snippets
            </h3>
            <RecentFiles onSelect={() => {}} />
          </PanelCard>
        )

      case 'widgets':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Widgets
            </h3>
            <Recommendations items={[]} onAccept={() => {}} onDismiss={() => {}} />
          </PanelCard>
        )

      case 'campaigns-analytics':
      case 'calendar':
      case 'knowledge':
      case 'quotes':
      case 'deliverability':
      case 'territories':
      case 'localization':
      case 'social':
      case 'contracts':
      case 'calls':
        return (
          <PanelCard>
            <h3
              style={{
                margin: 0,
                fontSize: 14,
                color: 'var(--arix-text-primary)',
                textTransform: 'capitalize'
              }}
            >
              {activeModule.replace('-', ' ')} Tools
            </h3>
            <PanelSection>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                Open the {activeModule.replace('-', ' ')} module to access full tools and dashboards.
              </p>
            </PanelSection>
          </PanelCard>
        )

      default:
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
              Inspector
            </h3>
            <PanelSection>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--arix-text-secondary)' }}>
                Contextual tools for {activeModule}
              </p>
            </PanelSection>
          </PanelCard>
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

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          overflow: 'hidden',
          minWidth: 0
        }}
      >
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
            {activeModule === 'home' ? 'Operations Control' : activeModule.charAt(0).toUpperCase() + activeModule.slice(1)}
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

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--arix-border) transparent'
          }}
        >
          <style>{`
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
