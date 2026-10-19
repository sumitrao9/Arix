import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface TimeEntry {
  id: string
  taskId: string | null
  milestoneId: string | null
  leadId: string | null
  projectId: string | null
  assignee: string | null
  description: string
  startTime: number
  endTime: number | null
  durationMinutes: number | null
  billable: boolean
  tags: string[]
  createdAt: number
  updatedAt: number
}

export function getTimeEntries(filters?: {
  taskId?: string
  milestoneId?: string
  leadId?: string
  projectId?: string
  assignee?: string
  dateFrom?: number
  dateTo?: number
  limit?: number
}): TimeEntry[] {
  const entries = (store.get('time.entries') as TimeEntry[]) || []
  let filtered = entries

  if (filters?.taskId) filtered = filtered.filter((e) => e.taskId === filters.taskId)
  if (filters?.milestoneId) filtered = filtered.filter((e) => e.milestoneId === filters.milestoneId)
  if (filters?.leadId) filtered = filtered.filter((e) => e.leadId === filters.leadId)
  if (filters?.projectId) filtered = filtered.filter((e) => e.projectId === filters.projectId)
  if (filters?.assignee) filtered = filtered.filter((e) => e.assignee === filters.assignee)
  if (filters?.dateFrom) filtered = filtered.filter((e) => e.startTime >= filters.dateFrom!)
  if (filters?.dateTo) filtered = filtered.filter((e) => e.startTime <= filters.dateTo!)

  return filtered.sort((a, b) => b.startTime - a.startTime).slice(0, filters?.limit || 500)
}

export function getTimeEntryById(id: string): TimeEntry | null {
  const entries = (store.get('time.entries') as TimeEntry[]) || []
  return entries.find((e) => e.id === id) || null
}

export function getActiveEntry(assignee?: string): TimeEntry | null {
  const entries = (store.get('time.entries') as TimeEntry[]) || []
  return entries.find((e) => !e.endTime && (!assignee || e.assignee === assignee)) || null
}

export function startTimeEntry(options: {
  taskId?: string
  milestoneId?: string
  leadId?: string
  projectId?: string
  assignee?: string
  description?: string
  billable?: boolean
  tags?: string[]
}): TimeEntry {
  const now = Date.now()
  const entry: TimeEntry = {
    id: `time-${now}-${Math.random().toString(36).slice(2, 8)}`,
    taskId: options.taskId || null,
    milestoneId: options.milestoneId || null,
    leadId: options.leadId || null,
    projectId: options.projectId || null,
    assignee: options.assignee || null,
    description: options.description || '',
    startTime: now,
    endTime: null,
    durationMinutes: null,
    billable: options.billable !== false,
    tags: options.tags || [],
    createdAt: now,
    updatedAt: now
  }

  const entries = (store.get('time.entries') as TimeEntry[]) || []
  entries.push(entry)
  store.set('time.entries', entries)

  return entry
}

export function stopTimeEntry(id: string): TimeEntry | null {
  const entries = (store.get('time.entries') as TimeEntry[]) || []
  const index = entries.findIndex((e) => e.id === id)
  if (index === -1) return null

  const now = Date.now()
  const durationMinutes = Math.round((now - entries[index].startTime) / 60000)
  const updated = {
    ...entries[index],
    endTime: now,
    durationMinutes,
    updatedAt: now
  }
  entries[index] = updated
  store.set('time.entries', entries)

  return updated
}

export function createTimeEntry(options: {
  taskId?: string
  milestoneId?: string
  leadId?: string
  projectId?: string
  assignee?: string
  description?: string
  startTime: number
  endTime?: number
  durationMinutes?: number
  billable?: boolean
  tags?: string[]
}): TimeEntry {
  const now = Date.now()
  const durationMinutes =
    options.durationMinutes ??
    (options.endTime ? Math.round((options.endTime - options.startTime) / 60000) : 0)

  const entry: TimeEntry = {
    id: `time-${now}-${Math.random().toString(36).slice(2, 8)}`,
    taskId: options.taskId || null,
    milestoneId: options.milestoneId || null,
    leadId: options.leadId || null,
    projectId: options.projectId || null,
    assignee: options.assignee || null,
    description: options.description || '',
    startTime: options.startTime,
    endTime: options.endTime ?? null,
    durationMinutes,
    billable: options.billable !== false,
    tags: options.tags || [],
    createdAt: now,
    updatedAt: now
  }

  const entries = (store.get('time.entries') as TimeEntry[]) || []
  entries.push(entry)
  store.set('time.entries', entries)

  return entry
}

export function updateTimeEntry(
  id: string,
  updates: Partial<Omit<TimeEntry, 'id' | 'createdAt'>>
): TimeEntry | null {
  const entries = (store.get('time.entries') as TimeEntry[]) || []
  const index = entries.findIndex((e) => e.id === id)
  if (index === -1) return null

  const updated = { ...entries[index], ...updates, updatedAt: Date.now() }
  if (updated.endTime && updated.startTime) {
    updated.durationMinutes = Math.round((updated.endTime - updated.startTime) / 60000)
  }
  entries[index] = updated
  store.set('time.entries', entries)

  return updated
}

export function deleteTimeEntry(id: string): boolean {
  const entries = (store.get('time.entries') as TimeEntry[]) || []
  const filtered = entries.filter((e) => e.id !== id)
  if (filtered.length === entries.length) return false
  store.set('time.entries', filtered)
  return true
}

export function getTimeStats(filters?: { assignee?: string; projectId?: string }): {
  totalEntries: number
  totalMinutes: number
  billableMinutes: number
  activeEntries: number
  byAssignee: Record<string, number>
  byProject: Record<string, number>
  todayMinutes: number
  weekMinutes: number
} {
  const all = (store.get('time.entries') as TimeEntry[]) || []
  const now = Date.now()
  const dayStart = new Date().setHours(0, 0, 0, 0)
  const weekStart = dayStart - 6 * 24 * 60 * 60 * 1000

  const byAssignee: Record<string, number> = {}
  const byProject: Record<string, number> = {}

  let totalMinutes = 0
  let billableMinutes = 0
  let activeEntries = 0
  let todayMinutes = 0
  let weekMinutes = 0

  for (const e of all) {
    const mins = e.durationMinutes || 0
    if (!e.endTime) activeEntries++
    totalMinutes += mins
    if (e.billable) billableMinutes += mins
    if (e.startTime >= dayStart) todayMinutes += mins
    if (e.startTime >= weekStart) weekMinutes += mins

    if (e.assignee) byAssignee[e.assignee] = (byAssignee[e.assignee] || 0) + mins
    if (e.projectId) byProject[e.projectId] = (byProject[e.projectId] || 0) + mins
  }

  return {
    totalEntries: all.length,
    totalMinutes,
    billableMinutes,
    activeEntries,
    byAssignee,
    byProject,
    todayMinutes,
    weekMinutes
  }
}
