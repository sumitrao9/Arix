import React, { useCallback, useEffect, useRef, useState } from 'react'
import { X, GripHorizontal, Bell, Pin, Clipboard, Download, PlayCircle } from 'lucide-react'
import { RecentFiles } from '../shared/RecentFiles'
import { FavoriteFolders } from '../shared/FavoriteFolders'
import { SmartNavigation } from '../shared/SmartNavigation'
import { Recommendations } from '../../modules/premium/Recommendations'
import { RecentItems } from '../../modules/premium/RecentItems'
import { PanelCard } from '../shared/PanelCard'
import { PanelSection } from '../shared/PanelSection'
import { DownloadsList } from '../shared/DownloadsList'
import { MODULES } from '../../shell/module-registry'
import { ErrorBoundary } from '../shared/ErrorBoundary'
import { PanelLoadingFallback } from '../shared/PanelLoadingFallback'
import { useUIStore } from '../../stores/ui.store'
import { useStatsStore } from '../../stores/stats.store'

// visibleInSidebar also gates region pickers: modules folded into a merge
// (e.g. the old 'activity'/'notifications' entries superseded by 'attention')
// keep their region for backward-compat but must not resurface here.
const RIGHT_REGION_MODULES = MODULES.filter((m) => m.region === 'right' && m.visibleInSidebar)

const PANEL_MIN_WIDTH = 280
const PANEL_MAX_WIDTH = 500

interface RightPanelProps {
  activeModule: string
  onClose: () => void
  onResize: (width: number) => void
}

