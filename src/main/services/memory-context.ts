import { eventBus } from '../services/event-bus'
import { audit } from '../backend/audit'
import { metrics } from '../backend/metrics'
import { store } from '../backend/store'

export interface MemoryEntry {
  id: string
  type: 'decision' | 'preference' | 'fact' | 'event' | 'project' | 'client' | 'research'
  key: string
  value: any
  context?: string
  tags: string[]
  importance: number
  lastAccessed: number
  accessCount: number
  expiresAt?: number
  createdAt: number
  updatedAt: number
}

export interface ProjectMemory {
  projectId: string
  name: string
  status: string
  decisions: MemoryEntry[]
  documents: MemoryEntry[]
  contacts: MemoryEntry[]
  lastActivity: number
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function remember(
  entry: Omit<MemoryEntry, 'id' | 'createdAt' | 'updatedAt' | 'lastAccessed' | 'accessCount'>
): MemoryEntry {
  const existing = getMemoryByKey(entry.key)
  const memory: MemoryEntry = {
    ...entry,
    id: existing?.id || `mem-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    lastAccessed: now(),
    accessCount: (existing?.accessCount || 0) + 1,
    createdAt: existing?.createdAt || now(),
    updatedAt: now()
  }
  const entries = getMemories()
  const idx = entries.findIndex((e) => e.key === memory.key)
  if (idx >= 0) {
    entries[idx] = memory
  } else {
    entries.push(memory)
  }
  store.set('memory.entries', entries)
  metrics.increment('memory.remember', { type: entry.type })
  audit.log({
    action: 'memory_remember',
    module: 'memory',
    entityId: memory.id,
    entityType: 'memory',
    after: memory
  })
  return memory
}

export function recall(key: string): MemoryEntry | null {
  const entries = getMemories()
  const entry = entries.find((e) => e.key === key && (!e.expiresAt || e.expiresAt > now()))
  if (entry) {
    entry.lastAccessed = now()
    entry.accessCount++
    store.set('memory.entries', entries)
  }
  return entry || null
}

export function getMemories(filters?: {
  type?: string
  tags?: string[]
  limit?: number
}): MemoryEntry[] {
  let entries = (store.get('memory.entries') as MemoryEntry[]) || []
  if (filters?.type) entries = entries.filter((e) => e.type === filters.type)
  if (filters?.tags?.length)
    entries = entries.filter((e) => filters.tags!.some((t) => e.tags.includes(t)))
  return entries.sort((a, b) => b.importance - a.importance).slice(0, filters?.limit || 200)
}

export function getMemoryByKey(key: string): MemoryEntry | null {
  return getMemories().find((e) => e.key === key) || null
}

export function forget(key: string): boolean {
  const entries = getMemories()
  const filtered = entries.filter((e) => e.key !== key)
  if (filtered.length === entries.length) return false
  store.set('memory.entries', filtered)
  metrics.increment('memory.forget', { key })
  return true
}

export function getProjectMemory(projectId: string): ProjectMemory | null {
  const memories = getMemories({ type: 'project', limit: 1000 })
  const project = memories.find((m) => m.key === `project:${projectId}`)
  if (!project) return null

  const decisions = memories.filter((m) => m.key.startsWith(`project:${projectId}:decision`))
  const documents = memories.filter((m) => m.key.startsWith(`project:${projectId}:document`))
  const contacts = memories.filter((m) => m.key.startsWith(`project:${projectId}:contact`))

  return {
    projectId,
    name: project.value.name || projectId,
    status: project.value.status || 'active',
    decisions,
    documents,
    contacts,
    lastActivity: project.updatedAt,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
  }
}

export function recordProjectDecision(projectId: string, decision: string, context?: string) {
  return remember({
    type: 'decision',
    key: `project:${projectId}:decision:${now()}`,
    value: { decision, context },
    context: context || `Decision for project ${projectId}`,
    tags: ['project', projectId, 'decision'],
    importance: 8
  })
}

export function recordPreference(key: string, value: any, context?: string) {
  return remember({
    type: 'preference',
    key,
    value,
    context,
    tags: ['preference', key],
    importance: 9
  })
}

export function getPreferences(): Record<string, any> {
  const entries = getMemories({ type: 'preference' })
  const prefs: Record<string, any> = {}
  for (const entry of entries) {
    prefs[entry.key] = entry.value
  }
  return prefs
}

export function cleanupExpiredMemories() {
  const entries = getMemories()
  const filtered = entries.filter((e) => !e.expiresAt || e.expiresAt > now())
  store.set('memory.entries', filtered)
}
