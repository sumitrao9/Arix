import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  ShieldExclamationIcon,
  ArrowDownIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const SCORE_COLORS: Record<string, string> = {
  low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
  critical: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
}

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  mitigated: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  closed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
}

export const RiskPanel: React.FC = () => {
  const [risks, setRisks] = useState<any[]>([])
  const [deps, setDeps] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [tab, setTab] = useState<'risks' | 'dependencies'>('risks')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('general')
  const [likelihood, setLikelihood] = useState('medium')
  const [impact, setImpact] = useState('medium')
  const [mitigation, setMitigation] = useState('')
  const [owner, setOwner] = useState('')
  // dependency form
  const [fromNode, setFromNode] = useState('')
  const [toNode, setToNode] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [r, d] = await Promise.all([
        window.electron?.ipcRenderer.invoke('risk:list', {}),
        window.electron?.ipcRenderer.invoke('dependency:list', {})
      ])
      if (r?.success) setRisks(r.risks || [])
      if (d?.success) setDeps(d.dependencies || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreateRisk = async () => {
    if (!title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('risk:create', {
        title,
        category,
        likelihood,
        impact,
        mitigation,
        owner
      })
      if (res?.success) {
        toast.success('Risk added')
        setShowForm(false)
        setTitle('')
        setMitigation('')
        setOwner('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDeleteRisk = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('risk:delete', { id })
    if (res?.success) await load()
  }

  const handleAddDep = async () => {
    if (!fromNode.trim() || !toNode.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('dependency:add', {
        fromNode,
        toNode,
        type: 'depends_on'
      })
      if (res?.success) {
        toast.success('Dependency added')
        setFromNode('')
        setToNode('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleRemoveDep = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('dependency:remove', { id })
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
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary">
          Risk Register & Dependencies
        </h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Track project risks and map task/feature dependencies
        </p>
      </div>

      <div className="px-6 border-b border-arix-border">
        <nav className="flex space-x-6">
          {[
            { id: 'risks' as const, label: 'Risk Register', icon: ExclamationTriangleIcon },
            { id: 'dependencies' as const, label: 'Dependency Mapper', icon: ArrowDownIcon }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center py-3 px-1 border-b-2 text-sm font-medium ${
                tab === t.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-arix-text-secondary hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <t.icon className="h-4 w-4 mr-2" />
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {tab === 'risks' && (
          <>
            <div className="mb-4">
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
              >
                <PlusIcon className="h-4 w-4 mr-1" /> Add Risk
              </button>
            </div>
            {showForm && (
              <div className="mb-4 px-4 py-3 rounded-lg border border-arix-border bg-arix-surface space-y-3">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Risk title"
                  className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category"
                    className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Owner"
                    className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    value={likelihood}
                    onChange={(e) => setLikelihood(e.target.value)}
                    className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Likelihood: Low</option>
                    <option value="medium">Likelihood: Medium</option>
                    <option value="high">Likelihood: High</option>
                  </select>
                  <select
                    value={impact}
                    onChange={(e) => setImpact(e.target.value)}
                    className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Impact: Low</option>
                    <option value="medium">Impact: Medium</option>
                    <option value="high">Impact: High</option>
                  </select>
                </div>
                <input
                  value={mitigation}
                  onChange={(e) => setMitigation(e.target.value)}
                  placeholder="Mitigation plan"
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
                    onClick={handleCreateRisk}
                    className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
            <div className="space-y-3">
              {risks.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <ShieldExclamationIcon className="mx-auto h-12 w-12" />
                  <p className="mt-2 text-sm">No risks registered.</p>
                </div>
              ) : (
                risks.map((r) => (
                  <div key={r.id} className="rounded-lg border border-arix-border bg-arix-bg p-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-arix-text-primary flex items-center">
                          {r.title}
                          <span
                            className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${SCORE_COLORS[r.score >= 6 ? 'critical' : r.score >= 3 ? 'high' : r.score >= 2 ? 'medium' : 'low']}`}
                          >
                            score {r.score}
                          </span>
                          <span
                            className={`ml-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[r.status] || ''}`}
                          >
                            {r.status}
                          </span>
                        </p>
                        <p className="text-xs text-arix-text-secondary mt-1">
                          {r.category} • likelihood: {r.likelihood} • impact: {r.impact}
                          {r.owner && ` • owner: ${r.owner}`}
                        </p>
                        {r.mitigation && (
                          <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                            {r.mitigation}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteRisk(r.id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {tab === 'dependencies' && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-3">
              <input
                value={fromNode}
                onChange={(e) => setFromNode(e.target.value)}
                placeholder="From (e.g. Login)"
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
              />
              <input
                value={toNode}
                onChange={(e) => setToNode(e.target.value)}
                placeholder="Depends on (e.g. Auth API)"
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="mb-4">
              <button
                onClick={handleAddDep}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
              >
                <PlusIcon className="h-4 w-4 mr-1" /> Add Dependency
              </button>
            </div>
            <div className="space-y-2">
              {deps.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <ArrowDownIcon className="mx-auto h-12 w-12" />
                  <p className="mt-2 text-sm">No dependencies mapped.</p>
                </div>
              ) : (
                deps.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-lg border border-arix-border bg-arix-bg p-3 flex items-center justify-between"
                  >
                    <p className="text-sm text-arix-text-primary">
                      <span className="font-medium">{d.fromNode}</span>
                      <ArrowDownIcon className="h-3 w-3 inline mx-2 text-gray-400" />
                      <span className="font-medium">{d.toNode}</span>
                    </p>
                    <button
                      onClick={() => handleRemoveDep(d.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
