import React, { useState, useEffect, useCallback } from 'react'
import { EyeIcon, PlusIcon, TrashIcon, MagnifyingGlassIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const CompetitorIntelligencePanel: React.FC = () => {
  const [competitors, setCompetitors] = useState<any[]>([])
  const [insights, setInsights] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isScanning, setIsScanning] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [domain, setDomain] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, insightsRes, statsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('competitor:list'),
        window.electron?.ipcRenderer.invoke('competitor:getAllInsights'),
        window.electron?.ipcRenderer.invoke('competitor:getStats')
      ])
      if (listRes?.success) setCompetitors(listRes.competitors || [])
      if (insightsRes?.success) setInsights(insightsRes.insights || [])
      if (statsRes?.success) setStats(statsRes.stats)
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
    if (!name.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('competitor:create', {
        name,
        domain,
        priority: 'medium'
      })
      if (res?.success) {
        toast.success('Competitor added')
        setShowForm(false)
        setName('')
        setDomain('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleAddDefaults = async () => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('competitor:addDefaults')
    if (res?.success) {
      toast.success('Added common competitors')
      await load()
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('competitor:delete', { id })
    if (res?.success) await load()
  }

  const handleScan = async () => {
    setIsScanning(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('competitor:scanEmails')
      if (res?.success) {
        toast.success(`Scanned emails, found ${res.results?.length ?? 0} mentions`)
        await load()
      }
    } finally {
      setIsScanning(false)
    }
  }

  const insightFor = (id: string) => insights.find((i) => i.competitorId === id)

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
          <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
            <EyeIcon className="h-5 w-5 mr-2" /> Competitor Intelligence
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            {stats
              ? `${competitors.length} tracked, ${stats.totalMentions ?? 0} mentions detected`
              : 'Track competitor mentions in replies and calls'}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleScan}
            disabled={isScanning}
            className="inline-flex items-center px-3 py-2 border border-arix-border text-sm font-medium rounded-md text-arix-text-primary bg-arix-surface disabled:opacity-50"
          >
            <MagnifyingGlassIcon className="h-4 w-4 mr-1" />
            {isScanning ? 'Scanning…' : 'Scan emails'}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Add Competitor
          </button>
        </div>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Competitor name"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Domain (optional)"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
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
        {competitors.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <EyeIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No competitors tracked yet.</p>
            <button
              onClick={handleAddDefaults}
              className="mt-3 text-xs px-3 py-1.5 rounded-md border border-arix-border text-arix-text-primary"
            >
              Add common competitors
            </button>
          </div>
        ) : (
          competitors.map((c) => {
            const insight = insightFor(c.id)
            return (
              <div
                key={c.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div className="flex items-center">
                  <span
                    className="w-2.5 h-2.5 rounded-full mr-3"
                    style={{ backgroundColor: c.color }}
                  />
                  <div>
                    <p className="text-sm font-medium text-arix-text-primary">{c.name}</p>
                    <p className="text-xs text-arix-text-secondary">
                      {c.domain || 'no domain'} • {insight?.mentionCount ?? 0} mentions •{' '}
                      {c.priority} priority
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="text-gray-400 hover:text-red-600"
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
