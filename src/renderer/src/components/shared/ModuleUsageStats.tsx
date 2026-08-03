import React, { useState, useEffect } from 'react'
import { BarChart3, Clock, MousePointerClick } from 'lucide-react'

interface ModuleStat {
  module: string
  timeMs: number
  visits: number
}

const STORAGE_KEY = 'arix-module-usage-stats'

export const ModuleUsageStats: React.FC = () => {
  const [stats, setStats] = useState<ModuleStat[]>([])
  const [activeModule, setActiveModule] = useState<string>('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setStats(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    const handleModuleChange = () => {
      // This would be wired to actual module changes
    }
    window.addEventListener('module-change', handleModuleChange as any)
    return () => window.removeEventListener('module-change', handleModuleChange as any)
  }, [])

  const persist = (next: ModuleStat[]) => {
    setStats(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const recordVisit = (module: string) => {
    setActiveModule(module)
    persist(
      stats.map((s) =>
        s.module === module ? { ...s, timeMs: s.timeMs + 1, visits: s.visits + 1 } : s
      )
    )
  }

  const resetStats = () => {
    persist([])
  }

  const totalTime = stats.reduce((sum, s) => sum + s.timeMs, 0)
  const totalVisits = stats.reduce((sum, s) => sum + s.visits, 0)

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    return `${hours}h ${minutes % 60}m`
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
          justifyContent: 'space-between'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <BarChart3 size={14} /> Module Usage Stats
        </span>
        <button
          onClick={resetStats}
          style={{
            padding: '4px 8px',
            background: 'transparent',
            border: '1px solid var(--arix-border)',
            borderRadius: 4,
            color: 'var(--arix-text-secondary)',
            cursor: 'pointer',
            fontSize: 10
          }}
        >
          Reset
        </button>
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
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Total Time</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            {formatTime(totalTime)}
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Total Visits</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            {totalVisits}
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
        {stats.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            <Clock size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
            <p>No usage data yet. Start navigating modules to track time.</p>
          </div>
        )}
        {stats
          .sort((a, b) => b.timeMs - a.timeMs)
          .map((stat) => (
            <div
              key={stat.module}
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                padding: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  background: 'var(--arix-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 700,
                  flexShrink: 0
                }}
              >
                {stat.module.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--arix-text-primary)',
                    textTransform: 'capitalize'
                  }}
                >
                  {stat.module}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--arix-text-secondary)',
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center'
                  }}
                >
                  <Clock size={10} />
                  {formatTime(stat.timeMs)}
                  <MousePointerClick size={10} />
                  {stat.visits} visits
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}
