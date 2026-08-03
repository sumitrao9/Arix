import React from 'react'
import {
  Keyboard,
  Search,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  Clock,
  Bookmark,
  Zap,
  Filter
} from 'lucide-react'

interface SearchShortcutsProps {
  onClose: () => void
}

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], description: 'Open global search', category: 'Search' },
  { keys: ['Ctrl', 'P'], description: 'Quick open files & commands', category: 'Navigation' },
  { keys: ['Ctrl', 'Shift', 'F'], description: 'Toggle search filters', category: 'Search' },
  { keys: ['Ctrl', 'H'], description: 'Show search history', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'H'], description: 'Show recent commands', category: 'Commands' },
  { keys: ['Ctrl', 'Shift', 'S'], description: 'Save current search', category: 'Search' },
  { keys: ['Escape'], description: 'Close search overlay', category: 'Search' },
  { keys: ['ArrowUp / ArrowDown'], description: 'Navigate search results', category: 'Search' },
  { keys: ['Enter'], description: 'Open selected result', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'N'], description: 'New search query', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'J'], description: 'Jump to section', category: 'Navigation' },
  { keys: ['Ctrl', 'Shift', 'F'], description: 'Toggle favorite folders', category: 'Navigation' },
  { keys: ['Ctrl', 'Shift', 'R'], description: 'Clear search history', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'P'], description: 'Toggle search previews', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'L'], description: 'Toggle live search indexing', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'C'], description: 'Toggle cross-module search', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'B'], description: 'Toggle breadcrumb search', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'U'], description: 'Toggle universal omnibox', category: 'Search' },
  { keys: ['Ctrl', 'Shift', 'A'], description: 'Toggle recent commands', category: 'Commands' },
  {
    keys: ['Ctrl', 'Shift', 'T'],
    description: 'Toggle natural language search',
    category: 'Search'
  }
]

export const SearchShortcuts: React.FC<SearchShortcutsProps> = ({ onClose }) => {
  const categories = [...new Set(SHORTCUTS.map((s) => s.category))]

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: 100,
        zIndex: 9999
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 520,
          background: 'rgba(20, 16, 45, 0.95)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0,0,0,0.65)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          <Keyboard size={18} color="var(--arix-accent)" />
          <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>
            Search Keyboard Shortcuts
          </span>
        </div>
        <div style={{ maxHeight: 400, overflowY: 'auto', padding: 8 }}>
          {categories.map((category) => (
            <div key={category} style={{ marginBottom: 8 }}>
              <div
                style={{
                  padding: '4px 8px',
                  fontSize: 9,
                  fontWeight: 700,
                  color: 'var(--arix-text-secondary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                {category}
              </div>
              {SHORTCUTS.filter((s) => s.category === category).map((shortcut) => (
                <div
                  key={shortcut.keys.join('+')}
                  style={{
                    padding: '6px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    borderRadius: 4,
                    transition: 'background 0.1s'
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ display: 'flex', gap: 3 }}>
                    {shortcut.keys.map((key) => (
                      <kbd
                        key={key}
                        style={{
                          padding: '2px 6px',
                          background: 'rgba(255,255,255,0.08)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: 3,
                          fontSize: 9,
                          color: '#fff',
                          fontFamily: 'monospace',
                          minWidth: 20,
                          textAlign: 'center'
                        }}
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                  <span style={{ flex: 1, fontSize: 11, color: 'var(--arix-text-primary)' }}>
                    {shortcut.description}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
