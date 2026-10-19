import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const STATUS_COLORS: Record<string, string> = {
  upcoming: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  at_risk: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  renewed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  churned: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
}

export const RenewalPanel: React.FC = () => {
  const [renewals, setRenewals] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [leadId, setLeadId] = useState('')
  const [contractEndDate, setContractEndDate] = useState('')
  const [renewalProbability, setRenewalProbability] = useState('50')
  const [expansionOpportunity, setExpansionOpportunity] = useState('')
  const [notes, setNotes] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('renewal:list', {})
      if (res?.success) setRenewals(res.renewals || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async () => {
    if (!leadId.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('renewal:create', {
        leadId,
        contractEndDate: contractEndDate ? new Date(contractEndDate).getTime() : null,
        renewalProbability: Number(renewalProbability),
        expansionOpportunity,
        notes,
        status: 'upcoming'
      })
      if (res?.success) {
        toast.success('Renewal entry created')
        setShowForm(false)
        setLeadId('')
        setContractEndDate('')
        setRenewalProbability('50')
        setExpansionOpportunity('')
        setNotes('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('renewal:update', {
      id,
      updates: { status: 'churned' }
    })
    if (res?.success) await load()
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Renewal Pipeline</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Track upcoming renewals and expansion opportunities
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> Add Renewal
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              placeholder="Lead ID"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={contractEndDate}
              onChange={(e) => setContractEndDate(e.target.value)}
              type="date"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={renewalProbability}
              onChange={(e) => setRenewalProbability(e.target.value)}
              type="number"
              placeholder="Probability %"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={expansionOpportunity}
              onChange={(e) => setExpansionOpportunity(e.target.value)}
              placeholder="Expansion opportunity"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Notes"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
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
              Add
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {renewals.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ArrowTrendingUpIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No renewals tracked yet.</p>
          </div>
        ) : (
          renewals.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-arix-border bg-arix-bg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-arix-text-primary flex items-center">
                  Lead: {r.leadId}
                  <span
                    className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[r.status] || ''}`}
                  >
                    {r.status}
                  </span>
                </p>
                <div className="flex items-center space-x-3 text-xs text-arix-text-secondary mt-1">
                  {r.contractEndDate && (
                    <span className="flex items-center">
                      <CalendarIcon className="h-3 w-3 mr-1" />
                      {new Date(r.contractEndDate).toLocaleDateString()}
                    </span>
                  )}
                  {r.renewalProbability !== null && (
                    <span>{r.renewalProbability}% probability</span>
                  )}
                  {r.expansionOpportunity && <span>Exp: {r.expansionOpportunity}</span>}
                </div>
              </div>
              {r.status !== 'renewed' && r.status !== 'churned' && (
                <button
                  onClick={() => handleDelete(r.id)}
                  className="text-xs px-2 py-1 rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                >
                  Mark Churned
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
