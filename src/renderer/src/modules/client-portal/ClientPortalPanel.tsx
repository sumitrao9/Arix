import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  LinkIcon,
  UserCircleIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  paused: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  closed: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  pending: 'bg-arix-elevated text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  delivered: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
}

export const ClientPortalPanel: React.FC = () => {
  const [portals, setPortals] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [clientName, setClientName] = useState('')
  const [projectId, setProjectId] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('portal:list', {})
      if (res?.success) setPortals(res.portals || [])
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
    if (!clientName.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('portal:create', {
        clientName,
        projectId: projectId || undefined
      })
      if (res?.success) {
        toast.success('Client portal created')
        setShowForm(false)
        setClientName('')
        setProjectId('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('portal:delete', { id })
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Client Portal</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Share project status and deliverables with clients
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Portal
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Client name"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            placeholder="Project ID (optional)"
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

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {portals.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <UserCircleIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No client portals yet.</p>
          </div>
        ) : (
          portals.map((p) => (
            <div key={p.id} className="rounded-lg border border-arix-border bg-arix-bg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-arix-text-primary flex items-center">
                    {p.clientName}
                    <span
                      className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[p.status] || ''}`}
                    >
                      {p.status}
                    </span>
                  </h3>
                  <div className="mt-1 flex items-center text-xs text-arix-text-secondary">
                    <LinkIcon className="h-3 w-3 mr-1" />
                    portal/{p.sharedToken}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>

              {p.milestones?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-arix-text-secondary mb-1">Milestones</p>
                  <div className="flex flex-wrap gap-2">
                    {p.milestones.map((m: any) => (
                      <span
                        key={m.id}
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[m.status] || ''}`}
                      >
                        {m.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {p.deliverables?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-arix-text-secondary mb-1">Deliverables</p>
                  <ul className="space-y-1">
                    {p.deliverables.map((d: any) => (
                      <li key={d.id} className="flex items-center text-sm text-arix-text-primary">
                        <CheckBadgeIcon className="h-3 w-3 mr-2 text-gray-400" />
                        {d.name}
                        <span className={`ml-2 text-xs ${STATUS_COLORS[d.status] || ''}`}>
                          {d.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
