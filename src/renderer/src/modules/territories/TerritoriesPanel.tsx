import React, { useState, useEffect } from 'react'
import { MapPin, Users, Trophy, AlertTriangle, Plus, Trash2 } from 'lucide-react'

interface Territory {
  id: string
  name: string
  region: string
  rep: string
  quota: number
  current: number
}

interface RepStats {
  name: string
  closed: number
  revenue: number
  rank: number
}

const TERRITORIES_KEY = 'arix-territories'
const REP_STATS_KEY = 'arix-rep-stats'

const REGIONS = [
  'North America',
  'Europe',
  'Asia Pacific',
  'Latin America',
  'Middle East',
  'Africa'
]

export const TerritoriesPanel: React.FC = () => {
  const [territories, setTerritories] = useState<Territory[]>([])
  const [repStats, setRepStats] = useState<RepStats[]>([])
  const [name, setName] = useState('')
  const [region, setRegion] = useState(REGIONS[0])
  const [rep, setRep] = useState('')
  const [quota, setQuota] = useState(10000)

  useEffect(() => {
    try {
      const rawTerr = localStorage.getItem(TERRITORIES_KEY)
      if (rawTerr) setTerritories(JSON.parse(rawTerr))
      const rawStats = localStorage.getItem(REP_STATS_KEY)
      if (rawStats) setRepStats(JSON.parse(rawStats))
    } catch {
      // ignore
    }
  }, [])

  const persistTerritories = (next: Territory[]) => {
    setTerritories(next)
    localStorage.setItem(TERRITORIES_KEY, JSON.stringify(next))
  }

  const persistRepStats = (next: RepStats[]) => {
    setRepStats(next)
    localStorage.setItem(REP_STATS_KEY, JSON.stringify(next))
  }

  const addTerritory = () => {
    if (!name.trim() || !rep.trim()) return
    const territory: Territory = {
      id: `terr-${Date.now()}`,
      name: name.trim(),
      region,
      rep: rep.trim(),
      quota,
      current: 0
    }
    persistTerritories([...territories, territory])
    setName('')
    setRep('')
    setQuota(10000)
  }

  const removeTerritory = (id: string) => {
    persistTerritories(territories.filter((t) => t.id !== id))
  }

  const updateProgress = (id: string, current: number) => {
    persistTerritories(
      territories.map((t) => (t.id === id ? { ...t, current: Math.min(current, t.quota) } : t))
    )
  }

  const totalQuota = territories.reduce((sum, t) => sum + t.quota, 0)
  const totalCurrent = territories.reduce((sum, t) => sum + t.current, 0)
  const coverageGaps = territories.filter((t) => t.current < t.quota * 0.5)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}
      >
        <MapPin size={18} /> Territory & Quota Management
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 12
        }}
      >
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12
          }}
        >
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Total Quota</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            ${totalQuota.toLocaleString()}
          </div>
        </div>
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12
          }}
        >
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Current Revenue</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
            ${totalCurrent.toLocaleString()}
          </div>
        </div>
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12
          }}
        >
          <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>Coverage Gaps</div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: coverageGaps.length > 0 ? 'var(--arix-warning)' : 'var(--arix-success)'
            }}
          >
            {coverageGaps.length}
          </div>
        </div>
      </div>

      <div
        style={{
          background: 'var(--arix-bg-surface)',
          border: '1px solid var(--arix-border)',
          borderRadius: 8,
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10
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
          <Plus size={14} /> Add Territory
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Territory name"
            style={{
              flex: 1,
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={rep}
            onChange={(e) => setRep(e.target.value)}
            placeholder="Assigned rep"
            style={{
              flex: 1,
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <input
            type="number"
            min={0}
            value={quota}
            onChange={(e) => setQuota(Number(e.target.value))}
            placeholder="Quota"
            style={{
              width: 100,
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <button
            onClick={addTerritory}
            style={{
              padding: '8px 12px',
              background: 'var(--arix-accent)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600
            }}
          >
            Add
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {territories.length === 0 && (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)'
            }}
          >
            <MapPin size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
            <p>No territories defined. Add territories to manage quotas and coverage.</p>
          </div>
        )}

        {territories.map((territory) => {
          const progress = territory.quota > 0 ? (territory.current / territory.quota) * 100 : 0
          return (
            <div
              key={territory.id}
              style={{
                background: 'var(--arix-bg-surface)',
                border: '1px solid var(--arix-border)',
                borderRadius: 8,
                padding: 12
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {territory.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {territory.region} • {territory.rep}
                  </div>
                </div>
                <button
                  onClick={() => removeTerritory(territory.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--arix-danger)',
                    cursor: 'pointer',
                    padding: 2
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div
                style={{
                  height: 6,
                  background: 'rgba(255,255,255,0.08)',
                  borderRadius: 3,
                  overflow: 'hidden',
                  marginBottom: 6
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(progress, 100)}%`,
                    background:
                      progress >= 100
                        ? 'var(--arix-success)'
                        : progress >= 50
                          ? 'var(--arix-warning)'
                          : 'var(--arix-danger)',
                    borderRadius: 3
                  }}
                />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)'
                }}
              >
                <span>
                  ${territory.current.toLocaleString()} / ${territory.quota.toLocaleString()}
                </span>
                <span>{progress.toFixed(1)}%</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
