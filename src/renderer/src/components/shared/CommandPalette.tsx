import React, { useState, useEffect } from 'react'
import { Command } from 'cmdk'
import { useUIStore } from '../../stores/ui.store'
import { useBrowserStore } from '../../modules/browser/BrowserStore'
import Fuse from 'fuse.js'
import { SearchHistory } from './SearchHistory'
import { SearchPreviews } from './SearchPreviews'

interface CommandPaletteItem {
  id: string
  label: string
  action: () => void
  category?: string
}

export const CommandPalette: React.FC = () => {
  const { commandPaletteOpen, setCommandPaletteOpen, setActiveModule, setThemeMode, themeMode } =
    useUIStore() as any

  const [searchQuery, setSearchQuery] = useState('')
  const [leadsList, setLeadsList] = useState<any[]>([])
  const [clickCounts, setClickCounts] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('command-clicks') || '{}')
    } catch {
      return {}
    }
  })

  // Load leads list when command palette opens to enable fuzzy search
  useEffect(() => {
    if (commandPaletteOpen) {
      const fetchLeads = async () => {
        try {
          // @ts-ignore
          const res = await window.electron?.ipcRenderer.invoke('leads:list')
          setLeadsList(res || [])
        } catch (e) {
          console.error(e)
        }
      }
      fetchLeads()
    }
  }, [commandPaletteOpen])

  if (!commandPaletteOpen) return null

  const run = (item: CommandPaletteItem) => {
    // Increment usage frequency
    const updated = { ...clickCounts, [item.id]: (clickCounts[item.id] || 0) + 1 }
    setClickCounts(updated)
    localStorage.setItem('command-clicks', JSON.stringify(updated))

    item.action()
    setCommandPaletteOpen(false)
    setSearchQuery('')
  }

  const commands: CommandPaletteItem[] = [
    {
      id: 'go_home',
      label: 'Go to Dashboard / Home Workspace (Ctrl+1)',
      category: 'Navigation',
      action: () => setActiveModule('home')
    },
    {
      id: 'go_browser',
      label: 'Go to Web Browser Center (Ctrl+2)',
      category: 'Navigation',
      action: () => setActiveModule('browser')
    },
    {
      id: 'go_leads',
      label: 'Go to Leads CRM (Ctrl+3)',
      category: 'Navigation',
      action: () => setActiveModule('leads')
    },
    {
      id: 'go_automations',
      label: 'Go to Visual Workflows & Automations',
      category: 'Navigation',
      action: () => setActiveModule('automations')
    },
    {
      id: 'go_files',
      label: 'Go to File Center (Ctrl+4)',
      category: 'Navigation',
      action: () => setActiveModule('files')
    },
    {
      id: 'go_notes',
      label: 'Go to Markdown Notes (Ctrl+5)',
      category: 'Navigation',
      action: () => setActiveModule('notes')
    },
    {
      id: 'go_settings',
      label: 'Open Settings Panel',
      category: 'Navigation',
      action: () => setActiveModule('settings')
    },
    {
      id: 'trigger_dedupe',
      label: 'Trigger Lead Deduplication Matcher',
      category: 'Actions',
      action: () => {
        setActiveModule('dedupe')
      }
    },
    {
      id: 'trigger_enrich',
      label: 'Trigger Lead Enrichment Worker',
      category: 'Actions',
      action: () => {
        setActiveModule('enrichment')
      }
    },
    {
      id: 'toggle_theme',
      label: 'Toggle Theme Mode (Light/Dark)',
      category: 'Actions',
      action: () => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')
    },
    {
      id: 'toggle_devtools',
      label: 'Toggle Developer Tools (F12)',
      category: 'Actions',
      action: () => {
        // @ts-ignore
        window.electron?.ipcRenderer.invoke('window:toggleDevTools')
      }
    },
    {
      id: 'reload_tab',
      label: 'Reload Active Browser Tab (Ctrl+R)',
      category: 'Actions',
      action: () => {
        const { tabs, activeTabId, navigateTab } = useBrowserStore.getState()
        const activeTab = tabs.find((t) => t.id === activeTabId)
        if (activeTab) navigateTab(activeTab.url)
      }
    },
    {
      id: 'bookmark_page',
      label: 'Bookmark Current Browser Page (Ctrl+D)',
      category: 'Actions',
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
      label: 'Next Browser Tab (Ctrl+PageDown)',
      category: 'Actions',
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
      label: 'Previous Browser Tab (Ctrl+PageUp)',
      category: 'Actions',
      action: () => {
        const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
        if (tabs.length > 1 && activeTabId) {
          const idx = tabs.findIndex((t) => t.id === activeTabId)
          setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length].id)
        }
      }
    }
  ]

  // Filter commands and fuzzy search leads list
  const getFilteredResults = () => {
    if (!searchQuery) {
      const sortedCmds = [...commands].sort((a, b) => {
        const clicksA = clickCounts[a.id] || 0
        const clicksB = clickCounts[b.id] || 0
        return clicksB - clicksA
      })
      return { cmds: sortedCmds, searchedLeads: [] }
    }

    const filteredCmds = commands.filter((c) =>
      c.label.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const fuse = new Fuse(leadsList, {
      keys: ['businessName', 'email', 'website', 'category'],
      threshold: 0.4
    })
    const leadSearchResults = fuse.search(searchQuery).map((r) => r.item)

    return { cmds: filteredCmds, searchedLeads: leadSearchResults }
  }

  const { cmds, searchedLeads } = getFilteredResults()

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
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        style={{
          width: 720,
          background: 'rgba(20, 16, 45, 0.95)',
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
            placeholder="Type a command or search leads..."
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
          <Command.List style={{ padding: 8, maxHeight: 350, overflowY: 'auto' }}>
            <Command.Empty
              style={{ padding: 12, color: 'var(--arix-text-secondary)', fontSize: 13 }}
            >
              No results found.
            </Command.Empty>

            {searchedLeads.length > 0 && (
              <Command.Group
                heading="Leads in CRM"
                style={{
                  color: 'var(--arix-accent)',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 8px'
                }}
              >
                {searchedLeads.slice(0, 5).map((lead) => (
                  <Command.Item
                    key={lead.id}
                    onSelect={() => {
                      setActiveModule('leads')
                      setCommandPaletteOpen(false)
                      setSearchQuery('')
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
                        {lead.businessName}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                        {lead.email || lead.website || 'No Contact Details'}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 9,
                        color: 'var(--arix-accent)',
                        border: '1px solid rgba(99,102,241,0.2)',
                        padding: '2px 6px',
                        borderRadius: 4
                      }}
                    >
                      View Lead
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {cmds.length > 0 && (
              <Command.Group
                heading="Commands"
                style={{
                  color: 'var(--arix-accent)',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 8px',
                  marginTop: searchedLeads.length ? 12 : 0
                }}
              >
                {cmds.map((item) => (
                  <Command.Item
                    key={item.id}
                    onSelect={() => run(item)}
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
                    <span>{item.label}</span>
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
              onNavigate={(resultId) => {
                setActiveModule('leads')
                setCommandPaletteOpen(false)
                setSearchQuery('')
              }}
            />
          </Command.List>
        </Command>
      </div>
    </div>
  )
}
