import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface RenewalPipeline {
  id: string
  leadId: string
  contractEndDate: number | null
  renewalProbability: number | null
  expansionOpportunity: string | null
  notes: string | null
  status: 'upcoming' | 'at_risk' | 'renewed' | 'churned'
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getRenewals(filters?: { status?: string; leadId?: string }): RenewalPipeline[] {
  const renewals = (store.get('renewals.list') as RenewalPipeline[]) || []
  let filtered = renewals
  if (filters?.status) filtered = filtered.filter((r) => r.status === filters.status)
  if (filters?.leadId) filtered = filtered.filter((r) => r.leadId === filters.leadId)
  return filtered.sort((a, b) => (a.contractEndDate || 0) - (b.contractEndDate || 0))
}

export function getRenewalById(id: string): RenewalPipeline | null {
  return (store.get('renewals.list') as RenewalPipeline[])?.find((r) => r.id === id) || null
}

export function createRenewal(
  options: Omit<RenewalPipeline, 'id' | 'createdAt' | 'updatedAt'>
): RenewalPipeline {
  const r: RenewalPipeline = {
    ...options,
    id: `renewal-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now(),
    updatedAt: now()
  }
  const renewals = getRenewals()
  renewals.push(r)
  store.set('renewals.list', renewals)
  return r
}

export function updateRenewal(
  id: string,
  updates: Partial<Omit<RenewalPipeline, 'id' | 'createdAt'>>
): RenewalPipeline | null {
  const renewals = getRenewals()
  const idx = renewals.findIndex((r) => r.id === id)
  if (idx === -1) return null
  renewals[idx] = { ...renewals[idx], ...updates, updatedAt: now() }
  store.set('renewals.list', renewals)
  return renewals[idx]
}

export function deleteRenewal(id: string): boolean {
  const renewals = getRenewals()
  const filtered = renewals.filter((r) => r.id !== id)
  if (filtered.length === renewals.length) return false
  store.set('renewals.list', filtered)
  return true
}
