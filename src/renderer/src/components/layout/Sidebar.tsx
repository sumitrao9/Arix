import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  CodeBracketIcon,
  ChevronDownIcon,
  ClockIcon,
  StarIcon as StarIconSolid
} from '@heroicons/react/24/solid'
import { StarIcon as StarIconOutline } from '@heroicons/react/24/outline'
import { useUIStore } from '../../stores/ui.store'
import { MODULES, getSidebarGroups } from '../../shell/module-registry'
import { loadUsage, rankModules } from '../../shell/module-usage'
import Fuse from 'fuse.js'

const COLLAPSED_GROUPS_KEY = 'arix-sidebar-collapsed-groups'
/** How many learned favourites to surface above the groups. */
const FREQUENT_LIMIT = 5
/** Groups longer than this collapse their tail behind a "show more" toggle. */
const GROUP_PREVIEW_LIMIT = 7

function loadCollapsedGroups(): Set<string> {
  try {
    const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY)
    return raw ? new Set(JSON.parse(raw)) : new Set()
  } catch {
    return new Set()
  }
}

const SIDEBAR_WIDTH = 220

interface SidebarProps {
  activeDomain: string | null
  onClose: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({ activeDomain, onClose }) => {
  const { setActiveModule } = useUIStore() as any
  const pinnedModules = useUIStore((s) => s.pinnedModules)
  const togglePinnedModule = useUIStore((s) => s.togglePinnedModule)
  const [searchQuery, setSearchQuery] = useState('')
  const [showDeveloper, setShowDeveloper] = useState(() => {
    try {
      return localStorage.getItem('arix-sidebar-show-dev') === 'true'
    } catch {
      return false
    }
  })

  const sidebarGroups = useMemo(() => getSidebarGroups(), [])
  // Default to ALL groups collapsed (VS Code-style): Pinned + Frequent stay
  // visible on top, one click expands a group, and search reaches the other
  // 80+ modules — so the tree doesn't flood the view on first paint. Only
  // groups the user has explicitly interacted with persist their state.
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY)
      if (raw !== null) return loadCollapsedGroups()
    } catch {}
    return new Set(sidebarGroups.map((g) => g.id))
  })
  /** Groups the user has explicitly expanded past GROUP_PREVIEW_LIMIT. */
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())

  // Recomputed whenever the active module changes, which is exactly when a new
  // visit has just been recorded.
  const activeModule = useUIStore((s) => s.activeModule)
  const frequentModules = useMemo(() => {
    const eligible = new Set(
      MODULES.filter((m) => m.visibleInSidebar && (showDeveloper || m.layer !== 'developer')).map(
        (m) => m.id
      )
    )
    return rankModules(loadUsage(), Date.now(), {
      limit: FREQUENT_LIMIT,
      eligible,
      // Pinned modules already have a dedicated section; don't list them twice.
      exclude: new Set(pinnedModules)
    })
  }, [activeModule, pinnedModules, showDeveloper])

  const toggleGroupExpanded = (id: string): void =>
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  // Jumping in from an ActivityBar domain icon expands that group and
  // collapses the rest, so the icon you clicked actually means something.
  const lastDomainRef = useRef<string | null>(null)
  useEffect(() => {
    if (!activeDomain || activeDomain === lastDomainRef.current) return
    lastDomainRef.current = activeDomain
    const isRealGroup = sidebarGroups.some((g) => g.id === activeDomain)
    if (!isRealGroup) return
    const next = new Set(sidebarGroups.map((g) => g.id).filter((id) => id !== activeDomain))
    setCollapsedGroups(next)
    try {
      localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify([...next]))
    } catch {}
  }, [activeDomain, sidebarGroups])

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      try {
        localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify([...next]))
      } catch {}
      return next
    })
  }

  const fuse = useMemo(() => {
    const items = MODULES.filter((m) => m.visibleInSidebar).map((m) => ({
      id: m.id,
      label: m.label,
      module: m.id,
      layer: m.layer,
      group: m.group
    }))
    return new Fuse(items, {
      keys: ['label', 'module', 'id'],
      threshold: 0.3,
      ignoreLocation: true
    })
  }, [])

  const filteredModules = useMemo(() => {
    let allVisible = MODULES.filter((m) => m.visibleInSidebar)
    if (!showDeveloper) {
      allVisible = allVisible.filter((m) => m.layer !== 'developer')
    }
    if (searchQuery) {
      const results = fuse.search(searchQuery)
      const matchedIds = new Set(results.map((r) => r.item.id))
      allVisible = allVisible.filter((m) => matchedIds.has(m.id))
    }
    return allVisible
  }, [searchQuery, showDeveloper, fuse])

  const visibleGroups = useMemo(() => {
    const devIds = showDeveloper
      ? null
      : new Set<string>(MODULES.filter((m) => m.layer === 'developer').map((m) => m.id))
    return sidebarGroups
      .map((g) => ({
        ...g,
        items: devIds ? g.items.filter((it) => !devIds.has(it.id)) : g.items
      }))
      .filter((g) => g.items.length > 0)
  }, [sidebarGroups, showDeveloper])

  const handleModuleClick = (moduleId: string) => {
    setActiveModule(moduleId as any)
  }

  const renderModuleButton = (m: (typeof MODULES)[number]) => {
    const Icon = m.icon
    const isActive = useUIStore.getState().activeModule === m.id
    const isPinned = pinnedModules.includes(m.id)
    const StarIcon = isPinned ? StarIconSolid : StarIconOutline
    return (
      <div
        key={m.id}
        className="arix-sidebar-row"
        style={{ display: 'flex', alignItems: 'center', marginBottom: 1 }}
      >
        <button
          onClick={() => handleModuleClick(m.id)}
          title={m.label}
          aria-label={m.label}
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 4px 6px 12px',
            borderRadius: 'var(--arix-radius-sm)',
            border: 'none',
            background: isActive ? 'var(--arix-accent-soft)' : 'transparent',
            color: isActive ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            fontSize: 12,
            fontWeight: isActive ? 600 : 400,
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            if (!isActive) {
              e.currentTarget.style.background = 'var(--arix-hover-strong)'
              e.currentTarget.style.color = 'var(--arix-text-primary)'
            }
          }}
          onMouseLeave={(e) => {
            if (!isActive) {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'var(--arix-text-secondary)'
            }
          }}
        >
          <Icon style={{ width: 14, height: 14, flexShrink: 0 }} />
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {m.label}
          </span>
          {m.layer === 'developer' && (
            <span
              style={{
                marginLeft: 'auto',
                fontSize: 9,
                color: 'var(--arix-text-tertiary)',
                fontWeight: 700,
                letterSpacing: '0.05em'
              }}
            >
              DEV
            </span>
          )}
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            togglePinnedModule(m.id)
          }}
          className="arix-sidebar-pin"
          title={isPinned ? 'Unpin from quick launcher' : 'Pin to quick launcher'}
          aria-label={isPinned ? 'Unpin from quick launcher' : 'Pin to quick launcher'}
          aria-pressed={isPinned}
          style={{
            width: 24,
            height: 24,
            marginRight: 4,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            borderRadius: 'var(--arix-radius-sm)',
            background: 'transparent',
            color: isPinned ? 'var(--arix-accent)' : 'var(--arix-text-tertiary)',
            cursor: 'pointer',
            opacity: isPinned ? 1 : 0,
            transition: 'opacity 0.15s ease, background 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--arix-hover-strong)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <StarIcon style={{ width: 13, height: 13 }} />
        </button>
      </div>
    )
  }

  const toggleDeveloper = () => {
    const newValue = !showDeveloper
    setShowDeveloper(newValue)
    try {
      localStorage.setItem('arix-sidebar-show-dev', String(newValue))
    } catch {}
  }

  return (
    <div
      role="navigation"
      aria-label="Modules"
      style={{
        width: SIDEBAR_WIDTH,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid var(--arix-border)',
        background: 'var(--arix-bg-surface)',
        flexShrink: 0,
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 12px',
          borderBottom: '1px solid var(--arix-border)',
          flexShrink: 0
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--arix-text-tertiary)',
            letterSpacing: '0.08em',
            textTransform: 'uppercase'
          }}
        >
          Modules
        </span>
        <button
          onClick={onClose}
          title="Hide sidebar"
          aria-label="Hide sidebar"
          style={{
            width: 24,
            height: 24,
            borderRadius: 'var(--arix-radius-sm)',
            border: 'none',
            background: 'transparent',
            color: 'var(--arix-text-tertiary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--arix-hover-strong)'
            e.currentTarget.style.color = 'var(--arix-text-primary)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = 'var(--arix-text-tertiary)'
          }}
        >
          <XMarkIcon style={{ width: 14, height: 14 }} />
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: '8px 12px', flexShrink: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 10px',
            borderRadius: 'var(--arix-radius-sm)',
            background: 'var(--arix-bg)',
            border: '1px solid var(--arix-border)'
          }}
        >
          <MagnifyingGlassIcon
            style={{ width: 12, height: 12, color: 'var(--arix-text-tertiary)', flexShrink: 0 }}
          />
          <input
            type="text"
            placeholder="Fuzzy search modules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--arix-text-primary)',
              fontSize: 12,
              outline: 'none',
              padding: 0
            }}
          />
        </div>
        <button
          onClick={toggleDeveloper}
          title={showDeveloper ? 'Hide developer modules' : 'Show developer modules'}
          aria-label={showDeveloper ? 'Hide developer modules' : 'Show developer modules'}
          aria-pressed={showDeveloper}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            marginTop: 6,
            padding: '3px 8px',
            borderRadius: 'var(--arix-radius-sm)',
            border: '1px solid var(--arix-border)',
            background: showDeveloper ? 'var(--arix-accent-soft)' : 'transparent',
            color: showDeveloper ? 'var(--arix-accent)' : 'var(--arix-text-tertiary)',
            fontSize: 10,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            width: '100%'
          }}
        >
          <CodeBracketIcon style={{ width: 12, height: 12 }} />
          <span>Developer Modules</span>
        </button>
      </div>

      {/* Module List */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '0 8px 8px' }}>
        {!searchQuery && pinnedModules.length > 0 && (
          <div style={{ marginBottom: 4 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 4px 4px 12px',
                color: 'var(--arix-text-tertiary)',
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.07em'
              }}
            >
              <StarIconSolid style={{ width: 11, height: 11, flexShrink: 0 }} />
              <span>PINNED</span>
            </div>
            {pinnedModules.map((id) => {
              const m = MODULES.find((mod) => mod.id === id)
              if (!m || (m.layer === 'developer' && !showDeveloper)) return null
              return renderModuleButton(m)
            })}
          </div>
        )}
        {!searchQuery && frequentModules.length > 0 && (
          <div style={{ marginBottom: 4 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 4px 4px 12px',
                color: 'var(--arix-text-tertiary)',
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.07em'
              }}
            >
              <ClockIcon style={{ width: 11, height: 11, flexShrink: 0 }} />
              <span>FREQUENT</span>
            </div>
            {frequentModules.map((id) => {
              const m = MODULES.find((mod) => mod.id === id)
              return m ? renderModuleButton(m) : null
            })}
          </div>
        )}
        {searchQuery ? (
          filteredModules.length === 0 ? (
            <div
              style={{
                padding: '20px 12px',
                textAlign: 'center',
                color: 'var(--arix-text-tertiary)',
                fontSize: 12
              }}
            >
              No modules found
            </div>
          ) : (
            filteredModules.map((m) => renderModuleButton(m))
          )
        ) : (
          visibleGroups.map((group) => {
            const collapsed = collapsedGroups.has(group.id)
            const GroupIcon = group.icon
            return (
              <div key={group.id} style={{ marginBottom: 2 }}>
                <button
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={!collapsed}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 4px 4px',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--arix-text-tertiary)',
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    cursor: 'pointer'
                  }}
                >
                  <GroupIcon style={{ width: 12, height: 12, flexShrink: 0 }} />
                  <span style={{ flex: 1, textAlign: 'left' }}>{group.label}</span>
                  <ChevronDownIcon
                    style={{
                      width: 11,
                      height: 11,
                      flexShrink: 0,
                      transform: collapsed ? 'rotate(-90deg)' : 'none',
                      transition: 'transform 0.15s ease'
                    }}
                  />
                </button>
                {!collapsed &&
                  (() => {
                    // Some groups hold 20+ modules. Show a preview and keep the
                    // tail one click away rather than flooding the sidebar.
                    const expanded = expandedGroups.has(group.id)
                    const overflowing = group.items.length > GROUP_PREVIEW_LIMIT
                    const shown =
                      overflowing && !expanded
                        ? group.items.slice(0, GROUP_PREVIEW_LIMIT)
                        : group.items
                    const hiddenCount = group.items.length - shown.length
                    return (
                      <>
                        {shown.map((it) => {
                          const m = MODULES.find((mod) => mod.id === it.id)
                          if (!m) return null
                          return renderModuleButton(m)
                        })}
                        {overflowing && (
                          <button
                            onClick={() => toggleGroupExpanded(group.id)}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '5px 12px 5px 30px',
                              border: 'none',
                              background: 'transparent',
                              color: 'var(--arix-text-tertiary)',
                              fontSize: 11,
                              cursor: 'pointer'
                            }}
                          >
                            {expanded ? 'Show less' : `Show ${hiddenCount} more`}
                          </button>
                        )}
                      </>
                    )
                  })()}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
