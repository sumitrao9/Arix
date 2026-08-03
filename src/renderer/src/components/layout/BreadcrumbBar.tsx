import React, { useState } from 'react'
import { Home, FolderOpen, FileText, Settings, Search, X, ChevronRight } from 'lucide-react'
import { ModuleName } from '../../../../shared/types'
import { JumpToSection } from '../../components/shared/JumpToSection'
import { SearchShortcuts } from '../../components/shared/SearchShortcuts'

interface BreadcrumbItem {
  label: string
  icon?: React.ReactNode
  module?: ModuleName
  isActive: boolean
  onClick?: () => void
}

interface BreadcrumbBarProps {
  items: BreadcrumbItem[]
  searchQuery?: string
  onSearch?: () => void
}

const MODULE_ICONS: Record<ModuleName, React.ReactNode> = {
  home: <Home size={12} />,
  browser: <Search size={12} />,
  leads: <FolderOpen size={12} />,
  discovery: <Search size={12} />,
  enrichment: <Search size={12} />,
  campaigns: <Search size={12} />,
  dedupe: <Search size={12} />,
  automations: <Search size={12} />,
  jobs: <Search size={12} />,
  reports: <Search size={12} />,
  'email-accounts': <Search size={12} />,
  settings: <Settings size={12} />,
  files: <FolderOpen size={12} />,
  notes: <FileText size={12} />,
  terminal: <Search size={12} />,
  editor: <Search size={12} />,
  whiteboard: <Search size={12} />,
  assets: <FolderOpen size={12} />,
  plugins: <Search size={12} />,
  git: <Search size={12} />,
  favorites: <FolderOpen size={12} />,
  projects: <FolderOpen size={12} />,
  explorer: <Search size={12} />,
  activity: <Search size={12} />,
  clipboard: <FileText size={12} />,
  snippets: <FileText size={12} />,
  widgets: <Search size={12} />,
  'sla-timers': <Search size={12} />,
  'crm-sync': <Search size={12} />,
  'slack-notifications': <Search size={12} />,
  'external-webhooks': <Search size={12} />,
  'email-tracking': <Search size={12} />,
  'ab-campaigns': <Search size={12} />,
  'retry-policies': <Search size={12} />,
  'lead-routing': <Search size={12} />
}

export const BreadcrumbBar: React.FC<BreadcrumbBarProps> = ({ items, searchQuery, onSearch }) => {
  const [showJumpTo, setShowJumpTo] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [sectionQuery, setSectionQuery] = useState('')

  const sections = items.map((item) => ({
    id: item.label.toLowerCase().replace(/\s+/g, '-'),
    label: item.label,
    icon: item.icon
  }))

  const filteredSections =
    sectionQuery.trim() === ''
      ? sections
      : sections.filter((s) => s.label.toLowerCase().includes(sectionQuery.toLowerCase()))

  return (
    <nav
      className="arix-breadcrumb-bar"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 16px',
        background: 'var(--arix-bg-surface)',
        borderBottom: '1px solid var(--arix-border)',
        fontSize: 11,
        color: 'var(--arix-text-secondary)',
        minHeight: 32,
        flexShrink: 0,
        position: 'relative'
      }}
    >
      {/* Home crumb */}
      <button
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-text-secondary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '2px 6px',
          borderRadius: 4,
          fontSize: 11,
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--arix-bg-hover)'
          e.currentTarget.style.color = 'var(--arix-text-primary)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.color = 'var(--arix-text-secondary)'
        }}
      >
        <Home size={11} />
        Workspace
      </button>

      {/* Separator */}
      <span style={{ color: 'var(--arix-border)', fontSize: 10 }}>/</span>

      {/* Dynamic breadcrumb items */}
      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span style={{ color: 'var(--arix-border)', fontSize: 10 }}>/</span>}
          {item.onClick ? (
            <button
              onClick={item.onClick}
              style={{
                background: 'transparent',
                border: 'none',
                color: item.isActive ? 'var(--arix-text-primary)' : 'var(--arix-text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 6px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: item.isActive ? 600 : 400,
                transition: 'all 0.15s ease'
              }}
            >
              {item.icon}
              {item.label}
            </button>
          ) : (
            <span
              style={{
                color: item.isActive ? 'var(--arix-text-primary)' : 'var(--arix-text-secondary)',
                fontWeight: item.isActive ? 600 : 400,
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              {item.icon}
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}

      {/* Jump to section */}
      <button
        onClick={() => setShowJumpTo(!showJumpTo)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--arix-text-secondary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '2px 6px',
          borderRadius: 4,
          fontSize: 11,
          marginLeft: 4
        }}
        title="Jump to section"
      >
        <ChevronRight size={10} />
      </button>

      {showJumpTo && (
        <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 100 }}>
          <div
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              padding: 8,
              width: 240
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              value={sectionQuery}
              onChange={(e) => setSectionQuery(e.target.value)}
              placeholder="Search sections..."
              autoFocus
              style={{
                width: '100%',
                padding: '4px 8px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 4,
                color: '#fff',
                fontSize: 10,
                outline: 'none',
                marginBottom: 4
              }}
            />
            {filteredSections.map((s) => (
              <div
                key={s.id}
                onClick={() => {
                  setShowJumpTo(false)
                  setSectionQuery('')
                }}
                style={{
                  padding: '4px 8px',
                  cursor: 'pointer',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 10,
                  color: '#fff'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                {s.icon}
                {s.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Global search trigger */}
      {onSearch && (
        <button
          onClick={onSearch}
          style={{
            marginLeft: 'auto',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            padding: '2px 8px',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 10,
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--arix-accent)'
            e.currentTarget.style.color = 'var(--arix-text-primary)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--arix-border)'
            e.currentTarget.style.color = 'var(--arix-text-secondary)'
          }}
        >
          <Search size={10} />
          {searchQuery || 'Search...'}
          <span
            style={{
              fontSize: 9,
              background: 'rgba(255,255,255,0.06)',
              padding: '1px 4px',
              borderRadius: 3,
              marginLeft: 4
            }}
          >
            Ctrl+K
          </span>
        </button>
      )}

      {showShortcuts && (
        <div style={{ position: 'absolute', top: '100%', right: 0, zIndex: 100 }}>
          <SearchShortcuts onClose={() => setShowShortcuts(false)} />
        </div>
      )}
    </nav>
  )
}
