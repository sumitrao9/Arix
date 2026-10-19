import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  implemented: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
}

export const ChangeRequestsPanel: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [requester, setRequester] = useState('')
  const [impact, setImpact] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('change:list', {})
      if (res?.success) setRequests(res.changes || [])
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
      const res = await window.electron?.ipcRenderer.invoke('change:create', {
        title,
        description,
        priority,
        requester: requester || null,
        impact,
        status: 'pending',
        approver: null,
        approvedAt: null,
        implementedAt: null
      })
      if (res?.success) {
        toast.success('Change request created')
        setShowForm(false)
        setTitle('')
        setDescription('')
        setRequester('')
        setImpact('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleApprove = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('change:approve', {
      id,
      approver: 'current-user'
    })
    if (res?.success) {
      toast.success('Approved')
      await load()
    }
  }

  const handleReject = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('change:reject', {
      id,
      approver: 'current-user',
      reason: 'Rejected'
    })
    if (res?.success) {
      toast.success('Rejected')
      await load()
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Change Requests</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Formal scope change workflow with approval
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Request
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Change request title"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Describe the change"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <input
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
              placeholder="Requester"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <input
            value={impact}
            onChange={(e) => setImpact(e.target.value)}
            placeholder="Impact description"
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
              Submit
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {requests.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ClipboardDocumentListIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No change requests yet.</p>
          </div>
        ) : (
          requests.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-arix-border bg-arix-bg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-arix-text-primary">{r.title}</p>
                <p className="text-xs text-arix-text-secondary">{r.description}</p>
                <div className="flex items-center space-x-2 mt-1 text-xs text-arix-text-secondary">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[r.status] || ''}`}
                  >
                    {r.status}
                  </span>
                  <span>Priority: {r.priority}</span>
                  {r.requester && <span>By: {r.requester}</span>}
                </div>
              </div>
              {r.status === 'pending' && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleApprove(r.id)}
                    className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                  >
                    <CheckCircleIcon className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => handleReject(r.id)}
                    className="text-xs px-2 py-1 rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                  >
                    <XCircleIcon className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
