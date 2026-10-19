import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface ChecklistItem {
  id: string
  label: string
  required: boolean
}

export interface ProjectTemplate {
  id: string
  name: string
  description: string
  category: string
  checklist: ChecklistItem[]
  createdAt: number
  updatedAt: number
}

export interface KickoffChecklist {
  id: string
  templateId: string | null
  projectId: string | null
  items: { id: string; label: string; checked: boolean; required: boolean }[]
  completedAt: number | null
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getTemplates(filters?: { category?: string }): ProjectTemplate[] {
  const templates = (store.get('templates.list') as ProjectTemplate[]) || []
  let filtered = templates
  if (filters?.category) filtered = filtered.filter((t) => t.category === filters.category)
  return filtered.sort((a, b) => a.createdAt - b.createdAt)
}

export function getTemplateById(id: string): ProjectTemplate | null {
  const templates = (store.get('templates.list') as ProjectTemplate[]) || []
  return templates.find((t) => t.id === id) || null
}

export function createTemplate(options: {
  name: string
  description?: string
  category?: string
  checklist?: ChecklistItem[]
}): ProjectTemplate {
  const t: ProjectTemplate = {
    id: `tpl-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    description: options.description || '',
    category: options.category || 'general',
    checklist: options.checklist || [],
    createdAt: now(),
    updatedAt: now()
  }
  const templates = (store.get('templates.list') as ProjectTemplate[]) || []
  templates.push(t)
  store.set('templates.list', templates)
  return t
}

export function updateTemplate(
  id: string,
  updates: Partial<Omit<ProjectTemplate, 'id' | 'createdAt'>>
): ProjectTemplate | null {
  const templates = (store.get('templates.list') as ProjectTemplate[]) || []
  const idx = templates.findIndex((t) => t.id === id)
  if (idx === -1) return null
  templates[idx] = { ...templates[idx], ...updates, updatedAt: now() }
  store.set('templates.list', templates)
  return templates[idx]
}

export function deleteTemplate(id: string): boolean {
  const templates = (store.get('templates.list') as ProjectTemplate[]) || []
  const filtered = templates.filter((t) => t.id !== id)
  if (filtered.length === templates.length) return false
  store.set('templates.list', filtered)
  return true
}

export function cloneTemplate(id: string): ProjectTemplate | null {
  const t = getTemplateById(id)
  if (!t) return null
  return createTemplate({
    name: `${t.name} (copy)`,
    description: t.description,
    category: t.category,
    checklist: t.checklist.map((c) => ({
      ...c,
      id: `ci-${now()}-${Math.random().toString(36).slice(2, 6)}`
    }))
  })
}

export function getKickoff(projectId: string): KickoffChecklist | null {
  const lists = (store.get('kickoff.list') as KickoffChecklist[]) || []
  return lists.find((k) => k.projectId === projectId) || null
}

export function createKickoff(options: {
  templateId?: string
  projectId?: string
  items?: { id: string; label: string; checked: boolean; required: boolean }[]
}): KickoffChecklist {
  const k: KickoffChecklist = {
    id: `kickoff-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    templateId: options.templateId || null,
    projectId: options.projectId || null,
    items: options.items || [],
    completedAt: null,
    createdAt: now(),
    updatedAt: now()
  }
  const lists = (store.get('kickoff.list') as KickoffChecklist[]) || []
  lists.push(k)
  store.set('kickoff.list', lists)
  return k
}

export function updateKickoff(
  id: string,
  updates: Partial<Omit<KickoffChecklist, 'id' | 'createdAt'>>
): KickoffChecklist | null {
  const lists = (store.get('kickoff.list') as KickoffChecklist[]) || []
  const idx = lists.findIndex((k) => k.id === id)
  if (idx === -1) return null
  const items = updates.items ?? lists[idx].items
  const allRequiredChecked =
    items.filter((i) => i.required).every((i) => i.checked) && items.length > 0
  const updated = {
    ...lists[idx],
    ...updates,
    items,
    completedAt: allRequiredChecked && !lists[idx].completedAt ? now() : lists[idx].completedAt,
    updatedAt: now()
  }
  lists[idx] = updated
  store.set('kickoff.list', lists)
  return updated
}
