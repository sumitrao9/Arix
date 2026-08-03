import React, { useState, useEffect, useRef } from 'react'
import {
  Search,
  X,
  ArrowRight,
  FileText,
  Folder,
  Settings,
  Users,
  Mail,
  Code,
  Terminal,
  Compass,
  LayoutGrid,
  Clock,
  Zap
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'
import { useGlobalSearchStore } from '../../stores/search.store'

interface QuickOpenItem {
  id: string
  label: string
  category: string
  icon: React.ReactNode
  action: () => void
  shortcut?: string
}

export const QuickOpen: React.FC = () => {
  const { commandPaletteOpen, setCommandPaletteOpen, setActiveModule } = useUIStore()
  const { searchHistory, loadSavedSearches, savedSearches } = useGlobalSearchStore()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (commandPaletteOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [commandPaletteOpen])

  if (!commandPaletteOpen) return null

  const allCommands: QuickOpenItem[] = [
    {
      id: 'nav-home',
      label: 'Go to Dashboard',
      category: 'Navigation',
      icon: <LayoutGrid size={12} />,
      action: () => setActiveModule('home'),
      shortcut: 'Ctrl+1'
    },
    {
      id: 'nav-browser',
      label: 'Go to Browser',
      category: 'Navigation',
      icon: <Compass size={12} />,
      action: () => setActiveModule('browser'),
      shortcut: 'Ctrl+2'
    },
    {
      id: 'nav-leads',
      label: 'Go to Leads CRM',
      category: 'Navigation',
      icon: <Users size={12} />,
      action: () => setActiveModule('leads'),
      shortcut: 'Ctrl+3'
    },
    {
      id: 'nav-files',
      label: 'Go to File Center',
      category: 'Navigation',
      icon: <Folder size={12} />,
      action: () => setActiveModule('files'),
      shortcut: 'Ctrl+4'
    },
    {
      id: 'nav-notes',
      label: 'Go to Notes',
      category: 'Navigation',
      icon: <FileText size={12} />,
      action: () => setActiveModule('notes'),
      shortcut: 'Ctrl+5'
    },
    {
      id: 'nav-settings',
      label: 'Open Settings',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('settings')
    },
    {
      id: 'nav-terminal',
      label: 'Toggle Terminal',
      category: 'Navigation',
      icon: <Terminal size={12} />,
      action: () => setActiveModule('terminal')
    },
    {
      id: 'nav-editor',
      label: 'Go to Editor',
      category: 'Navigation',
      icon: <Code size={12} />,
      action: () => setActiveModule('editor')
    },
    {
      id: 'nav-whiteboard',
      label: 'Go to Whiteboard',
      category: 'Navigation',
      icon: <Compass size={12} />,
      action: () => setActiveModule('whiteboard')
    },
    {
      id: 'nav-email',
      label: 'Go to Email Accounts',
      category: 'Navigation',
      icon: <Mail size={12} />,
      action: () => setActiveModule('email-accounts')
    },
    {
      id: 'nav-automations',
      label: 'Go to Automations',
      category: 'Navigation',
      icon: <Zap size={12} />,
      action: () => setActiveModule('automations')
    },
    {
      id: 'nav-campaigns',
      label: 'Go to Campaigns',
      category: 'Navigation',
      icon: <Mail size={12} />,
      action: () => setActiveModule('campaigns')
    },
    {
      id: 'nav-dedupe',
      label: 'Go to Deduplication',
      category: 'Navigation',
      icon: <Users size={12} />,
      action: () => setActiveModule('dedupe')
    },
    {
      id: 'nav-enrichment',
      label: 'Go to Enrichment',
      category: 'Navigation',
      icon: <Zap size={12} />,
      action: () => setActiveModule('enrichment')
    },
    {
      id: 'nav-jobs',
      label: 'Go to Job Queue',
      category: 'Navigation',
      icon: <Clock size={12} />,
      action: () => setActiveModule('jobs')
    },
    {
      id: 'nav-reports',
      label: 'Go to Reports',
      category: 'Navigation',
      icon: <FileText size={12} />,
      action: () => setActiveModule('reports')
    },
    {
      id: 'nav-discovery',
      label: 'Go to Discovery',
      category: 'Navigation',
      icon: <Compass size={12} />,
      action: () => setActiveModule('discovery')
    },
    {
      id: 'nav-assets',
      label: 'Go to Assets',
      category: 'Navigation',
      icon: <Folder size={12} />,
      action: () => setActiveModule('assets')
    },
    {
      id: 'nav-plugins',
      label: 'Go to Plugins',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('plugins')
    },
    {
      id: 'nav-git',
      label: 'Go to Git',
      category: 'Navigation',
      icon: <Code size={12} />,
      action: () => setActiveModule('git')
    },
    {
      id: 'nav-favorites',
      label: 'Go to Favorites',
      category: 'Navigation',
      icon: <Folder size={12} />,
      action: () => setActiveModule('favorites')
    },
    {
      id: 'nav-projects',
      label: 'Go to Projects',
      category: 'Navigation',
      icon: <Folder size={12} />,
      action: () => setActiveModule('projects')
    },
    {
      id: 'nav-explorer',
      label: 'Go to Explorer',
      category: 'Navigation',
      icon: <Folder size={12} />,
      action: () => setActiveModule('explorer')
    },
    {
      id: 'nav-activity',
      label: 'Go to Activity',
      category: 'Navigation',
      icon: <Clock size={12} />,
      action: () => setActiveModule('activity')
    },
    {
      id: 'nav-clipboard',
      label: 'Go to Clipboard',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('clipboard')
    },
    {
      id: 'nav-snippets',
      label: 'Go to Snippets',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('snippets')
    },
    {
      id: 'nav-widgets',
      label: 'Go to Widgets',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('widgets')
    },
    {
      id: 'nav-sla',
      label: 'Go to SLA Timers',
      category: 'Navigation',
      icon: <Clock size={12} />,
      action: () => setActiveModule('sla-timers')
    },
    {
      id: 'nav-crm-sync',
      label: 'Go to CRM Sync',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('crm-sync')
    },
    {
      id: 'nav-slack',
      label: 'Go to Slack Notifications',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('slack-notifications')
    },
    {
      id: 'nav-webhooks',
      label: 'Go to External Webhooks',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('external-webhooks')
    },
    {
      id: 'nav-tracking',
      label: 'Go to Email Tracking',
      category: 'Navigation',
      icon: <Mail size={12} />,
      action: () => setActiveModule('email-tracking')
    },
    {
      id: 'nav-ab',
      label: 'Go to A/B Campaigns',
      category: 'Navigation',
      icon: <Mail size={12} />,
      action: () => setActiveModule('ab-campaigns')
    },
    {
      id: 'nav-retry',
      label: 'Go to Retry Policies',
      category: 'Navigation',
      icon: <Settings size={12} />,
      action: () => setActiveModule('retry-policies')
    },
    {
      id: 'nav-routing',
      label: 'Go to Lead Routing',
      category: 'Navigation',
      icon: <Users size={12} />,
      action: () => setActiveModule('lead-routing')
    },
    {
      id: 'nav-shortcuts',
      label: 'Keyboard Shortcuts',
      category: 'Actions',
      icon: <Settings size={12} />,
      action: () => {
        window.dispatchEvent(new Event('arix-shortcuts-toggle'))
      }
    },
    {
      id: 'nav-search',
      label: 'Toggle Global Search',
      category: 'Actions',
      icon: <Search size={12} />,
      action: () => {}
    },
    {
      id: 'nav-theme',
      label: 'Toggle Theme (Dark/Light)',
      category: 'Actions',
      icon: <Settings size={12} />,
      action: () => {}
    },
    {
      id: 'nav-zen',
      label: 'Toggle Zen Mode',
      category: 'Actions',
      icon: <Settings size={12} />,
      action: () => {}
    },
    {
      id: 'nav-focus',
      label: 'Toggle Focus Mode',
      category: 'Actions',
      icon: <Settings size={12} />,
      action: () => {}
    },
    {
      id: 'nav-reload',
      label: 'Reload Window',
      category: 'Actions',
      icon: <Settings size={12} />,
      action: () => {
        window.location.reload()
      }
    },
    {
      id: 'nav-devtools',
      label: 'Toggle DevTools',
      category: 'Actions',
      icon: <Settings size={12} />,
      action: () => {}
    }
  ]

  const filtered =
    query.trim() === ''
      ? allCommands
      : allCommands.filter(
          (c) =>
            c.label.toLowerCase().includes(query.toLowerCase()) ||
            c.category.toLowerCase().includes(query.toLowerCase())
        )

  const recentCommands = searchHistory
    .filter((h) => h.query.trim().length > 0)
    .slice(0, 5)
    .map((h) => ({
      id: `recent-${h.id}`,
      label: h.query,
      category: 'Recent Searches',
      icon: <Search size={12} />,
      action: () => {},
      shortcut: undefined
    }))

  const displayItems = query.trim() === '' ? [...recentCommands, ...allCommands] : filtered

  const handleSelect = (item: QuickOpenItem) => {
    item.action()
    setCommandPaletteOpen(false)
    setQuery('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandPaletteOpen(false)
      setQuery('')
    }
  }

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
        paddingTop: 80,
        zIndex: 9999
      }}
      onClick={() => {
        setCommandPaletteOpen(false)
        setQuery('')
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        style={{
          width: 680,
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
            display: 'flex',
            alignItems: 'center',
            padding: '14px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.08)'
          }}
        >
          <Search size={16} color="var(--arix-accent)" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search files, commands, or navigate..."
            style={{
              flex: 1,
              padding: '8px 12px',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--arix-text-primary)',
              fontSize: 14,
              marginLeft: 10
            }}
            autoFocus
          />
          <span
            style={{
              fontSize: 9,
              color: 'var(--arix-text-secondary)',
              background: 'rgba(255,255,255,0.06)',
              padding: '2px 6px',
              borderRadius: 4
            }}
          >
            Ctrl+P
          </span>
        </div>

        <div style={{ maxHeight: 400, overflowY: 'auto', padding: 8 }}>
          {displayItems.length === 0 && (
            <div
              style={{
                padding: 16,
                textAlign: 'center',
                color: 'var(--arix-text-secondary)',
                fontSize: 12
              }}
            >
              No results found
            </div>
          )}

          {query.trim() === '' && recentCommands.length > 0 && (
            <div style={{ marginBottom: 8 }}>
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
                Recent Searches
              </div>
              {recentCommands.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  style={{
                    padding: '8px 12px',
                    cursor: 'pointer',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    color: 'var(--arix-text-primary)',
                    fontSize: 12,
                    transition: 'background 0.1s'
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span style={{ color: 'var(--arix-text-secondary)', minWidth: 16 }}>
                    {item.icon}
                  </span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {item.category}
                  </span>
                </div>
              ))}
            </div>
          )}

          {displayItems.length > 0 && (
            <div style={{ marginBottom: 8 }}>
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
                Commands
              </div>
              {displayItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  style={{
                    padding: '8px 12px',
                    cursor: 'pointer',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    color: 'var(--arix-text-primary)',
                    fontSize: 12,
                    transition: 'background 0.1s'
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span style={{ color: 'var(--arix-text-secondary)', minWidth: 16 }}>
                    {item.icon}
                  </span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.shortcut && (
                    <span
                      style={{
                        fontSize: 9,
                        color: 'var(--arix-text-secondary)',
                        background: 'rgba(255,255,255,0.06)',
                        padding: '1px 4px',
                        borderRadius: 3
                      }}
                    >
                      {item.shortcut}
                    </span>
                  )}
                  <span style={{ fontSize: 9, color: 'var(--arix-text-secondary)' }}>
                    {item.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
