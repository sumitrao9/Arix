import { eventBus } from '../services/event-bus'
import { store } from '../backend/store'
import { audit } from '../backend/audit'
import { metrics } from '../backend/metrics'

export interface BriefItem {
  id: string
  type: 'follow_up' | 'deadline' | 'risk' | 'meeting' | 'decision' | 'reminder' | 'priority'
  title: string
  description: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  source: string
  entityId?: string
  dueAt?: number
  completedAt?: number
  snoozedUntil?: number
  dismissed: boolean
  createdAt: number
  updatedAt: number
}

export interface DailyBrief {
  date: string
  greeting: string
  summary: {
    total: number
    urgent: number
    high: number
    completed: number
  }
  items: BriefItem[]
  insights: string[]
  generatedAt: number
}

function now() {
  return Date.now()
}

function todayString() {
  return new Date().toISOString().split('T')[0]
}

export function addBriefItem(
  item: Omit<BriefItem, 'id' | 'createdAt' | 'updatedAt' | 'dismissed'>
): BriefItem {
  const brief: BriefItem = {
    ...item,
    id: `brief-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    dismissed: false,
    createdAt: now(),
    updatedAt: now()
  }
  const items = getBriefItems()
  items.push(brief)
  store.set('brief.items', items)
  metrics.increment('brief.item_added', { type: item.type, priority: item.priority })
  audit.log({
    action: 'brief_item_added',
    module: 'executive',
    entityId: brief.id,
    entityType: 'brief_item',
    after: brief
  })
  return brief
}

export function getBriefItems(filters?: {
  type?: string
  dismissed?: boolean
  limit?: number
}): BriefItem[] {
  let items = (store.get('brief.items') as BriefItem[]) || []
  if (filters?.type) items = items.filter((i) => i.type === filters.type)
  if (filters?.dismissed !== undefined)
    items = items.filter((i) => i.dismissed === filters.dismissed)
  return items
    .sort((a, b) => (a.dueAt || a.createdAt) - (b.dueAt || b.createdAt))
    .slice(0, filters?.limit || 100)
}

export function completeBriefItem(id: string): BriefItem | null {
  const items = getBriefItems()
  const idx = items.findIndex((i) => i.id === id)
  if (idx === -1) return null
  items[idx] = { ...items[idx], completedAt: now(), dismissed: true, updatedAt: now() }
  store.set('brief.items', items)
  metrics.increment('brief.item_completed', { type: items[idx].type })
  audit.log({
    action: 'brief_item_completed',
    module: 'executive',
    entityId: id,
    entityType: 'brief_item'
  })
  return items[idx]
}

export function snoozeBriefItem(id: string, until: number): BriefItem | null {
  const items = getBriefItems()
  const idx = items.findIndex((i) => i.id === id)
  if (idx === -1) return null
  items[idx] = { ...items[idx], snoozedUntil: until, updatedAt: now() }
  store.set('brief.items', items)
  return items[idx]
}

export function dismissBriefItem(id: string): BriefItem | null {
  const items = getBriefItems()
  const idx = items.findIndex((i) => i.id === id)
  if (idx === -1) return null
  items[idx] = { ...items[idx], dismissed: true, updatedAt: now() }
  store.set('brief.items', items)
  return items[idx]
}

export function getDailyBrief(): DailyBrief {
  const all = getBriefItems()
  const active = all.filter((i) => !i.dismissed && (!i.snoozedUntil || i.snoozedUntil <= now()))

  const urgent = active.filter((i) => i.priority === 'urgent').length
  const high = active.filter((i) => i.priority === 'high').length
  const completed = all.filter(
    (i) => i.completedAt && new Date(i.completedAt).toISOString().split('T')[0] === todayString()
  ).length

  const insights: string[] = []
  if (urgent > 0)
    insights.push(
      `You have ${urgent} urgent item${urgent > 1 ? 's' : ''} requiring immediate attention`
    )
  if (high > 3)
    insights.push(`${high} high-priority items today — consider delegating or rescheduling`)
  const overdue = active.filter((i) => i.dueAt && i.dueAt < now())
  if (overdue.length > 0)
    insights.push(
      `${overdue.length} overdue item${overdue.length > 1 ? 's' : ''} need${overdue.length === 1 ? 's' : ''} attention`
    )

  return {
    date: todayString(),
    greeting: getGreeting(),
    summary: { total: active.length, urgent, high, completed },
    items: active.slice(0, 50),
    insights,
    generatedAt: now()
  }
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 5) return ' Burning the midnight oil?'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function cleanupOldBriefItems(olderThanDays = 30) {
  const cutoff = now() - olderThanDays * 24 * 60 * 60 * 1000
  const items = getBriefItems()
  const filtered = items.filter((i) => i.createdAt > cutoff)
  store.set('brief.items', filtered)
}
