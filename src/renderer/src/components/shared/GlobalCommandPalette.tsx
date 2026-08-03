import React, { useState, useEffect, useRef, useMemo } from 'react'
import { Command } from 'cmdk'
import { useUIStore } from '../../stores/ui.store'
import { useBrowserStore } from '../../modules/browser/BrowserStore'
import Fuse from 'fuse.js'
import { SearchHistory } from './SearchHistory'
import { SearchPreviews } from './SearchPreviews'
import { ModuleName } from '../../../../shared/types'

// ---------------------------------------------------------------------------
// Raycast-style inline argument support
// ---------------------------------------------------------------------------
export interface CommandArg {
  name: string
  placeholder: string
  required?: boolean
}

export interface GlobalCommandItem {
  id: string
  label: string
  category?: string
  shortcut?: string
  icon?: React.ReactNode
  keywords?: string[]
  args?: CommandArg[]
  action: (args?: Record<string, string>) => void
}

interface GlobalCommandPaletteProps {
  open: boolean
  onClose: () => void
  /** Override the default command set (used by SettingsPanel demo) */
  commands?: GlobalCommandItem[]
  placeholder?: string
}

// Friendly labels for each module (drives navigation commands)
const MODULE_LABELS: Record<string, string> = {
  home: 'Dashboard',
  browser: 'Browser',
  leads: 'Leads & CRM',
  discovery: 'Discovery',
  enrichment: 'Enrichment',
  campaigns: 'Campaigns',
  dedupe: 'Deduplication',
  automations: 'Workflows',
  jobs: 'Job Queue',
  reports: 'Analytics',
  'email-accounts': 'Inbox',
  settings: 'Settings',
  files: 'Files',
  projects: 'Projects',
  assets: 'Assets',
  notes: 'Notes',
  terminal: 'Terminal',
  editor: 'Editor',
  whiteboard: 'Whiteboard',
  git: 'Git',
  plugins: 'Plugins',
  calendar: 'Calendar',
  'campaigns-analytics': 'Campaign Analytics',
  knowledge: 'Knowledge',
  quotes: 'Quotes',
  deliverability: 'Deliverability',
  territories: 'Territories',
  localization: 'Localization',
  social: 'Social',
  contracts: 'Contracts',
  calls: 'Calls',
  'sla-timers': 'SLA Timers',
  'crm-sync': 'CRM Sync',
  'slack-notifications': 'Slack Notifications',
  'external-webhooks': 'Webhooks',
  'email-tracking': 'Email Tracking',
  'ab-campaigns': 'A/B Campaigns',
  'retry-policies': 'Retry Policies',
  'lead-routing': 'Lead Routing'
}

