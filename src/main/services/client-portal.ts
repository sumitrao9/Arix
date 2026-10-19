import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface Deliverable {
  id: string
  name: string
  status: 'pending' | 'in_progress' | 'delivered' | 'approved'
  url?: string
}

export interface ClientPortal {
  id: string
  leadId: string | null
  clientName: string
  projectId: string | null
  status: 'active' | 'paused' | 'closed'
  milestones: { id: string; title: string; status: string; dueDate: number | null }[]
  deliverables: Deliverable[]
  sharedToken: string
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}
function token() {
  return Math.random().toString(36).slice(2, 12)
}

export function getPortals(filters?: { status?: string }): ClientPortal[] {
  const portals = (store.get('portals.list') as ClientPortal[]) || []
  let filtered = portals
  if (filters?.status) filtered = filtered.filter((p) => p.status === filters.status)
  return filtered.sort((a, b) => a.createdAt - b.createdAt)
}

export function getPortalById(id: string): ClientPortal | null {
  const portals = (store.get('portals.list') as ClientPortal[]) || []
  return portals.find((p) => p.id === id) || null
}

export function getPortalByToken(sharedToken: string): ClientPortal | null {
  const portals = (store.get('portals.list') as ClientPortal[]) || []
  return portals.find((p) => p.sharedToken === sharedToken) || null
}

export function createPortal(options: {
  leadId?: string
  clientName: string
  projectId?: string
  milestones?: ClientPortal['milestones']
  deliverables?: Deliverable[]
}): ClientPortal {
  const p: ClientPortal = {
    id: `portal-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    leadId: options.leadId || null,
    clientName: options.clientName,
    projectId: options.projectId || null,
    status: 'active',
    milestones: options.milestones || [],
    deliverables: options.deliverables || [],
    sharedToken: token(),
    createdAt: now(),
    updatedAt: now()
  }
  const portals = (store.get('portals.list') as ClientPortal[]) || []
  portals.push(p)
  store.set('portals.list', portals)
  return p
}

export function updatePortal(
  id: string,
  updates: Partial<Omit<ClientPortal, 'id' | 'createdAt' | 'sharedToken'>>
): ClientPortal | null {
  const portals = (store.get('portals.list') as ClientPortal[]) || []
  const idx = portals.findIndex((p) => p.id === id)
  if (idx === -1) return null
  portals[idx] = { ...portals[idx], ...updates, updatedAt: now() }
  store.set('portals.list', portals)
  return portals[idx]
}

export function deletePortal(id: string): boolean {
  const portals = (store.get('portals.list') as ClientPortal[]) || []
  const filtered = portals.filter((p) => p.id !== id)
  if (filtered.length === portals.length) return false
  store.set('portals.list', filtered)
  return true
}