export const RightPanel: React.FC<RightPanelProps> = ({ activeModule, onClose, onResize }) => {
  const isMountedRef = useRef(true)
  const setActiveModule = useUIStore((s) => s.setActiveModule)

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
    // Modules registered with region: 'right' render their real panel component
    // directly in the inspector rail instead of a placeholder — this is the
    // one generic path that keeps small utility/monitor modules out of the
    // center dock without hand-writing a case per module.
    const regionModule = MODULES.find((m) => m.id === activeModule && m.region === 'right')
    if (regionModule && regionModule.panel) {
      const Panel = regionModule.panel
      return (
        <PanelCard>
          <ErrorBoundary compact label={regionModule.label}>
            <React.Suspense fallback={<PanelLoadingFallback />}>
              <Panel />
            </React.Suspense>
          </ErrorBoundary>
        </PanelCard>
      )
    }

    switch (activeModule) {
      case 'home':
        return <HomeInspector />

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
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>Projects</h3>
            <SmartNavigation onNavigate={() => {}} />
          </PanelCard>
        )

      case 'explorer':
      case 'files':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>Explorer</h3>
            <SmartNavigation onNavigate={() => {}} />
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
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>Snippets</h3>
            <RecentFiles onSelect={() => {}} />
          </PanelCard>
        )

      case 'widgets':
        return (
          <PanelCard>
            <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>Widgets</h3>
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
      case 'browser':
      case 'discovery':
      case 'campaigns':
      case 'jobs':
      case 'settings':
      case 'leads':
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
                Open the {activeModule.replace('-', ' ')} module to access full tools and
                dashboards.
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
      role="complementary"
      aria-label="Inspector"
      onKeyDown={(e) => {
        // Scoped to this panel's subtree so it never steals Escape from an
        // unrelated input elsewhere in the app -- only fires while focus is
        // already inside the rail, e.g. after tabbing into it.
        if (e.key === 'Escape') onClose()
      }}
      style={{
        display: 'flex',
        flexDirection: 'row',
        width: '100%',
        height: '100%',
        overflow: 'hidden'
      }}
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize inspector"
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
        onMouseOver={(e) => (e.currentTarget.style.background = 'var(--arix-hover)')}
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
            {activeModule === 'home'
              ? 'Operations Control'
              : activeModule.charAt(0).toUpperCase() + activeModule.slice(1)}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              padding: 4,
              borderRadius: 'var(--arix-radius-xs)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s ease'
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = 'var(--arix-hover-strong)')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <X size={16} />
          </button>
        </div>

        {RIGHT_REGION_MODULES.length > 1 && (
          <div
            role="tablist"
            aria-label="Inspector panels"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 2,
              padding: '6px 8px',
              borderBottom: '1px solid var(--arix-border)',
              flexShrink: 0
            }}
          >
            {RIGHT_REGION_MODULES.map((m) => {
              const Icon = m.icon
              const active = activeModule === m.id
              return (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={active}
                  title={m.label}
                  onClick={() => setActiveModule(m.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 26,
                    height: 26,
                    borderRadius: 4,
                    border: 'none',
                    cursor: 'pointer',
                    background: active ? 'var(--arix-accent-soft)' : 'transparent',
                    color: active ? 'var(--arix-accent)' : 'var(--arix-text-secondary)'
                  }}
                >
                  <Icon style={{ width: 14, height: 14 }} />
                </button>
              )
            })}
          </div>
        )}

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
              background: var(--arix-border-hover);
            }
          `}</style>
          {renderContextualContent()}
        </div>
      </div>
    </div>
  )
}

// Live "Operations Control" inspector: pinned modules from ui.store, unread
// notifications + background jobs pushed/refreshed via the stats store and
// the notification event bus topic. Replaces the earlier hardcoded cards.
const HomeInspector: React.FC = () => {
  const pinnedModules = useUIStore((s) => s.pinnedModules)
  const togglePinnedModule = useUIStore((s) => s.togglePinnedModule)
  const overview = useStatsStore((s) => s.overview)
  const invalidate = useStatsStore((s) => s.invalidate)
  const [unread, setUnread] = useState<any[]>([])

  useEffect(() => {
    void useStatsStore.getState().refresh()
    const loadUnread = () => {
      window.arix
        ?.notificationsList({ read: false, limit: 5 })
        .then((res: any) => {
          if (res?.success) setUnread(res.data || [])
        })
        .catch(() => {})
    }
    loadUnread()
    // Push refresh: main publishes 'notification:new' when a notification is
    // created (and the event-bus handler forwards it to the renderer).
    const off = window.arix?.eventOn('notification:new', loadUnread)
    return () => {
      off?.()
    }
  }, [])

  const jobs = overview?.jobs
  const activeJobs = (jobs?.running || 0) + (jobs?.queued || 0)
  const recentJobs = jobs?.recent?.slice(0, 3) || []

  return (
    <PanelCard>
      <h3 style={{ margin: 0, fontSize: 14, color: 'var(--arix-text-primary)' }}>
        Operations Control
      </h3>

      <PanelSection title="Pinned Items" icon={<Pin size={12} />}>
        {pinnedModules.length === 0 ? (
          <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-secondary)' }}>
            Nothing pinned yet — pin modules from the sidebar
          </p>
        ) : (
          pinnedModules.map((id) => {
            const mod = MODULES.find((m) => m.id === id)
            return (
              <div
                key={id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
                  • {mod?.label || id}
                </span>
                <button
                  title={`Unpin ${mod?.label || id}`}
                  onClick={() => togglePinnedModule(id as any)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 10,
                    padding: 0
                  }}
                >
                  unpin
                </button>
              </div>
            )
          })
        )}
      </PanelSection>

      <PanelSection title="Notifications" icon={<Bell size={12} />}>
        {unread.length === 0 ? (
          <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-secondary)' }}>
            No unread alerts
          </p>
        ) : (
          unread.map((n) => (
            <div key={n.id} style={{ fontSize: 11, color: 'var(--arix-text-primary)' }}>
              <div style={{ fontWeight: 600 }}>{n.title}</div>
              {n.body && (
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    marginTop: 1
                  }}
                >
                  {n.body}
                </div>
              )}
            </div>
          ))
        )}
      </PanelSection>

      <PanelSection title="Background Jobs" icon={<PlayCircle size={12} />}>
        {!overview ? (
          <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-secondary)' }}>Loading…</p>
        ) : activeJobs === 0 && recentJobs.length === 0 ? (
          <p style={{ margin: 0, fontSize: 11, color: 'var(--arix-text-secondary)' }}>
            No active jobs
          </p>
        ) : (
          <>
            {activeJobs > 0 && (
              <p style={{ margin: '0 0 4px 0', fontSize: 11, color: 'var(--arix-accent)' }}>
                {jobs?.running || 0} running · {jobs?.queued || 0} queued
                {jobs?.failed ? ` · ${jobs.failed} failed` : ''}
              </p>
            )}
            {recentJobs.map((job) => (
              <div
                key={job.id}
                style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}
              >
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--arix-text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {job.type}
                </span>
                <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                  {job.status}
                </span>
              </div>
            ))}
          </>
        )}
      </PanelSection>

      <PanelSection title="Clipboard History" icon={<Clipboard size={12} />}>
        <p
          style={{
            margin: 0,
            fontSize: 11,
            color: 'var(--arix-text-secondary)',
            fontStyle: 'italic'
          }}
        >
          Clipboard is empty
        </p>
      </PanelSection>

      <PanelSection title="Recent Downloads" icon={<Download size={12} />}>
        <DownloadsList />
      </PanelSection>
    </PanelCard>
  )
}
