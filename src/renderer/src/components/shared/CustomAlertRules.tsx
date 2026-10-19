import React, { useState, useEffect } from 'react'
import { Bell, Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react'

interface AlertRule {
  id: string
  name: string
  condition: 'lead_score_above' | 'lead_score_below' | 'campaign_open_rate' | 'campaign_reply_rate'
  threshold: number
  enabled: boolean
}

const STORAGE_KEY = 'arix-custom-alert-rules'

export const CustomAlertRules: React.FC = () => {
  const [rules, setRules] = useState<AlertRule[]>([])
  const [name, setName] = useState('')
  const [condition, setCondition] = useState<AlertRule['condition']>('lead_score_above')
  const [threshold, setThreshold] = useState(80)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setRules(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const persist = (next: AlertRule[]) => {
    setRules(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const addRule = () => {
    if (!name.trim()) return
    const rule: AlertRule = {
      id: `alert-${Date.now()}`,
      name: name.trim(),
      condition,
      threshold,
      enabled: true
    }
    persist([...rules, rule])
    setName('')
    setThreshold(80)
  }

  const toggleRule = (id: string) => {
    persist(rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)))
  }

  const deleteRule = (id: string) => {
    persist(rules.filter((r) => r.id !== id))
  }

  const conditionLabel = (c: AlertRule['condition']) => {
    switch (c) {
      case 'lead_score_above':
        return 'Lead Score Above'
      case 'lead_score_below':
        return 'Lead Score Below'
      case 'campaign_open_rate':
        return 'Campaign Open Rate Above'
      case 'campaign_reply_rate':
        return 'Campaign Reply Rate Above'
    }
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
        <Bell size={14} /> Custom Alert Rules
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
          placeholder="Alert name (e.g. Hot Lead Alert)"
          style={{
            padding: '8px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--arix-border)',
            borderRadius: 6,
            color: 'var(--arix-text-primary)',
            fontSize: 12,
            outline: 'none'
          }}
        />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as AlertRule['condition'])}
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
            <option value="lead_score_above">Lead Score Above</option>
            <option value="lead_score_below">Lead Score Below</option>
            <option value="campaign_open_rate">Campaign Open Rate Above</option>
            <option value="campaign_reply_rate">Campaign Reply Rate Above</option>
          </select>
          <input
            type="number"
            min={0}
            max={100}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            style={{
              width: 70,
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              fontSize: 12,
              outline: 'none'
            }}
          />
        </div>
        <button
          onClick={addRule}
          style={{
            padding: '8px 12px',
            background: 'var(--arix-accent)',
            color: 'var(--arix-on-accent)',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6
          }}
        >
          <Plus size={12} /> Add Rule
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
            <Bell size={24} style={{ opacity: 0.2, marginBottom: 8 }} />
            <p>No alert rules configured. Add rules to get notified.</p>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {rule.enabled ? (
                <CheckCircle2 size={14} color="var(--arix-success)" />
              ) : (
                <AlertTriangle size={14} color="var(--arix-text-secondary)" />
              )}
              <div>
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
                    color: 'var(--arix-text-secondary)'
                  }}
                >
                  {conditionLabel(rule.condition)} {rule.threshold}%
                </div>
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
                  color: rule.enabled ? 'var(--arix-success)' : 'var(--arix-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 10
                }}
              >
                {rule.enabled ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => deleteRule(rule.id)}
                style={{
                  padding: '4px 8px',
                  background: 'transparent',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 4,
                  color: 'var(--arix-danger)',
                  cursor: 'pointer',
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <Trash2 size={10} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
