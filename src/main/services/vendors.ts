import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface Vendor {
  id: string
  name: string
  type: string
  contactEmail: string
  contactPhone: string
  website: string
  status: 'active' | 'inactive' | 'blacklisted'
  slaHours: number | null
  notes: string
  tags: string[]
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getVendors(filters?: { status?: string; type?: string }): Vendor[] {
  const vendors = (store.get('vendors.list') as Vendor[]) || []
  let filtered = vendors
  if (filters?.status) filtered = filtered.filter((v) => v.status === filters.status)
  if (filters?.type) filtered = filtered.filter((v) => v.type === filters.type)
  return filtered.sort((a, b) => a.name.localeCompare(b.name))
}

export function getVendorById(id: string): Vendor | null {
  return (store.get('vendors.list') as Vendor[])?.find((v) => v.id === id) || null
}

export function createVendor(options: Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>): Vendor {
  const v: Vendor = {
    ...options,
    id: `vendor-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now(),
    updatedAt: now()
  }
  const vendors = getVendors()
  vendors.push(v)
  store.set('vendors.list', vendors)
  return v
}

export function updateVendor(
  id: string,
  updates: Partial<Omit<Vendor, 'id' | 'createdAt'>>
): Vendor | null {
  const vendors = getVendors()
  const idx = vendors.findIndex((v) => v.id === id)
  if (idx === -1) return null
  vendors[idx] = { ...vendors[idx], ...updates, updatedAt: now() }
  store.set('vendors.list', vendors)
  return vendors[idx]
}

export function deleteVendor(id: string): boolean {
  const vendors = getVendors()
  const filtered = vendors.filter((v) => v.id !== id)
  if (filtered.length === vendors.length) return false
  store.set('vendors.list', filtered)
  return true
}
