import React, { useState, useEffect, useCallback } from 'react'
import { PlusIcon, TrashIcon, TicketIcon, UserIcon, TagIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  resolved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  closed: 'bg-arix-elevated text-gray-800 dark:bg-gray-700 dark:text-gray-300'
}

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-gray-500',
  medium: 'text-blue-500',
  high: 'text-orange-500',
  urgent: 'text-red-500'
}

export const TicketsPanel: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [assignee, setAssignee] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('ticket:list', {})
      if (res?.success) setTickets(res.tickets || [])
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
      const res = await window.electron?.ipcRenderer.invoke('ticket:create', {
        title,
        description,
        priority,
        assignee: assignee || null,
        status: 'open',
        tags: []
      })
      if (res?.success) {
        toast.success('Ticket created')
        setShowForm(false)
        setTitle('')
        setDescription('')
        setAssignee('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleUpdate = async (id: string, status: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('ticket:update', {
      id,
      updates: { status }
    })
    if (res?.success) await load()
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('ticket:delete', { id })
    if (res?.success) await load()
  }

  const filtered =
    statusFilter === 'all' ? tickets : tickets.filter((t) => t.status === statusFilter)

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
          <h1 className="text-xl font-semibold text-arix-text-primary">Support Tickets</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Internal support tickets for client requests
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Ticket
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ticket title"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Description"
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
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="Assignee"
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
              Create
            </button>
          </div>
        </div>
      )}

      <div className="px-6 py-3 border-b border-arix-border bg-arix-surface flex items-center space-x-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="block w-40 pl-3 pr-8 py-2 text-base border border-arix-border focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md bg-arix-bg text-arix-text-primary"
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <TicketIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No tickets found.</p>
          </div>
        ) : (
          filtered.map((t) => (
            <div
              key={t.id}
              className="rounded-lg border border-arix-border bg-arix-bg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-arix-text-primary">{t.title}</p>
                <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                  <span className={PRIORITY_COLORS[t.priority]}>{t.priority}</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[t.status] || ''}`}
                  >
                    {t.status}
                  </span>
                  {t.assignee && (
                    <span className="flex items-center">
                      <UserIcon className="h-3 w-3 mr-1" />
                      {t.assignee}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {t.status !== 'resolved' && t.status !== 'closed' && (
                  <button
                    onClick={() => handleUpdate(t.id, 'resolved')}
                    className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                  >
                    Resolve
                  </button>
                )}
                <button
                  onClick={() => handleDelete(t.id)}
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
