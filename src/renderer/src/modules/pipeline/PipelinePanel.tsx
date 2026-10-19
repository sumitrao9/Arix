import React, { useState, useEffect, useCallback } from 'react'
import {
  BarChart3,
  Plus,
  DollarSign,
  TrendingUp,
  Users,
  Calendar,
  Filter,
  Search,
  Edit,
  Trash2,
  MoreHorizontal
} from 'lucide-react'
import { useUIStore } from '../../stores/ui.store'

interface DealStageConfig {
  stage: string
  label: string
  probability: number
  color: string
  nextStage: string
  pipelineOrder: number
}

interface Deal {
  id: string
  leadId: string
  name: string
  value: number
  currency: string
  stage: string
  forecastCategory: string
  probability: number
  closeDate: number
  actualCloseDate?: number
  owner: string
  source: string
  nextStep: string
  notes: string
  isActive: boolean
  createdAt: number
  updatedAt: number
}

interface PipelineView {
  stages: {
    stage: string
    label: string
    deals: Deal[]
    totalValue: number
    weightedValue: number
    dealCount: number
  }[]
  totalDealValue: number
  totalWeightedValue: number
  totalDeals: number
  conversionRate: number
  forecast: {
    pipeline: number
    bestCase: number
    commit: number
  }
}

