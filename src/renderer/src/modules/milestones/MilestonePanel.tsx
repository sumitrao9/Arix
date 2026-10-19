import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  FlagIcon,
  ArrowPathIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type MilestoneStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled'

interface Milestone {
  id: string
  title: string
  description: string
  projectId: string | null
  status: MilestoneStatus
  startDate: number | null
  dueDate: number | null
  completedAt: number | null
  tags: string[]
  createdAt: number
  updatedAt: number
}

const STATUS_COLORS: Record<MilestoneStatus, string> = {
  planned: 'bg-arix-elevated text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
}

const STATUS_ICONS: Record<MilestoneStatus, React.ComponentType<any>> = {
  planned: FlagIcon,
  in_progress: ClockIcon,
  completed: CheckCircleIcon,
  cancelled: XMarkIcon
}

const formatDate = (ts: number | null) => (ts ? new Date(ts).toLocaleDateString() : '—')

export const MilestonePanel: React.FC = () => {
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<MilestoneStatus | 'all'>('all')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null)

  const [form, setForm] = useState({
    title: '',
    description: '',
    projectId: '',
    status: 'planned' as MilestoneStatus,
    startDate: '',
    dueDate: '',
    tags: ''
  })

  const loadMilestones = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('milestones:list', {})
      if (res?.success) setMilestones(res.milestones || [])
      else if (Array.isArray(res)) setMilestones(res)
    } catch (e) {
      console.error('Failed to load milestones:', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMilestones()
  }, [loadMilestones])

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      projectId: '',
      status: 'planned',
      startDate: '',
      dueDate: '',
      tags: ''
    })
    setEditingMilestone(null)
  }

  const handleCreate = async () => {
    if (!form.title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('milestones:create', {
        title: form.title,
        description: form.description,
        projectId: form.projectId || null,
        status: form.status,
        startDate: form.startDate ? new Date(form.startDate).getTime() : null,
        dueDate: form.dueDate ? new Date(form.dueDate).getTime() : null,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      })
      if (res?.success) {
        toast.success('Milestone created successfully')
        await loadMilestones()
        setShowCreateForm(false)
        resetForm()
      } else {
        toast.error(res?.error || 'Failed to create milestone')
      }
    } catch (e: any) {
      toast.error('Failed to create milestone: ' + e.message)
    }
  }

  const handleUpdate = async () => {
    if (!editingMilestone || !form.title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('milestones:update', {
        id: editingMilestone.id,
        updates: {
          title: form.title,
          description: form.description,
          projectId: form.projectId || null,
          status: form.status,
          startDate: form.startDate ? new Date(form.startDate).getTime() : null,
          dueDate: form.dueDate ? new Date(form.dueDate).getTime() : null,
          tags: form.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        }
      })
      if (res?.success) {
        toast.success('Milestone updated successfully')
        await loadMilestones()
        setShowCreateForm(false)
        resetForm()
      } else {
        toast.error(res?.error || 'Failed to update milestone')
      }
    } catch (e: any) {
      toast.error('Failed to update milestone: ' + e.message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this milestone?')) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('milestones:delete', { id })
      if (res?.success) {
        toast.success('Milestone deleted')
        await loadMilestones()
      } else {
        toast.error(res?.error || 'Failed to delete milestone')
      }
    } catch (e: any) {
      toast.error('Failed to delete milestone: ' + e.message)
    }
  }

  const openEditForm = (milestone: Milestone) => {
    setEditingMilestone(milestone)
    setForm({
      title: milestone.title,
      description: milestone.description,
      projectId: milestone.projectId || '',
      status: milestone.status,
      startDate: milestone.startDate
        ? new Date(milestone.startDate).toISOString().split('T')[0]
        : '',
      dueDate: milestone.dueDate ? new Date(milestone.dueDate).toISOString().split('T')[0] : '',
      tags: milestone.tags.join(', ')
    })
    setShowCreateForm(true)
  }

  const filteredMilestones = milestones.filter((m) => {
    const matchesSearch =
      !searchTerm ||
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const isOverdue = (milestone: Milestone) =>
    milestone.dueDate &&
    milestone.dueDate < Date.now() &&
    !['completed', 'cancelled'].includes(milestone.status)

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      {/* Header */}
      <div className="px-6 py-4 border-b border-arix-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-arix-text-primary">Milestones</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Project milestones and timeline tracking
          </p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowCreateForm(true)
          }}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <PlusIcon className="h-4 w-4 mr-1" />
          New Milestone
        </button>
      </div>

      {/* Filters */}
      <div className="px-6 py-3 border-b border-arix-border bg-arix-surface flex items-center space-x-4">
        <div className="flex-1 max-w-md relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search milestones..."
            className="block w-full pl-9 pr-3 py-2 border border-arix-border rounded-md leading-5 bg-arix-bg text-arix-text-primary placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          />
        </div>
        <div className="flex items-center">
          <FunnelIcon className="h-4 w-4 text-gray-400 mr-2" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as MilestoneStatus | 'all')}
            className="block w-40 pl-3 pr-8 py-2 text-base border border-arix-border focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md bg-arix-bg text-arix-text-primary"
          >
            <option value="all">All Status</option>
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface">
          <h3 className="text-sm font-medium text-arix-text-primary mb-3">
            {editingMilestone ? 'Edit Milestone' : 'Create New Milestone'}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter milestone title"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe the milestone"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as MilestoneStatus })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Project ID
              </label>
              <input
                type="text"
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Optional project ID"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="launch, beta, marketing"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end space-x-3">
            <button
              onClick={() => {
                setShowCreateForm(false)
                resetForm()
              }}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancel
            </button>
            <button
              onClick={editingMilestone ? handleUpdate : handleCreate}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {editingMilestone ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Timeline / List View */}
      <div className="flex-1 overflow-y-auto p-6">
        {filteredMilestones.length === 0 ? (
          <div className="text-center py-12">
            <FlagIcon className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-2 text-sm text-arix-text-secondary">
              No milestones found. Create one to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredMilestones.map((milestone) => {
              const StatusIcon = STATUS_ICONS[milestone.status]
              const duration =
                milestone.startDate && milestone.dueDate
                  ? Math.max(
                      1,
                      Math.ceil((milestone.dueDate - milestone.startDate) / (1000 * 60 * 60 * 24))
                    )
                  : null

              return (
                <div
                  key={milestone.id}
                  className="rounded-lg border border-arix-border bg-arix-bg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <StatusIcon className="h-5 w-5 text-gray-400" />
                        <h3 className="text-sm font-medium text-arix-text-primary truncate">
                          {milestone.title}
                        </h3>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[milestone.status]}`}
                        >
                          {milestone.status.replace('_', ' ')}
                        </span>
                      </div>
                      {milestone.description && (
                        <p className="mt-1 text-sm text-arix-text-secondary line-clamp-2">
                          {milestone.description}
                        </p>
                      )}
                      <div className="mt-2 flex items-center space-x-4 text-xs text-arix-text-secondary">
                        {milestone.startDate && (
                          <div className="flex items-center">
                            <CalendarIcon className="h-3 w-3 mr-1" />
                            Start: {formatDate(milestone.startDate)}
                          </div>
                        )}
                        {milestone.dueDate && (
                          <div className="flex items-center">
                            <CalendarIcon className="h-3 w-3 mr-1" />
                            Due: {formatDate(milestone.dueDate)}
                          </div>
                        )}
                        {duration && (
                          <div className="flex items-center">
                            <ClockIcon className="h-3 w-3 mr-1" />
                            {duration} day{duration !== 1 ? 's' : ''}
                          </div>
                        )}
                        {isOverdue(milestone) && (
                          <div className="flex items-center text-red-500">
                            <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
                            Overdue
                          </div>
                        )}
                      </div>
                      {milestone.tags.length > 0 && (
                        <div className="mt-2 flex items-center space-x-2">
                          {milestone.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-arix-elevated dark:bg-gray-600 text-arix-text-primary"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() => openEditForm(milestone)}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(milestone.id)}
                        className="text-xs text-red-600 dark:text-red-400 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
