import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  ArrowTrendingUpIcon,
  GiftIcon,
  PlusIcon,
  TrashIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Kind = 'renewal' | 'referral'

interface PipelineItem {
  id: string
  kind: Kind
  title: string
  subtitle: string
  status: string
  raw: any
}

const STATUS_COLORS: Record<string, string> = {
  upcoming: 'text-blue-500',
  at_risk: 'text-orange-500',
  renewed: 'text-green-500',
  churned: 'text-red-500',
  pending: 'text-orange-500',
  converted: 'text-green-500',
  rewarded: 'text-purple-500'
}

// Renewals and referrals are both "revenue that's about to happen if we act
// on it" — one pipeline list, with the forecast numbers that summarize both
// shown as a live header instead of a third tab nobody cross-references.
export const RevenueOpsPanel: React.FC = () => {
  const [renewals, setRenewals] = useState<any[]>([])
  const [referrals, setReferrals] = useState<any[]>([])
  const [forecast, setForecast] = useState<any>(null)
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [kind, setKind] = useState<Kind>('renewal')
  const [primaryName, setPrimaryName] = useState('')
  const [secondaryName, setSecondaryName] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [renewalRes, referralRes, forecastRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('renewal:list', {}),
        window.electron?.ipcRenderer.invoke('referral:list', {}),
        window.electron?.ipcRenderer.invoke('revenue:forecast')
      ])
      setRenewals(renewalRes?.success ? renewalRes.renewals || [] : [])
      setReferrals(referralRes?.success ? referralRes.referrals || [] : [])
      setForecast(forecastRes?.success ? forecastRes.forecast : null)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const items: PipelineItem[] = useMemo(() => {
    const r: PipelineItem[] = renewals.map((r: any) => ({
      id: r.id,
      kind: 'renewal',
      title: r.leadId,
      subtitle: r.contractEndDate
        ? `renews ${new Date(r.contractEndDate).toLocaleDateString()}`
        : 'no end date set',
      status: r.status,
      raw: r
    }))
    const f: PipelineItem[] = referrals.map((r: any) => ({
      id: r.id,
      kind: 'referral',
      title: `${r.referrerName} → ${r.refereeName}`,
      subtitle: r.program,
      status: r.status,
      raw: r
    }))
    return [...r, ...f]
  }, [renewals, referrals])

  const visible = filter === 'all' ? items : items.filter((i) => i.kind === filter)

  const handleCreate = async () => {
    if (!primaryName.trim()) return
    try {
      if (kind === 'renewal') {
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('renewal:create', {
          leadId: primaryName,
          renewalProbability: 50,
          status: 'upcoming'
        })
        if (!res?.success) throw new Error(res?.error)
      } else {
        if (!secondaryName.trim()) return
        // @ts-ignore
        const res = await window.electron?.ipcRenderer.invoke('referral:create', {
          referrerName: primaryName,
          refereeName: secondaryName,
          program: 'default',
          status: 'pending'
        })
        if (!res?.success) throw new Error(res?.error)
      }
      toast.success(`${kind === 'renewal' ? 'Renewal' : 'Referral'} added`)
      setShowForm(false)
      setPrimaryName('')
      setSecondaryName('')
      await load()
    } catch (e: any) {
      toast.error(e.message || 'Failed to create')
    }
  }

  const handleAction = async (item: PipelineItem) => {
    if (item.kind === 'renewal') {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('renewal:update', {
        id: item.id,
        updates: { status: 'churned' }
      })
    } else {
      // @ts-ignore
      await window.electron?.ipcRenderer.invoke('referral:issueReward', { referralId: item.id })
      toast.success('Reward issued')
    }
    await load()
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-arix-text-primary">Revenue Ops</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Renewal and referral pipeline, with live revenue forecast
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New
        </button>
      </div>

      {forecast && (
        <div className="px-6 py-3 border-b border-arix-border grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-arix-text-secondary">Pipeline value</p>
            <p className="text-sm font-semibold text-arix-text-primary">
              ${forecast.totalPipelineValue?.toLocaleString() ?? 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-arix-text-secondary">Weighted forecast</p>
            <p className="text-sm font-semibold text-green-500">
              ${forecast.predictedRevenue?.toLocaleString() ?? 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-arix-text-secondary">Confidence</p>
            <p className="text-sm font-semibold text-arix-text-primary">
              {Math.round((forecast.confidence ?? 0) * 100)}%
            </p>
          </div>
        </div>
      )}

      <div className="px-6 py-3 border-b border-arix-border flex space-x-2">
        {(
          [
            { id: 'all', label: `All (${items.length})` },
            { id: 'renewal', label: `Renewals (${renewals.length})` },
            { id: 'referral', label: `Referrals (${referrals.length})` }
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`text-xs px-3 py-1.5 rounded-full ${
              filter === f.id
                ? 'bg-arix-accent text-arix-on-accent'
                : 'bg-arix-surface text-arix-text-secondary border border-arix-border'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="flex space-x-2">
            <button
              onClick={() => setKind('renewal')}
              className={`text-xs px-3 py-1.5 rounded-md border ${kind === 'renewal' ? 'border-arix-accent text-arix-accent' : 'border-arix-border text-arix-text-secondary'}`}
            >
              Renewal
            </button>
            <button
              onClick={() => setKind('referral')}
              className={`text-xs px-3 py-1.5 rounded-md border ${kind === 'referral' ? 'border-arix-accent text-arix-accent' : 'border-arix-border text-arix-text-secondary'}`}
            >
              Referral
            </button>
          </div>
          <input
            value={primaryName}
            onChange={(e) => setPrimaryName(e.target.value)}
            placeholder={kind === 'renewal' ? 'Lead / account id' : 'Referrer name'}
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          {kind === 'referral' && (
            <input
              value={secondaryName}
              onChange={(e) => setSecondaryName(e.target.value)}
              placeholder="Referee name"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          )}
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
            >
              Create
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {visible.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <CurrencyDollarIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No pipeline items yet.</p>
          </div>
        ) : (
          visible.map((item) => {
            const Icon = item.kind === 'renewal' ? ArrowTrendingUpIcon : GiftIcon
            return (
              <div
                key={`${item.kind}-${item.id}`}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div className="flex items-center flex-1 min-w-0">
                  <Icon className="h-4 w-4 mr-2 text-arix-text-tertiary flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-arix-text-primary truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center space-x-2 text-xs text-arix-text-secondary">
                      <span className="capitalize">{item.kind}</span>
                      <span className={STATUS_COLORS[item.status] || ''}>{item.status}</span>
                      <span>{item.subtitle}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleAction(item)}
                  className="text-xs px-2 py-1 rounded border border-arix-border text-arix-text-secondary hover:text-arix-text-primary flex-shrink-0 ml-3"
                >
                  {item.kind === 'renewal' ? 'Mark churned' : 'Issue reward'}
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