const NAV_MODULES = [
  'home',
  'leads',
  'email-accounts',
  'calendar',
  'calls',
  'social',
  'campaigns',
  'email-tracking',
  'ab-campaigns',
  'deliverability',
  'campaigns-analytics',
  'automations',
  'jobs',
  'discovery',
  'enrichment',
  'dedupe',
  'projects',
  'files',
  'assets',
  'git',
  'editor',
  'terminal',
  'whiteboard',
  'browser',
  'notes',
  'knowledge',
  'quotes',
  'contracts',
  'sla-timers',
  'plugins',
  'crm-sync',
  'lead-routing',
  'external-webhooks',
  'slack-notifications',
  'retry-policies',
  'settings',
  'reports',
  'localization',
  'territories'
] as const

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({
  open,
  onClose,
  commands: overrideCommands,
  placeholder = 'Search or type a command…'
}) => {
  const { setActiveModule, setThemeMode, themeMode, commandPaletteOpen, setCommandPaletteOpen } =
    useUIStore() as any

  const [searchQuery, setSearchQuery] = useState('')
  const [clickCounts, setClickCounts] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('command-clicks') || '{}')
    } catch {
      return {}
    }
  })
  // Cross-module search results from search:fullText IPC
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  // Inline-argument mode (Raycast-style)
  const [activeArgCommand, setActiveArgCommand] = useState<GlobalCommandItem | null>(null)
  const [argValues, setArgValues] = useState<Record<string, string>>({})

  // Build the default navigation + action commands
  const defaultCommands: GlobalCommandItem[] = useMemo(() => {
    const navCommands: GlobalCommandItem[] = NAV_MODULES.map((mod) => ({
      id: `nav-${mod}`,
      label: `Go to ${MODULE_LABELS[mod] || mod}`,
      category: 'Navigate',
      keywords: [mod, MODULE_LABELS[mod] || ''],
      action: () => setActiveModule(mod as ModuleName)
    }))

    const actionCommands: GlobalCommandItem[] = [
      {
        id: 'toggle_theme',
        label: 'Toggle Theme Mode (Light/Dark)',
        category: 'Actions',
        shortcut: '⌘T',
        action: () => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')
      },
      {
        id: 'toggle_devtools',
        label: 'Toggle Developer Tools (F12)',
        category: 'Actions',
        action: () => window.electron?.ipcRenderer.invoke('window:toggleDevTools')
      },
      {
        id: 'reload_tab',
        label: 'Reload Active Browser Tab',
        category: 'Browser',
        shortcut: '⌘R',
        action: () => {
          const { tabs, activeTabId, navigateTab } = useBrowserStore.getState()
          const activeTab = tabs.find((t) => t.id === activeTabId)
          if (activeTab) navigateTab(activeTab.url)
        }
      },
      {
        id: 'bookmark_page',
        label: 'Bookmark Current Browser Page',
        category: 'Browser',
        shortcut: '⌘D',
        action: () => {
          const { tabs, activeTabId, addBookmark, bookmarks } = useBrowserStore.getState()
          const activeTab = tabs.find((t) => t.id === activeTabId)
          if (activeTab && !bookmarks.some((b) => b.url === activeTab.url)) {
            addBookmark(activeTab.url, activeTab.title || activeTab.url)
          }
        }
      },
      {
        id: 'next_tab',
        label: 'Next Browser Tab',
        category: 'Browser',
        shortcut: '⌘PageDown',
        action: () => {
          const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
          if (tabs.length > 1 && activeTabId) {
            const idx = tabs.findIndex((t) => t.id === activeTabId)
            setActiveTab(tabs[(idx + 1) % tabs.length].id)
          }
        }
      },
      {
        id: 'prev_tab',
        label: 'Previous Browser Tab',
        category: 'Browser',
        shortcut: '⇧⌘PageDown',
        action: () => {
          const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
          if (tabs.length > 1 && activeTabId) {
            const idx = tabs.findIndex((t) => t.id === activeTabId)
            setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length].id)
          }
        }
      }
    ]

    return [...navCommands, ...actionCommands]
  }, [themeMode, setActiveModule, setThemeMode])

  const commands = overrideCommands || defaultCommands

  // Filter commands by query (fuzzy on label + keywords); frecency ranking when empty
  const filteredCommands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) {
      // Frecency ranking when no query
      return [...commands].sort((a, b) => (clickCounts[b.id] || 0) - (clickCounts[a.id] || 0))
    }
    const fuse = new Fuse(commands, {
      keys: ['label', 'keywords', 'category'],
      threshold: 0.4
    })
    return fuse.search(q).map((r) => r.item)
  }, [commands, searchQuery, clickCounts])

  // Cross-module search via search:fullText IPC
  useEffect(() => {
    if (!open) return
    const q = searchQuery.trim()
    if (!q) {
      setSearchResults([])
      return
    }
    let cancelled = false
    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('search:fullText', {
          query: q,
          options: { entityTypes: ['lead', 'message', 'thread', 'note'], limit: 12, fuzzy: true }
        })
        if (cancelled) return
        if (res?.success && Array.isArray(res.results)) {
          setSearchResults(res.results)
        } else {
          setSearchResults([])
        }
      } catch {
        if (!cancelled) setSearchResults([])
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery, open])

  // Reset state whenever the palette opens
  useEffect(() => {
    if (open) {
      setSearchQuery('')
      setSearchResults([])
      setActiveArgCommand(null)
      setArgValues({})
    }
  }, [open])

  if (!open) return null

  const recordClick = (id: string) => {
    const updated = { ...clickCounts, [id]: (clickCounts[id] || 0) + 1 }
    setClickCounts(updated)
    localStorage.setItem('command-clicks', JSON.stringify(updated))
  }

  const runCommand = (item: GlobalCommandItem) => {
    recordClick(item.id)
    if (item.args && item.args.length > 0) {
      // Enter inline-argument mode (Raycast-style)
      setActiveArgCommand(item)
      const init: Record<string, string> = {}
      item.args.forEach((a) => (init[a.name] = ''))
      setArgValues(init)
      return
    }
    item.action()
    closePalette()
  }

  const closePalette = () => {
    setActiveArgCommand(null)
    onClose()
    setCommandPaletteOpen?.(false)
  }

  // When in inline-argument mode, render the argument form instead of the list
  if (activeArgCommand) {
    const requiredMissing = (activeArgCommand.args || []).some(
      (a) => a.required && !argValues[a.name]?.trim()
    )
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
        onClick={() => setActiveArgCommand(null)}
      >
        <div
          style={{
            width: 720,
            background: 'rgba(20, 16, 45, 0.96)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 16,
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.04)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--arix-text-primary)'
            }}
          >
            {activeArgCommand.label}
          </div>
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(activeArgCommand.args || []).map((arg) => (
              <div key={arg.name}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    marginBottom: 4
                  }}
                >
                  {arg.name}
                  {arg.required && <span style={{ color: '#ef4444' }}> *</span>}
                </label>
                <input
                  autoFocus
                  value={argValues[arg.name] || ''}
                  placeholder={arg.placeholder}
                  onChange={(e) => setArgValues((v) => ({ ...v, [arg.name]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !requiredMissing) {
                      activeArgCommand.action(argValues)
                      closePalette()
                    }
                    if (e.key === 'Escape') setActiveArgCommand(null)
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--arix-border)',
                    borderRadius: 8,
                    color: 'var(--arix-text-primary)',
                    outline: 'none',
                    fontSize: 13
                  }}
                />
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                onClick={() => setActiveArgCommand(null)}
                style={{
                  padding: '8px 14px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 8,
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                Cancel
              </button>
              <button
                disabled={requiredMissing}
                onClick={() => {
                  activeArgCommand.action(argValues)
                  closePalette()
                }}
                style={{
                  padding: '8px 14px',
                  background: requiredMissing ? 'rgba(255,255,255,0.1)' : 'var(--arix-accent)',
                  border: 'none',
                  borderRadius: 8,
                  color: requiredMissing ? 'var(--arix-text-secondary)' : '#fff',
                  cursor: requiredMissing ? 'not-allowed' : 'pointer',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                Run
              </button>
            </div>
          </div>
        </div>
      </div>
    )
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
        paddingTop: 100,
        zIndex: 9999
      }}
      onClick={closePalette}
    >
      <div
        style={{
          width: 720,
          background: 'rgba(20, 16, 45, 0.96)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.04)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Palette">
          <Command.Input
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder={placeholder}
            style={{
              width: '100%',
              padding: '18px 20px',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--arix-text-primary)',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              fontSize: 16
            }}
          />
          <Command.List style={{ padding: 8, maxHeight: 380, overflowY: 'auto' }}>
            <Command.Empty
              style={{ padding: 12, color: 'var(--arix-text-secondary)', fontSize: 13 }}
            >
              {searching ? 'Searching…' : 'No results found.'}
            </Command.Empty>

            {/* Cross-module search results */}
            {searchResults.length > 0 && (
              <Command.Group
                heading="Search Results"
                style={{
                  color: 'var(--arix-accent)',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 8px'
                }}
              >
                {searchResults.slice(0, 8).map((r) => (
                  <Command.Item
                    key={`search-${r.type}-${r.id}`}
                    onSelect={() => {
                      recordClick(`search-${r.type}-${r.id}`)
                      if (r.type === 'lead') setActiveModule('leads')
                      else if (r.type === 'message' || r.type === 'thread')
                        setActiveModule('email-accounts')
                      else if (r.type === 'note') setActiveModule('notes')
                      closePalette()
                    }}
                    style={{
                      padding: '10px 12px',
                      cursor: 'pointer',
                      borderRadius: 6,
                      color: 'var(--arix-text-primary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 4
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>
                        {r.title}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                        {r.subtitle || r.type}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 9,
                        color: 'var(--arix-accent)',
                        border: '1px solid rgba(99,102,241,0.2)',
                        padding: '2px 6px',
                        borderRadius: 4,
                        textTransform: 'capitalize'
                      }}
                    >
                      {r.type}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Commands grouped by category */}
            {filteredCommands.length > 0 && (
              <Command.Group
                heading={searchQuery ? 'Commands' : 'Recently Used'}
                style={{
                  color: 'var(--arix-accent)',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 8px',
                  marginTop: searchResults.length ? 12 : 0
                }}
              >
                {filteredCommands.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={`${item.label} ${item.keywords?.join(' ') || ''}`}
                    onSelect={() => runCommand(item)}
                    style={{
                      padding: '10px 12px',
                      cursor: 'pointer',
                      borderRadius: 6,
                      color: 'var(--arix-text-primary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 4
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {item.icon}
                      {item.label}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {(clickCounts[item.id] || 0) > 0 && (
                        <span
                          style={{
                            fontSize: '9px',
                            color: '#a09cbb',
                            background: 'rgba(255,255,255,0.06)',
                            padding: '2px 6px',
                            borderRadius: '4px'
                          }}
                        >
                          {clickCounts[item.id]}x
                        </span>
                      )}
                      {item.shortcut && (
                        <span
                          style={{
                            fontSize: 10,
                            color: 'var(--arix-text-secondary)',
                            background: 'rgba(255,255,255,0.06)',
                            padding: '2px 6px',
                            borderRadius: 4,
                            fontFamily: 'monospace'
                          }}
                        >
                          {item.shortcut}
                        </span>
                      )}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <SearchHistory
              onSelect={(query) => {
                setSearchQuery(query)
              }}
            />

            <SearchPreviews
              onNavigate={() => {
                closePalette()
              }}
            />
          </Command.List>
        </Command>
      </div>
    </div>
  )
}

export default GlobalCommandPalette
