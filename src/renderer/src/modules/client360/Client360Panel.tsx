import React, { useState, useEffect, useCallback } from 'react'
import {
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  GlobeAltIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  PaperAirplaneIcon,
  FolderIcon,
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  PlusIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  UserGroupIcon,
  FireIcon
} from '@heroicons/react/24/solid'
import { LeadIntelligencePanel } from '../lead-intelligence/LeadIntelligencePanel'
import { useUIStore } from '../../stores/ui.store'

interface Lead {
  id: string
  name: string
  email: string
  phone?: string
  website?: string
  company?: string
  status: string
  score?: number
  source?: string
  createdAt: number
}

interface Deal {
  id: string
  name: string
  value: number
  stage: string
  probability: number
  closeDate: number
  status: string
}

interface Invoice {
  id: string
  number: string
  status: string
  total: number
  dueDate: number
  paidAt?: number
}

interface Campaign {
  id: string
  name: string
  status: string
  type: string
  createdAt: number
}

type Tab = 'overview' | 'campaigns' | 'deals' | 'invoices' | 'timeline' | 'intelligence'

// Lead Intelligence (hot leads, nurture candidates, follow-up actions) was a
// separate destination, but it only ever answers questions about a lead --
// which is exactly what this panel is for. It joins as a tab rather than
// making you leave the customer you are looking at to go read about them.
const TABS: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'overview', label: 'Overview', icon: UserIcon },
  { id: 'campaigns', label: 'Campaigns', icon: PaperAirplaneIcon },
  { id: 'deals', label: 'Deals', icon: CurrencyDollarIcon },
  { id: 'invoices', label: 'Invoices', icon: ArrowDownTrayIcon },
  { id: 'timeline', label: 'Timeline', icon: ClockIcon },
  { id: 'intelligence', label: 'Intelligence', icon: FireIcon }
]

