import { db } from '../db/client'
import { leads, messages, threads, savedViews, leadReminders } from '../db/schema'
import { eq, desc, asc, sql, and, or, ilike, ne } from 'drizzle-orm'
import Store from 'electron-store'
import Fuse from 'fuse.js'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface SavedFilter {
  id: string
  name: string
  description: string
  entityType: 'lead' | 'message' | 'thread' | 'deal' | 'activity'
  query: string
  filters: Record<string, any>
  sort: { field: string; direction: 'asc' | 'desc' }
  columns: string[]
  isPublic: boolean
  createdBy: string
  usageCount: number
  createdAt: number
  updatedAt: number
}

export interface SearchResult {
  id: string
  type: 'lead' | 'message' | 'thread' | 'note'
  title: string
  subtitle: string
  data: Record<string, any>
  score: number
  matchHighlights: string[]
}

export interface SearchOptions {
  query: string
  entityTypes?: SearchResult['type'][]
  filters?: Record<string, any>
  limit?: number
  fuzzy?: boolean
}

export function advancedSearch(options: SearchOptions): SearchResult[] {
  const results: SearchResult[] = []
  const { query, entityTypes = ['lead'], filters, limit = 50, fuzzy = true } = options

  if (!query.trim() && (!filters || Object.keys(filters).length === 0)) return results

  if (entityTypes.includes('lead')) {
    const allLeads = db.select().from(leads).all() as any[]
    const filtered = filters ? applyFilters(allLeads, filters) : allLeads

    if (query.trim()) {
      const fuse = new Fuse(filtered, {
        keys: [
          'businessName',
          'email',
          'firstName',
          'lastName',
          'phone',
          'website',
          'notes',
          'category'
        ],
        threshold: fuzzy ? 0.3 : 0,
        includeScore: true,
        includeMatches: true
      })
      const matches = fuse.search(query)
      for (const match of matches.slice(0, limit)) {
        results.push({
          id: match.item.id,
          type: 'lead',
          title: match.item.businessName || match.item.email || 'Lead',
          subtitle: match.item.email || match.item.phone || '',
          data: match.item,
          score: 1 - (match.score || 0),
          matchHighlights: match.matches?.map((m) => `${m.key}: ${m.value?.slice(0, 100)}`) || []
        })
      }
    } else {
      for (const lead of filtered.slice(0, limit)) {
        results.push({
          id: lead.id,
          type: 'lead',
          title: lead.businessName || lead.email || 'Lead',
          subtitle: lead.email || lead.phone || '',
          data: lead,
          score: 1,
          matchHighlights: []
        })
      }
    }
  }

  if (entityTypes.includes('message')) {
    const allMessages = db.select().from(messages).all() as any[]
    const filtered = filters ? applyFilters(allMessages, filters) : allMessages
    if (query.trim()) {
      const fuse = new Fuse(filtered, {
        keys: ['subject', 'snippet', 'bodyText'],
        threshold: fuzzy ? 0.3 : 0,
        includeScore: true,
        includeMatches: true
      })
      const matches = fuse.search(query)
      for (const match of matches.slice(0, limit)) {
        results.push({
          id: match.item.id,
          type: 'message',
          title: match.item.subject || 'Message',
          subtitle: match.item.snippet || '',
          data: match.item,
          score: 1 - (match.score || 0),
          matchHighlights: match.matches?.map((m) => `${m.key}: ${m.value?.slice(0, 100)}`) || []
        })
      }
    }
  }

  if (entityTypes.includes('thread')) {
    const allThreads = db.select().from(threads).all() as any[]
    if (query.trim()) {
      const fuse = new Fuse(allThreads, {
        keys: ['subject'],
        threshold: fuzzy ? 0.3 : 0,
        includeScore: true,
        includeMatches: true
      })
      const matches = fuse.search(query)
      for (const match of matches.slice(0, limit)) {
        results.push({
          id: match.item.id,
          type: 'thread',
          title: match.item.subject || 'Thread',
          subtitle: '',
          data: match.item,
          score: 1 - (match.score || 0),
          matchHighlights: match.matches?.map((m) => `${m.key}: ${m.value?.slice(0, 100)}`) || []
        })
      }
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit)
}

export function fullTextSearch(
  query: string,
  options?: { entityTypes?: SearchResult['type'][]; limit?: number; fuzzy?: boolean }
): SearchResult[] {
  return advancedSearch({
    query,
    entityTypes: options?.entityTypes || ['lead'],
    limit: options?.limit || 50,
    fuzzy: options?.fuzzy ?? true
  })
}

export function saveFilter(
  filter: Omit<SavedFilter, 'id' | 'createdAt' | 'updatedAt'>
): SavedFilter {
  const savedFilter: SavedFilter = {
    ...filter,
    id: `filter-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdBy: filter.createdBy || 'user',
    usageCount: 0,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const filters = getSavedFilters()
  filters.push(savedFilter)
  store.set('search.savedFilters', filters)
  return savedFilter
}

export function getSavedFilters(entityType?: string, isPublic?: boolean): SavedFilter[] {
  const filters = (store.get('search.savedFilters') as SavedFilter[]) || []
  let filtered = filters
  if (entityType) filtered = filtered.filter((f) => f.entityType === entityType)
  if (isPublic !== undefined) filtered = filtered.filter((f) => f.isPublic === isPublic)
  return filtered.sort((a, b) => b.updatedAt - a.updatedAt)
}

export function getSavedFilter(filterId: string): SavedFilter | undefined {
  return getSavedFilters().find((f) => f.id === filterId)
}

export async function deleteFilter(filterId: string): Promise<boolean> {
  try {
    store.set(
      'search.savedFilters',
      getSavedFilters().filter((f) => f.id !== filterId)
    )
    return true
  } catch {
    return false
  }
}

export async function useFilter(filterId: string): Promise<SavedFilter | null> {
  const filters = getSavedFilters()
  const idx = filters.findIndex((f) => f.id === filterId)
  if (idx < 0) return null
  filters[idx].usageCount++
  filters[idx].updatedAt = Date.now()
  store.set('search.savedFilters', filters)
  return filters[idx]
}

export function buildQuery(filters: Record<string, any>): string {
  const conditions: string[] = []
  for (const [field, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) {
      conditions.push(`${field} IN (${value.map(() => '?').join(',')})`)
    } else if (typeof value === 'string' && value.includes('%')) {
      conditions.push(`${field} LIKE '${value}'`)
    } else {
      conditions.push(`${field} = '${value}'`)
    }
  }
  return conditions.join(' AND ')
}

export async function saveView(view: {
  name: string
  entityType: string
  filters: Record<string, any>
  columns: string[]
  sort?: { field: string; direction: 'asc' | 'desc' }
}): Promise<string> {
  const viewId = `view-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  await db.insert(savedViews).values({
    id: viewId,
    name: view.name,
    filtersJson: JSON.stringify(view.filters),
    columnsJson: JSON.stringify(view.columns),
    sortJson: view.sort ? JSON.stringify(view.sort) : null,
    createdAt: Date.now()
  })
  return viewId
}

export async function getViews(entityType?: string): Promise<any[]> {
  const result = await db.select().from(savedViews).all()
  let filtered = result
  if (entityType)
    filtered = result.filter((v) =>
      v.filtersJson ? JSON.parse(v.filtersJson).entityType === entityType : false
    )
  return filtered.map((v) => ({
    id: v.id,
    name: v.name,
    filters: JSON.parse(v.filtersJson),
    columns: JSON.parse(v.columnsJson),
    sort: v.sortJson ? JSON.parse(v.sortJson) : undefined,
    createdAt: v.createdAt
  }))
}

export function getDefaultFilters(): SavedFilter[] {
  const now = Date.now()
  return [
    {
      id: `default-${now}-1`,
      name: 'Hot Leads',
      description: 'High-priority leads with high enrichment scores',
      entityType: 'lead',
      query: '',
      filters: { enrichmentScore: { gte: 70 }, priority: { in: ['A'] } },
      sort: { field: 'createdAt', direction: 'desc' },
      columns: ['businessName', 'email', 'status', 'priority', 'enrichmentScore'],
      isPublic: true,
      createdBy: 'system',
      usageCount: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `default-${now}-2`,
      name: 'New Leads (Last 7 Days)',
      description: 'Leads created in the last 7 days',
      entityType: 'lead',
      query: '',
      filters: { createdAt: { gte: Date.now() - 7 * 24 * 60 * 60 * 1000 } },
      sort: { field: 'createdAt', direction: 'desc' },
      columns: ['businessName', 'email', 'leadSource', 'status'],
      isPublic: true,
      createdBy: 'system',
      usageCount: 0,
      createdAt: now,
      updatedAt: now
    },
    {
      id: `default-${now}-3`,
      name: 'Replied Leads',
      description: 'Leads that have replied',
      entityType: 'lead',
      query: '',
      filters: { status: { in: ['Replied', 'Interested'] } },
      sort: { field: 'updatedAt', direction: 'desc' },
      columns: ['businessName', 'email', 'status', 'owner'],
      isPublic: true,
      createdBy: 'system',
      usageCount: 0,
      createdAt: now,
      updatedAt: now
    }
  ]
}

function applyFilters(items: any[], filters: Record<string, any>): any[] {
  return items.filter((item) => {
    for (const [key, condition] of Object.entries(filters)) {
      if (!item[key] && !(key in item)) return false
      if (typeof condition === 'object' && condition !== null && !Array.isArray(condition)) {
        const { gte, lte, gt, lt, in: inList, nin, eq: eqVal, contains } = condition
        const val = item[key]
        if (gte !== undefined && (val === null || val === undefined || val < gte)) return false
        if (lte !== undefined && (val === null || val === undefined || val > lte)) return false
        if (gt !== undefined && (val === null || val === undefined || val <= gt)) return false
        if (lt !== undefined && (val === null || val === undefined || val >= lt)) return false
        if (inList && !inList.includes(val)) return false
        if (nin && nin.includes(val)) return false
        if (eqVal !== undefined && val !== eqVal) return false
        if (
          contains &&
          !String(val || '')
            .toLowerCase()
            .includes(contains.toLowerCase())
        )
          return false
      } else {
        if (Array.isArray(condition)) {
          if (!condition.includes(item[key])) return false
        } else {
          if (item[key] !== condition) return false
        }
      }
    }
    return true
  })
}

export async function getSearchStats(): Promise<{
  totalFilters: number
  activeViews: number
  recentSearches: string[]
  mostUsedFilter: string
}> {
  const filters = getSavedFilters()
  const views = await getViews()
  const recentSearches = (store.get('search.recent') as string[]) || []
  const mostUsed = filters.sort((a, b) => b.usageCount - a.usageCount)[0]

  return {
    totalFilters: filters.length,
    activeViews: views.length,
    recentSearches: recentSearches.slice(0, 10),
    mostUsedFilter: mostUsed?.name || ''
  }
}

export function recordSearch(query: string): void {
  const recent = (store.get('search.recent') as string[]) || []
  if (recent.includes(query)) return
  recent.unshift(query)
  store.set('search.recent', recent.slice(0, 50))
}
