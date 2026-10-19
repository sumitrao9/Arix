import React from 'react'
import { useUIStore } from '../../stores/ui.store'
import { MODULES } from '../../shell/module-registry'

/**
 * Horizontal launcher for modules assigned `region: 'top'` -- full workspaces
 * (Settings, Reports, Files, Deals & Paperwork, ...) that don't need a
 * permanent vertical row in the sidebar. Clicking one still opens it as a real
 * tab in the center dock; only the launcher moved, like a browser's bookmarks
 * bar sitting above the page instead of a always-open sidebar tree.
 *
 * A single scrollable row rather than wrapping: keeps the bar's height fixed
 * regardless of window width, the same trade-off a bookmarks toolbar makes.
 */
const TOP_REGION_MODULES = MODULES.filter((m) => m.region === 'top' && m.visibleInSidebar)

interface QuickAccessBarProps {
  activeModule: string
}

export const QuickAccessBar: React.FC<QuickAccessBarProps> = ({ activeModule }) => {
  const setActiveModule = useUIStore((s) => s.setActiveModule)

  if (TOP_REGION_MODULES.length === 0) return null

  return (
    <div
      role="toolbar"
      aria-label="Quick access"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 8px',
        borderBottom: '1px solid var(--arix-border)',
        background: 'var(--arix-bg-2)',
        overflowX: 'auto',
        overflowY: 'hidden',
        flexShrink: 0,
        scrollbarWidth: 'thin',
        whiteSpace: 'nowrap'
      }}
    >
      {TOP_REGION_MODULES.map((m) => {
        const Icon = m.icon
        const active = activeModule === m.id
        return (
          <button
            key={m.id}
            title={m.label}
            onClick={() => setActiveModule(m.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
              padding: '4px 10px',
              borderRadius: 5,
              border: '1px solid ' + (active ? 'var(--arix-accent-border)' : 'transparent'),
              background: active ? 'var(--arix-accent-soft)' : 'transparent',
              color: active ? 'var(--arix-accent)' : 'var(--arix-text-secondary)',
              fontSize: 12,
              cursor: 'pointer',
              transition: 'background 0.12s ease'
            }}
            onMouseOver={(e) => {
              if (!active) e.currentTarget.style.background = 'var(--arix-hover)'
            }}
            onMouseOut={(e) => {
              if (!active) e.currentTarget.style.background = 'transparent'
            }}
          >
            <Icon style={{ width: 13, height: 13, flexShrink: 0 }} />
            <span>{m.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default QuickAccessBar
