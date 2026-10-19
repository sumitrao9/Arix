import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { Search, Clock, Play, Loader2, Filter, Save } from 'lucide-react'

export const DiscoveryPanel: React.FC = () => {
  const [domain, setDomain] = useState('')
  const [source, setSource] = useState('google')
  const [niche, setNiche] = useState('')
  const [location, setLocation] = useState('')
  const [minRating, setMinRating] = useState('0')
  const [minReviews, setMinReviews] = useState('0')
  const [dedupeOnSave, setDedupeOnSave] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [crawlPlan, setCrawlPlan] = useState<any | null>(null)

  // Scraped results list for selection
  const [discoveredLeads, setDiscoveredLeads] = useState<any[]>([])
  const [selectedLeadIndices, setSelectedLeadIndices] = useState<number[]>([])

  const [crawlProgress, setCrawlProgress] = useState<{
    status: 'idle' | 'running' | 'completed' | 'failed'
    progress: number
    logs: string[]
  }>({
    status: 'idle',
    progress: 0,
    logs: []
  })

  const handlePlanCrawl = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!domain) return
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('crawler:plan', { domain })
      setCrawlPlan(res)
      setDiscoveredLeads([])
      setSelectedLeadIndices([])

      setCrawlProgress({
        status: 'idle',
        progress: 0,
        logs: [
          `Crawl planned successfully for domain: ${res.domain}`,
          `Source configured: ${source.toUpperCase()}`,
          `Filters: Min Rating ${minRating}★, Min Reviews ${minReviews}`,
          `Found ${res.totalUrls} allowed URLs based on robots.txt and sitemaps.`,
          'Ready to execute. Click "Start Discovery Crawl" to begin.'
        ]
      })
    } catch (err: any) {
      toast.error('Failed to plan crawl: ' + err.message)
    }
    setIsLoading(false)
  }

  const handleStartCrawl = async () => {
    if (!crawlPlan) return
    setCrawlProgress((prev) => ({
      ...prev,
      status: 'running',
      progress: 0,
      logs: [...prev.logs, 'Initializing discovery crawler worker...', 'Starting page requests...']
    }))

    try {
      // @ts-ignore
      const result = await window.electron?.ipcRenderer.invoke('crawler:crawl', {
        plan: crawlPlan,
        options: {
          minRating: parseFloat(minRating),
          minReviews: parseFloat(minReviews),
          niche: niche || undefined,
          location: location || undefined,
          maxPages: crawlPlan.urls.length
        }
      })

      setDiscoveredLeads(result.leads || [])
      setSelectedLeadIndices((result.leads || []).map((_: any, i: number) => i))

      setCrawlProgress((prev) => ({
        status:
          result.status === 'success'
            ? 'completed'
            : result.status === 'partial'
              ? 'completed'
              : 'failed',
        progress: 100,
        logs: [
          ...prev.logs,
          `Crawl completed. Status: ${result.status}`,
          `URLs crawled: ${result.urlsCrawled}`,
          `Leads found: ${result.leadsFound}`,
          ...(result.error ? [`Errors: ${result.error}`] : [])
        ]
      }))

      if (result.status === 'failed') {
        toast.error('Crawl failed: ' + (result.error || 'Unknown error'))
      } else {
        toast.success(`Crawl complete! Found ${result.leadsFound} leads.`)
      }
    } catch (err: any) {
      setCrawlProgress((prev) => ({
        ...prev,
        status: 'failed',
        progress: 100,
        logs: [...prev.logs, `Error: ${err.message}`]
      }))
      toast.error('Crawl failed: ' + err.message)
    }
  }

  const handleSaveDiscovered = async () => {
    const leadsToSave = discoveredLeads.filter((_, i) => selectedLeadIndices.includes(i))
    if (leadsToSave.length === 0) {
      toast.error('No leads selected.')
      return
    }

    try {
      let savedCount = 0
      let skippedCount = 0

      let existingLeads: any[] = []
      if (dedupeOnSave) {
        // @ts-ignore
        existingLeads = (await window.electron?.ipcRenderer.invoke('leads:list')) || []
      }

      for (const lead of leadsToSave) {
        const isDuplicate =
          dedupeOnSave &&
          existingLeads.some(
            (el) =>
              el.website?.toLowerCase().includes(lead.website.toLowerCase()) ||
              el.email?.toLowerCase() === lead.email.toLowerCase()
          )

        if (isDuplicate) {
          skippedCount++
          continue
        }

        // @ts-ignore
        await window.electron?.ipcRenderer.invoke('leads:add', {
          businessName: lead.businessName,
          website: lead.website,
          phone: lead.phone,
          email: lead.email,
          address: lead.address,
          category: niche || 'Discovered Lead',
          rating: lead.rating.toString(),
          reviewCount: lead.reviewCount,
          leadSource: 'google-maps'
        })
        savedCount++
      }

      toast.success(
        `Saved ${savedCount} leads to CRM${skippedCount > 0 ? ` (skipped ${skippedCount} duplicate${skippedCount === 1 ? '' : 's'})` : ''}`
      )
      setDiscoveredLeads([])
      setSelectedLeadIndices([])
      setCrawlPlan(null)
      setDomain('')
    } catch (e: any) {
      console.error(e)
      toast.error('Error saving leads: ' + e.message)
    }
  }

  const toggleSelectLead = (idx: number) => {
    setSelectedLeadIndices((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    )
  }

  return (
    <div
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 20,
        overflow: 'hidden',
        color: 'var(--arix-text-primary)',
        background:
          'linear-gradient(to bottom, var(--arix-surface-tint) 0%, var(--arix-bg-2) 100%)',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div style={{ flexShrink: 0 }}>
        <h1
          style={{
            margin: 0,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '-0.5px',
            background:
              'linear-gradient(90deg, var(--arix-text-primary) 0%, var(--arix-text-secondary) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          Discovery & Crawler
        </h1>
        <span
          style={{
            fontSize: 12,
            color: 'var(--arix-text-secondary)',
            marginTop: 4,
            display: 'block'
          }}
        >
          Search maps niches, sitemaps, and automatically extract verified emails
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.2fr 1.8fr',
          gap: 20,
          minHeight: 0
        }}
      >
        {/* Left Form Panel */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            background: 'rgba(30, 26, 47, 0.4)',
            backdropFilter: 'blur(16px)',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: 20,
            overflowY: 'auto'
          }}
        >
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Discovery Settings</h3>

          <form
            onSubmit={handlePlanCrawl}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}>
                Target Search Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: 'rgba(0,0,0,0.3)',
                  color: 'var(--arix-text-primary)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: 12,
                  outline: 'none'
                }}
              >
                <option value="google">Google Maps</option>
                <option value="bing">Bing Maps</option>
                <option value="yelp">Yelp</option>
                <option value="yellowpages">YellowPages</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}>
                Domain URL / Target Website
              </label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="e.g. acme.com"
                required
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: 'rgba(0,0,0,0.3)',
                  color: 'var(--arix-text-primary)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label
                  style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                >
                  Keyword / Niche
                </label>
                <input
                  type="text"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="e.g. Dentists"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.2)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label
                  style={{ fontSize: 11, color: 'var(--arix-text-secondary)', fontWeight: 500 }}
                >
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Dallas, TX"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.2)',
                    color: 'var(--arix-text-primary)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 12,
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* Filters */}
            <div
              style={{
                background: 'rgba(0,0,0,0.2)',
                padding: 12,
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.04)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--arix-text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Filter size={12} /> Filters
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    Min Rating
                  </label>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(e.target.value)}
                    style={{
                      padding: 6,
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 11
                    }}
                  >
                    <option value="0">Any Rating</option>
                    <option value="3">3.0+★</option>
                    <option value="4">4.0+★</option>
                    <option value="4.5">4.5+★</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    Min Reviews
                  </label>
                  <input
                    type="number"
                    value={minReviews}
                    onChange={(e) => setMinReviews(e.target.value)}
                    placeholder="0"
                    style={{
                      padding: 6,
                      borderRadius: 6,
                      background: 'rgba(0,0,0,0.3)',
                      color: 'var(--arix-text-primary)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: 11,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Deduplication checkbox */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <input
                type="checkbox"
                id="dedupeOnSave"
                checked={dedupeOnSave}
                onChange={(e) => setDedupeOnSave(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <label
                htmlFor="dedupeOnSave"
                style={{ cursor: 'pointer', color: 'var(--arix-text-secondary)' }}
              >
                Deduplicate on save (skip existing leads)
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '10px',
                background: 'var(--arix-accent)',
                border: 'none',
                color: 'var(--arix-on-accent)',
                borderRadius: 8,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}{' '}
              Plan Discovery Job
            </button>
          </form>

          {crawlPlan && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                background: 'rgba(0,0,0,0.2)',
                padding: 16,
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.04)',
                fontSize: 12
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span style={{ fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                  Planned Job Parameters
                </span>
                <span
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(34,197,94,0.1)',
                    color: 'var(--arix-success)',
                    fontWeight: 600
                  }}
                >
                  READY
                </span>
              </div>
              <div>
                <strong>Urls allowed:</strong> {crawlPlan.totalUrls}
              </div>
              <div>
                <strong>Crawl delay:</strong> {crawlPlan.crawlDelay}ms
              </div>
              {crawlProgress.status === 'idle' && (
                <button
                  onClick={handleStartCrawl}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '8px',
                    background: 'var(--arix-accent)',
                    border: 'none',
                    color: 'var(--arix-on-accent)',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                >
                  <Play size={12} /> Start Discovery Crawl
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Output Panel */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            background: 'rgba(30, 26, 47, 0.6)',
            backdropFilter: 'blur(16px)',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: 20,
            minHeight: 0
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3
              style={{
                margin: 0,
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--arix-text-primary)'
              }}
            >
              Discovered Results
            </h3>
            {discoveredLeads.length > 0 && crawlProgress.status === 'completed' && (
              <button
                onClick={handleSaveDiscovered}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  background: 'var(--arix-accent)',
                  border: 'none',
                  color: 'var(--arix-on-accent)',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                <Save size={12} /> Save Selected ({selectedLeadIndices.length})
              </button>
            )}
          </div>

          {discoveredLeads.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--arix-text-secondary)',
                gap: 8,
                padding: 40
              }}
            >
              <Clock size={32} style={{ opacity: 0.4 }} />
              <div style={{ fontSize: 12 }}>No discovery results loaded</div>
              <div style={{ fontSize: 10 }}>Configure settings and plan/run a discovery crawl.</div>
            </div>
          ) : (
            <div
              style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}
            >
              {/* Progress bar */}
              {crawlProgress.status !== 'idle' && (
                <div
                  style={{
                    background: 'rgba(0,0,0,0.2)',
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      marginBottom: 6
                    }}
                  >
                    <span style={{ color: 'var(--arix-text-primary)' }}>
                      {crawlProgress.status === 'running' ? 'Crawling pages...' : 'Crawl Completed'}
                    </span>
                    <span style={{ color: 'var(--arix-text-secondary)' }}>
                      {crawlProgress.progress}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 4,
                      background: 'rgba(255,255,255,0.06)',
                      borderRadius: 2,
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${crawlProgress.progress}%`,
                        background: 'var(--arix-accent)',
                        transition: 'width 0.3s'
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Selection list */}
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                {discoveredLeads.map((lead, idx) => (
                  <div
                    key={idx}
                    onClick={() => toggleSelectLead(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 12,
                      background: selectedLeadIndices.includes(idx)
                        ? 'rgba(139, 92, 246, 0.1)'
                        : 'rgba(0,0,0,0.2)',
                      border: selectedLeadIndices.includes(idx)
                        ? '1px solid var(--arix-accent)'
                        : '1px solid rgba(255,255,255,0.04)',
                      borderRadius: 8,
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedLeadIndices.includes(idx)}
                      onChange={() => {}}
                      style={{ cursor: 'pointer' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div
                        style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}
                      >
                        {lead.businessName}
                      </div>
                      <div
                        style={{ fontSize: 10, color: 'var(--arix-text-secondary)', marginTop: 2 }}
                      >
                        {lead.website} | {lead.phone} | {lead.rating}★ ({lead.reviewCount} reviews)
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
