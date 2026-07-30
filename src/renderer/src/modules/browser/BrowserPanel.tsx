import React, { useEffect, useRef, useState } from 'react'
import { AddressBar } from './AddressBar'
import { useBrowserStore } from './BrowserStore'
import { ipc } from '../../lib/ipc'
import { Book, History, Trash, Sparkles, Save, List, Play, Pause } from 'lucide-react'

export const BrowserPanel: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null)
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
    removeBookmark
  } = useBrowserStore()

  const [showSidebar, setShowSidebar] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<'bookmarks' | 'history'>('bookmarks')

  // Scraper UI States
  const [showScraper, setShowScraper] = useState(false)
  const [scraperMode, setScraperMode] = useState<'current' | 'batch'>('current')

  // Active Tab Scraping State
  const [isScrapingActive, setIsScrapingActive] = useState(false)
  const [scrapedResults, setScrapedResults] = useState<any[]>([])
  const [selectedResultIndices, setSelectedResultIndices] = useState<number[]>([])

  // Batch Scraper State
  const [batchUrlsInput, setBatchUrlsInput] = useState('')
  const [batchQueue, setBatchQueue] = useState<
    { url: string; status: 'pending' | 'completed' | 'failed'; error?: string }[]
  >([])
  const [batchStatus, setBatchStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>(
    'idle'
  )
  const [batchIndex, setBatchIndex] = useState(0)
  const [batchLogs, setBatchLogs] = useState<string[]>([])
  const [rateLimitMs, setRateLimitMs] = useState(2000)

  useEffect(() => {
    loadPersistentState()
    try {
      const saved = localStorage.getItem('browser-tabs')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.length > 0) {
          useBrowserStore.setState({ tabs: parsed, activeTabId: parsed[0].id })
          return
        }
      }
    } catch {}
    if (!tabs.length) addTab()
  }, [])

  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        ipc.updateTabBounds({
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        })
      }
    }
    update()
    const observer = new ResizeObserver(update)
    if (containerRef.current) observer.observe(containerRef.current)
    return () => {
      observer.disconnect()
      ipc.updateTabBounds({ x: 0, y: 0, width: 0, height: 0 })
    }
  }, [showSidebar, showScraper, tabs, activeTabId])

  const handleOpenLink = (url: string) => {
    navigateTab(url)
  }

  // 1. Scrape Current Tab
  const handleScrapeCurrentTab = async () => {
    setIsScrapingActive(true)
    setScrapedResults([])
    try {
      // @ts-ignore
      const rawRes = await window.electron?.ipcRenderer.invoke('browser:scrape')
      const res = Array.isArray(rawRes) ? rawRes : rawRes?.rows || []
      if (res && res.length > 0) {
        setScrapedResults(res)
        setSelectedResultIndices(res.map((_, i) => i))
      } else {
        alert('No structured LocalBusiness or schema patterns detected on this page.')
      }
    } catch (err: any) {
      console.error(err)
      alert('Extraction failed: ' + err.message)
    }
    setIsScrapingActive(false)
  }

  // 2. Save Selected Scraped Results
  const handleSaveSelectedResults = async () => {
    const selected = scrapedResults.filter((_, i) => selectedResultIndices.includes(i))
    if (selected.length === 0) return

    try {
      for (const item of selected) {
        // @ts-ignore
        const saved = await window.electron?.ipcRenderer.invoke('leads:add', {
          businessName: item.businessName || 'Scraped Business',
          website: item.website || '',
          phone: item.phone || '',
          email: item.email || '',
          category: item.category || 'Scraped Lead',
          status: 'New',
          priority: 'B'
        })

        if (saved?.id) {
          // Trigger dedupe & enrichment immediately after saving
          // @ts-ignore
          await window.electron?.ipcRenderer
            .invoke('leads:enrich', { leadId: saved.id })
            .catch(() => {})
        }
      }
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('leads:dedupe').catch(() => {})

      alert(`Successfully saved ${selected.length} leads to CRM database!`)
      setScrapedResults([])
      setSelectedResultIndices([])
    } catch (e: any) {
      console.error(e)
      alert('Failed to save: ' + e.message)
    }
  }

  // 3. Batch Scraper Execution Queue Loop
  useEffect(() => {
    if (batchStatus !== 'running') return
    if (batchIndex >= batchQueue.length) {
      setBatchStatus('completed')
      setBatchLogs((prev) => [...prev, '🎉 Batch scrape queue completed successfully.'])
      return
    }

    const currentItem = batchQueue[batchIndex]
    setBatchLogs((prev) => [
      ...prev,
      `[Queue] Processing URL (${batchIndex + 1}/${batchQueue.length}): ${currentItem.url}`
    ])

    const timer = setTimeout(async () => {
      try {
        // Navigate tab to target URL
        navigateTab(currentItem.url)

        // Wait brief delay for load
        await new Promise((resolve) => setTimeout(resolve, 2500))

        // @ts-ignore
        const rawRes = await window.electron?.ipcRenderer.invoke('browser:scrape')
        const res = Array.isArray(rawRes) ? rawRes : rawRes?.rows || []

        let savedCount = 0
        for (const item of res) {
          // @ts-ignore
          const saved = await window.electron?.ipcRenderer.invoke('leads:add', {
            businessName: item.businessName || 'Scraped Business',
            website: item.website || '',
            phone: item.phone || '',
            email: item.email || '',
            category: item.category || 'Batch Scraped',
            status: 'New',
            priority: 'B'
          })
          if (saved?.id) {
            // @ts-ignore
            await window.electron?.ipcRenderer
              .invoke('leads:enrich', { leadId: saved.id })
              .catch(() => {})
          }
          savedCount++
        }

        setBatchQueue((prev) =>
          prev.map((q, i) => (i === batchIndex ? { ...q, status: 'completed' } : q))
        )
        setBatchLogs((prev) => [
          ...prev,
          `✓ Extracted ${res.length} items from ${currentItem.url}. Saved & enriched ${savedCount} leads.`
        ])
      } catch (err: any) {
        setBatchQueue((prev) =>
          prev.map((q, i) =>
            i === batchIndex ? { ...q, status: 'failed', error: err.message } : q
          )
        )
        setBatchLogs((prev) => [...prev, `✗ Error scraping ${currentItem.url}: ${err.message}`])
      }

      setBatchIndex((prev) => prev + 1)
    }, rateLimitMs)

    return () => clearTimeout(timer)
  }, [batchStatus, batchIndex, batchQueue])

  const handleStartBatch = () => {
    const urls = batchUrlsInput
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean)
    if (urls.length === 0) return

    setBatchQueue(urls.map((url) => ({ url, status: 'pending' })))
    setBatchIndex(0)
    setBatchStatus('running')
    setBatchLogs(['Starting batch scrape sequence...'])
  }

  const handleToggleResultSelection = (idx: number) => {
    setSelectedResultIndices((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minWidth: 0,
        overflow: 'hidden',
        background: '#0d0a1b'
      }}
    >
      {/* Tab bar */}
      <div
        style={{
          display: 'flex',
          background: '#110e25',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          overflowX: 'auto',
          minWidth: 0,
          flexShrink: 0
        }}
      >
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 16px',
              background: tab.id === activeTabId ? 'rgba(255,255,255,0.04)' : 'transparent',
              color: tab.id === activeTabId ? '#fff' : 'var(--arix-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              borderRight: '1px solid rgba(255,255,255,0.08)',
              fontSize: 12,
              fontWeight: tab.id === activeTabId ? 600 : 400
            }}
          >
            <span
              style={{
                maxWidth: 120,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {tab.url}
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation()
                removeTab(tab.id)
              }}
              style={{ color: 'var(--arix-text-secondary)', cursor: 'pointer', fontSize: 10 }}
            >
              ✕
            </span>
          </div>
        ))}
      </div>

      <AddressBar onToggleSidebar={() => setShowSidebar(!showSidebar)} showSidebar={showSidebar} />

      {/* Floating Scrape Options Bar */}
      <div
        style={{
          padding: '6px 12px',
          background: '#110e25',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={handleScrapeCurrentTab}
            disabled={isScrapingActive}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              background: 'var(--arix-accent)',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              cursor: isScrapingActive ? 'not-allowed' : 'pointer',
              fontSize: 11,
              fontWeight: 600
            }}
          >
            <Sparkles size={12} /> Scrape Tab Page
          </button>
          <button
            onClick={() => setShowScraper(!showScraper)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              background: showScraper ? 'rgba(255,255,255,0.06)' : 'transparent',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11
            }}
          >
            <List size={12} /> {showScraper ? 'Hide Scraper Desk' : 'Show Scraper Desk'}
          </button>
        </div>
        <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
          Status: Active Tab Loaded
        </span>
      </div>

      <div style={{ flex: 1, display: 'flex', minWidth: 0, minHeight: 0, position: 'relative' }}>
        {/* Bookmarks & History Sidebar */}
        {showSidebar && (
          <div
            style={{
              width: 240,
              background: '#18142c',
              borderRight: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0
            }}
          >
            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                fontSize: 12
              }}
            >
              <button
                onClick={() => setSidebarTab('bookmarks')}
                style={{
                  flex: 1,
                  padding: 10,
                  background: sidebarTab === 'bookmarks' ? 'rgba(255,255,255,0.04)' : 'transparent',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <Book size={12} /> Bookmarks
              </button>
              <button
                onClick={() => setSidebarTab('history')}
                style={{
                  flex: 1,
                  padding: 10,
                  background: sidebarTab === 'history' ? 'rgba(255,255,255,0.04)' : 'transparent',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <History size={12} /> History
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
              {sidebarTab === 'bookmarks' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {bookmarks.length === 0 ? (
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--arix-text-secondary)',
                        padding: 10,
                        textAlign: 'center'
                      }}
                    >
                      No bookmarks saved
                    </div>
                  ) : (
                    bookmarks.map((b) => (
                      <div
                        key={b.url}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '4px 8px',
                          borderRadius: 4,
                          background: 'rgba(0,0,0,0.1)'
                        }}
                      >
                        <span
                          onClick={() => handleOpenLink(b.url)}
                          style={{
                            fontSize: 11,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            cursor: 'pointer',
                            flex: 1,
                            color: '#fff'
                          }}
                        >
                          {b.title}
                        </span>
                        <button
                          onClick={() => removeBookmark(b.url)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            padding: 2
                          }}
                        >
                          <Trash size={10} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: 4 }}>
                    <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                      Recent History
                    </span>
                    <button
                      onClick={clearHistory}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        fontSize: 10
                      }}
                    >
                      Clear
                    </button>
                  </div>
                  {history.length === 0 ? (
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--arix-text-secondary)',
                        padding: 10,
                        textAlign: 'center'
                      }}
                    >
                      No browsing history
                    </div>
                  ) : (
                    history.map((h, i) => (
                      <div
                        key={i}
                        onClick={() => handleOpenLink(h.url)}
                        style={{
                          fontSize: 11,
                          cursor: 'pointer',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          padding: '4px 8px',
                          borderRadius: 4,
                          background: 'rgba(0,0,0,0.1)',
                          color: '#fff'
                        }}
                      >
                        {h.url}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Real Electron Webview bounds reference container */}
        <div
          ref={containerRef}
          style={{ flex: 1, background: 'transparent', minWidth: 0, minHeight: 0 }}
        />

        {/* Scraper Control Side Panel */}
        {showScraper && (
          <div
            style={{
              width: 340,
              background: 'rgba(30, 26, 47, 0.6)',
              backdropFilter: 'blur(16px)',
              borderLeft: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              minHeight: 0
            }}
          >
            {/* Scraper Panel Header */}
            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                fontSize: 12
              }}
            >
              <button
                onClick={() => setScraperMode('current')}
                style={{
                  flex: 1,
                  padding: 12,
                  background: scraperMode === 'current' ? 'rgba(255,255,255,0.04)' : 'transparent',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                Active Extraction
              </button>
              <button
                onClick={() => setScraperMode('batch')}
                style={{
                  flex: 1,
                  padding: 12,
                  background: scraperMode === 'batch' ? 'rgba(255,255,255,0.04)' : 'transparent',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                Batch URLs Queue
              </button>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                padding: 16,
                overflowY: 'auto',
                minHeight: 0
              }}
            >
              {/* CURRENT ACTIVE EXTRACT VIEW */}
              {scraperMode === 'current' && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    height: '100%',
                    minHeight: 0
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      Scraped Listing Cards ({scrapedResults.length})
                    </span>
                    {scrapedResults.length > 0 && (
                      <button
                        onClick={handleSaveSelectedResults}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 10px',
                          background: 'var(--arix-accent)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 4,
                          cursor: 'pointer',
                          fontSize: 10,
                          fontWeight: 600
                        }}
                      >
                        <Save size={10} /> Save ({selectedResultIndices.length})
                      </button>
                    )}
                  </div>

                  <div
                    style={{
                      flex: 1,
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      border: '1px solid rgba(255,255,255,0.04)',
                      borderRadius: 8,
                      padding: 8,
                      background: 'rgba(0,0,0,0.2)'
                    }}
                  >
                    {scrapedResults.length === 0 ? (
                      <div
                        style={{
                          padding: 30,
                          textAlign: 'center',
                          fontSize: 11,
                          color: 'var(--arix-text-secondary)'
                        }}
                      >
                        No results loaded. Browse to maps page and click Scrape Tab Page.
                      </div>
                    ) : (
                      scrapedResults.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleToggleResultSelection(idx)}
                          style={{
                            padding: 10,
                            background: selectedResultIndices.includes(idx)
                              ? 'rgba(139, 92, 246, 0.1)'
                              : 'rgba(0,0,0,0.2)',
                            border: selectedResultIndices.includes(idx)
                              ? '1px solid var(--arix-accent)'
                              : '1px solid rgba(255,255,255,0.04)',
                            borderRadius: 6,
                            cursor: 'pointer',
                            display: 'flex',
                            gap: 10,
                            alignItems: 'flex-start'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={selectedResultIndices.includes(idx)}
                            onChange={() => {}}
                            style={{ marginTop: 2, cursor: 'pointer' }}
                          />
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff' }}>
                              {item.businessName}
                            </div>
                            <div
                              style={{
                                fontSize: 9,
                                color: 'var(--arix-text-secondary)',
                                marginTop: 2
                              }}
                            >
                              {item.phone || 'No phone'} | {item.category || 'Local Business'}
                            </div>
                            <div
                              style={{
                                fontSize: 9,
                                color: 'var(--arix-text-secondary)',
                                marginTop: 2,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: 200
                              }}
                            >
                              {item.website || 'No website'}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* BATCH QUEUE EXTRACT VIEW */}
              {scraperMode === 'batch' && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    height: '100%',
                    minHeight: 0
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label
                      style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                    >
                      Target URL List (One per line)
                    </label>
                    <textarea
                      value={batchUrlsInput}
                      onChange={(e) => setBatchUrlsInput(e.target.value)}
                      placeholder="e.g.&#10;https://samplewebsite.com/contact&#10;https://anotherbusiness.com/about"
                      rows={4}
                      style={{
                        padding: 8,
                        borderRadius: 6,
                        background: 'rgba(0,0,0,0.3)',
                        color: '#fff',
                        border: '1px solid rgba(255,255,255,0.08)',
                        fontSize: 11,
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        outline: 'none'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                        Interval delay (ms)
                      </label>
                      <input
                        type="number"
                        value={rateLimitMs}
                        onChange={(e) => setRateLimitMs(Number(e.target.value))}
                        style={{
                          padding: 6,
                          borderRadius: 6,
                          background: 'rgba(0,0,0,0.3)',
                          color: '#fff',
                          border: '1px solid rgba(255,255,255,0.08)',
                          fontSize: 11,
                          outline: 'none'
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                      {batchStatus === 'running' ? (
                        <button
                          onClick={() => setBatchStatus('paused')}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                            padding: 8,
                            background: '#f59e0b',
                            border: 'none',
                            color: '#fff',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: 11,
                            fontWeight: 600
                          }}
                        >
                          <Pause size={12} /> Pause Queue
                        </button>
                      ) : (
                        <button
                          onClick={handleStartBatch}
                          disabled={!batchUrlsInput.trim()}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                            padding: 8,
                            background: 'var(--arix-accent)',
                            border: 'none',
                            color: '#fff',
                            borderRadius: 6,
                            cursor: !batchUrlsInput.trim() ? 'not-allowed' : 'pointer',
                            fontSize: 11,
                            fontWeight: 600
                          }}
                        >
                          <Play size={12} /> Run Batch Job
                        </button>
                      )}
                    </div>
                  </div>

                  {batchQueue.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        flex: 1,
                        minHeight: 0
                      }}
                    >
                      {/* Batch status summary */}
                      <div
                        style={{
                          background: 'rgba(0,0,0,0.2)',
                          padding: 10,
                          borderRadius: 8,
                          border: '1px solid rgba(255,255,255,0.04)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                          Queue Index: {batchIndex}/{batchQueue.length}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            color:
                              batchStatus === 'running'
                                ? '#3b82f6'
                                : batchStatus === 'completed'
                                  ? '#22c55e'
                                  : '#f59e0b',
                            textTransform: 'capitalize'
                          }}
                        >
                          {batchStatus}
                        </span>
                      </div>

                      {/* Queue log console */}
                      <div
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          minHeight: 0
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            color: 'var(--arix-text-secondary)',
                            fontWeight: 600
                          }}
                        >
                          Crawl Activity Log
                        </span>
                        <div
                          style={{
                            flex: 1,
                            overflowY: 'auto',
                            background: '#000',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: 6,
                            padding: 8,
                            fontFamily: 'monospace',
                            fontSize: 9,
                            color: '#00ff00',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4
                          }}
                        >
                          {batchLogs.map((log, i) => (
                            <div key={i}>{log}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