const STATUS_COLORS: Record<string, string> = {
  draft: '#94a3b8',
  sent: 'var(--arix-info)',
  paid: 'var(--arix-success)',
  overdue: 'var(--arix-danger)',
  cancelled: '#6b7280',
  active: 'var(--arix-success)',
  paused: 'var(--arix-warning)',
  completed: 'var(--arix-info)',
  open: 'var(--arix-info)',
  won: 'var(--arix-success)',
  lost: 'var(--arix-danger)'
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

const formatDate = (ts: number | undefined) => (ts ? new Date(ts).toLocaleDateString() : '—')

export const Client360Panel: React.FC = () => {
  const { setActiveModule } = useUIStore() as any

  const [leads, setLeads] = useState<Lead[]>([])
  const [selectedLeadId, setSelectedLeadId] = useState<string>('')
  const [activeTab, setActiveTab] = useState<Tab>('overview')

  const [deals, setDeals] = useState<Deal[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || null

  const loadLeads = useCallback(async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('leads:list', {})
      if (res?.success) setLeads(res.leads || [])
      else if (Array.isArray(res)) setLeads(res)
    } catch (e) {
      console.error('Failed to load leads:', e)
    }
  }, [])

  const loadDeals = useCallback(async () => {
    if (!selectedLeadId) return
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('pipeline:getDeals', {
        leadId: selectedLeadId
      })
      if (res?.success) setDeals(res.deals || [])
    } catch (e) {
      console.error('Failed to load deals:', e)
    } finally {
      setIsLoading(false)
    }
  }, [selectedLeadId])

  const loadInvoices = useCallback(async () => {
    if (!selectedLeadId) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('invoice:list', {
        leadId: selectedLeadId
      })
      if (res?.success) setInvoices(res.invoices || [])
    } catch (e) {
      console.error('Failed to load invoices:', e)
    }
  }, [selectedLeadId])

  const loadCampaigns = useCallback(async () => {
    if (!selectedLeadId) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('campaigns:list', {
        leadId: selectedLeadId
      })
      if (res?.success) setCampaigns(res.campaigns || [])
      else if (Array.isArray(res)) setCampaigns(res)
    } catch (e) {
      console.error('Failed to load campaigns:', e)
    }
  }, [selectedLeadId])

  useEffect(() => {
    loadLeads()
  }, [loadLeads])

  useEffect(() => {
    if (selectedLeadId) {
      loadDeals()
      loadInvoices()
      loadCampaigns()
    } else {
      setDeals([])
      setInvoices([])
      setCampaigns([])
    }
  }, [selectedLeadId, loadDeals, loadInvoices, loadCampaigns])

  const totalPipelineValue = deals.reduce((sum, d) => sum + (d.value || 0), 0)
  const totalInvoiced = invoices.reduce((sum, i) => sum + (i.total || 0), 0)
  const paidInvoices = invoices.filter((i) => i.status === 'paid')
  const openDeals = deals.filter((d) => d.status === 'open' || !d.status)

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      {/* Header */}
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary">Client 360° View</h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Unified view across leads, campaigns, deals, and invoices
        </p>
      </div>

      {/* Lead Selector */}
      <div className="px-6 py-3 border-b border-arix-border bg-arix-surface">
        <label className="block text-xs font-medium text-arix-text-secondary mb-1">
          Select Client
        </label>
        <select
          value={selectedLeadId}
          onChange={(e) => setSelectedLeadId(e.target.value)}
          className="w-full max-w-md rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">— Select a lead —</option>
          {leads.map((lead) => (
            <option key={lead.id} value={lead.id}>
              {lead.name} {lead.company ? `(${lead.company})` : ''}
            </option>
          ))}
        </select>
      </div>

      {!selectedLead ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-2 text-sm text-arix-text-secondary">
              Select a lead to view their unified profile
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div className="px-6 border-b border-arix-border">
            <nav className="flex space-x-6" aria-label="Tabs">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    group inline-flex items-center py-3 px-1 border-b-2 text-sm font-medium transition-colors
                    ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-transparent text-arix-text-secondary hover:text-gray-700 dark:hover:text-gray-300 hover:border-arix-border'
                    }
                  `}
                >
                  <tab.icon
                    className={`
                      -ml-0.5 mr-2 h-4 w-4
                      ${activeTab === tab.id ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 group-hover:text-gray-500'}
                    `}
                  />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Stats Row */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <CurrencyDollarIcon className="h-6 w-6 text-gray-400" />
                      </div>
                      <div className="ml-3 w-0 flex-1">
                        <dl>
                          <dt className="text-xs font-medium text-arix-text-secondary truncate">
                            Pipeline Value
                          </dt>
                          <dd className="text-lg font-semibold text-arix-text-primary">
                            {formatCurrency(totalPipelineValue)}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <ArrowDownTrayIcon className="h-6 w-6 text-gray-400" />
                      </div>
                      <div className="ml-3 w-0 flex-1">
                        <dl>
                          <dt className="text-xs font-medium text-arix-text-secondary truncate">
                            Total Invoiced
                          </dt>
                          <dd className="text-lg font-semibold text-arix-text-primary">
                            {formatCurrency(totalInvoiced)}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <ChartBarIcon className="h-6 w-6 text-gray-400" />
                      </div>
                      <div className="ml-3 w-0 flex-1">
                        <dl>
                          <dt className="text-xs font-medium text-arix-text-secondary truncate">
                            Open Deals
                          </dt>
                          <dd className="text-lg font-semibold text-arix-text-primary">
                            {openDeals.length}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Lead Details */}
                <div className="rounded-lg border border-arix-border bg-arix-bg">
                  <div className="px-4 py-3 border-b border-arix-border">
                    <h3 className="text-sm font-medium text-arix-text-primary">Lead Details</h3>
                  </div>
                  <dl className="divide-y divide-gray-200 dark:divide-gray-700">
                    <div className="px-4 py-3 grid grid-cols-3 gap-4">
                      <dt className="text-sm font-medium text-arix-text-secondary">Name</dt>
                      <dd className="text-sm text-arix-text-primary col-span-2">
                        {selectedLead.name}
                      </dd>
                    </div>
                    {selectedLead.email && (
                      <div className="px-4 py-3 grid grid-cols-3 gap-4">
                        <dt className="text-sm font-medium text-arix-text-secondary">Email</dt>
                        <dd className="text-sm text-arix-text-primary col-span-2">
                          {selectedLead.email}
                        </dd>
                      </div>
                    )}
                    {selectedLead.phone && (
                      <div className="px-4 py-3 grid grid-cols-3 gap-4">
                        <dt className="text-sm font-medium text-arix-text-secondary">Phone</dt>
                        <dd className="text-sm text-arix-text-primary col-span-2">
                          {selectedLead.phone}
                        </dd>
                      </div>
                    )}
                    {selectedLead.website && (
                      <div className="px-4 py-3 grid grid-cols-3 gap-4">
                        <dt className="text-sm font-medium text-arix-text-secondary">Website</dt>
                        <dd className="text-sm text-arix-text-primary col-span-2">
                          {selectedLead.website}
                        </dd>
                      </div>
                    )}
                    {selectedLead.company && (
                      <div className="px-4 py-3 grid grid-cols-3 gap-4">
                        <dt className="text-sm font-medium text-arix-text-secondary">Company</dt>
                        <dd className="text-sm text-arix-text-primary col-span-2">
                          {selectedLead.company}
                        </dd>
                      </div>
                    )}
                    <div className="px-4 py-3 grid grid-cols-3 gap-4">
                      <dt className="text-sm font-medium text-arix-text-secondary">Status</dt>
                      <dd className="text-sm text-arix-text-primary col-span-2 capitalize">
                        {selectedLead.status}
                      </dd>
                    </div>
                    {selectedLead.score !== undefined && (
                      <div className="px-4 py-3 grid grid-cols-3 gap-4">
                        <dt className="text-sm font-medium text-arix-text-secondary">Score</dt>
                        <dd className="text-sm text-arix-text-primary col-span-2">
                          {selectedLead.score}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>
            )}

            {activeTab === 'campaigns' && (
              <div className="rounded-lg border border-arix-border bg-arix-bg">
                <div className="px-4 py-3 border-b border-arix-border flex items-center justify-between">
                  <h3 className="text-sm font-medium text-arix-text-primary">
                    Campaigns ({campaigns.length})
                  </h3>
                  <button
                    onClick={() => setActiveModule('campaigns')}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800"
                  >
                    Open Campaigns →
                  </button>
                </div>
                {campaigns.length === 0 ? (
                  <div className="p-6 text-center text-sm text-arix-text-secondary">
                    No campaigns found for this lead.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {campaigns.map((c) => (
                      <li key={c.id} className="px-4 py-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-arix-text-primary">{c.name}</p>
                          <p className="text-xs text-arix-text-secondary capitalize">
                            {c.type} • {c.status}
                          </p>
                        </div>
                        <span className="text-xs text-gray-400">{formatDate(c.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="rounded-lg border border-arix-border bg-arix-bg">
                <div className="px-4 py-3 border-b border-arix-border flex items-center justify-between">
                  <h3 className="text-sm font-medium text-arix-text-primary">
                    Deals ({deals.length})
                  </h3>
                  <button
                    onClick={() => setActiveModule('pipeline')}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800"
                  >
                    Open Pipeline →
                  </button>
                </div>
                {deals.length === 0 ? (
                  <div className="p-6 text-center text-sm text-arix-text-secondary">
                    No deals found for this lead.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {deals.map((d) => (
                      <li key={d.id} className="px-4 py-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-arix-text-primary">{d.name}</p>
                          <p className="text-xs text-arix-text-secondary">
                            {d.stage} • {Math.round(d.probability * 100)}% probability
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-arix-text-primary">
                            {formatCurrency(d.value)}
                          </p>
                          <p className="text-xs text-gray-400">Close {formatDate(d.closeDate)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'invoices' && (
              <div className="rounded-lg border border-arix-border bg-arix-bg">
                <div className="px-4 py-3 border-b border-arix-border flex items-center justify-between">
                  <h3 className="text-sm font-medium text-arix-text-primary">
                    Invoices ({invoices.length})
                  </h3>
                  <button
                    onClick={() => setActiveModule('invoicing')}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800"
                  >
                    Open Invoicing →
                  </button>
                </div>
                {invoices.length === 0 ? (
                  <div className="p-6 text-center text-sm text-arix-text-secondary">
                    No invoices found for this lead.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {invoices.map((inv) => (
                      <li key={inv.id} className="px-4 py-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-arix-text-primary">
                            #{inv.number}
                          </p>
                          <p className="text-xs text-arix-text-secondary">
                            Due {formatDate(inv.dueDate)}
                            {inv.paidAt && ` • Paid ${formatDate(inv.paidAt)}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-arix-text-primary">
                            {formatCurrency(inv.total)}
                          </p>
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize"
                            style={{
                              backgroundColor: (STATUS_COLORS[inv.status] || '#94a3b8') + '20',
                              color: STATUS_COLORS[inv.status] || '#94a3b8'
                            }}
                          >
                            {inv.status}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="rounded-lg border border-arix-border bg-arix-bg">
                <div className="px-4 py-3 border-b border-arix-border">
                  <h3 className="text-sm font-medium text-arix-text-primary">Activity Timeline</h3>
                </div>
                <div className="p-6 text-center text-sm text-arix-text-secondary">
                  Activity timeline requires event-bus integration. This is a placeholder for future
                  implementation.
                </div>
              </div>
            )}

            {activeTab === 'intelligence' && <LeadIntelligencePanel />}
          </div>
        </>
      )}
    </div>
  )
}
