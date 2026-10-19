import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CurrencyDollarIcon,
  DocumentTextIcon,
  DocumentDuplicateIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Kind = 'quote' | 'proposal' | 'contract' | 'invoice'

interface DealDoc {
  id: string
  kind: Kind
  title: string
  amount: number
  status: string
  createdAt: number
}

const QUOTES_KEY = 'arix-quotes'
const CONTRACTS_KEY = 'arix-contracts'

const STATUS_COLORS: Record<string, string> = {
  draft: 'text-gray-500',
  sent: 'text-blue-500',
  approved: 'text-green-500',
  rejected: 'text-red-500',
  ordered: 'text-purple-500',
  active: 'text-green-500',
  expiring: 'text-orange-500',
  expired: 'text-red-500',
  paid: 'text-green-500',
  overdue: 'text-red-500',
  cancelled: 'text-gray-500',
  viewed: 'text-purple-500',
  accepted: 'text-green-500'
}

const KIND_ICONS: Record<Kind, React.ComponentType<any>> = {
  quote: CurrencyDollarIcon,
  proposal: DocumentDuplicateIcon,
  contract: DocumentTextIcon,
  invoice: CurrencyDollarIcon
}

const KIND_LABELS: Record<Kind, string> = {
  quote: 'Quote',
  proposal: 'Proposal',
  contract: 'Contract',
  invoice: 'Invoice'
}

