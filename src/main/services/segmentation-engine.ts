import { db } from '../db/client'
import { leads, emailTracking, emailTrackingEvents } from '../db/schema'
import { eq, desc, gte, lt, sql, or, and } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type SegmentOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'greater_than'
  | 'less_than'
  | 'between'
  | 'in'
  | 'not_in'
  | 'is_empty'
  | 'is_not_empty'
  | 'starts_with'
  | 'ends_with'
  | 'regex'
  | 'exists'
  | 'not_exists'

export interface SegmentCondition {
  field: string
  operator: SegmentOperator
  value: any
  value2?: any
  caseSensitive?: boolean
}

export interface SegmentRule {
  id: string
  name: string
  type: 'and' | 'or'
  conditions: SegmentCondition[]
  children?: SegmentRule[]
}

export interface Segment {
  id: string
  name: string
  description: string
  rules: SegmentRule
  autoUpdate: boolean
  refreshInterval: number
  memberCount: number
  tags: string[]
  color: string
  createdAt: number
  updatedAt: number
  lastRefreshed?: number
}

export interface SegmentMember {
  leadId: string
  businessName: string
  email: string
  status: string
  matchedAt: number
  matchScore: number
  matchedRules: string[]
}

export interface SmartList {
  id: string
  name: string
  description: string
  type: 'static' | 'dynamic' | 'filtered'
  staticLeadIds?: string[]
  filters: SegmentRule
  autoUpdate: boolean
  refreshInterval: number
  createdAt: number
  updatedAt: number
}

