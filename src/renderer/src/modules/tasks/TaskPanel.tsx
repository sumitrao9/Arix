import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronDownIcon,
  CheckCircleIcon,
  CircleStackIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  UserIcon,
  TagIcon,
  CalendarIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type TaskStatus = 'open' | 'in_progress' | 'review' | 'done' | 'cancelled'
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  assignee: string | null
  leadId: string | null
  projectId: string | null
  dueDate: number | null
  completedAt: number | null
  tags: string[]
  createdAt: number
  updatedAt: number
}

const STATUS_COLUMNS: { status: TaskStatus; label: string; color: string }[] = [
  {
    status: 'open',
    label: 'Open',
    color: 'bg-arix-elevated text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  },
  {
    status: 'in_progress',
    label: 'In Progress',
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
  },
  {
    status: 'review',
    label: 'Review',
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
  },
  {
    status: 'done',
    label: 'Done',
    color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
  },
  {
    status: 'cancelled',
    label: 'Cancelled',
    color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
  }
]

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: 'text-gray-500',
  medium: 'text-blue-500',
  high: 'text-orange-500',
  urgent: 'text-red-500'
}

const formatDate = (ts: number | null) => (ts ? new Date(ts).toLocaleDateString() : '—')

export const TaskPanel: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null)

  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'open' as TaskStatus,
    priority: 'medium' as TaskPriority,
    assignee: '',
    leadId: '',
    projectId: '',
    dueDate: '',
    tags: ''
  })

  const loadTasks = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('tasks:list', {})
      if (res?.success) setTasks(res.tasks || [])
      else if (Array.isArray(res)) setTasks(res)
    } catch (e) {
      console.error('Failed to load tasks:', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      status: 'open',
      priority: 'medium',
      assignee: '',
      leadId: '',
      projectId: '',
      dueDate: '',
      tags: ''
    })
    setEditingTask(null)
  }

  const handleCreate = async () => {
    if (!form.title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('tasks:create', {
        title: form.title,
        description: form.description,
        status: form.status,
        priority: form.priority,
        assignee: form.assignee || null,
        leadId: form.leadId || null,
        projectId: form.projectId || null,
        dueDate: form.dueDate ? new Date(form.dueDate).getTime() : null,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      })
      if (res?.success) {
        toast.success('Task created successfully')
        await loadTasks()
        setShowCreateForm(false)
        resetForm()
      } else {
        toast.error(res?.error || 'Failed to create task')
      }
    } catch (e: any) {
      toast.error('Failed to create task: ' + e.message)
    }
  }

  const handleUpdate = async () => {
    if (!editingTask || !form.title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('tasks:update', {
        id: editingTask.id,
        updates: {
          title: form.title,
          description: form.description,
          status: form.status,
          priority: form.priority,
          assignee: form.assignee || null,
          leadId: form.leadId || null,
          projectId: form.projectId || null,
          dueDate: form.dueDate ? new Date(form.dueDate).getTime() : null,
          tags: form.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        }
      })
      if (res?.success) {
        toast.success('Task updated successfully')
        await loadTasks()
        setShowCreateForm(false)
        resetForm()
      } else {
        toast.error(res?.error || 'Failed to update task')
      }
    } catch (e: any) {
      toast.error('Failed to update task: ' + e.message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('tasks:delete', { id })
      if (res?.success) {
        toast.success('Task deleted')
        await loadTasks()
      } else {
        toast.error(res?.error || 'Failed to delete task')
      }
    } catch (e: any) {
      toast.error('Failed to delete task: ' + e.message)
    }
  }

  const openEditForm = (task: Task) => {
    setEditingTask(task)
    setForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee || '',
      leadId: task.leadId || '',
      projectId: task.projectId || '',
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
      tags: task.tags.join(', ')
    })
    setShowCreateForm(true)
  }

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !searchTerm ||
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.assignee?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getTasksByStatus = (status: TaskStatus) => filteredTasks.filter((t) => t.status === status)

  const isOverdue = (task: Task) =>
    task.dueDate && task.dueDate < Date.now() && !['done', 'cancelled'].includes(task.status)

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
          <h1 className="text-xl font-semibold text-arix-text-primary">Tasks</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Manage project tasks, assignments, and deadlines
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
          New Task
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
            placeholder="Search tasks..."
            className="block w-full pl-9 pr-3 py-2 border border-arix-border rounded-md leading-5 bg-arix-bg text-arix-text-primary placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          />
        </div>
        <div className="flex items-center">
          <FunnelIcon className="h-4 w-4 text-gray-400 mr-2" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
            className="block w-40 pl-3 pr-8 py-2 text-base border border-arix-border focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md bg-arix-bg text-arix-text-primary"
          >
            <option value="all">All Status</option>
            {STATUS_COLUMNS.map((col) => (
              <option key={col.status} value={col.status}>
                {col.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface">
          <h3 className="text-sm font-medium text-arix-text-primary mb-3">
            {editingTask ? 'Edit Task' : 'Create New Task'}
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
                placeholder="Enter task title"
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
                placeholder="Describe the task"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {STATUS_COLUMNS.map((col) => (
                  <option key={col.status} value={col.status}>
                    {col.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Assignee
              </label>
              <input
                type="text"
                value={form.assignee}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Assignee name"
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
            <div>
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Lead ID
              </label>
              <input
                type="text"
                value={form.leadId}
                onChange={(e) => setForm({ ...form, leadId: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Optional lead ID"
              />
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
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-arix-text-primary mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="bug, feature, improvement"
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
              onClick={editingTask ? handleUpdate : handleCreate}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {editingTask ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto">
        <div className="flex space-x-4 p-6 min-w-[900px]">
          {STATUS_COLUMNS.map((column) => {
            const columnTasks = getTasksByStatus(column.status)
            return (
              <div key={column.status} className="flex-1 bg-arix-elevated rounded-lg p-3">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-arix-text-primary">{column.label}</h3>
                  <span className="text-xs text-arix-text-secondary">{columnTasks.length}</span>
                </div>
                <div className="space-y-2">
                  {columnTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-arix-bg rounded-md p-3 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-arix-text-primary truncate">
                            {task.title}
                          </p>
                          {task.assignee && (
                            <div className="mt-1 flex items-center text-xs text-arix-text-secondary">
                              <UserIcon className="h-3 w-3 mr-1" />
                              {task.assignee}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 ml-2">
                          <span className={`text-xs font-medium ${PRIORITY_COLORS[task.priority]}`}>
                            {task.priority}
                          </span>
                          {isOverdue(task) && (
                            <ExclamationTriangleIcon
                              className="h-4 w-4 text-red-500"
                              title="Overdue"
                            />
                          )}
                        </div>
                      </div>
                      {(task.dueDate || task.tags.length > 0) && (
                        <div className="mt-2 flex items-center space-x-3 text-xs text-arix-text-secondary">
                          {task.dueDate && (
                            <div className="flex items-center">
                              <CalendarIcon className="h-3 w-3 mr-1" />
                              {formatDate(task.dueDate)}
                            </div>
                          )}
                          {task.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-arix-elevated dark:bg-gray-600 text-arix-text-primary"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Expanded Details */}
                      {expandedTaskId === task.id && (
                        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                          {task.description && (
                            <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">
                              {task.description}
                            </p>
                          )}
                          <div className="flex items-center justify-between">
                            <div className="text-xs text-arix-text-secondary">
                              Created {formatDate(task.createdAt)}
                              {task.completedAt && ` • Completed ${formatDate(task.completedAt)}`}
                            </div>
                            <div className="flex space-x-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openEditForm(task)
                                }}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800"
                              >
                                Edit
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDelete(task.id)
                                }}
                                className="text-xs text-red-600 dark:text-red-400 hover:text-red-800"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {columnTasks.length === 0 && (
                    <div className="text-center py-4 text-xs text-gray-400 dark:text-gray-500">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
