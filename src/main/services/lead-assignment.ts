import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type AssignmentStrategy =
  'round_robin' | 'territory' | 'skill' | 'balanced' | 'manual' | 'random'

export interface Owner {
  id: string
  name: string
  email: string
  skills: string[]
  territories: string[]
  maxLeads: number
  currentLeads: number
  active: boolean
  metadata?: Record<string, any>
}

export interface AssignmentRule {
  id: string
  name: string
  description: string
  strategy: AssignmentStrategy
  priority: number
  conditions: {
    categories?: string[]
    territories?: string[]
    leadSources?: string[]
    minScore?: number
    maxScore?: number
    tags?: string[]
  }
  ownerId?: string
  owners?: string[]
  fallbackOwnerId?: string
  active: boolean
  createdAt: number
  updatedAt: number
}

export interface AssignmentResult {
  leadId: string
  ownerId: string
  ruleId: string
  strategy: AssignmentStrategy
  reason: string
  success: boolean
  error?: string
}

const DEFAULT_OWNERS: Owner[] = []
const DEFAULT_RULES: AssignmentRule[] = []

export function createOwner(options: {
  name: string
  email: string
  skills?: string[]
  territories?: string[]
  maxLeads?: number
  metadata?: Record<string, any>
}): Owner {
  const now = Date.now()
  return {
    id: `owner-${now}`,
    name: options.name,
    email: options.email,
    skills: options.skills || [],
    territories: options.territories || [],
    maxLeads: options.maxLeads || 50,
    currentLeads: 0,
    active: true,
    metadata: options.metadata
  }
}

export function createRule(options: {
  name: string
  description?: string
  strategy: AssignmentStrategy
  priority?: number
  conditions?: AssignmentRule['conditions']
  ownerId?: string
  owners?: string[]
  fallbackOwnerId?: string
}): AssignmentRule {
  const now = Date.now()
  return {
    id: `rule-${now}`,
    name: options.name,
    description: options.description || '',
    strategy: options.strategy,
    priority: options.priority || 100,
    conditions: options.conditions || {},
    ownerId: options.ownerId,
    owners: options.owners,
    fallbackOwnerId: options.fallbackOwnerId,
    active: true,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveOwner(owner: Owner): Promise<boolean> {
  try {
    const owners = getOwners()
    const existingIndex = owners.findIndex((o) => o.id === owner.id)
    if (existingIndex >= 0) {
      owners[existingIndex] = owner
    } else {
      owners.push(owner)
    }
    store.set('assignment.owners', owners)
    return true
  } catch (err) {
    console.error('[Assignment] Save owner error:', err)
    return false
  }
}

export async function saveRule(rule: AssignmentRule): Promise<boolean> {
  try {
    const rules = getRules()
    const existingIndex = rules.findIndex((r) => r.id === rule.id)
    if (existingIndex >= 0) {
      rules[existingIndex] = rule
    } else {
      rules.push(rule)
    }
    store.set('assignment.rules', rules)
    return true
  } catch (err) {
    console.error('[Assignment] Save rule error:', err)
    return false
  }
}

export function getOwners(): Owner[] {
  return (store.get('assignment.owners') as Owner[]) || DEFAULT_OWNERS
}

export function getRules(): AssignmentRule[] {
  return (store.get('assignment.rules') as AssignmentRule[]) || DEFAULT_RULES
}

export function getOwner(ownerId: string): Owner | undefined {
  return getOwners().find((o) => o.id === ownerId)
}

export function getRule(ruleId: string): AssignmentRule | undefined {
  return getRules().find((r) => r.id === ruleId)
}

export async function deleteOwner(ownerId: string): Promise<boolean> {
  try {
    const owners = getOwners().filter((o) => o.id !== ownerId)
    store.set('assignment.owners', owners)
    return true
  } catch {
    return false
  }
}

export async function deleteRule(ruleId: string): Promise<boolean> {
  try {
    const rules = getRules().filter((r) => r.id !== ruleId)
    store.set('assignment.rules', rules)
    return true
  } catch {
    return false
  }
}

export async function assignLead(
  leadId: string,
  strategy?: AssignmentStrategy
): Promise<AssignmentResult> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)).limit(1))[0]
  if (!lead) {
    return {
      leadId,
      ownerId: '',
      ruleId: '',
      strategy: strategy || 'manual',
      reason: '',
      success: false,
      error: 'Lead not found'
    }
  }

  const rules = getRules()
    .filter((r) => r.active)
    .sort((a, b) => a.priority - b.priority)
  const matchingRule = findMatchingRule(lead, rules)
  const resolvedStrategy = strategy || matchingRule?.strategy || 'round_robin'
  const resolvedOwners =
    matchingRule?.owners || matchingRule?.ownerId ? [matchingRule.ownerId!] : undefined

  const owner = await selectOwner(lead, resolvedStrategy, resolvedOwners)
  if (!owner) {
    return {
      leadId,
      ownerId: '',
      ruleId: matchingRule?.id || '',
      strategy: resolvedStrategy,
      reason: 'No available owner found',
      success: false,
      error: 'No available owner'
    }
  }

  await db
    .update(leads)
    .set({ owner: owner.name, updatedAt: Date.now() })
    .where(eq(leads.id, leadId))

  owner.currentLeads = (owner.currentLeads || 0) + 1
  await saveOwner(owner)

  return {
    leadId,
    ownerId: owner.id,
    ruleId: matchingRule?.id || '',
    strategy: resolvedStrategy,
    reason: `Assigned via ${resolvedStrategy}`,
    success: true
  }
}

