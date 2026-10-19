import React, { useState, useCallback } from 'react'
import {
  HomeIcon,
  UsersIcon,
  PaperAirplaneIcon,
  BoltIcon,
  FolderIcon,
  CurrencyDollarIcon,
  SparklesIcon,
  Cog6ToothIcon,
  CodeBracketIcon
} from '@heroicons/react/24/solid'
import { useUIStore } from '../../stores/ui.store'
import { MODULES } from '../../shell/module-registry'

const ACTIVITY_BAR_WIDTH = 56

interface ActivityBarProps {
  onDomainChange?: (domainId: string | null) => void
  onModuleSelect?: (moduleId: string) => void
}

interface DomainItem {
  id: string
  label: string
  icon: React.ComponentType<any>
}

// Each domain maps 1:1 to a sidebar group id (see GROUP_ORDER in module-registry.tsx) —
// clicking one opens the Sidebar with that group expanded.
const DOMAINS: DomainItem[] = [
  { id: 'clients', label: 'Clients', icon: UsersIcon },
  { id: 'outreach', label: 'Outreach', icon: PaperAirplaneIcon },
  { id: 'automation', label: 'Automation', icon: BoltIcon },
  { id: 'projects', label: 'Projects', icon: FolderIcon },
  { id: 'business', label: 'Business', icon: CurrencyDollarIcon },
  { id: 'team', label: 'Team', icon: SparklesIcon },
  { id: 'system', label: 'System', icon: Cog6ToothIcon }
]

export const ActivityBar: React.FC<ActivityBarProps> = ({ onDomainChange, onModuleSelect }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [activeDomain, setActiveDomain] = useState<string | null>(() => {
    try {
      return localStorage.getItem('arix-active-domain') || null
    } catch {
      return null
    }
  })
  const [showDeveloper, setShowDeveloper] = useState(() => {
    try {
      return localStorage.getItem('arix-sidebar-show-dev') === 'true'
    } catch {
      return false
    }
  })
  const pinnedModules = useUIStore((s) => s.pinnedModules)
  const activeModule = useUIStore((s) => s.activeModule)

  const handleClick = useCallback(
    (domainId: string) => {
      const next = activeDomain === domainId ? null : domainId
      setActiveDomain(next)
      try {
        localStorage.setItem('arix-active-domain', String(next))
      } catch {}
      onDomainChange?.(next)
    },
    [activeDomain, onDomainChange]
  )

  return (
    <div
      role="navigation"
      aria-label="Primary"
      style={{
        width: ACTIVITY_BAR_WIDTH,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '8px 0',
        gap: 2,
        borderRight: '1px solid var(--arix-border)',
        background: 'var(--arix-bg-surface)',
        flexShrink: 0,
        zIndex: 10,
        overflowY: 'auto',
        overflowX: 'hidden'
      }}
    >
      {/* Primary Domain Icons */}
      {DOMAINS.map((domain) => {
        const Icon = domain.icon
        const isActive = activeDomain === domain.id
        const isHovered = hoveredId === domain.id

        return (
          <button
            key={domain.id}
            onClick={() => handleClick(domain.id)}
            onMouseEnter={() => setHoveredId(domain.id)}
            onMouseLeave={() => setHoveredId(null)}
            title={domain.label}
            aria-label={domain.label}
            aria-pressed={isActive}
            style={{
              width: 40,
              height: 40,
              borderRadius: 'var(--arix-radius-sm)',
              border: 'none',
              background: isActive
                ? 'var(--arix-accent-soft)'
                : isHovered
                  ? 'var(--arix-hover-strong)'
                  : 'transparent',
              color: isActive
                ? 'var(--arix-accent)'
                : isHovered
                  ? 'var(--arix-text-primary)'
                  : 'var(--arix-text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              position: 'relative'
            }}
          >
            <Icon style={{ width: 20, height: 20 }} />
            {isActive && (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 2,
                  height: 20,
                  borderRadius: 1,
                  background: 'var(--arix-accent)'
                }}
              />
            )}
          </button>
        )
      })}

      {/* Pinned apps — Opera-GX-style launcher: one click opens the module
          directly, no need to go through the Sidebar at all. */}
      {pinnedModules.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            width: '100%',
            paddingTop: 8,
            marginTop: 4,
            borderTop: '1px solid var(--arix-border)'
          }}
        >
          {pinnedModules.map((moduleId) => {
            const mod = MODULES.find((m) => m.id === moduleId)
            if (!mod) return null
            const Icon = mod.icon
            const isActive = activeModule === moduleId
            const isHovered = hoveredId === `pinned-${moduleId}`
            return (
              <button
                key={moduleId}
                onClick={() => onModuleSelect?.(moduleId)}
                onMouseEnter={() => setHoveredId(`pinned-${moduleId}`)}
                onMouseLeave={() => setHoveredId(null)}
                title={mod.label}
                aria-label={mod.label}
                aria-pressed={isActive}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--arix-radius-sm)',
                  border: 'none',
                  background: isActive
                    ? 'var(--arix-accent-soft)'
                    : isHovered
                      ? 'var(--arix-hover-strong)'
                      : 'transparent',
                  color: isActive
                    ? 'var(--arix-accent)'
                    : isHovered
                      ? 'var(--arix-text-primary)'
                      : 'var(--arix-text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease, color 0.15s ease',
                  position: 'relative'
                }}
              >
                <Icon style={{ width: 17, height: 17 }} />
                {isActive && (
                  <div
                    style={{
                      position: 'absolute',
                      left: -2,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 2,
                      height: 16,
                      borderRadius: 1,
                      background: 'var(--arix-accent)'
                    }}
                  />
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Bottom: Developer Toggle + Settings */}
      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          paddingTop: 8,
          borderTop: '1px solid var(--arix-border)',
          width: '100%',
          alignItems: 'center'
        }}
      >
        <button
          onClick={() => {
            const next = !showDeveloper
            setShowDeveloper(next)
            try {
              localStorage.setItem('arix-sidebar-show-dev', String(next))
            } catch {}
          }}
          title={showDeveloper ? 'Hide developer modules' : 'Show developer modules'}
          aria-label="Toggle developer modules"
          style={{
            width: 40,
            height: 40,
            borderRadius: 'var(--arix-radius-sm)',
            border: 'none',
            background: showDeveloper ? 'var(--arix-accent-soft)' : 'transparent',
            color: showDeveloper ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <CodeBracketIcon style={{ width: 18, height: 18 }} />
        </button>
      </div>
    </div>
  )
}
