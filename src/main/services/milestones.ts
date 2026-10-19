import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type MilestoneStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled'

export interface Milestone {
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

export function getMilestones(filters?: {
  status?: MilestoneStatus
  projectId?: string
  limit?: number
}): Milestone[] {
  const milestones = (store.get('milestones.milestones') as Milestone[]) || []
  let filtered = milestones

  if (filters?.status) {
    filtered = filtered.filter((m) => m.status === filters.status)
  }
  if (filters?.projectId) {
    filtered = filtered.filter((m) => m.projectId === filters.projectId)
  }

  return filtered
    .sort((a, b) => (a.startDate || a.createdAt) - (b.startDate || b.createdAt))
    .slice(0, filters?.limit || 200)
}

export function getMilestoneById(id: string): Milestone | null {
  const milestones = (store.get('milestones.milestones') as Milestone[]) || []
  return milestones.find((m) => m.id === id) || null
}

export function createMilestone(options: {
  title: string
  description?: string
  projectId?: string
  status?: MilestoneStatus
  startDate?: number
  dueDate?: number
  tags?: string[]
}): Milestone {
  const now = Date.now()
  const milestone: Milestone = {
    id: `milestone-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: options.title,
    description: options.description || '',
    projectId: options.projectId || null,
    status: options.status || 'planned',
    startDate: options.startDate || null,
    dueDate: options.dueDate || null,
    completedAt: options.status === 'completed' ? now : null,
    tags: options.tags || [],
    createdAt: now,
    updatedAt: now
  }

  const milestones = (store.get('milestones.milestones') as Milestone[]) || []
  milestones.push(milestone)
  store.set('milestones.milestones', milestones)

  return milestone
}

export function updateMilestone(
  id: string,
  updates: Partial<Omit<Milestone, 'id' | 'createdAt'>>
): Milestone | null {
  const milestones = (store.get('milestones.milestones') as Milestone[]) || []
  const index = milestones.findIndex((m) => m.id === id)
  if (index === -1) return null

  const updated = { ...milestones[index], ...updates, updatedAt: Date.now() }
  if (updates.status === 'completed' && !updated.completedAt) {
    updated.completedAt = Date.now()
  }
  if (updates.status && updates.status !== 'completed') {
    updated.completedAt = null
  }

  milestones[index] = updated
  store.set('milestones.milestones', milestones)

  return updated
}

export function deleteMilestone(id: string): boolean {
  const milestones = (store.get('milestones.milestones') as Milestone[]) || []
  const filtered = milestones.filter((m) => m.id !== id)
  if (filtered.length === milestones.length) return false
  store.set('milestones.milestones', filtered)
  return true
}

export function getMilestoneStats(): {
  total: number
  planned: number
  inProgress: number
  completed: number
  cancelled: number
  overdue: number
} {
  const all = (store.get('milestones.milestones') as Milestone[]) || []
  const now = Date.now()

  return {
    total: all.length,
    planned: all.filter((m) => m.status === 'planned').length,
    inProgress: all.filter((m) => m.status === 'in_progress').length,
    completed: all.filter((m) => m.status === 'completed').length,
    cancelled: all.filter((m) => m.status === 'cancelled').length,
    overdue: all.filter(
      (m) => m.dueDate && m.dueDate < now && !['completed', 'cancelled'].includes(m.status)
    ).length
  }
}
