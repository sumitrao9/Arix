import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  PlayIcon,
  BoltIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const STAGE_COLORS: Record<string, string> = {
  pending: 'bg-arix-elevated text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  running: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  skipped: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
}

const ENV_COLORS: Record<string, string> = {
  dev: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  staging: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  production: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
}

export const CICDPanel: React.FC = () => {
  const [pipelines, setPipelines] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [repo, setRepo] = useState('')
  const [environment, setEnvironment] = useState('staging')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('cicd:list', {})
      if (res?.success) setPipelines(res.pipelines || [])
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
      const res = await window.electron?.ipcRenderer.invoke('cicd:create', {
        name,
        repo,
        environment
      })
      if (res?.success) {
        toast.success('Pipeline created')
        setShowForm(false)
        setName('')
        setRepo('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleRun = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('cicd:run', { id })
    if (res?.success) {
      toast.success('Pipeline run completed')
      await load()
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('cicd:delete', { id })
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
          <h1 className="text-xl font-semibold text-arix-text-primary">CI/CD Pipelines</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Define and monitor deployment pipelines
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Pipeline
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Pipeline name"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="Repository URL"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={environment}
            onChange={(e) => setEnvironment(e.target.value)}
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          >
            <option value="dev">dev</option>
            <option value="staging">staging</option>
            <option value="production">production</option>
          </select>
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

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {pipelines.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <BoltIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No pipelines yet.</p>
          </div>
        ) : (
          pipelines.map((p) => (
            <div key={p.id} className="rounded-lg border border-arix-border bg-arix-bg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-arix-text-primary flex items-center">
                    {p.name}
                    <span
                      className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${ENV_COLORS[p.environment] || ''}`}
                    >
                      {p.environment}
                    </span>
                  </h3>
                  <p className="text-xs text-arix-text-secondary">
                    {p.repo || 'no repo'} • {p.branch}
                  </p>
                  {p.lastStatus && (
                    <p className="text-xs text-arix-text-secondary mt-1 flex items-center">
                      {p.lastStatus === 'success' ? (
                        <CheckCircleIcon className="h-3 w-3 mr-1 text-green-500" />
                      ) : (
                        <XCircleIcon className="h-3 w-3 mr-1 text-red-500" />
                      )}
                      Last run: {p.lastStatus}
                      {p.lastRun && (
                        <span className="ml-1 flex items-center">
                          <ClockIcon className="h-3 w-3 mr-1" />
                          {new Date(p.lastRun).toLocaleDateString()}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleRun(p.id)}
                    className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-200 inline-flex items-center"
                  >
                    <PlayIcon className="h-3 w-3 mr-1" /> Run
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.stages?.map((s: any) => (
                  <span
                    key={s.id}
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STAGE_COLORS[s.status] || ''}`}
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
