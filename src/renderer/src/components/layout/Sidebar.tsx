import React, { useState, useCallback } from 'react'
import {
  KeyIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/solid'
import { useUIStore } from '../../stores/ui.store'
import { KeyboardShortcutCustomizer } from '../../components/shared/KeyboardShortcutCustomizer'
import { getSidebarGroups } from '../../shell/module-registry'

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule } = useUIStore() as any
  const [expanded, setExpanded] = useState(
    () => localStorage.getItem('sidebar-expanded') === 'true'
  )
  // Active sidebar tab: 'navigation' shows the 7 domain groups; 'keyboard' shows the shortcut customizer.
  // Per §5.2: "Keyboard shortcut tab in system section."
  const [activeTab, setActiveTab] = useState<'navigation' | 'keyboard'>(() => {
    try {
      return (localStorage.getItem('arix-sidebar-tab') as 'navigation' | 'keyboard') || 'navigation'
    } catch {
      return 'navigation'
    }
  })
  // All domain groups default to expanded for discoverability
  const sidebarGroups = getSidebarGroups()
  const [expandedGroups, setExpandedGroups] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('arix-sidebar-expanded-groups') || '{}')
      const defaults: Record<string, boolean> = {}
      sidebarGroups.forEach((g) => {
        defaults[g.id] = saved[g.id] ?? true
      })
      return defaults
    } catch {
      const defaults: Record<string, boolean> = {}
      sidebarGroups.forEach((g) => {
        defaults[g.id] = true
      })
      return defaults
    }
  })

  const toggleSidebar = () => {
    const next = !expanded
    setExpanded(next)
    localStorage.setItem('sidebar-expanded', String(next))
  }

  const toggleGroup = useCallback(
    (groupId: string) => {
      const next = !expandedGroups[groupId]
      const updated = { ...expandedGroups, [groupId]: next }
      setExpandedGroups(updated)
      try {
        localStorage.setItem('arix-sidebar-expanded-groups', JSON.stringify(updated))
      } catch {}
    },
    [expandedGroups]
  )

  return (
    <div
      className="arix-sidebar"
      style={{
        width: expanded ? 200 : 56,
        display: 'flex',
        flexDirection: 'column',
        padding: '8px 6px',
        gap: 0,
        background: 'var(--arix-bg-surface)',
        borderRight: '1px solid var(--arix-border)',
        height: '100%',
        boxSizing: 'border-box',
        overflowX: 'hidden',
        overflowY: 'auto',
        transition: 'width 0.2s ease',
        flexShrink: 0
      }}
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0 }}>
        {activeTab === 'navigation' ? (
          sidebarGroups.map((group) => {
            const isExpanded = expandedGroups[group.id]

            return (
              <div key={group.id} style={{ marginBottom: 4 }}>
                {/* Group header — only when sidebar is expanded */}
                {expanded && (
                  <button
                    onClick={() => toggleGroup(group.id)}
                    style={{
                      width: '100%',
                      padding: '8px 8px 4px 8px',
                      background: 'transparent',
                      border: 'none',
                      color: 'rgba(255,255,255,0.25)',
                      fontSize: 9,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      textAlign: 'left'
                    }}
                    title={group.label}
                  >
                    <span>{group.label}</span>
                    <ChevronDownIcon
                      style={{
                        width: 10,
                        height: 10,
                        color: 'var(--arix-text-secondary)',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease'
                      }}
                    />
                  </button>
                )}
                {!expanded && (
                  <div style={{ height: 1, background: 'var(--arix-border)', margin: '6px 4px' }} />
                )}

                {/* Items — shown when sidebar collapsed (icon-only) or when group is expanded */}
                {(!expanded || isExpanded) &&
                  group.items.map((item) => {
                    const Icon = item.icon
                    const active = activeModule === item.module
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveModule(item.module)}
                        title={item.label}
                        aria-label={item.label}
                        style={{
                          height: 34,
                          width: '100%',
                          borderRadius: 7,
                          border: 'none',
                          background: active ? 'var(--arix-accent)' : 'transparent',
                          color: active ? '#ffffff' : 'var(--arix-text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: expanded ? 'flex-start' : 'center',
                          gap: expanded ? 10 : 0,
                          padding: expanded ? '0 10px' : '0 10px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: active ? '0 2px 8px rgba(0, 0, 0, 0.4)' : 'none',
                          marginBottom: 2,
                          flexShrink: 0
                        }}
                        onMouseEnter={(e) => {
                          if (!active) e.currentTarget.style.background = 'var(--arix-bg-hover)'
                        }}
                        onMouseLeave={(e) => {
                          if (!active) e.currentTarget.style.background = 'transparent'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 20,
                            height: 20,
                            flexShrink: 0
                          }}
                        >
                          <Icon style={{ width: 16, height: 16 }} />
                        </div>
                        {expanded && (
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 500,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {item.label}
                          </span>
                        )}
                      </button>
                    )
                  })}
              </div>
            )
          })
        ) : (
          // Keyboard shortcuts tab content
          <div style={{ flex: 1, overflowY: 'auto', padding: expanded ? '12px 16px' : '12px 8px' }}>
            <KeyboardShortcutCustomizer />
          </div>
        )}
      </div>

      {/* Keyboard shortcuts tab — per §5.2: "Keyboard shortcut tab in system section" */}
      <div style={{ marginTop: 'auto', flexShrink: 0, paddingBottom: 4 }}>
        <button
          onClick={() => {
            const next = activeTab === 'navigation' ? 'keyboard' : 'navigation'
            setActiveTab(next)
            try {
              localStorage.setItem('arix-sidebar-tab', next)
            } catch {}
          }}
          title="Keyboard shortcuts"
          aria-label="Keyboard shortcuts"
          aria-pressed={activeTab === 'keyboard'}
          style={{
            height: 34,
            width: '100%',
            borderRadius: 7,
            border: 'none',
            background: activeTab === 'keyboard' ? 'var(--arix-accent)' : 'transparent',
            color: activeTab === 'keyboard' ? '#ffffff' : 'var(--arix-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: expanded ? 'flex-start' : 'center',
            gap: expanded ? 10 : 0,
            padding: expanded ? '0 10px' : '0 10px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            marginBottom: 2
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 20,
              height: 20,
              flexShrink: 0
            }}
          >
            <KeyIcon style={{ width: 16, height: 16 }} />
          </div>
          {expanded && (
            <span
              style={{
                fontSize: 12,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden'
              }}
            >
              Keyboard
            </span>
          )}
        </button>
      </div>

      {/* Expand/Collapse toggle at the bottom */}
      <div style={{ marginTop: 'auto', paddingTop: 8, flexShrink: 0 }}>
        <button
          onClick={toggleSidebar}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          style={{
            height: 30,
            width: '100%',
            borderRadius: 7,
            border: 'none',
            background: 'transparent',
            color: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          {expanded ? (
            <ChevronLeftIcon style={{ width: 16, height: 16 }} />
          ) : (
            <ChevronRightIcon style={{ width: 16, height: 16 }} />
          )}
        </button>
      </div>
    </div>
  )
}
