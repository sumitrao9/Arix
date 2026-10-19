import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  TicketIcon,
  ClipboardDocumentListIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Kind = 'ticket' | 'change'

interface UnifiedRequest {
  id: string
  kind: Kind
  title: string
  description: string
  status: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  createdAt: number
  // ticket-only
  assignee?: string | null
  // change-only
  requester?: string | null
  approver?: string | null
}

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-gray-500',
  medium: 'text-blue-500',
  high: 'text-orange-500',
  urgent: 'text-red-500'
}

const STATUS_COLORS: Record<string, string> = {
  open: 'text-blue-500',
  in_progress: 'text-orange-500',
  resolved: 'text-green-500',
  closed: 'text-gray-500',
  pending: 'text-orange-500',
  approved: 'text-green-500',
  rejected: 'text-red-500',
  implemented: 'text-blue-500'
}

// Tickets and change requests are the same object from the user's side — a
// request that needs someone to act on it — so they live in one list with
// one create flow, not two separate destinations. The only real difference
// (change requests need approval) shows up as an inline action, not a tab.
export const RequestsPanel: React.FC = () => {
  const [requests, setRequests] = useState<UnifiedRequest[]>([])
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [kind, setKind] = useState<Kind>('ticket')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<UnifiedRequest['priority']>('medium')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [ticketRes, changeRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('ticket:list', {}),
        window.electron?.ipcRenderer.invoke('change:list', {})
      ])
      const tickets: UnifiedRequest[] = (ticketRes?.success ? ticketRes.data : []).map(
        (t: any) => ({ ...t, kind: 'ticket' as const })
      )
      const changes: UnifiedRequest[] = (changeRes?.success ? changeRes.changes : []).map(
        (c: any) => ({ ...c, kind: 'change' as const })
      )
      setRequests([...tickets, ...changes].sort((a, b) => b.createdAt - a.createdAt))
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
    () => (filter === 'all' ? requests : requests.filter((r) => r.kind === filter)),
    [requests, filter]
  )

  const handleCreate = async () => {
    if (!title.trim()) return
    try {
      const channel = kind === 'ticket' ? 'ticket:create' : 'change:create'
      const body =
        kind === 'ticket' ? { title, description, priority } : { title, description, priority }
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke(channel, body)
      if (res?.success) {
        toast.success(`${kind === 'ticket' ? 'Ticket' : 'Change request'} created`)
        setShowForm(false)
        setTitle('')
        setDescription('')
        await load()
      } else {
        toast.error(res?.error || 'Failed to create')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleApprove = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('change:approve', {
      id,
      approver: 'me'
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
      approver: 'me',
      reason: ''
    })
    if (res?.success) {
      toast.success('Rejected')
      await load()
    }
  }

  const handleDelete = async (r: UnifiedRequest) => {
    const channel = r.kind === 'ticket' ? 'ticket:delete' : 'change:update'
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke(channel, { id: r.id })
    if (res?.success) await load()
  }

  const ticketCount = requests.filter((r) => r.kind === 'ticket').length
  const changeCount = requests.filter((r) => r.kind === 'change').length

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
          <h1 className="text-xl font-semibold text-arix-text-primary">Requests</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Support tickets and change requests — one queue
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Request
        </button>
      </div>

      <div className="px-6 py-3 border-b border-arix-border flex space-x-2">
        {(
          [
            { id: 'all', label: `All (${requests.length})` },
            { id: 'ticket', label: `Tickets (${ticketCount})` },
            { id: 'change', label: `Change Requests (${changeCount})` }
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
            <button
              onClick={() => setKind('ticket')}
              className={`text-xs px-3 py-1.5 rounded-md border ${kind === 'ticket' ? 'border-arix-accent text-arix-accent' : 'border-arix-border text-arix-text-secondary'}`}
            >
              Ticket
            </button>
            <button
              onClick={() => setKind('change')}
              className={`text-xs px-3 py-1.5 rounded-md border ${kind === 'change' ? 'border-arix-accent text-arix-accent' : 'border-arix-border text-arix-text-secondary'}`}
            >
              Change Request
            </button>
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Description"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as UnifiedRequest['priority'])}
            className="rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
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

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {visible.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <TicketIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No requests yet.</p>
          </div>
        ) : (
          visible.map((r) => {
            const Icon = r.kind === 'ticket' ? TicketIcon : ClipboardDocumentListIcon
            return (
              <div
                key={`${r.kind}-${r.id}`}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div className="flex items-start flex-1 min-w-0">
                  <Icon className="h-4 w-4 mt-0.5 mr-2 text-arix-text-tertiary flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-arix-text-primary">{r.title}</p>
                    <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                      <span className={PRIORITY_COLORS[r.priority]}>{r.priority}</span>
                      <span className={STATUS_COLORS[r.status]}>{r.status.replace('_', ' ')}</span>
                      <span className="capitalize">{r.kind}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
                  {r.kind === 'change' && r.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleApprove(r.id)}
                        className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(r.id)}
                        className="text-xs px-2 py-1 rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {r.kind === 'ticket' && (
                    <button
                      onClick={() => handleDelete(r)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