export const PipelinePanel: React.FC = () => {
  const { setActiveModule } = useUIStore() as any
  const [deals, setDeals] = useState<Deal[]>([])
  const [stages, setStages] = useState<DealStageConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [pipelineView, setPipelineView] = useState<PipelineView | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newDealName, setNewDealName] = useState('')
  const [newDealValue, setNewDealValue] = useState(0)
  const [newDealLeadId, setNewDealLeadId] = useState('')
  const [newDealCloseDate, setNewDealCloseDate] = useState('')
  const [activeTab, setActiveTab] = useState<'pipeline' | 'forecast' | 'analytics'>('pipeline')
  const [searchTerm, setSearchTerm] = useState('')

  const loadPipelineData = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [stagesRes, dealsRes, viewRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('pipeline:getStages'),
        window.electron?.ipcRenderer.invoke('pipeline:getDeals', {}),
        window.electron?.ipcRenderer.invoke('pipeline:getPipelineView', {}),
        window.electron?.ipcRenderer.invoke('pipeline:stats')
      ])

      if (stagesRes?.success) setStages(stagesRes.stages || stagesRes)
      if (dealsRes?.success) setDeals(dealsRes.deals)
      if (viewRes?.success) setPipelineView(viewRes.view)
    } catch (e) {
      console.error('Failed to load pipeline data:', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPipelineData()
  }, [loadPipelineData])

  const handleCreateDeal = async () => {
    if (!newDealName || newDealValue <= 0) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('pipeline:saveDeal', {
        leadId: newDealLeadId || `lead-${Date.now()}`,
        name: newDealName,
        value: newDealValue,
        closeDate: new Date(newDealCloseDate).getTime(),
        notes: ''
      })
      if (res?.success) {
        await loadPipelineData()
        setShowCreateForm(false)
        setNewDealName('')
        setNewDealValue(0)
        setNewDealLeadId('')
        setNewDealCloseDate('')
      }
    } catch (e) {
      console.error('Failed to create deal:', e)
    }
  }

  const handleMoveDeal = async (dealId: string, newStage: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('pipeline:updateDeal', {
        dealId,
        updates: { stage: newStage }
      })
      if (res?.success) {
        await loadPipelineData()
      }
    } catch (e) {
      console.error('Failed to move deal:', e)
    }
  }

  const handleDeleteDeal = async (dealId: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('pipeline:deleteDeal', {
        dealId
      })
      if (res?.success) {
        await loadPipelineData()
      }
    } catch (e) {
      console.error('Failed to delete deal:', e)
    }
  }

  const filteredDeals = deals.filter(
    (d) =>
      d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.leadId?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getDealsByStage = (stage: string) => {
    return filteredDeals.filter((d) => d.stage === stage)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString()
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-white/50 text-sm">Loading pipeline...</div>
      </div>
    )
  }

  const stageConfigs: DealStageConfig[] =
    stages.length > 0
      ? stages
      : [
          {
            stage: 'prospecting',
            label: 'Prospecting',
            probability: 10,
            color: '#94a3b8',
            nextStage: 'qualified',
            pipelineOrder: 0
          },
          {
            stage: 'qualified',
            label: 'Qualified',
            probability: 25,
            color: 'var(--arix-info)',
            nextStage: 'proposal',
            pipelineOrder: 1
          },
          {
            stage: 'proposal',
            label: 'Proposal Sent',
            probability: 50,
            color: 'var(--arix-warning)',
            nextStage: 'negotiation',
            pipelineOrder: 2
          },
          {
            stage: 'negotiation',
            label: 'Negotiation',
            probability: 75,
            color: '#8b5cf6',
            nextStage: 'closed_won',
            pipelineOrder: 3
          },
          {
            stage: 'closed_won',
            label: 'Won',
            probability: 100,
            color: 'var(--arix-success)',
            nextStage: 'closed_won',
            pipelineOrder: 4
          },
          {
            stage: 'closed_lost',
            label: 'Lost',
            probability: 0,
            color: 'var(--arix-danger)',
            nextStage: 'prospecting',
            pipelineOrder: 5
          }
        ]

  return (
    <div
      className="flex h-full flex-col"
      style={{
        background: 'var(--arix-bg-surface)',
        color: 'var(--arix-text-primary)'
      }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3 border-b"
        style={{ borderColor: 'var(--arix-border)' }}
      >
        <BarChart3 size={18} className="text-white/60" />
        <h1 className="text-base font-semibold">Deal Pipeline</h1>
        <div className="flex-1" />
        <div className="flex gap-2 items-center">
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Search deals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-7 pr-3 py-1.5 rounded text-xs focus:outline-none"
              style={{
                background: 'var(--arix-bg-hover)',
                border: '1px solid var(--arix-border)'
              }}
            />
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1"
            style={{ background: 'var(--arix-accent)', color: '#fff' }}
          >
            <Plus size={12} />
            New Deal
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-4 pt-3 border-b" style={{ borderColor: 'var(--arix-border)' }}>
        {(['pipeline', 'forecast', 'analytics'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors capitalize ${
              activeTab === tab
                ? 'border-white/60 text-white'
                : 'border-transparent text-white/40 hover:text-white/60'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'pipeline' && (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {stageConfigs
              .filter((s) => s.stage !== 'closed_lost')
              .sort((a, b) => a.pipelineOrder - b.pipelineOrder)
              .map((stageConfig) => {
                const stageDeals = getDealsByStage(stageConfig.stage)
                const totalValue = stageDeals.reduce((sum, d) => sum + d.value, 0)
                const weightedValue = stageDeals.reduce(
                  (sum, d) => sum + d.value * (d.probability / 100),
                  0
                )

                return (
                  <div key={stageConfig.stage} className="flex flex-col min-w-64">
                    {/* Stage Header */}
                    <div
                      className="px-3 py-2 rounded-t-lg flex items-center justify-between"
                      style={{
                        background: stageConfig.color + '20',
                        borderBottom: `2px solid ${stageConfig.color}`
                      }}
                    >
                      <span className="text-xs font-medium" style={{ color: stageConfig.color }}>
                        {stageConfig.label}
                      </span>
                      <span className="text-xs text-white/40">{stageDeals.length} deals</span>
                    </div>

                    {/* Stage Body */}
                    <div
                      className="flex-1 min-h-20 p-2 overflow-y-auto space-y-2"
                      style={{
                        background: 'var(--arix-bg-hover)',
                        border: '1px solid var(--arix-border)',
                        borderTop: 'none',
                        borderBottomLeftRadius: 0,
                        borderBottomRightRadius: 8
                      }}
                    >
                      {stageDeals.map((deal) => (
                        <div
                          key={deal.id}
                          className="p-3 rounded-lg text-xs cursor-move"
                          style={{
                            background: 'var(--arix-bg-surface)',
                            border: '1px solid var(--arix-border)'
                          }}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm">{deal.name}</span>
                            <MoreHorizontal size={12} className="text-white/40" />
                          </div>
                          <div className="text-xs text-white/60 mb-2">{deal.leadId}</div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold">{formatCurrency(deal.value)}</span>
                            <span
                              className="px-2 py-0.5 rounded-full"
                              style={{
                                background:
                                  deal.stage === 'closed_won'
                                    ? 'rgba(16,185,129,0.2)'
                                    : 'rgba(99,102,241,0.2)',
                                color:
                                  deal.stage === 'closed_won' ? 'var(--arix-success)' : '#6366f1'
                              }}
                            >
                              {Math.round(deal.probability)}%
                            </span>
                          </div>
                          {stageConfig.nextStage && stageConfig.stage !== 'closed_won' && (
                            <button
                              onClick={() => handleMoveDeal(deal.id, stageConfig.nextStage)}
                              className="mt-2 w-full py-1 rounded text-xs font-medium"
                              style={{
                                background: 'var(--arix-accent)',
                                color: '#fff'
                              }}
                            >
                              Move to{' '}
                              {stageConfigs.find((s) => s.stage === stageConfig.nextStage)?.label}
                            </button>
                          )}
                        </div>
                      ))}
                      {stageDeals.length === 0 && (
                        <div className="text-center py-4 text-white/30 text-xs">No deals</div>
                      )}
                    </div>

                    {/* Stage Footer */}
                    {stageDeals.length > 0 && (
                      <div
                        className="px-3 py-2 border-t"
                        style={{
                          borderColor: 'var(--arix-border)',
                          background: 'var(--arix-bg-surface)'
                        }}
                      >
                        <div className="text-xs text-white/40">
                          Total: {formatCurrency(totalValue)}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
          </div>
        )}

        {activeTab === 'forecast' && pipelineView && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign size={14} className="text-white/60" />
                  <span className="text-xs text-white/40">Pipeline Value</span>
                </div>
                <div className="text-xl font-bold">
                  {formatCurrency(pipelineView.totalDealValue)}
                </div>
              </div>
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp size={14} className="text-white/60" />
                  <span className="text-xs text-white/40">Weighted Value</span>
                </div>
                <div className="text-xl font-bold">
                  {formatCurrency(pipelineView.totalWeightedValue)}
                </div>
              </div>
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <Users size={14} className="text-white/60" />
                  <span className="text-xs text-white/40">Total Deals</span>
                </div>
                <div className="text-xl font-bold">{pipelineView.totalDeals}</div>
              </div>
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 size={14} className="text-white/60" />
                  <span className="text-xs text-white/40">Conversion Rate</span>
                </div>
                <div className="text-xl font-bold">{Math.round(pipelineView.conversionRate)}%</div>
              </div>
            </div>

            <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
              <div className="text-xs text-white/40 mb-3">Forecast</div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Pipeline</span>
                  <span>{formatCurrency(pipelineView.forecast.pipeline)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Best Case</span>
                  <span>{formatCurrency(pipelineView.forecast.bestCase)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Commit</span>
                  <span>{formatCurrency(pipelineView.forecast.commit)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="text-xs text-white/40 mb-2">This Month</div>
                <div className="text-xl font-bold">
                  {formatCurrency(
                    deals
                      .filter(
                        (d) =>
                          d.stage === 'closed_won' &&
                          d.actualCloseDate &&
                          d.actualCloseDate >= Date.now() - 30 * 24 * 60 * 60 * 1000
                      )
                      .reduce((sum, d) => sum + d.value, 0)
                  )}
                </div>
              </div>
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="text-xs text-white/40 mb-2">Avg Deal Size</div>
                <div className="text-xl font-bold">
                  {formatCurrency(
                    deals.length > 0 ? deals.reduce((sum, d) => sum + d.value, 0) / deals.length : 0
                  )}
                </div>
              </div>
              <div className="p-4 rounded-lg" style={{ background: 'var(--arix-bg-hover)' }}>
                <div className="text-xs text-white/40 mb-2">Win Rate</div>
                <div className="text-xl font-bold">
                  {deals.length > 0
                    ? `${Math.round((deals.filter((d) => d.stage === 'closed_won').length / deals.length) * 100)}%`
                    : '0%'}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs text-white/40">Recent Deals</div>
              {deals.slice(0, 10).map((deal) => (
                <div
                  key={deal.id}
                  className="flex items-center justify-between p-2 rounded"
                  style={{ background: 'var(--arix-bg-surface)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">{deal.name}</span>
                    <span className="text-xs text-white/40">{deal.leadId}</span>
                  </div>
                  <div className="text-sm font-bold">{formatCurrency(deal.value)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Create Deal Form (inline, not modal) */}
      {showCreateForm && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.5)' }}
        >
          <div
            className="p-4 rounded-lg w-96"
            style={{
              background: 'var(--arix-bg-surface)',
              border: '1px solid var(--arix-border)'
            }}
          >
            <h3 className="text-sm font-semibold mb-3">New Deal</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-white/40 mb-1">Deal Name</label>
                <input
                  type="text"
                  value={newDealName}
                  onChange={(e) => setNewDealName(e.target.value)}
                  className="w-full px-2 py-1.5 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>
              <div>
                <label className="block text-white/40 mb-1">Value ($)</label>
                <input
                  type="number"
                  value={newDealValue}
                  onChange={(e) => setNewDealValue(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>
              <div>
                <label className="block text-white/40 mb-1">Lead ID</label>
                <input
                  type="text"
                  value={newDealLeadId}
                  onChange={(e) => setNewDealLeadId(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2 py-1.5 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>
              <div>
                <label className="block text-white/40 mb-1">Close Date</label>
                <input
                  type="date"
                  value={newDealCloseDate}
                  onChange={(e) => setNewDealCloseDate(e.target.value)}
                  className="w-full px-2 py-1.5 rounded text-xs"
                  style={{
                    background: 'var(--arix-bg-hover)',
                    border: '1px solid var(--arix-border)'
                  }}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setShowCreateForm(false)}
                className="flex-1 py-1.5 rounded text-xs"
                style={{ background: 'var(--arix-bg-hover)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateDeal}
                className="flex-1 py-1.5 rounded text-xs font-medium"
                style={{ background: 'var(--arix-accent)', color: '#fff' }}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