// A quote, a proposal, a contract, and an invoice are the same deal moving
// through paperwork stages — one list sorted by date, filterable by stage,
// instead of four separate destinations for what's really one lifecycle.
export const DealsPaperworkPanel: React.FC = () => {
  const [docs, setDocs] = useState<DealDoc[]>([])
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [kind, setKind] = useState<Kind>('quote')
  const [leadName, setLeadName] = useState('')
  const [amount, setAmount] = useState(0)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const quotes = JSON.parse(localStorage.getItem(QUOTES_KEY) || '[]')
      const contracts = JSON.parse(localStorage.getItem(CONTRACTS_KEY) || '[]')
      // @ts-ignore
      const [invoiceRes, proposalRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('invoice:list', {}),
        window.electron?.ipcRenderer.invoke('proposal:list', {})
      ])

      const quoteDocs: DealDoc[] = quotes.map((q: any) => ({
        id: q.id,
        kind: 'quote' as const,
        title: q.leadName,
        amount: q.total,
        status: q.status,
        createdAt: q.createdAt
      }))
      const contractDocs: DealDoc[] = contracts.map((c: any) => ({
        id: c.id,
        kind: 'contract' as const,
        title: c.leadName,
        amount: c.value,
        status: c.status,
        createdAt: new Date(c.startDate).getTime() || Date.now()
      }))
      const invoiceDocs: DealDoc[] = (invoiceRes?.success ? invoiceRes.data : []).map(
        (inv: any) => ({
          id: inv.id,
          kind: 'invoice' as const,
          title: inv.number,
          amount: inv.total,
          status: inv.status,
          createdAt: inv.issueDate
        })
      )
      const proposalDocs: DealDoc[] = (proposalRes?.success ? proposalRes.proposals : []).map(
        (p: any) => ({
          id: p.id,
          kind: 'proposal' as const,
          title: p.title,
          amount: p.total,
          status: p.status,
          createdAt: p.createdAt || Date.now()
        })
      )

      setDocs(
        [...quoteDocs, ...proposalDocs, ...contractDocs, ...invoiceDocs].sort(
          (a, b) => b.createdAt - a.createdAt
        )
      )
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(
    () => (filter === 'all' ? docs : docs.filter((d) => d.kind === filter)),
    [docs, filter]
  )

  const counts = useMemo(() => {
    const c: Record<Kind, number> = { quote: 0, proposal: 0, contract: 0, invoice: 0 }
    docs.forEach((d) => c[d.kind]++)
    return c
  }, [docs])

  const handleCreate = () => {
    if (!leadName.trim()) return
    if (kind === 'quote') {
      const quotes = JSON.parse(localStorage.getItem(QUOTES_KEY) || '[]')
      const quote = {
        id: `quote-${Date.now()}`,
        leadName,
        items: [],
        status: 'draft',
        createdAt: Date.now(),
        total: amount
      }
      localStorage.setItem(QUOTES_KEY, JSON.stringify([quote, ...quotes]))
    } else if (kind === 'contract') {
      const contracts = JSON.parse(localStorage.getItem(CONTRACTS_KEY) || '[]')
      const contract = {
        id: `contract-${Date.now()}`,
        leadName,
        value: amount,
        startDate: new Date().toISOString(),
        renewalDate: new Date(Date.now() + 365 * 86400000).toISOString(),
        status: 'active',
        type: 'annual'
      }
      localStorage.setItem(CONTRACTS_KEY, JSON.stringify([contract, ...contracts]))
    } else {
      toast('Proposals and invoices need pricing details — use their full builder for now.', {
        icon: 'ℹ️'
      })
      setShowForm(false)
      return
    }
    toast.success(`${KIND_LABELS[kind]} created`)
    setShowForm(false)
    setLeadName('')
    setAmount(0)
    load()
  }

  const handleDelete = (doc: DealDoc) => {
    if (doc.kind === 'quote') {
      const quotes = JSON.parse(localStorage.getItem(QUOTES_KEY) || '[]')
      localStorage.setItem(QUOTES_KEY, JSON.stringify(quotes.filter((q: any) => q.id !== doc.id)))
      load()
    } else if (doc.kind === 'contract') {
      const contracts = JSON.parse(localStorage.getItem(CONTRACTS_KEY) || '[]')
      localStorage.setItem(
        CONTRACTS_KEY,
        JSON.stringify(contracts.filter((c: any) => c.id !== doc.id))
      )
      load()
    } else if (doc.kind === 'invoice') {
      // @ts-ignore
      window.electron?.ipcRenderer.invoke('invoice:delete', { id: doc.id }).then(load)
    } else {
      // @ts-ignore
      window.electron?.ipcRenderer.invoke('proposal:delete', { id: doc.id }).then(load)
    }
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Deals & Paperwork</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Quotes, proposals, contracts, and invoices — one document lifecycle
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Document
        </button>
      </div>

      <div className="px-6 py-3 border-b border-arix-border flex space-x-2">
        {(
          [
            { id: 'all', label: `All (${docs.length})` },
            { id: 'quote', label: `Quotes (${counts.quote})` },
            { id: 'proposal', label: `Proposals (${counts.proposal})` },
            { id: 'contract', label: `Contracts (${counts.contract})` },
            { id: 'invoice', label: `Invoices (${counts.invoice})` }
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
            {(['quote', 'contract', 'proposal', 'invoice'] as Kind[]).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`text-xs px-3 py-1.5 rounded-md border ${kind === k ? 'border-arix-accent text-arix-accent' : 'border-arix-border text-arix-text-secondary'}`}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>
          {(kind === 'quote' || kind === 'contract') && (
            <>
              <input
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Client / lead name"
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                placeholder="Amount"
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
              />
            </>
          )}
          {(kind === 'proposal' || kind === 'invoice') && (
            <p className="text-xs text-arix-text-secondary">
              {KIND_LABELS[kind]}s need pricing/line-item details — use the full builder (open from
              a lead) rather than quick-create.
            </p>
          )}
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg"
            >
              Cancel
            </button>
            {(kind === 'quote' || kind === 'contract') && (
              <button
                onClick={handleCreate}
                className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
              >
                Create
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {visible.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <DocumentTextIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No documents yet.</p>
          </div>
        ) : (
          visible.map((doc) => {
            const Icon = KIND_ICONS[doc.kind]
            return (
              <div
                key={`${doc.kind}-${doc.id}`}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div className="flex items-center flex-1 min-w-0">
                  <Icon className="h-4 w-4 mr-2 text-arix-text-tertiary flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-arix-text-primary truncate">
                      {doc.title}
                    </p>
                    <div className="flex items-center space-x-2 text-xs text-arix-text-secondary">
                      <span>{KIND_LABELS[doc.kind]}</span>
                      <span className={STATUS_COLORS[doc.status] || ''}>{doc.status}</span>
                      {doc.amount > 0 && <span>${doc.amount.toLocaleString()}</span>}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(doc)}
                  className="text-gray-400 hover:text-red-600 flex-shrink-0 ml-3"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
