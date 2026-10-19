import React, { useState, useEffect } from 'react'
import {
  FileText,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2
} from 'lucide-react'

interface Contract {
  id: string
  leadName: string
  value: number
  startDate: string
  renewalDate: string
  status: 'active' | 'expiring' | 'expired'
  type: 'monthly' | 'quarterly' | 'annual'
}

interface SubscriptionMetric {
  mrr: number
  arr: number
  churnRate: number
  expansionRevenue: number
}

const CONTRACTS_KEY = 'arix-contracts'
const METRICS_KEY = 'arix-subscription-metrics'

export const ContractsPanel: React.FC = () => {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [metrics, setMetrics] = useState<SubscriptionMetric>({
    mrr: 0,
    arr: 0,
    churnRate: 0,
    expansionRevenue: 0
  })
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [leadName, setLeadName] = useState('')
  const [value, setValue] = useState(0)
  const [startDate, setStartDate] = useState('')
  const [renewalDate, setRenewalDate] = useState('')
  const [type, setType] = useState<Contract['type']>('monthly')

  useEffect(() => {
    try {
      const rawContracts = localStorage.getItem(CONTRACTS_KEY)
      if (rawContracts) setContracts(JSON.parse(rawContracts))
      const rawMetrics = localStorage.getItem(METRICS_KEY)
      if (rawMetrics) setMetrics(JSON.parse(rawMetrics))
    } catch {
      // ignore
    }
  }, [])

  const persistContracts = (next: Contract[]) => {
    setContracts(next)
    localStorage.setItem(CONTRACTS_KEY, JSON.stringify(next))
  }

  const persistMetrics = (next: SubscriptionMetric) => {
    setMetrics(next)
    localStorage.setItem(METRICS_KEY, JSON.stringify(next))
  }

  const addContract = () => {
    if (!leadName.trim() || !startDate || !renewalDate || value <= 0) return
    const contract: Contract = {
      id: `contract-${Date.now()}`,
      leadName: leadName.trim(),
      value,
      startDate,
      renewalDate,
      status: 'active',
      type
    }
    persistContracts([...contracts, contract])
    recalculateMetrics([...contracts, contract])
    setLeadName('')
    setValue(0)
    setStartDate('')
    setRenewalDate('')
    setIsFormOpen(false)
  }

  const recalculateMetrics = (contractList: Contract[]) => {
    const activeContracts = contractList.filter((c) => c.status === 'active')
    const mrr = activeContracts.reduce((sum, c) => {
      if (c.type === 'monthly') return sum + c.value
      if (c.type === 'quarterly') return sum + c.value / 3
      return sum + c.value / 12
    }, 0)
    const arr = mrr * 12
    const expansionRevenue = activeContracts.reduce((sum, c) => sum + c.value * 0.1, 0)
    persistMetrics({
      mrr,
      arr,
      churnRate: 2.5,
      expansionRevenue
    })
  }

  const deleteContract = (id: string) => {
    const next = contracts.filter((c) => c.id !== id)
    persistContracts(next)
    recalculateMetrics(next)
  }

  const expiringContracts = contracts.filter((c) => {
    const renewal = new Date(c.renewalDate)
    const now = new Date()
    const daysUntil = (renewal.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    return daysUntil > 0 && daysUntil < 30
  })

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
        <FileText size={18} /> Contract & Subscription Tracking
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12
        }}
      >
        {[
          {
            label: 'MRR',
            value: `$${metrics.mrr.toFixed(0)}`,
            icon: <DollarSign size={14} />,
            color: 'var(--arix-success)'
          },
          {
            label: 'ARR',
            value: `$${metrics.arr.toFixed(0)}`,
            icon: <TrendingUp size={14} />,
            color: 'var(--arix-info)'
          },
          {
            label: 'Churn Rate',
            value: `${metrics.churnRate.toFixed(1)}%`,
            icon: <AlertTriangle size={14} />,
            color: 'var(--arix-warning)'
          },
          {
            label: 'Expansion',
            value: `$${metrics.expansionRevenue.toFixed(0)}`,
            icon: <TrendingUp size={14} />,
            color: '#a855f7'
          }
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: stat.color }}>
              {stat.icon}
              <span style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                {stat.label}
              </span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--arix-text-primary)' }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {expiringContracts.length > 0 && (
        <div
          style={{
            background: 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.3)',
            borderRadius: 8,
            padding: 12
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--arix-warning)',
              marginBottom: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <AlertTriangle size={14} /> {expiringContracts.length} contracts expiring soon
          </div>
          {expiringContracts.map((c) => (
            <div
              key={c.id}
              style={{
                fontSize: 11,
                color: 'var(--arix-text-secondary)',
                padding: '4px 0'
              }}
            >
              {c.leadName} - renews {new Date(c.renewalDate).toLocaleDateString()}
            </div>
          ))}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
          Active Contracts ({contracts.length})
        </div>
        <button
          onClick={() => setIsFormOpen(true)}
          style={{
            padding: '6px 12px',
            background: 'var(--arix-accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <Plus size={12} /> New Contract
        </button>
      </div>

      {isFormOpen && (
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
            value={leadName}
            onChange={(e) => setLeadName(e.target.value)}
            placeholder="Lead / Company name"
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
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="number"
              min={0}
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              placeholder="Value"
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
              value={type}
              onChange={(e) => setType(e.target.value as Contract['type'])}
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
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="annual">Annual</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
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
              type="date"
              value={renewalDate}
              onChange={(e) => setRenewalDate(e.target.value)}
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
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              onClick={() => setIsFormOpen(false)}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                color: 'var(--arix-text-secondary)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11
              }}
            >
              Cancel
            </button>
            <button
              onClick={addContract}
              style={{
                padding: '6px 12px',
                background: 'var(--arix-accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              Add Contract
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {contracts.length === 0 && (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              color: 'var(--arix-text-secondary)'
            }}
          >
            <FileText size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
            <p>No contracts yet. Add contracts to track renewals and MRR.</p>
          </div>
        )}

        {contracts.map((contract) => (
          <div
            key={contract.id}
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                {contract.leadName}
              </div>
              <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                ${contract.value.toLocaleString()} • {contract.type} • Renews:{' '}
                {new Date(contract.renewalDate).toLocaleDateString()}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background:
                    contract.status === 'active'
                      ? 'rgba(34,197,94,0.15)'
                      : contract.status === 'expiring'
                        ? 'rgba(245,158,11,0.15)'
                        : 'rgba(239,68,68,0.15)',
                  color:
                    contract.status === 'active'
                      ? 'var(--arix-success)'
                      : contract.status === 'expiring'
                        ? 'var(--arix-warning)'
                        : 'var(--arix-danger)',
                  textTransform: 'capitalize'
                }}
              >
                {contract.status}
              </span>
              <button
                onClick={() => deleteContract(contract.id)}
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
          </div>
        ))}
      </div>
    </div>
  )
}
