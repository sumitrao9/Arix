import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface Ticket {
  id: string
  title: string
  description: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assignee: string | null
  leadId: string | null
  tags: string[]
  resolvedAt: number | null
  createdAt: number
  updatedAt: number
}

function now() {
  return Date.now()
}

export function getTickets(filters?: { status?: string; assignee?: string }): Ticket[] {
  const tickets = (store.get('tickets.list') as Ticket[]) || []
  let filtered = tickets
  if (filters?.status) filtered = filtered.filter((t) => t.status === filters.status)
  if (filters?.assignee) filtered = filtered.filter((t) => t.assignee === filters.assignee)
  return filtered.sort((a, b) => b.createdAt - a.createdAt)
}

export function getTicketById(id: string): Ticket | null {
  return (store.get('tickets.list') as Ticket[])?.find((t) => t.id === id) || null
}

export function createTicket(options: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>): Ticket {
  const t: Ticket = {
    ...options,
    id: `ticket-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now(),
    updatedAt: now()
  }
  const tickets = getTickets()
  tickets.push(t)
  store.set('tickets.list', tickets)
  return t
}

export function updateTicket(
  id: string,
  updates: Partial<Omit<Ticket, 'id' | 'createdAt'>>
): Ticket | null {
  const tickets = getTickets()
  const idx = tickets.findIndex((t) => t.id === id)
  if (idx === -1) return null
  const updated = { ...tickets[idx], ...updates, updatedAt: now() }
  if (updates.status === 'resolved' || updates.status === 'closed') {
    updated.resolvedAt = now()
  }
  tickets[idx] = updated
  store.set('tickets.list', tickets)
  return updated
}

export function deleteTicket(id: string): boolean {
  const tickets = getTickets()
  const filtered = tickets.filter((t) => t.id !== id)
  if (filtered.length === tickets.length) return false
  store.set('tickets.list', filtered)
  return true
}
