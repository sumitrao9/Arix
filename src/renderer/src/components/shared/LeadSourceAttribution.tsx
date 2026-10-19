import React, { useState, useEffect } from 'react'
import { Globe, Tag, Filter } from 'lucide-react'

interface SourceStat {
  source: string
  count: number
  color: string
}

/* eslint-disable no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues to tell lead sources apart at a glance */
const SOURCES = [
  { id: 'manual', label: 'Manual Entry', color: '#3b82f6' },
  { id: 'chrome-extension', label: 'Chrome Extension', color: '#22c55e' },
  { id: 'google-maps', label: 'Google Maps', color: '#ef4444' },
  { id: 'browser-scrape', label: 'Browser Scrape', color: '#f59e0b' },
  { id: 'csv-import', label: 'CSV Import', color: '#a855f7' },
  { id: 'api', label: 'API / Webhook', color: '#06b6d4' }
]
/* eslint-enable no-restricted-syntax */

const STORAGE_KEY = 'arix-lead-source-stats'

export const LeadSourceAttribution: React.FC = () => {
  const [stats, setStats] = useState<SourceStat[]>([])
  const [filterSource, setFilterSource] = useState<string>('all')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setStats(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const persist = (next: SourceStat[]) => {
    setStats(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const recordSource = (source: string) => {
    persist(stats.map((s) => (s.source === source ? { ...s, count: s.count + 1 } : s)))
  }

  const totalLeads = stats.reduce((sum, s) => sum + s.count, 0)
  const filtered = filterSource === 'all' ? stats : stats.filter((s) => s.source === filterSource)

  const getSourceLabel = (id: string) => {
    return SOURCES.find((s) => s.id === id)?.label || id
  }

  const getSourceColor = (id: string) => {
    return SOURCES.find((s) => s.id === id)?.color || 'var(--arix-text-tertiary)'
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 6
        }}
      >
        <Globe size={14} /> Lead Source Attribution
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center'
        }}
      >
        <Filter size={12} color="var(--arix-text-secondary)" />
        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value)}
          style={{
            flex: 1,
            padding: '8px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            fontSize: 12,
            outline: 'none'
          }}
        >
          <option value="all">All Sources</option>
          {SOURCES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 12,
          padding: '10px 12px',
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Total Leads</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            {totalLeads}
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Sources</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            {stats.length}
          </div>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}
      >
        {filtered.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            <Tag size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
            <p>No source data yet. Leads will be tracked as they are added.</p>
          </div>
        )}
        {filtered.map((stat) => {
          const source = SOURCES.find((s) => s.id === stat.source)
          const percentage = totalLeads > 0 ? Math.round((stat.count / totalLeads) * 100) : 0
          return (
            <div
              key={stat.source}
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--arix-text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: stat.color || getSourceColor(stat.source)
                    }}
                  />
                  {source?.label || stat.source}
                </div>
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {stat.count} leads ({percentage}%)
                </span>
              </div>
              <div
                style={{
                  height: 4,
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: 2,
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${percentage}%`,
                    background: stat.color || getSourceColor(stat.source),
                    borderRadius: 2,
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
