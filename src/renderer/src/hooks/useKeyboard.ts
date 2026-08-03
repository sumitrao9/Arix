import { useEffect } from 'react'
import { useUIStore } from '../stores/ui.store'
import { useBrowserStore } from '../modules/browser/BrowserStore'
import { SHORTCUTS, parseCombo, eventToCombo, comboToString, Combo } from '../lib/shortcuts'

// Module navigation targets for Ctrl+1..9 (aligned with 7-domain architecture)
const NAV_TARGETS: Record<string, string> = {
  'mod+1': 'home',
  'mod+2': 'leads',
  'mod+3': 'email-accounts',
  'mod+4': 'campaigns',
  'mod+5': 'discovery',
  'mod+6': 'enrichment',
  'mod+7': 'automations',
  'mod+8': 'jobs',
  'mod+9': 'browser'
}

export function useKeyboard() {
  const { setCommandPaletteOpen, setSpotlightOpen, setActiveModule, customShortcuts } =
    useUIStore() as any

  useEffect(() => {
    // Build effective combo->id map from defaults, applying user overrides
    const effective: Record<string, string> = {}
    for (const def of SHORTCUTS) {
      const combo = customShortcuts?.[def.id] || def.defaultCombo
      effective[combo] = def.id
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when typing in inputs (except Escape / palette shortcuts)
      const target = e.target as HTMLElement
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)

      const combo = eventToCombo(e)
      const comboStr = comboToString(combo)
      const matchedId = effective[comboStr]

      // Command palette / quick open / spotlight
      if (matchedId === 'command-palette') {
        e.preventDefault()
        setCommandPaletteOpen(!useUIStore.getState().commandPaletteOpen)
        return
      }
      if (matchedId === 'quick-open') {
        e.preventDefault()
        setCommandPaletteOpen(true)
        return
      }
      if (matchedId === 'spotlight') {
        e.preventDefault()
        setSpotlightOpen(true)
        return
      }

      // Module navigation (Ctrl+1..9)
      if (matchedId && NAV_TARGETS[comboStr]) {
        e.preventDefault()
        setActiveModule(NAV_TARGETS[comboStr])
        return
      }

      // Escape closes overlays
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false)
        setSpotlightOpen(false)
        return
      }

      // Browser-only shortcuts (only when not typing in a field)
      if (!typing) {
        if (matchedId === 'force-sync') {
          e.preventDefault()
          // @ts-ignore
          window.electron?.ipcRenderer.invoke('imap:syncAll')
          return
        }
        if (matchedId === 'bookmark') {
          const { tabs, activeTabId, addBookmark, bookmarks } = useBrowserStore.getState()
          const activeTab = tabs.find((t: any) => t.id === activeTabId)
          if (activeTab) {
            e.preventDefault()
            if (!bookmarks.some((b: any) => b.url === activeTab.url)) {
              addBookmark(activeTab.url, activeTab.title || activeTab.url)
            }
          }
          return
        }
        if (matchedId === 'reload-tab') {
          const { tabs, activeTabId, navigateTab } = useBrowserStore.getState()
          const activeTab = tabs.find((t: any) => t.id === activeTabId)
          if (activeTab) {
            e.preventDefault()
            navigateTab(activeTab.url)
          }
          return
        }
        // Browser tab switching
        if (e.ctrlKey && !e.shiftKey && e.key === 'Tab') {
          const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
          if (tabs.length > 1 && activeTabId) {
            e.preventDefault()
            const idx = tabs.findIndex((t: any) => t.id === activeTabId)
            setActiveTab(tabs[(idx + 1) % tabs.length].id)
          }
          return
        }
        if (e.ctrlKey && e.shiftKey && e.key === 'Tab') {
          const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
          if (tabs.length > 1 && activeTabId) {
            e.preventDefault()
            const idx = tabs.findIndex((t: any) => t.id === activeTabId)
            setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length].id)
          }
          return
        }

        // Help modal via '?'
        if (matchedId === 'help') {
          e.preventDefault()
          const currentOpen = localStorage.getItem('arix-shortcuts-modal') === 'true'
          localStorage.setItem('arix-shortcuts-modal', String(!currentOpen))
          window.dispatchEvent(new Event('arix-shortcuts-toggle'))
          return
        }
      }

      // DevTools (F12 / Ctrl+Shift+I) — always allowed
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i')
      ) {
        e.preventDefault()
        // @ts-ignore
        window.electron?.ipcRenderer.invoke('window:toggleDevTools')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setCommandPaletteOpen, setSpotlightOpen, setActiveModule, customShortcuts])
}

// Helper exported for settings UI: validate a combo for conflicts
export function comboEquals(a: Combo, b: Combo): boolean {
  return comboToString(a) === comboToString(b)
}

export { parseCombo }
