import React, { useState } from 'react'
import { Home, Search, X, ChevronRight } from 'lucide-react'
import { ModuleName } from '../../../../shared/types'
import { JumpToSection } from '../../components/shared/JumpToSection'
import { SearchShortcuts } from '../../components/shared/SearchShortcuts'
import { Breadcrumbs } from '../../components/shared/Breadcrumbs'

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

// Single source of truth for module icons — prevents duplication
// (imported from shared/icons.ts)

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
      <Breadcrumbs
        items={[{ label: 'Workspace', icon: <Home size={11} />, isActive: true }, ...items]}
        maxItems={5}
      />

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
                color: 'var(--arix-text-primary)',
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
                  color: 'var(--arix-text-primary)'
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
