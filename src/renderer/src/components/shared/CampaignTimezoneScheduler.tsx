import React, { useState, useEffect } from 'react'
import { Clock, Globe, Calendar, ArrowRight } from 'lucide-react'

interface TimeSlot {
  id: string
  label: string
  hour: number
  minute: number
  timezone: string
}

interface CampaignScheduleRule {
  id: string
  name: string
  timezone: string
  hour: number
  minute: number
  enabled: boolean
}

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney'
]

const STORAGE_KEY = 'arix-campaign-timezone-rules'

export const CampaignTimezoneScheduler: React.FC = () => {
  const [rules, setRules] = useState<CampaignScheduleRule[]>([])
  const [name, setName] = useState('')
  const [timezone, setTimezone] = useState(COMMON_TIMEZONES[0])
  const [hour, setHour] = useState(9)
  const [minute, setMinute] = useState(0)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        setRules(JSON.parse(raw))
      }
    } catch {
      // ignore
    }
  }, [])

  const persist = (next: CampaignScheduleRule[]) => {
    setRules(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const addRule = () => {
    if (!name.trim()) return
    const rule: CampaignScheduleRule = {
      id: `tz-${Date.now()}`,
      name: name.trim(),
      timezone,
      hour,
      minute,
      enabled: true
    }
    persist([...rules, rule])
    setName('')
    setHour(9)
    setMinute(0)
  }

  const toggleRule = (id: string) => {
    persist(rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)))
  }

  const removeRule = (id: string) => {
    persist(rules.filter((r) => r.id !== id))
  }

  const formatTime = (h: number, m: number) => {
    const ampm = h >= 12 ? 'PM' : 'AM'
    const hh = h % 12 || 12
    const mm = m.toString().padStart(2, '0')
    return `${hh}:${mm} ${ampm}`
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
        <Clock size={14} /> Timezone Scheduler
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
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Rule name (e.g. US Morning)"
          style={{
            padding: '8px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: '#fff',
            fontSize: 12,
            outline: 'none'
          }}
        />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Globe size={14} color="var(--arix-text-secondary)" />
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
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
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Calendar size={14} color="var(--arix-text-secondary)" />
          <input
            type="number"
            min={0}
            max={23}
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            style={{
              width: 60,
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <span style={{ color: 'var(--arix-text-secondary)' }}>:</span>
          <input
            type="number"
            min={0}
            max={59}
            value={minute}
            onChange={(e) => setMinute(Number(e.target.value))}
            style={{
              width: 60,
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              outline: 'none'
            }}
          />
          <span style={{ fontSize: 11, color: 'var(--arix-text-secondary)' }}>
            {formatTime(hour, minute)}
          </span>
        </div>
        <button
          onClick={addRule}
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
          Add Rule
        </button>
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
        {rules.length === 0 && (
          <div
            style={{
              padding: 16,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)',
              fontSize: 11
            }}
          >
            No timezone rules yet. Add rules to schedule sends by recipient local time.
          </div>
        )}
        {rules.map((rule) => (
          <div
            key={rule.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: `1px solid ${rule.enabled ? 'var(--arix-accent)' : 'var(--arix-border)'}`,
              borderRadius: 6,
              padding: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              opacity: rule.enabled ? 1 : 0.6
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--arix-text-primary)'
                }}
              >
                {rule.name}
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--arix-text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <Globe size={10} />
                {rule.timezone.replace('_', ' ')} <ArrowRight size={10} />
                {formatTime(rule.hour, rule.minute)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => toggleRule(rule.id)}
                style={{
                  padding: '4px 8px',
                  background: rule.enabled ? 'rgba(34,197,94,0.15)' : 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: rule.enabled ? '#22c55e' : 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 10
                }}
              >
                {rule.enabled ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => removeRule(rule.id)}
                style={{
                  padding: '4px 8px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: '#ef4444',
                  cursor: 'pointer',
                  fontSize: 10
                }}
              >
                Del
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
