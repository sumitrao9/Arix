import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  BeakerIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-gray-500',
  medium: 'text-blue-500',
  high: 'text-orange-500',
  critical: 'text-red-500'
}

export const QAPanel: React.FC = () => {
  const [cases, setCases] = useState<any[]>([])
  const [gate, setGate] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [module, setModule] = useState('general')
  const [priority, setPriority] = useState('medium')
  const [expected, setExpected] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, gateRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('testcase:list', {}),
        window.electron?.ipcRenderer.invoke('qualitygate:get', {})
      ])
      if (listRes?.success) setCases(listRes.testCases || [])
      if (gateRes?.success) setGate(gateRes.gate)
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
    if (!title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('testcase:create', {
        title,
        module,
        priority,
        expectedResult: expected,
        qualityGate: { blockDeploy: priority === 'critical', minPassRate: 80 }
      })
      if (res?.success) {
        toast.success('Test case created')
        setShowForm(false)
        setTitle('')
        setExpected('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleRun = async (id: string, status: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('testcase:run', { id, status })
    if (res?.success) await load()
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('testcase:delete', { id })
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
          <h1 className="text-xl font-semibold text-arix-text-primary">
            Test Cases & Quality Gates
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Manage QA coverage and deployment gates
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Test Case
        </button>
      </div>

      {gate && (
        <div className="px-6 py-3 border-b border-arix-border bg-arix-surface flex items-center space-x-6">
          <div className="flex items-center text-sm">
            <ShieldCheckIcon className="h-4 w-4 mr-1 text-gray-400" />
            Pass rate: <span className="font-semibold ml-1">{gate.passRate}%</span>
          </div>
          <div className="text-sm text-arix-text-secondary">
            {gate.passing}/{gate.total} passing
          </div>
          <div
            className={`text-sm font-medium ${gate.wouldBlock ? 'text-red-600' : 'text-green-600'}`}
          >
            {gate.wouldBlock ? 'Blocks deploy' : 'Cleared for deploy'}
          </div>
        </div>
      )}

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Test case title"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={module}
              onChange={(e) => setModule(e.target.value)}
              placeholder="Module"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <input
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Expected result"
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
              Create
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {cases.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <BeakerIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No test cases yet.</p>
          </div>
        ) : (
          cases.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-arix-border bg-arix-bg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-arix-text-primary">{c.title}</p>
                <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                  <span className={PRIORITY_COLORS[c.priority]}>{c.priority}</span>
                  <span>• {c.module}</span>
                  {c.lastRun && (
                    <span className="flex items-center">
                      {c.lastRun === 'passed' ? (
                        <CheckCircleIcon className="h-3 w-3 mr-1 text-green-500" />
                      ) : (
                        <XCircleIcon className="h-3 w-3 mr-1 text-red-500" />
                      )}
                      {c.lastRun}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleRun(c.id, 'passed')}
                  className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 hover:bg-green-200"
                >
                  Pass
                </button>
                <button
                  onClick={() => handleRun(c.id, 'failed')}
                  className="text-xs px-2 py-1 rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 hover:bg-red-200"
                >
                  Fail
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
