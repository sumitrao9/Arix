import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface ChangeRequest {
  id: string
  title: string
  description: string
  status: 'pending' | 'approved' | 'rejected' | 'implemented'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  requester: string | null
  approver: string | null
  projectId: string | null
  impact: string | null
  approvedAt: number | null
  implementedAt: number | null
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getChangeRequests(filters?: {
  status?: string
  projectId?: string
}): ChangeRequest[] {
  const requests = (store.get('changeRequests.list') as ChangeRequest[]) || []
  let filtered = requests
  if (filters?.status) filtered = filtered.filter((r) => r.status === filters.status)
  if (filters?.projectId) filtered = filtered.filter((r) => r.projectId === filters.projectId)
  return filtered.sort((a, b) => b.createdAt - a.createdAt)
}

export function getChangeRequestById(id: string): ChangeRequest | null {
  return (store.get('changeRequests.list') as ChangeRequest[])?.find((r) => r.id === id) || null
}

export function createChangeRequest(
  options: Omit<ChangeRequest, 'id' | 'createdAt' | 'updatedAt'>
): ChangeRequest {
  const r: ChangeRequest = {
    ...options,
    id: `cr-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now(),
    updatedAt: now()
  }
  const requests = getChangeRequests()
  requests.push(r)
  store.set('changeRequests.list', requests)
  return r
}

export function updateChangeRequest(
  id: string,
  updates: Partial<Omit<ChangeRequest, 'id' | 'createdAt'>>
): ChangeRequest | null {
  const requests = getChangeRequests()
  const idx = requests.findIndex((r) => r.id === id)
  if (idx === -1) return null
  requests[idx] = { ...requests[idx], ...updates, updatedAt: now() }
  store.set('changeRequests.list', requests)
  return requests[idx]
}

export function approveChangeRequest(id: string, approver: string): ChangeRequest | null {
  return updateChangeRequest(id, { status: 'approved', approver, approvedAt: now() })
}

export function rejectChangeRequest(
  id: string,
  approver: string,
  reason?: string
): ChangeRequest | null {
  return updateChangeRequest(id, { status: 'rejected', approver, impact: reason || null })
}

export function deleteChangeRequest(id: string): boolean {
  const requests = getChangeRequests()
  const filtered = requests.filter((r) => r.id !== id)
  if (filtered.length === requests.length) return false
  store.set('changeRequests.list', filtered)
  return true
}
