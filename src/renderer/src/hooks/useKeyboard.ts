import { useEffect } from 'react'
import { useUIStore } from '../stores/ui.store'
import { useBrowserStore } from '../modules/browser/BrowserStore'

export function useKeyboard() {
  const {
    setCommandPaletteOpen,
    commandPaletteOpen,
    setSpotlightOpen,
    setQuickOpenOpen,
    quickOpenOpen,
    setActiveModule
  } = useUIStore() as any

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Command Palette (Ctrl+K)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(!commandPaletteOpen)
      }
      // Toggle Quick Open (Ctrl/Cmd+P)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        setQuickOpenOpen(!quickOpenOpen)
      }
      // Toggle Spotlight Search (Ctrl/Cmd+Space)
      if ((e.ctrlKey || e.metaKey) && e.key === ' ') {
        e.preventDefault()
        setSpotlightOpen(true)
      }
      // Close Quick Open & Spotlight
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false)
        setQuickOpenOpen(false)
        setSpotlightOpen(false)
      }
      // Workspace Navigation (Ctrl+1 to Ctrl+9)
      if (e.ctrlKey || e.metaKey) {
        if (e.key === '1') setActiveModule('home')
        if (e.key === '2') setActiveModule('email-accounts')
        if (e.key === '3') setActiveModule('leads')
        if (e.key === '4') setActiveModule('campaigns')
        if (e.key === '5') setActiveModule('discovery')
        if (e.key === '6') setActiveModule('enrichment')
        if (e.key === '7') setActiveModule('automations')
        if (e.key === '8') setActiveModule('jobs')
        if (e.key === '9') setActiveModule('browser')
      }

      // Global shortcut commands
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        // @ts-ignore
        window.electron?.ipcRenderer.invoke('imap:syncAll')
      }

      // Help Modal Trigger via '?' key
      if (e.key === '?' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault()
        const currentOpen = localStorage.getItem('arix-shortcuts-modal') === 'true'
        localStorage.setItem('arix-shortcuts-modal', String(!currentOpen))
        window.dispatchEvent(new Event('arix-shortcuts-toggle'))
      }
      // Toggle DevTools (F12 or Ctrl+Shift+I)
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i')
      ) {
        e.preventDefault()
        // @ts-ignore
        window.electron?.ipcRenderer.invoke('window:toggleDevTools')
      }
      // Bookmark current page (Ctrl+D)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        const { tabs, activeTabId, addBookmark, bookmarks } = useBrowserStore.getState()
        const activeTab = tabs.find((t) => t.id === activeTabId)
        if (activeTab) {
          e.preventDefault()
          if (!bookmarks.some((b) => b.url === activeTab.url)) {
            addBookmark(activeTab.url, activeTab.title || activeTab.url)
          }
        }
      }
      // Reload current tab (Ctrl+R / F5)
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r') || e.key === 'F5') {
        const { tabs, activeTabId, navigateTab } = useBrowserStore.getState()
        const activeTab = tabs.find((t) => t.id === activeTabId)
        if (activeTab) {
          e.preventDefault()
          navigateTab(activeTab.url)
        }
      }
      // Next tab (Ctrl+Tab or Ctrl+PageDown)
      if ((e.ctrlKey && e.key === 'Tab' && !e.shiftKey) || (e.ctrlKey && e.key === 'PageDown')) {
        const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
        if (tabs.length > 1 && activeTabId) {
          e.preventDefault()
          const idx = tabs.findIndex((t) => t.id === activeTabId)
          const nextIdx = (idx + 1) % tabs.length
          setActiveTab(tabs[nextIdx].id)
        }
      }
      // Prev tab (Ctrl+Shift+Tab or Ctrl+PageUp)
      if ((e.ctrlKey && e.shiftKey && e.key === 'Tab') || (e.ctrlKey && e.key === 'PageUp')) {
        const { tabs, activeTabId, setActiveTab } = useBrowserStore.getState()
        if (tabs.length > 1 && activeTabId) {
          e.preventDefault()
          const idx = tabs.findIndex((t) => t.id === activeTabId)
          const prevIdx = (idx - 1 + tabs.length) % tabs.length
          setActiveTab(tabs[prevIdx].id)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [commandPaletteOpen, quickOpenOpen])
}
