import React, { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { AddressBar } from './AddressBar'
import { Bookmarks } from './Bookmarks'
import { useBrowserStore } from './BrowserStore'
import { ipc } from '../../lib/ipc'
import {
  Book,
  History,
  Trash,
  Sparkles,
  Save,
  List,
  Play,
  Pause,
  Shield,
  Globe,
  Key,
  X,
  BookOpen,
  Camera,
  Terminal,
  EyeOff
} from 'lucide-react'

interface ProxyConfig {
  enabled: boolean
  host: string
  port: string
  username: string
  password: string
  protocol: 'http' | 'socks5'
}

interface SessionConfig {
  id: string
  label: string
  proxy: ProxyConfig
  cookies: string
  userAgent: string
}

const DEFAULT_PROXY: ProxyConfig = {
  enabled: false,
  host: '',
  port: '',
  username: '',
  password: '',
  protocol: 'http'
}

export const BrowserPanel: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const tabRestoreStartedRef = useRef(false)
  const {
    tabs,
    activeTabId,
    setActiveTab,
    removeTab,
    addTab,
    bookmarks,
    history,
    navigateTab,
    clearHistory,
    loadPersistentState,
    removeBookmark,
    tabGroups,
    saveTabGroup,
    restoreTabGroup
  } = useBrowserStore()
  const activeTab = tabs.find((t) => t.id === activeTabId)

  const [showSidebar, setShowSidebar] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<'bookmarks' | 'history' | 'sessions'>('bookmarks')

  // Session Isolation
  const [sessions, setSessions] = useState<SessionConfig[]>([
    {
      id: 'default',
      label: 'Default Session',
      proxy: DEFAULT_PROXY,
      cookies: '',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    },
    {
      id: 'session-2',
      label: 'Account B',
      proxy: {
        enabled: true,
        host: '185.220.101.1',
        port: '8080',
        username: '',
        password: '',
        protocol: 'http'
      },
      cookies: '',
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
    }
  ])
  const [activeSessionId, setActiveSessionId] = useState('default')
  const [showSessionModal, setShowSessionModal] = useState(false)

  useEffect(() => {
    // Configure all sessions on the main process
    sessions.forEach((s) => {
      // @ts-ignore
      window.electron?.ipcRenderer.invoke('session:configure', {
        profileId: s.id,
        config: { proxy: s.proxy, userAgent: s.userAgent }
      })
    })
  }, [sessions])
  const [editSession, setEditSession] = useState<SessionConfig | null>(null)

  // Scraper UI States
  const [showScraper, setShowScraper] = useState(false)
  const [scraperMode, setScraperMode] = useState<'maps' | 'batch'>('maps')
  const [isScrapingActive, setIsScrapingActive] = useState(false)
  const [scrapedResults, setScrapedResults] = useState<any[]>([])
  const [selectedResultIndices, setSelectedResultIndices] = useState<number[]>([])
  const [batchUrlsInput, setBatchUrlsInput] = useState('')
  const [batchStatus, setBatchStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>(
    'idle'
  )
  const [batchLogs, setBatchLogs] = useState<string[]>([])
  const [rateLimitMs, setRateLimitMs] = useState(2000)
  const [autoScrapeTotal, setAutoScrapeTotal] = useState(0)
  const [autoScrapeRound, setAutoScrapeRound] = useState(0)
  const [autoScrapeStatus, setAutoScrapeStatus] = useState<
    'idle' | 'running' | 'captcha' | 'completed'
  >('idle')
  const [autoScrapeLog, setAutoScrapeLog] = useState<string[]>([])
  const [scraperUseUniversal, setScraperUseUniversal] = useState(false)
  const [scraperMaxRounds, setScraperMaxRounds] = useState(20)

  useEffect(() => {
    loadPersistentState()

    // Guards against React StrictMode's mount→cleanup→mount dev cycle (and any
    // other remount) re-running this restore and creating a second, orphaned
    // set of native WebContentsView tabs that nothing ever destroys — each one
    // keeps rendering/executing JS in the main process indefinitely. Both the
    // in-flight flag and the "tabs already exist" check are needed: the flag
    // covers the synchronous double-invoke, the tabs.length check covers any
    // later remount after the first restore already populated the store.
    if (tabRestoreStartedRef.current || tabs.length > 0) return
    tabRestoreStartedRef.current = true

    const restoreSavedTabs = async () => {
      try {
        const saved = localStorage.getItem('browser-tabs')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed.length > 0) {
            // Saved tabs only describe renderer-side state — the underlying
            // native WebContentsView is gone on every fresh launch, so each
            // one must be recreated via ipc.createTab or navigation silently
            // no-ops against a tab id nothing in the main process owns.
            const restored: typeof parsed = []
            for (const t of parsed) {
              const id = await ipc.createTab(t.url, t.profileId || 'default')
              restored.push({ ...t, id })
            }
            useBrowserStore.setState({ tabs: restored, activeTabId: restored[0].id })
            if (restored[0]) ipc.activateTab(restored[0].id)
            return true
          }
        }
      } catch (e) {
        console.error('Failed to restore browser tabs:', e)
      }
      return false
    }

    // Deliberately no auto-addTab() fallback here. The Browser panel is part of
    // the default workspace layout, so mounting it used to spawn a google.com
    // WebContentsView on every launch — a full native browser view burning CPU
    // rendering a page nobody asked for, even for users who never open Browser.
    // With no tabs the panel shows its empty state and the user opens one
    // explicitly via "+ Tab" or the address bar.
    restoreSavedTabs()

    // Listen to download events
    let downloadToastId: string | undefined
    // @ts-ignore
    const onProgress = (_, data: { filename: string; percent: number }) => {
      const msg = `Downloading ${data.filename}: ${Math.round(data.percent)}%`
      if (!downloadToastId) {
        downloadToastId = toast.loading(msg)
      } else {
        toast.loading(msg, { id: downloadToastId })
      }
    }

    // @ts-ignore
    const onDone = (_, data: { filename: string; state: string }) => {
      if (downloadToastId) {
        toast.dismiss(downloadToastId)
        downloadToastId = undefined
      }
      if (data.state === 'completed') {
        toast.success(`Download finished: ${data.filename}`)
      } else {
        toast.error(`Download failed/cancelled: ${data.filename}`)
      }
    }

    // Auto-scraper live progress events from main process
    // @ts-ignore
    const onScrapeProgress = (_, data: any) => {
      if (data.status === 'started') {
        setAutoScrapeTotal(0)
        setAutoScrapeRound(0)
        setAutoScrapeStatus('running')
        setAutoScrapeLog(['🚀 Auto-scraper started...'])
      } else if (data.status === 'running') {
        setAutoScrapeTotal(data.totalSaved)
        setAutoScrapeRound(data.round)
        setAutoScrapeStatus('running')
        if (data.roundSaved > 0) {
          setAutoScrapeLog((prev) => [
            ...prev.slice(-50),
            `Round ${data.round}: +${data.roundSaved} new leads (${data.rowsFound} found, ${data.totalSaved} total)`
          ])
        }
      } else if (data.status === 'captcha') {
        setAutoScrapeStatus('captcha')
        setAutoScrapeLog((prev) => [
          ...prev.slice(-50),
          '⚠️ CAPTCHA detected! Please solve it in the browser.'
        ])
      } else if (data.status === 'completed') {
        setAutoScrapeStatus('completed')
        setIsScrapingActive(false)
        setAutoScrapeLog((prev) => [
          ...prev.slice(-50),
          `✅ Done! ${data.totalSaved} leads saved in ${data.round} rounds.`
        ])
        toast.success(`Auto-scrape complete! ${data.totalSaved} leads saved to CRM.`)
      } else if (data.status === 'nextPage') {
        setAutoScrapeLog((prev) => [...prev.slice(-50), `📄 Navigating to next page...`])
      } else if (data.status === 'error') {
        setAutoScrapeLog((prev) => [...prev.slice(-50), `❌ Error: ${data.message}`])
      }
    }

    // @ts-ignore
    window.electron?.ipcRenderer.on('download:progress', onProgress)
    // @ts-ignore
    window.electron?.ipcRenderer.on('download:done', onDone)
    // @ts-ignore
    window.electron?.ipcRenderer.on('browser:scrapeProgress', onScrapeProgress)

    return () => {
      // @ts-ignore
      window.electron?.ipcRenderer.removeListener('download:progress', onProgress)
      // @ts-ignore
      window.electron?.ipcRenderer.removeListener('download:done', onDone)
      // @ts-ignore
      window.electron?.ipcRenderer.removeListener('browser:scrapeProgress', onScrapeProgress)
    }
  }, [])

  useEffect(() => {
    let animationFrameId: number
    const update = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const activeTab = tabs.find((t) => t.id === activeTabId)
        if (activeTab?.error) {
          ipc.updateTabBounds({ x: 0, y: 0, width: 0, height: 0 })
        } else {
          ipc.updateTabBounds({
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height)
          })
        }
      }
    }
    const throttledUpdate = () => {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = requestAnimationFrame(update)
    }
    throttledUpdate()
    const observer = new ResizeObserver(throttledUpdate)
    if (containerRef.current) observer.observe(containerRef.current)
    window.addEventListener('resize', throttledUpdate)
    return () => {
      cancelAnimationFrame(animationFrameId)
      observer.disconnect()
      window.removeEventListener('resize', throttledUpdate)
      ipc.updateTabBounds({ x: 0, y: 0, width: 0, height: 0 })
    }
  }, [showSidebar, showScraper, tabs, activeTabId])

  const handleOpenLink = (url: string) => navigateTab(url)

  const handleStartAutoScrape = async () => {
    if (!activeTabId) {
      toast.error('Open a browser tab first')
      return
    }
    setIsScrapingActive(true)
    setAutoScrapeTotal(0)
    setAutoScrapeRound(0)
    setAutoScrapeStatus('running')
    setAutoScrapeLog(['🚀 Starting auto-scraper...'])
    try {
      await (window as any).electron?.ipcRenderer.invoke('browser:autoScrape', {
        maxRounds: scraperMaxRounds,
        delayMs: rateLimitMs,
        useUniversal: scraperUseUniversal
      })
    } catch (err: any) {
      toast.error('Auto-scrape failed: ' + err.message)
      setIsScrapingActive(false)
      setAutoScrapeStatus('idle')
    }
  }

  const handleStopAutoScrape = async () => {
    await (window as any).electron?.ipcRenderer.invoke('browser:stopAutoScrape')
    setIsScrapingActive(false)
    setAutoScrapeStatus('idle')
    setAutoScrapeLog((prev) => [...prev, '⏹️ Stopped by user.'])
  }

  const handleScrapeCurrentTab = async () => {
    setIsScrapingActive(true)
    setScrapedResults([])
    try {
      const rawRes = await (window as any).electron?.ipcRenderer.invoke('browser:scrape')
      const res = Array.isArray(rawRes) ? rawRes : rawRes?.rows || []
      if (res?.length > 0) {
        setScrapedResults(res)
        setSelectedResultIndices(res.map((_: any, i: number) => i))
      } else toast.error('No structured LocalBusiness or schema patterns detected.')
    } catch (err: any) {
      toast.error('Extraction failed: ' + err.message)
    }
    setIsScrapingActive(false)
  }

  const handleSaveSelectedResults = async () => {
    const selected = scrapedResults.filter((_, i) => selectedResultIndices.includes(i))
    if (!selected.length) return
    try {
      for (const item of selected) {
        await (window as any).electron?.ipcRenderer.invoke('leads:add', {
          businessName: item.businessName || 'Scraped Business',
          website: item.website || '',
          email: item.email || '',
          phone: item.phone || '',
          address: item.address || '',
          category: item.category || '',
          leadSource: 'browser-scrape'
        })
      }
      toast.success(`${selected.length} lead(s) saved to CRM!`)
      setScrapedResults([])
      setSelectedResultIndices([])
    } catch (err: any) {
      toast.error('Save failed: ' + err.message)
    }
  }

  const startBatchScraper = async () => {
    const urls = batchUrlsInput
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean)
    if (!urls.length) return
    setBatchStatus('running')
    setBatchLogs([`Starting batch crawl of ${urls.length} URLs...`])
    let succeeded = 0
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i]
      setBatchLogs((prev) => [...prev, `[${i + 1}/${urls.length}] Scraping: ${url}`])
      try {
        await ipc.navigateTab(activeTabId!, url)
        await new Promise((r) => setTimeout(r, rateLimitMs))
        succeeded++
        setBatchLogs((prev) => [...prev, `✓ Completed: ${url}`])
      } catch (err: any) {
        setBatchLogs((prev) => [...prev, `✗ Failed: ${url} — ${err.message}`])
      }
    }
    setBatchStatus('completed')
    setBatchLogs((prev) => [...prev, `Batch complete! ${succeeded}/${urls.length} succeeded.`])
  }

  const activeSession = sessions.find((s) => s.id === activeSessionId)

  const handleSaveSession = () => {
    if (!editSession) return
    setSessions((prev) =>
      prev.some((s) => s.id === editSession.id)
        ? prev.map((s) => (s.id === editSession.id ? editSession : s))
        : [...prev, editSession]
    )
    setShowSessionModal(false)
    setEditSession(null)
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--arix-bg-2)',
        overflow: 'hidden'
      }}
    >
      {/* Tab Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: 'var(--arix-surface-tint)',
          borderBottom: '1px solid var(--arix-border)',
          padding: '6px 8px',
          gap: 4,
          overflowX: 'auto',
          flexShrink: 0
        }}
      >
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 6,
              background: tab.id === activeTabId ? 'rgba(255,255,255,0.08)' : 'transparent',
              cursor: 'pointer',
              minWidth: 120,
              maxWidth: 200,
              border:
                tab.id === activeTabId ? '1px solid var(--arix-border)' : '1px solid transparent',
              transition: 'all 0.15s',
              flexShrink: 0
            }}
          >
            <Globe size={11} color="var(--arix-text-secondary)" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: 11,
                color:
                  tab.id === activeTabId
                    ? 'var(--arix-text-primary)'
                    : 'var(--arix-text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flex: 1
              }}
            >
              {tab.title || tab.url || 'New Tab'}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation()
                removeTab(tab.id)
              }}
              style={{
                width: 14,
                height: 14,
                borderRadius: 3,
                border: 'none',
                background: 'transparent',
                color: 'var(--arix-text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                padding: 0
              }}
            >
              <X size={10} />
            </button>
          </div>
        ))}
        <button
          onClick={() => addTab('https://google.com', activeSessionId)}
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            border: '1px solid var(--arix-border)',
            background: 'transparent',
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            fontSize: 16
          }}
        >
          +
        </button>

        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0
          }}
        >
          {tabGroups.length > 0 && (
            <select
              onChange={(e) => {
                if (e.target.value) restoreTabGroup(e.target.value)
              }}
              defaultValue=""
              style={{
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--arix-border)',
                color: 'var(--arix-text-primary)',
                fontSize: 10,
                borderRadius: 4,
                padding: '3px 6px',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="" disabled>
                Restore Tab Group...
              </option>
              {tabGroups.map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => {
              const name = prompt('Enter a name for this tab group:')
              if (name) {
                saveTabGroup(name)
                toast.success(`Saved tab group "${name}"`)
              }
            }}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'var(--arix-text-secondary)',
              fontSize: 10,
              padding: '3px 8px',
              borderRadius: 4,
              cursor: 'pointer'
            }}
          >
            Save Group
          </button>
        </div>
      </div>

      {/* Address Bar + Session Indicator */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 10px',
          background: 'var(--arix-surface-tint)',
          borderBottom: '1px solid var(--arix-border)',
          flexShrink: 0
        }}
      >
        <AddressBar
          onToggleSidebar={() => setShowSidebar(!showSidebar)}
          showSidebar={showSidebar}
        />
        {/* Session Badge */}
        <button
          onClick={() => {
            setShowSidebar(true)
            setSidebarTab('sessions')
          }}
          title={`Session: ${activeSession?.label}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 10px',
            background: activeSession?.proxy.enabled
              ? 'rgba(34,197,94,0.1)'
              : 'rgba(255,255,255,0.05)',
            border: `1px solid ${activeSession?.proxy.enabled ? 'rgba(34,197,94,0.3)' : 'var(--arix-border)'}`,
            color: activeSession?.proxy.enabled
              ? 'var(--arix-success)'
              : 'var(--arix-text-secondary)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 10,
            fontWeight: 600,
            flexShrink: 0
          }}
        >
          <Shield size={11} /> {activeSession?.proxy.enabled ? 'PROXY ON' : 'NO PROXY'}
        </button>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            title="Save Page as Lead (CRM)"
            onClick={async () => {
              toast.loading('Scraping current page...', { id: 'quick-saver' })
              try {
                const rawRes = await (window as any).electron?.ipcRenderer.invoke('browser:scrape')
                const res = Array.isArray(rawRes) ? rawRes : rawRes?.rows || []
                if (res?.length > 0) {
                  let savedCount = 0
                  for (const item of res) {
                    await (window as any).electron?.ipcRenderer.invoke('leads:add', {
                      businessName: item.businessName || 'Scraped Business',
                      website: item.website || '',
                      email: item.email || '',
                      phone: item.phone || '',
                      address: item.address || '',
                      category: item.category || '',
                      leadSource: 'browser-scrape'
                    })
                    savedCount++
                  }
                  toast.success(`Successfully saved ${savedCount} lead(s) to CRM!`, {
                    id: 'quick-saver'
                  })
                } else {
                  toast.error('No structured business details found on this page.', {
                    id: 'quick-saver'
                  })
                }
              } catch (e: any) {
                toast.error('Saver failed: ' + e.message, { id: 'quick-saver' })
              }
            }}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid rgba(245,158,11,0.4)',
              background: 'rgba(245,158,11,0.1)',
              color: 'var(--arix-warning)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 4
            }}
          >
            <Sparkles size={13} />
          </button>
          <button
            title="Reader Mode"
            onClick={async () => {
              try {
                // @ts-ignore
                await window.electron?.ipcRenderer.invoke('browser:readerMode')
                toast.success('Reader Mode activated')
              } catch (e: any) {
                toast.error('Failed to start Reader Mode: ' + e.message)
              }
            }}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid var(--arix-border)',
              background: 'transparent',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 4
            }}
          >
            <BookOpen size={13} />
          </button>
          <button
            title="Take Screenshot & Save to Assets"
            onClick={async () => {
              try {
                // @ts-ignore
                const res = await window.electron?.ipcRenderer.invoke('browser:screenshot')
                if (res.success) {
                  toast.success(`Screenshot saved to assets: ${res.filename}`)
                } else {
                  toast.error('Screenshot failed: ' + res.error)
                }
              } catch (e: any) {
                toast.error('Screenshot error: ' + e.message)
              }
            }}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '1px solid var(--arix-border)',
              background: 'transparent',
              color: 'var(--arix-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 4
            }}
          >
            <Camera size={13} />
          </button>
          {[
            {
              icon: Terminal,
              label: 'DevTools',
              action: async () => {
                if (!activeTabId) return
                // @ts-ignore
                const res = await window.electron?.ipcRenderer.invoke('tab:toggleDevTools', {
                  id: activeTabId
                })
                if (res?.success) toast.success(res.opened ? 'DevTools Opened' : 'DevTools Closed')
                else if (res?.error) toast.error(res.error)
              }
            },
            {
              icon: EyeOff,
              label: 'Incognito Tab',
              action: () => {
                addTab('https://google.com', 'incognito')
              }
            },
            { icon: Book, label: 'Bookmarks', tab: 'bookmarks' as const },
            { icon: History, label: 'History', tab: 'history' as const },
            { icon: Key, label: 'Sessions', tab: 'sessions' as const },
            { icon: List, label: 'Scraper', action: () => setShowScraper(!showScraper) }
          ].map((btn) => {
            const Icon = btn.icon
            return (
              <button
                key={btn.label}
                title={btn.label}
                onClick={() => {
                  if (btn.action) {
                    btn.action()
                  } else {
                    setShowSidebar(true)
                    setSidebarTab(btn.tab!)
                  }
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: '1px solid var(--arix-border)',
                  background: 'transparent',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Icon size={13} />
              </button>
            )
          })}
        </div>
      </div>

      {activeTab?.loading && (
        <div
          style={{
            height: 2,
            background: 'rgba(255,255,255,0.05)',
            position: 'relative',
            overflow: 'hidden',
            flexShrink: 0
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: '100%',
              background: 'var(--arix-accent)',
              width: '100%',
              animation: 'browserProgress 1.5s infinite linear',
              transformOrigin: 'left'
            }}
          />
          <style>{`
            @keyframes browserProgress {
              0% { transform: translateX(-100%) scaleX(0.1); }
              50% { transform: translateX(-30%) scaleX(0.4); }
              100% { transform: translateX(100%) scaleX(0.1); }
            }
          `}</style>
        </div>
      )}

      {/* Main Browser Area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        {/* Sidebar */}
        {showSidebar && (
          <div
            style={{
              width: 280,
              borderRight: '1px solid var(--arix-border)',
              background: 'var(--arix-surface-tint)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 4,
                padding: 8,
                borderBottom: '1px solid var(--arix-border)'
              }}
            >
              {(['bookmarks', 'history', 'sessions'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setSidebarTab(t)}
                  style={{
                    flex: 1,
                    padding: '5px 0',
                    borderRadius: 6,
                    border: 'none',
                    background: sidebarTab === t ? 'var(--arix-accent)' : 'transparent',
                    color: 'var(--arix-on-accent)',
                    cursor: 'pointer',
                    fontSize: 10,
                    fontWeight: 600,
                    textTransform: 'capitalize'
                  }}
                >
                  {t}
                </button>
              ))}
              <button
                onClick={() => setShowSidebar(false)}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 6,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
              {/* BOOKMARKS */}
              {sidebarTab === 'bookmarks' && <Bookmarks onSelectUrl={handleOpenLink} />}

              {/* HISTORY */}
              {sidebarTab === 'history' && (
                <>
                  <button
                    onClick={clearHistory}
                    style={{
                      width: '100%',
                      padding: '6px 0',
                      marginBottom: 8,
                      background: 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.2)',
                      color: 'var(--arix-danger)',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 10,
                      fontWeight: 600
                    }}
                  >
                    Clear History
                  </button>
                  {history.length === 0 ? (
                    <div
                      style={{
                        padding: 16,
                        color: 'var(--arix-text-secondary)',
                        fontSize: 12,
                        textAlign: 'center'
                      }}
                    >
                      No history
                    </div>
                  ) : (
                    history.slice(0, 30).map((h: any) => (
                      <div
                        key={h.id}
                        onClick={() => handleOpenLink(h.url)}
                        style={{
                          padding: '7px 4px',
                          borderBottom: '1px solid rgba(255,255,255,0.04)',
                          cursor: 'pointer'
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--arix-text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {h.title || h.url}
                        </div>
                        <div
                          style={{ fontSize: 9, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                        >
                          {new Date(h.visitedAt).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {/* SESSIONS */}
              {sidebarTab === 'sessions' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    onClick={() => {
                      setEditSession({
                        id: `session-${Date.now()}`,
                        label: 'New Session',
                        proxy: DEFAULT_PROXY,
                        cookies: '',
                        userAgent: 'Mozilla/5.0'
                      })
                      setShowSessionModal(true)
                    }}
                    style={{
                      width: '100%',
                      padding: '7px 0',
                      background: 'var(--arix-accent)',
                      border: 'none',
                      color: 'var(--arix-on-accent)',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  >
                    + New Session
                  </button>
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => setActiveSessionId(session.id)}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        border: `1px solid ${activeSessionId === session.id ? 'var(--arix-accent)' : 'rgba(255,255,255,0.08)'}`,
                        background:
                          activeSessionId === session.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                        cursor: 'pointer'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 4
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--arix-text-primary)'
                          }}
                        >
                          {session.label}
                        </span>
                        {activeSessionId === session.id && (
                          <span
                            style={{
                              fontSize: 8,
                              padding: '1px 5px',
                              borderRadius: 3,
                              background: 'var(--arix-accent)',
                              color: 'var(--arix-on-accent)',
                              fontWeight: 700
                            }}
                          >
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                        {session.proxy.enabled ? (
                          <span style={{ color: 'var(--arix-success)' }}>
                            🔒 Proxy: {session.proxy.host}:{session.proxy.port}
                          </span>
                        ) : (
                          'No proxy'
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditSession({ ...session })
                          setShowSessionModal(true)
                        }}
                        style={{
                          marginTop: 6,
                          padding: '3px 8px',
                          background: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: 'var(--arix-text-secondary)',
                          borderRadius: 4,
                          cursor: 'pointer',
                          fontSize: 9
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Browser View Area */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minWidth: 0
          }}
        >
          <div
            ref={containerRef}
            style={{
              flex: 1,
              background: 'var(--arix-bg)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {activeTab?.error ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column',
                  gap: 16,
                  color: 'var(--arix-text-primary)',
                  background: 'var(--arix-bg-2)',
                  padding: 24,
                  textAlign: 'center'
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: 'rgba(239, 68, 68, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--arix-danger)',
                    marginBottom: 8
                  }}
                >
                  <Globe size={32} />
                </div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Failed to load page</h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--arix-text-secondary)',
                    maxWidth: 400
                  }}
                >
                  {activeTab.error ||
                    'The server at this address is not responding or the URL is invalid.'}
                </p>
                <button
                  onClick={() => navigateTab(activeTab.url)}
                  style={{
                    padding: '8px 16px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: 'var(--arix-on-accent)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: 600,
                    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.4)'
                  }}
                >
                  Retry Connection
                </button>
              </div>
            ) : (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column',
                  gap: 12,
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <Globe size={48} style={{ opacity: 0.2 }} />
                <span style={{ fontSize: 14, opacity: 0.4 }}>Browser renders here in Electron</span>
                <span style={{ fontSize: 11, opacity: 0.3 }}>
                  Use the address bar above to navigate
                </span>
              </div>
            )}
          </div>

          {/* Scraper Panel */}
          {showScraper && (
            <div
              style={{
                height: 280,
                borderTop: '1px solid var(--arix-border)',
                background: 'var(--arix-surface-tint)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                flexShrink: 0
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 4,
                  padding: '8px 12px',
                  borderBottom: '1px solid var(--arix-border)',
                  alignItems: 'center'
                }}
              >
                <Sparkles size={13} color="var(--arix-accent)" />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                  Scraper
                </span>
                <div style={{ display: 'flex', gap: 4, marginLeft: 12 }}>
                  {(['maps', 'batch'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setScraperMode(m)}
                      style={{
                        padding: '3px 10px',
                        borderRadius: 5,
                        border:
                          scraperMode === m
                            ? '1px solid var(--arix-accent)'
                            : '1px solid rgba(255,255,255,0.1)',
                        background: scraperMode === m ? 'var(--arix-accent)' : 'transparent',
                        color: 'var(--arix-on-accent)',
                        cursor: 'pointer',
                        fontSize: 10,
                        fontWeight: 600,
                        textTransform: 'capitalize'
                      }}
                    >
                      {m === 'maps' ? '🗺️ Auto-Scrape' : '📋 Batch'}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowScraper(false)}
                  style={{
                    marginLeft: 'auto',
                    background: 'none',
                    border: 'none',
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  ✕
                </button>
              </div>
              <div style={{ flex: 1, overflow: 'hidden', padding: 12, display: 'flex', gap: 12 }}>
                {scraperMode === 'maps' ? (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {/* Controls row */}
                    <div
                      style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
                    >
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 10,
                          color: 'var(--arix-text-secondary)',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={scraperUseUniversal}
                          onChange={(e) => setScraperUseUniversal(e.target.checked)}
                          style={{ accentColor: 'var(--arix-accent)' }}
                        />
                        Universal mode (any site)
                      </label>
                      <div
                        style={{
                          display: 'flex',
                          gap: 4,
                          alignItems: 'center',
                          marginLeft: 'auto'
                        }}
                      >
                        <span
                          style={{
                            fontSize: 9,
                            color: 'var(--arix-text-secondary)',
                            textTransform: 'uppercase'
                          }}
                        >
                          Quick Targets:
                        </span>
                        {[
                          {
                            label: '🏪 Dentists & Clinics',
                            q: 'https://www.google.com/maps/search/dentists+and+clinics'
                          },
                          {
                            label: '🛠️ Contractors & Plumbers',
                            q: 'https://www.google.com/maps/search/plumbers+and+contractors'
                          },
                          {
                            label: '🍽️ Restaurants & Cafes',
                            q: 'https://www.google.com/maps/search/restaurants+and+cafes'
                          },
                          {
                            label: '💇 Salons & Spas',
                            q: 'https://www.google.com/maps/search/salons+and+spas'
                          }
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            onClick={() => navigateTab(preset.q)}
                            style={{
                              padding: '2px 6px',
                              background: 'rgba(255,255,255,0.05)',
                              border: '1px solid var(--arix-border)',
                              borderRadius: 4,
                              color: 'var(--arix-text-primary)',
                              fontSize: 9,
                              cursor: 'pointer'
                            }}
                            title={`Search ${preset.label} on Maps`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          Rounds:
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={scraperMaxRounds}
                          onChange={(e) => setScraperMaxRounds(Number(e.target.value))}
                          style={{
                            width: 55,
                            padding: '3px 6px',
                            background: 'rgba(255,255,255,0.05)',
                            border: '1px solid var(--arix-border)',
                            color: 'var(--arix-text-primary)',
                            borderRadius: 4,
                            fontSize: 10,
                            outline: 'none'
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          Delay(ms):
                        </span>
                        <input
                          type="number"
                          min={500}
                          max={10000}
                          value={rateLimitMs}
                          onChange={(e) => setRateLimitMs(Number(e.target.value))}
                          style={{
                            width: 65,
                            padding: '3px 6px',
                            background: 'rgba(255,255,255,0.05)',
                            border: '1px solid var(--arix-border)',
                            color: 'var(--arix-text-primary)',
                            borderRadius: 4,
                            fontSize: 10,
                            outline: 'none'
                          }}
                        />
                      </div>
                      {!isScrapingActive ? (
                        <button
                          onClick={handleStartAutoScrape}
                          style={{
                            padding: '5px 14px',
                            background: 'linear-gradient(135deg, var(--arix-success), #16a34a)',
                            border: 'none',
                            color: 'var(--arix-on-accent)',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <Play size={11} /> Run Scraper
                        </button>
                      ) : (
                        <button
                          onClick={handleStopAutoScrape}
                          style={{
                            padding: '5px 14px',
                            background: 'rgba(239,68,68,0.2)',
                            border: '1px solid rgba(239,68,68,0.4)',
                            color: 'var(--arix-danger)',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <Pause size={11} /> Stop
                        </button>
                      )}
                    </div>

                    {/* Live stats bar */}
                    {autoScrapeStatus !== 'idle' && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 14,
                          alignItems: 'center',
                          padding: '6px 10px',
                          background:
                            autoScrapeStatus === 'captcha'
                              ? 'rgba(245,158,11,0.1)'
                              : 'rgba(34,197,94,0.08)',
                          border: `1px solid ${autoScrapeStatus === 'captcha' ? 'rgba(245,158,11,0.3)' : 'rgba(34,197,94,0.2)'}`,
                          borderRadius: 6
                        }}
                      >
                        <div
                          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                        >
                          <span
                            style={{
                              fontSize: 18,
                              fontWeight: 800,
                              color: 'var(--arix-success)',
                              lineHeight: 1
                            }}
                          >
                            {autoScrapeTotal}
                          </span>
                          <span
                            style={{
                              fontSize: 8,
                              color: 'var(--arix-text-secondary)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px'
                            }}
                          >
                            Leads Saved
                          </span>
                        </div>
                        <div
                          style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.08)' }}
                        />
                        <div
                          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                        >
                          <span
                            style={{
                              fontSize: 18,
                              fontWeight: 800,
                              color: 'var(--arix-accent-2)',
                              lineHeight: 1
                            }}
                          >
                            {autoScrapeRound}
                          </span>
                          <span
                            style={{
                              fontSize: 8,
                              color: 'var(--arix-text-secondary)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px'
                            }}
                          >
                            Round
                          </span>
                        </div>
                        <div
                          style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.08)' }}
                        />
                        <span
                          style={{
                            fontSize: 10,
                            color:
                              autoScrapeStatus === 'captcha'
                                ? 'var(--arix-warning)'
                                : autoScrapeStatus === 'completed'
                                  ? 'var(--arix-success)'
                                  : 'var(--arix-text-secondary)'
                          }}
                        >
                          {autoScrapeStatus === 'captcha'
                            ? '⚠️ CAPTCHA — solve in browser'
                            : autoScrapeStatus === 'completed'
                              ? '✅ Complete'
                              : '⏳ Scraping...'}
                        </span>
                      </div>
                    )}

                    {/* Log console */}
                    <div
                      style={{
                        flex: 1,
                        overflowY: 'auto',
                        background: 'rgba(0,0,0,0.4)',
                        borderRadius: 6,
                        padding: 8,
                        fontFamily: 'monospace',
                        fontSize: 9,
                        color: 'var(--arix-success)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2
                      }}
                    >
                      {autoScrapeLog.length === 0 ? (
                        <div
                          style={{
                            color: 'rgba(255,255,255,0.2)',
                            textAlign: 'center',
                            paddingTop: 12
                          }}
                        >
                          Navigate to Google Maps (or any site) and click Run Scraper
                        </div>
                      ) : (
                        autoScrapeLog.map((line, i) => (
                          <div
                            key={i}
                            style={{
                              color: line.startsWith('⚠️')
                                ? 'var(--arix-warning)'
                                : line.startsWith('❌')
                                  ? 'var(--arix-danger)'
                                  : line.startsWith('✅')
                                    ? 'var(--arix-success)'
                                    : 'var(--arix-success)'
                            }}
                          >
                            {line}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ flex: 1, display: 'flex', gap: 10 }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <textarea
                        value={batchUrlsInput}
                        onChange={(e) => setBatchUrlsInput(e.target.value)}
                        placeholder="Paste URLs, one per line..."
                        style={{
                          flex: 1,
                          resize: 'none',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          color: 'var(--arix-text-primary)',
                          borderRadius: 6,
                          padding: 8,
                          fontSize: 10,
                          outline: 'none',
                          fontFamily: 'monospace'
                        }}
                      />
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          Delay:
                        </span>
                        <input
                          type="number"
                          value={rateLimitMs}
                          onChange={(e) => setRateLimitMs(Number(e.target.value))}
                          style={{
                            width: 70,
                            padding: '4px 6px',
                            background: 'rgba(255,255,255,0.05)',
                            border: '1px solid var(--arix-border)',
                            color: 'var(--arix-text-primary)',
                            borderRadius: 4,
                            fontSize: 10,
                            outline: 'none'
                          }}
                        />
                        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          ms
                        </span>
                        {batchStatus === 'idle' || batchStatus === 'completed' ? (
                          <button
                            onClick={startBatchScraper}
                            style={{
                              padding: '5px 10px',
                              background: 'var(--arix-accent)',
                              border: 'none',
                              color: 'var(--arix-on-accent)',
                              borderRadius: 5,
                              cursor: 'pointer',
                              fontSize: 10,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                          >
                            <Play size={10} /> Start
                          </button>
                        ) : (
                          <button
                            onClick={() => setBatchStatus('paused')}
                            style={{
                              padding: '5px 10px',
                              background: 'var(--arix-warning)',
                              border: 'none',
                              color: 'var(--arix-on-accent)',
                              borderRadius: 5,
                              cursor: 'pointer',
                              fontSize: 10,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                          >
                            <Pause size={10} /> Pause
                          </button>
                        )}
                      </div>
                    </div>
                    <div
                      style={{
                        flex: 1,
                        overflowY: 'auto',
                        background: 'var(--arix-bg)',
                        borderRadius: 6,
                        padding: 8,
                        fontFamily: 'monospace',
                        fontSize: 9,
                        color: 'var(--arix-success)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3
                      }}
                    >
                      {batchLogs.map((log, i) => (
                        <div key={i}>{log}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Session Edit Modal */}
      {showSessionModal && editSession && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100
          }}
        >
          <div
            style={{
              background: 'var(--arix-elevated-solid)',
              border: '1px solid var(--arix-border)',
              borderRadius: 16,
              padding: 24,
              width: 480,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              maxHeight: '80vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 16,
                  fontWeight: 700,
                  color: 'var(--arix-text-primary)'
                }}
              >
                Session Configuration
              </h3>
              <button
                onClick={() => {
                  setShowSessionModal(false)
                  setEditSession(null)
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 16
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                SESSION LABEL
              </label>
              <input
                value={editSession.label}
                onChange={(e) => setEditSession({ ...editSession, label: e.target.value })}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 12,
                  outline: 'none'
                }}
              />
            </div>
            <div
              style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                  🔒 Proxy Settings
                </span>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11,
                    color: 'var(--arix-text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={editSession.proxy.enabled}
                    onChange={(e) =>
                      setEditSession({
                        ...editSession,
                        proxy: { ...editSession.proxy, enabled: e.target.checked }
                      })
                    }
                    style={{ accentColor: 'var(--arix-accent)' }}
                  />
                  Enable Proxy
                </label>
              </div>
              {editSession.proxy.enabled && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px', gap: 8 }}>
                  <input
                    value={editSession.proxy.host}
                    onChange={(e) =>
                      setEditSession({
                        ...editSession,
                        proxy: { ...editSession.proxy, host: e.target.value }
                      })
                    }
                    placeholder="Proxy host (e.g. 185.220.101.1)"
                    style={{
                      padding: '7px 10px',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid var(--arix-border)',
                      color: 'var(--arix-text-primary)',
                      borderRadius: 6,
                      fontSize: 11,
                      outline: 'none'
                    }}
                  />
                  <input
                    value={editSession.proxy.port}
                    onChange={(e) =>
                      setEditSession({
                        ...editSession,
                        proxy: { ...editSession.proxy, port: e.target.value }
                      })
                    }
                    placeholder="Port"
                    style={{
                      padding: '7px 10px',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid var(--arix-border)',
                      color: 'var(--arix-text-primary)',
                      borderRadius: 6,
                      fontSize: 11,
                      outline: 'none'
                    }}
                  />
                  <input
                    value={editSession.proxy.username}
                    onChange={(e) =>
                      setEditSession({
                        ...editSession,
                        proxy: { ...editSession.proxy, username: e.target.value }
                      })
                    }
                    placeholder="Username (optional)"
                    style={{
                      padding: '7px 10px',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid var(--arix-border)',
                      color: 'var(--arix-text-primary)',
                      borderRadius: 6,
                      fontSize: 11,
                      outline: 'none'
                    }}
                  />
                  <input
                    value={editSession.proxy.password}
                    type="password"
                    onChange={(e) =>
                      setEditSession({
                        ...editSession,
                        proxy: { ...editSession.proxy, password: e.target.value }
                      })
                    }
                    placeholder="Password"
                    style={{
                      padding: '7px 10px',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid var(--arix-border)',
                      color: 'var(--arix-text-primary)',
                      borderRadius: 6,
                      fontSize: 11,
                      outline: 'none'
                    }}
                  />
                </div>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
                CUSTOM USER AGENT
              </label>
              <input
                value={editSession.userAgent}
                onChange={(e) => setEditSession({ ...editSession, userAgent: e.target.value })}
                style={{
                  padding: '8px 12px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-primary)',
                  borderRadius: 8,
                  fontSize: 11,
                  outline: 'none'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowSessionModal(false)
                  setEditSession(null)
                }}
                style={{
                  padding: '8px 16px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  color: 'var(--arix-text-secondary)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSession}
                style={{
                  padding: '8px 18px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                Save Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
