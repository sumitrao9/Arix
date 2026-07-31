import React, { useState } from 'react'
import {
  HomeIcon,
  GlobeAltIcon,
  UsersIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  PaperAirplaneIcon,
  BoltIcon,
  QueueListIcon,
  ChartBarIcon,
  EnvelopeIcon,
  Cog6ToothIcon,
  FolderOpenIcon,
  PuzzlePieceIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/solid'
import { useUIStore } from '../../stores/ui.store'
import { ModuleName } from '../../../../shared/types'

// Custom GitMergeIcon matching the style of Heroicons
const GitMergeIcon: React.FC<React.ComponentProps<'svg'>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path
      fillRule="evenodd"
      d="M18 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-6 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 7.5a.75.75 0 0 1 .75.75v7a.75.75 0 0 1-1.5 0v-7A.75.75 0 0 1 9 7.5Zm6 2.5a.75.75 0 0 1-.75.75H12v.75a.75.75 0 0 1-1.5 0V10a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75Z"
      clipRule="evenodd"
    />
  </svg>
)

const GROUPS = [
  {
    label: 'OUTREACH',
    items: [
      { id: 'home', label: 'Dashboard', icon: HomeIcon, module: 'home' },
      { id: 'email-accounts', label: 'Inbox', icon: EnvelopeIcon, module: 'email-accounts' },
      { id: 'leads', label: 'Leads & CRM', icon: UsersIcon, module: 'leads' },
      { id: 'campaigns', label: 'Campaigns', icon: PaperAirplaneIcon, module: 'campaigns' }
    ]
  },
  {
    label: 'PIPELINE',
    items: [
      { id: 'enrichment', label: 'Enrichment', icon: SparklesIcon, module: 'enrichment' },
      { id: 'automations', label: 'Workflow', icon: BoltIcon, module: 'automations' },
      { id: 'jobs', label: 'Job Queue', icon: QueueListIcon, module: 'jobs' }
    ]
  },
  {
    label: 'WORKSPACE',
    items: [
      { id: 'browser', label: 'Browser', icon: GlobeAltIcon, module: 'browser' },
      { id: 'reports', label: 'Analytics', icon: ChartBarIcon, module: 'reports' },
      { id: 'git', label: 'Git', icon: GitMergeIcon, module: 'git' },
      { id: 'settings', label: 'Settings', icon: Cog6ToothIcon, module: 'settings' }
    ]
  },
  {
    label: 'UTILITIES',
    items: [
      { id: 'dedupe', label: 'Deduplicate', icon: GitMergeIcon, module: 'dedupe' },
      { id: 'assets', label: 'Assets', icon: FolderOpenIcon, module: 'assets' },
      { id: 'plugins', label: 'Plugins', icon: PuzzlePieceIcon, module: 'plugins' }
    ]
  }
]

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule } = useUIStore() as any
  const [expanded, setExpanded] = useState(
    () => localStorage.getItem('sidebar-expanded') === 'true'
  )

  const toggleSidebar = () => {
    const next = !expanded
    setExpanded(next)
    localStorage.setItem('sidebar-expanded', String(next))
  }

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
        {GROUPS.map((group) => (
          <div key={group.label} style={{ marginBottom: 4 }}>
            {/* Section label — only show when expanded */}
            {expanded && (
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: 'rgba(255,255,255,0.25)',
                  padding: '10px 8px 4px 8px',
                  textTransform: 'uppercase'
                }}
              >
                {group.label}
              </div>
            )}
            {/* Divider line — only show when collapsed */}
            {!expanded && (
              <div style={{ height: 1, background: 'var(--arix-border)', margin: '6px 4px' }} />
            )}
            {/* Items */}
            {group.items.map((item) => {
              const Icon = item.icon
              const active = activeModule === item.module
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveModule(item.module as ModuleName)}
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
        ))}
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