export async function assignLeadsBulk(
  leadIds: string[],
  strategy?: AssignmentStrategy
): Promise<AssignmentResult[]> {
  const results: AssignmentResult[] = []
  for (const leadId of leadIds) {
    const result = await assignLead(leadId, strategy)
    results.push(result)
  }
  return results
}

export async function reassignLead(leadId: string, newOwnerId: string): Promise<AssignmentResult> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)).limit(1))[0]
  if (!lead) {
    return {
      leadId,
      ownerId: '',
      ruleId: '',
      strategy: 'manual',
      reason: '',
      success: false,
      error: 'Lead not found'
    }
  }

  const newOwner = getOwner(newOwnerId)
  if (!newOwner) {
    return {
      leadId,
      ownerId: '',
      ruleId: '',
      strategy: 'manual',
      reason: '',
      success: false,
      error: 'Owner not found'
    }
  }

  const oldOwnerId = lead.owner
  if (oldOwnerId) {
    const oldOwner = getOwner(oldOwnerId)
    if (oldOwner && oldOwner.currentLeads > 0) {
      oldOwner.currentLeads--
      await saveOwner(oldOwner)
    }
  }

  await db
    .update(leads)
    .set({ owner: newOwner.name, updatedAt: Date.now() })
    .where(eq(leads.id, leadId))
  newOwner.currentLeads = (newOwner.currentLeads || 0) + 1
  await saveOwner(newOwner)

  return {
    leadId,
    ownerId: newOwnerId,
    ruleId: '',
    strategy: 'manual',
    reason: 'Manual reassignment',
    success: true
  }
}

export async function autoAssignUnassignedLeads(
  strategy?: AssignmentStrategy
): Promise<AssignmentResult[]> {
  const unassignedLeads = await db.select().from(leads).where(eq(leads.owner, '')).all()
  const results: AssignmentResult[] = []
  for (const lead of unassignedLeads) {
    const result = await assignLead(lead.id, strategy)
    results.push(result)
  }
  return results
}

function findMatchingRule(lead: any, rules: AssignmentRule[]): AssignmentRule | undefined {
  for (const rule of rules) {
    if (!matchesConditions(lead, rule.conditions)) continue
    return rule
  }
  return undefined
}

function matchesConditions(lead: any, conditions: AssignmentRule['conditions']): boolean {
  if (!conditions || Object.keys(conditions).length === 0) return true

  if (conditions.categories && conditions.categories.length > 0) {
    if (!conditions.categories.includes(lead.category)) return false
  }

  if (conditions.leadSources && conditions.leadSources.length > 0) {
    if (!conditions.leadSources.includes(lead.leadSource)) return false
  }

  if (conditions.tags && conditions.tags.length > 0) {
    const leadTags = lead.tags ? JSON.parse(lead.tags) : []
    if (!conditions.tags.some((tag) => leadTags.includes(tag))) return false
  }

  if (conditions.minScore !== undefined && (lead.enrichmentScore || 0) < conditions.minScore) {
    return false
  }

  if (conditions.maxScore !== undefined && (lead.enrichmentScore || 0) > conditions.maxScore) {
    return false
  }

  return true
}

