import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type TaskStatus = 'open' | 'in_progress' | 'review' | 'done' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Task {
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

const DEFAULT_TAGS = ['bug', 'feature', 'improvement', 'documentation', 'testing']

export function getTasks(filters?: {
  status?: TaskStatus
  leadId?: string
  projectId?: string
  assignee?: string
  limit?: number
}): Task[] {
  const tasks = (store.get('tasks.tasks') as Task[]) || []
  let filtered = tasks

  if (filters?.status) {
    filtered = filtered.filter((t) => t.status === filters.status)
  }
  if (filters?.leadId) {
    filtered = filtered.filter((t) => t.leadId === filters.leadId)
  }
  if (filters?.projectId) {
    filtered = filtered.filter((t) => t.projectId === filters.projectId)
  }
  if (filters?.assignee) {
    filtered = filtered.filter((t) => t.assignee === filters.assignee)
  }

  return filtered.sort((a, b) => b.createdAt - a.createdAt).slice(0, filters?.limit || 200)
}

export function getTaskById(id: string): Task | null {
  const tasks = (store.get('tasks.tasks') as Task[]) || []
  return tasks.find((t) => t.id === id) || null
}

export function createTask(options: {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assignee?: string
  leadId?: string
  projectId?: string
  dueDate?: number
  tags?: string[]
}): Task {
  const now = Date.now()
  const task: Task = {
    id: `task-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: options.title,
    description: options.description || '',
    status: options.status || 'open',
    priority: options.priority || 'medium',
    assignee: options.assignee || null,
    leadId: options.leadId || null,
    projectId: options.projectId || null,
    dueDate: options.dueDate || null,
    completedAt: options.status === 'done' ? now : null,
    tags: options.tags || [],
    createdAt: now,
    updatedAt: now
  }

  const tasks = (store.get('tasks.tasks') as Task[]) || []
  tasks.push(task)
  store.set('tasks.tasks', tasks)

  return task
}

export function updateTask(
  id: string,
  updates: Partial<Omit<Task, 'id' | 'createdAt'>>
): Task | null {
  const tasks = (store.get('tasks.tasks') as Task[]) || []
  const index = tasks.findIndex((t) => t.id === id)
  if (index === -1) return null

  const updated = { ...tasks[index], ...updates, updatedAt: Date.now() }
  if (updates.status === 'done' && !updated.completedAt) {
    updated.completedAt = Date.now()
  }
  if (updates.status && updates.status !== 'done') {
    updated.completedAt = null
  }

  tasks[index] = updated
  store.set('tasks.tasks', tasks)

  return updated
}

export function deleteTask(id: string): boolean {
  const tasks = (store.get('tasks.tasks') as Task[]) || []
  const filtered = tasks.filter((t) => t.id !== id)
  if (filtered.length === tasks.length) return false
  store.set('tasks.tasks', filtered)
  return true
}

export function getTaskStats(): {
  total: number
  open: number
  inProgress: number
  review: number
  done: number
  cancelled: number
  overdue: number
  byPriority: Record<TaskPriority, number>
} {
  const all = (store.get('tasks.tasks') as Task[]) || []
  const now = Date.now()

  return {
    total: all.length,
    open: all.filter((t) => t.status === 'open').length,
    inProgress: all.filter((t) => t.status === 'in_progress').length,
    review: all.filter((t) => t.status === 'review').length,
    done: all.filter((t) => t.status === 'done').length,
    cancelled: all.filter((t) => t.status === 'cancelled').length,
    overdue: all.filter(
      (t) => t.dueDate && t.dueDate < now && !['done', 'cancelled'].includes(t.status)
    ).length,
    byPriority: {
      low: all.filter((t) => t.priority === 'low').length,
      medium: all.filter((t) => t.priority === 'medium').length,
      high: all.filter((t) => t.priority === 'high').length,
      urgent: all.filter((t) => t.priority === 'urgent').length
    }
  }
}