export function createSegment(options: {
  name: string
  description?: string
  rules: SegmentRule
  autoUpdate?: boolean
  refreshInterval?: number
  tags?: string[]
  color?: string
}): Segment {
  const now = Date.now()
  return {
    id: `segment-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: options.name,
    description: options.description || '',
    rules: options.rules,
    autoUpdate: options.autoUpdate ?? true,
    refreshInterval: options.refreshInterval || 3600000,
    memberCount: 0,
    tags: options.tags || [],
    color: options.color || getRandomColor(),
    createdAt: now,
    updatedAt: now
  }
}

export async function saveSegment(segment: Segment): Promise<boolean> {
  try {
    const segments = getSegments()
    const idx = segments.findIndex((s) => s.id === segment.id)
    if (idx >= 0) segments[idx] = segment
    else segments.push(segment)
    store.set('segments.segments', segments)
    return true
  } catch {
    return false
  }
}

export function getSegments(): Segment[] {
  return (store.get('segments.segments') as Segment[]) || []
}

export function getSegment(segmentId: string): Segment | undefined {
  return getSegments().find((s) => s.id === segmentId)
}

export async function deleteSegment(segmentId: string): Promise<boolean> {
  try {
    store.set(
      'segments.segments',
      getSegments().filter((s) => s.id !== segmentId)
    )
    return true
  } catch {
    return false
  }
}

export function evaluateCondition(lead: any, condition: SegmentCondition): boolean {
  const fieldValue = getFieldValue(lead, condition.field)
  const compareValue = condition.value
  const caseSensitive = condition.caseSensitive ?? true

  if (fieldValue === undefined || fieldValue === null) {
    if (condition.operator === 'is_empty') return true
    if (condition.operator === 'is_not_empty' || condition.operator === 'exists') return false
    if (condition.operator === 'not_equals') return true
    return false
  }

  if (condition.operator === 'exists') return true
  if (condition.operator === 'not_exists') return false

  let strValue = String(fieldValue)
  let strCompare = String(compareValue)

  if (!caseSensitive) {
    strValue = strValue.toLowerCase()
    strCompare = strCompare.toLowerCase()
  }

  switch (condition.operator) {
    case 'equals':
      return strValue === strCompare
    case 'not_equals':
      return strValue !== strCompare
    case 'contains':
      return strValue.includes(strCompare)
    case 'not_contains':
      return !strValue.includes(strCompare)
    case 'starts_with':
      return strValue.startsWith(strCompare)
    case 'ends_with':
      return strValue.endsWith(strCompare)
    case 'greater_than':
      return Number(fieldValue) > Number(compareValue)
    case 'less_than':
      return Number(fieldValue) < Number(compareValue)
    case 'between':
      return (
        Number(fieldValue) >= Number(compareValue) && Number(fieldValue) <= Number(condition.value2)
      )
    case 'in':
      return Array.isArray(compareValue) ? compareValue.some((v) => String(v) === strValue) : false
    case 'not_in':
      return Array.isArray(compareValue) ? !compareValue.some((v) => String(v) === strValue) : true
    case 'is_empty':
      return strValue === '' || fieldValue === null || fieldValue === undefined
    case 'is_not_empty':
      return strValue !== '' && fieldValue !== null && fieldValue !== undefined
    case 'regex':
      try {
        return new RegExp(compareValue, caseSensitive ? 'g' : 'gi').test(strValue)
      } catch {
        return false
      }
    default:
      return false
  }
}

export function evaluateRule(lead: any, rule: SegmentRule): boolean {
  if (rule.conditions && rule.conditions.length > 0) {
    if (rule.type === 'and') {
      return rule.conditions.every((c) => evaluateCondition(lead, c))
    } else {
      return rule.conditions.some((c) => evaluateCondition(lead, c))
    }
  }
  if (rule.children && rule.children.length > 0) {
    if (rule.type === 'and') {
      return rule.children.every((child) => evaluateRule(lead, child))
    } else {
      return rule.children.some((child) => evaluateRule(lead, child))
    }
  }
  return false
}

export async function getSegmentMembers(segmentId: string): Promise<SegmentMember[]> {
  const segment = getSegment(segmentId)
  if (!segment) return []

  const allLeads = await db.select().from(leads).all()
  const members: SegmentMember[] = []

  for (const lead of allLeads) {
    if (evaluateRule(lead, segment.rules)) {
      const matchedRules = getMatchedRules(lead, segment.rules)
      members.push({
        leadId: lead.id,
        businessName: lead.businessName || '',
        email: lead.email || '',
        status: lead.status || 'New',
        matchedAt: Date.now(),
        matchScore: calculateMatchScore(lead, segment.rules),
        matchedRules
      })
    }
  }

  segment.memberCount = members.length
  segment.lastRefreshed = Date.now()
  await saveSegment(segment)

  return members.sort((a, b) => b.matchScore - a.matchScore)
}

export async function refreshAllSegments(): Promise<Map<string, number>> {
  const segments = getSegments()
  const results = new Map<string, number>()

  for (const segment of segments) {
    if (!segment.autoUpdate) continue
    const members = await getSegmentMembers(segment.id)
    results.set(segment.id, members.length)
  }

  return results
}

export async function countSegmentMembers(segmentId: string): Promise<number> {
  const members = await getSegmentMembers(segmentId)
  return members.length
}

export function createSmartList(options: {
  name: string
  description?: string
  type: SmartList['type']
  filters: SegmentRule
  staticLeadIds?: string[]
  autoUpdate?: boolean
  refreshInterval?: number
}): SmartList {
  const now = Date.now()
  return {
    id: `list-${now}-${Math.random().toString(36).slice(2, 9)}`,
    name: options.name,
    description: options.description || '',
    type: options.type,
    staticLeadIds: options.staticLeadIds,
    filters: options.filters,
    autoUpdate: options.autoUpdate ?? true,
    refreshInterval: options.refreshInterval || 3600000,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveSmartList(list: SmartList): Promise<boolean> {
  try {
    const lists = getSmartLists()
    const idx = lists.findIndex((l) => l.id === list.id)
    if (idx >= 0) lists[idx] = list
    else lists.push(list)
    store.set('segments.lists', lists)
    return true
  } catch {
    return false
  }
}

export function getSmartLists(): SmartList[] {
  return (store.get('segments.lists') as SmartList[]) || []
}

export function getSmartList(listId: string): SmartList | undefined {
  return getSmartLists().find((l) => l.id === listId)
}

export async function getSmartListMembers(listId: string): Promise<SegmentMember[]> {
  const list = getSmartList(listId)
  if (!list) return []

  let allLeads: any[] = []

  if (list.type === 'static' && list.staticLeadIds) {
    allLeads = list.staticLeadIds
      .map((id) => db.select().from(leads).where(eq(leads.id, id)).get())
      .filter(Boolean)
  } else {
    allLeads = await db.select().from(leads).all()
    allLeads = allLeads.filter((lead) => evaluateRule(lead, list.filters))
  }

  return allLeads
    .map((lead) => ({
      leadId: lead.id,
      businessName: lead.businessName || '',
      email: lead.email || '',
      status: lead.status || 'New',
      matchedAt: Date.now(),
      matchScore: calculateMatchScore(lead, list.filters),
      matchedRules: getMatchedRules(lead, list.filters)
    }))
    .sort((a, b) => b.matchScore - a.matchScore)
}

export async function getSegmentStats(): Promise<{
  totalSegments: number
  totalSmartLists: number
  totalMembers: number
  autoUpdateCount: number
  avgMembersPerSegment: number
  byType: Record<string, number>
}> {
  const segments = getSegments()
  const lists = getSmartLists()

  let totalMembers = 0
  const byType: Record<string, number> = {}

  segments.forEach((s) => {
    totalMembers += s.memberCount
    byType[s.name] = s.memberCount
  })

  return {
    totalSegments: segments.length,
    totalSmartLists: lists.length,
    totalMembers,
    autoUpdateCount: segments.filter((s) => s.autoUpdate).length,
    avgMembersPerSegment: segments.length > 0 ? Math.round(totalMembers / segments.length) : 0,
    byType
  }
}

export async function getDefaultSegments(): Promise<Segment[]> {
  const now = Date.now()
  return [
    createSegment({
      name: 'Hot Leads',
      description: 'High-value leads with high engagement',
      rules: {
        id: `rule-${now}-1`,
        name: 'Hot Leads Rule',
        type: 'and',
        conditions: [
          { field: 'enrichmentScore', operator: 'greater_than', value: 70 },
          { field: 'status', operator: 'in', value: ['Replied', 'Interested', 'Demo Scheduled'] }
        ]
      },
      autoUpdate: true,
      refreshInterval: 3600000,
      // eslint-disable-next-line no-restricted-syntax -- fixed per-segment identity color, not a semantic status
      color: '#ff6b6b'
    }),
    createSegment({
      name: 'Cold Leads',
      description: 'Leads with no recent engagement',
      rules: {
        id: `rule-${now}-2`,
        name: 'Cold Leads Rule',
        type: 'and',
        conditions: [
          { field: 'status', operator: 'equals', value: 'New' },
          { field: 'enrichmentScore', operator: 'less_than', value: 30 }
        ]
      },
      autoUpdate: true,
      refreshInterval: 86400000,
      // eslint-disable-next-line no-restricted-syntax -- fixed per-segment identity color, not a semantic status
      color: '#74b9ff'
    }),
    createSegment({
      name: 'Enterprise Leads',
      description: 'Leads from large companies',
      rules: {
        id: `rule-${now}-3`,
        name: 'Enterprise Leads Rule',
        type: 'and',
        conditions: [
          { field: 'leadSource', operator: 'in', value: ['LinkedIn', 'Referral', 'Website'] },
          { field: 'enrichmentScore', operator: 'greater_than', value: 50 }
        ]
      },
      autoUpdate: true,
      refreshInterval: 86400000,
      // eslint-disable-next-line no-restricted-syntax -- fixed per-segment identity color, not a semantic status
      color: '#00b894'
    }),
    createSegment({
      name: 'Leads Needing Follow-up',
      description: 'Leads contacted but no reply after 3 days',
      rules: {
        id: `rule-${now}-4`,
        name: 'Follow-up Needed Rule',
        type: 'and',
        conditions: [
          { field: 'status', operator: 'equals', value: 'Contacted' },
          { field: 'priority', operator: 'in', value: ['A', 'B'] }
        ]
      },
      autoUpdate: true,
      refreshInterval: 43200000,
      // eslint-disable-next-line no-restricted-syntax -- fixed per-segment identity color, not a semantic status
      color: '#fdcb6e'
    }),
    createSegment({
      name: 'Won Deals',
      description: 'All converted leads',
      rules: {
        id: `rule-${now}-5`,
        name: 'Won Deals Rule',
        type: 'and',
        conditions: [{ field: 'status', operator: 'equals', value: 'Won' }]
      },
      autoUpdate: true,
      refreshInterval: 86400000,
      // eslint-disable-next-line no-restricted-syntax -- fixed per-segment identity color, not a semantic status
      color: '#00b894'
    })
  ]
}

function getFieldValue(lead: any, field: string): any {
  if (field in lead) return lead[field]
  const nestedFields = field.split('.')
  let value: any = lead
  for (const f of nestedFields) {
    if (value && typeof value === 'object' && f in value) {
      value = value[f]
    } else {
      return undefined
    }
  }
  return value
}

function getMatchedRules(lead: any, rule: SegmentRule): string[] {
  const matched: string[] = []
  if (rule.conditions) {
    rule.conditions.forEach((c) => {
      if (evaluateCondition(lead, c)) matched.push(`${c.field} ${c.operator} ${c.value}`)
    })
  }
  if (rule.children) {
    rule.children.forEach((child) => {
      matched.push(...getMatchedRules(lead, child))
    })
  }
  return matched
}

function calculateMatchScore(lead: any, rule: SegmentRule): number {
  let score = 0
  if (lead.enrichmentScore) score += lead.enrichmentScore * 0.5
  if (lead.priority === 'A') score += 20
  else if (lead.priority === 'B') score += 10
  if (lead.status === 'Replied') score += 20
  else if (lead.status === 'Interested') score += 15
  else if (lead.status === 'Contacted') score += 10
  return Math.min(100, Math.round(score))
}

function getRandomColor(): string {
  /* eslint-disable no-restricted-syntax -- fixed multi-hue palette, needs distinct non-accent hues */
  const colors = [
    '#ff6b6b',
    '#4ecdc4',
    '#45b7d1',
    '#f9ca24',
    '#6c5ce7',
    '#a29bfe',
    '#fd79a8',
    '#00b894',
    '#e17055',
    '#74b9ff'
  ]
  /* eslint-enable no-restricted-syntax */
  return colors[Math.floor(Math.random() * colors.length)]
}