async function selectOwner(
  lead: any,
  strategy: AssignmentStrategy,
  preferredOwnerIds?: string[]
): Promise<Owner | undefined> {
  const owners = getOwners().filter((o) => o.active)
  if (owners.length === 0) return undefined

  const availableOwners = owners.filter((o) => (o.currentLeads || 0) < o.maxLeads)
  if (availableOwners.length === 0) return owners[0]

  const candidatePool = preferredOwnerIds
    ? availableOwners.filter((o) => preferredOwnerIds.includes(o.id))
    : availableOwners

  if (candidatePool.length === 0) return availableOwners[0]

  switch (strategy) {
    case 'round_robin':
      return roundRobinSelect(candidatePool)

    case 'balanced':
      return balancedSelect(candidatePool)

    case 'territory':
      return territorySelect(lead, candidatePool)

    case 'skill':
      return skillSelect(lead, candidatePool)

    case 'random':
      return candidatePool[Math.floor(Math.random() * candidatePool.length)]

    default:
      return roundRobinSelect(candidatePool)
  }
}

function roundRobinSelect(owners: Owner[]): Owner {
  const leastLoaded = owners.sort((a, b) => (a.currentLeads || 0) - (b.currentLeads || 0))[0]
  return leastLoaded
}

function balancedSelect(owners: Owner[]): Owner {
  const now = Date.now()
  return owners.sort((a, b) => {
    const loadA = (a.currentLeads || 0) / a.maxLeads
    const loadB = (b.currentLeads || 0) / b.maxLeads
    return loadA - loadB
  })[0]
}

function territorySelect(lead: any, owners: Owner[]): Owner | undefined {
  const leadTerritory = inferTerritory(lead)
  const territoryMatch = owners.filter((o) => o.territories.includes(leadTerritory))
  if (territoryMatch.length > 0) return roundRobinSelect(territoryMatch)
  return owners[0]
}

function skillSelect(lead: any, owners: Owner[]): Owner | undefined {
  const leadCategory = lead.category || 'general'
  const skillMatch = owners.filter((o) => o.skills.includes(leadCategory))
  if (skillMatch.length > 0) return roundRobinSelect(skillMatch)
  return owners[0]
}

function inferTerritory(lead: any): string {
  if (lead.website) {
    const domain = lead.website.replace(/^https?:\/\//, '').split('/')[0]
    const tld = domain.split('.').pop()
    if (tld) return tld.toUpperCase()
  }
  if (lead.email) {
    const domain = lead.email.split('@')[1]
    const tld = domain?.split('.').pop()
    if (tld) return tld.toUpperCase()
  }
  if (lead.address) {
    const lower = lead.address.toLowerCase()
    if (lower.includes('united states') || lower.includes('usa') || lower.includes('us'))
      return 'US'
    if (lower.includes('united kingdom') || lower.includes('uk')) return 'UK'
    if (lower.includes('canada')) return 'CA'
    if (lower.includes('australia')) return 'AU'
    if (lower.includes('germany')) return 'DE'
    if (lower.includes('france')) return 'FR'
  }
  return 'GLOBAL'
}

export async function getAssignmentStats(): Promise<{
  totalOwners: number
  activeOwners: number
  totalRules: number
  activeRules: number
  unassignedLeads: number
  ownerLoad: Array<{
    ownerId: string
    name: string
    currentLeads: number
    maxLeads: number
    utilization: number
  }>
  recentAssignments: AssignmentResult[]
}> {
  const owners = getOwners()
  const rules = getRules()
  const unassignedLeads = (await db.select().from(leads).where(eq(leads.owner, '')).all()).length

  const ownerLoad = owners.map((o) => ({
    ownerId: o.id,
    name: o.name,
    currentLeads: o.currentLeads || 0,
    maxLeads: o.maxLeads,
    utilization: o.maxLeads > 0 ? Math.round(((o.currentLeads || 0) / o.maxLeads) * 100) : 0
  }))

  return {
    totalOwners: owners.length,
    activeOwners: owners.filter((o) => o.active).length,
    totalRules: rules.length,
    activeRules: rules.filter((r) => r.active).length,
    unassignedLeads,
    ownerLoad,
    recentAssignments: []
  }
}

export function getDefaultRules(): AssignmentRule[] {
  return [
    createRule({
      name: 'Hot Leads to Senior Reps',
      description: 'Assign high-score leads to senior team members',
      strategy: 'skill',
      priority: 1,
      conditions: { minScore: 70 },
      owners: ['senior-rep-1', 'senior-rep-2']
    }),
    createRule({
      name: 'Round Robin Distribution',
      description: 'Evenly distribute remaining leads',
      strategy: 'round_robin',
      priority: 100
    })
  ]
}
