import { db } from '../db/client'
import { leads, leadAssignments, leadRoutingRules } from '../db/schema'
import { eq, desc, sql } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from './event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface TeamMember {
  id: string
  name: string
  email: string
  role: 'rep' | 'senior_rep' | 'team_lead' | 'manager' | 'admin'
  capacity: number
  currentLoad: number
  specializations: string[]
  territories: string[]
  active: boolean
  avatar?: string
  joinedAt: number
}

export interface AssignmentRule {
  id: string
  name: string
  description?: string
  priority: number
  active: boolean
  strategy: 'round_robin' | 'weighted' | 'least_loaded' | 'skill_match' | 'territory' | 'manual'
  conditions: Array<{
    field: string
    operator: 'eq' | 'contains' | 'gte' | 'lt' | 'in' | 'starts_with'
    value: string
  }>
  assignTo: string | string[]
  fallbackTo?: string
  maxLeadsPerRep?: number
  createdAt: number
  updatedAt: number
}

export interface ActivityFeedItem {
  id: string
  leadId: string
  type:
    | 'assigned'
    | 'reassigned'
    | 'note_added'
    | 'status_changed'
    | 'handed_off'
    | 'reminder_set'
    | 'email_sent'
    | 'call_logged'
  actor: string
  actorRole: string
  target?: string
  message: string
  metadata: Record<string, any>
  createdAt: number
}

export interface InternalNote {
  id: string
  leadId: string
  author: string
  authorRole: string
  content: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  mentions: string[]
  isPinned: boolean
  createdAt: number
  updatedAt: number
}

export interface HandoffRequest {
  id: string
  leadId: string
  from: string
  to: string
  reason: string
  context: Record<string, any>
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed'
  requestedAt: number
  respondedAt?: number
  completedAt?: number
}

export function createTeamMember(
  options: Omit<TeamMember, 'id' | 'currentLoad' | 'joinedAt'>
): TeamMember {
  return {
    id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...options,
    currentLoad: 0,
    joinedAt: Date.now()
  }
}

export async function saveTeamMember(member: TeamMember): Promise<boolean> {
  try {
    const members = getTeamMembers()
    const idx = members.findIndex((m) => m.id === member.id)
    if (idx >= 0) members[idx] = member
    else members.push(member)
    store.set('team.members', members)
    return true
  } catch {
    return false
  }
}

export function getTeamMembers(): TeamMember[] {
  return (store.get('team.members') as TeamMember[]) || []
}

export function getTeamMember(memberId: string): TeamMember | undefined {
  return getTeamMembers().find((m) => m.id === memberId)
}

export async function deleteTeamMember(memberId: string): Promise<boolean> {
  try {
    store.set(
      'team.members',
      getTeamMembers().filter((m) => m.id !== memberId)
    )
    return true
  } catch {
    return false
  }
}

export function createAssignmentRule(
  options: Omit<AssignmentRule, 'id' | 'createdAt' | 'updatedAt'>
): AssignmentRule {
  return {
    id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...options,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

export async function saveAssignmentRule(rule: AssignmentRule): Promise<boolean> {
  try {
    const rules = getAssignmentRules()
    const idx = rules.findIndex((r) => r.id === rule.id)
    if (idx >= 0) rules[idx] = rule
    else rules.push(rule)
    store.set('team.rules', rules)
    return true
  } catch {
    return false
  }
}

export function getAssignmentRules(): AssignmentRule[] {
  return (store.get('team.rules') as AssignmentRule[]) || []
}

export function getAssignmentRule(ruleId: string): AssignmentRule | undefined {
  return getAssignmentRules().find((r) => r.id === ruleId)
}

export async function deleteAssignmentRule(ruleId: string): Promise<boolean> {
  try {
    store.set(
      'team.rules',
      getAssignmentRules().filter((r) => r.id !== ruleId)
    )
    return true
  } catch {
    return false
  }
}

export async function assignLead(
  leadId: string,
  assignee: string,
  assignedBy: string,
  ruleId?: string,
  metadata?: Record<string, any>
): Promise<boolean> {
  try {
    const now = Date.now()
    const id = `la-${now}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(leadAssignments).values({
      id,
      leadId,
      assignee,
      assignedAt: now,
      assignedBy,
      ruleId: ruleId || null
    })
    await db.update(leads).set({ owner: assignee, updatedAt: now }).where(eq(leads.id, leadId))
    await addActivityItem({
      leadId,
      type: 'assigned',
      actor: assignedBy,
      actorRole: metadata?.actorRole || 'system',
      target: assignee,
      message: `Lead assigned to ${assignee}`,
      metadata: metadata || {}
    })
    await updateMemberLoads()
    return true
  } catch (err) {
    log.error('[Team] assignLead error:', err)
    return false
  }
}

export async function autoAssignLead(
  leadId: string,
  strategy?: AssignmentRule['strategy']
): Promise<string | null> {
  const lead = await db
    .select()
    .from(leads)
    .where(eq(leads.id, leadId))
    .then((r) => r[0])
  if (!lead) return null

  const rules = getAssignmentRules()
    .filter((r) => r.active)
    .sort((a, b) => b.priority - a.priority)
  for (const rule of rules) {
    if (rule.strategy !== strategy && strategy) continue
    if (matchesRule(lead, rule)) {
      const assignee = selectAssignee(rule, lead)
      if (assignee) {
        await assignLead(leadId, assignee, 'system', rule.id, {
          strategy: rule.strategy,
          ruleName: rule.name
        })
        return assignee
      }
    }
  }
  return null
}

export async function reassignLead(
  leadId: string,
  newAssignee: string,
  reassignedBy: string,
  reason?: string
): Promise<boolean> {
  const existing = await db
    .select()
    .from(leadAssignments)
    .where(eq(leadAssignments.leadId, leadId))
    .orderBy(desc(leadAssignments.assignedAt))
    .then((r) => r[0])
  if (!existing) return await assignLead(leadId, newAssignee, reassignedBy)

  await addActivityItem({
    leadId,
    type: 'reassigned',
    actor: reassignedBy,
    actorRole: 'system',
    target: newAssignee,
    message: `Lead reassigned from ${existing.assignee} to ${newAssignee}${reason ? `: ${reason}` : ''}`,
    metadata: { previousAssignee: existing.assignee, reason }
  })

  return await assignLead(leadId, newAssignee, reassignedBy, undefined, {
    previousAssignee: existing.assignee,
    reason
  })
}

export async function requestHandoff(options: {
  leadId: string
  from: string
  to: string
  reason: string
  context?: Record<string, any>
}): Promise<HandoffRequest> {
  const request: HandoffRequest = {
    id: `handoff-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    leadId: options.leadId,
    from: options.from,
    to: options.to,
    reason: options.reason,
    context: options.context || {},
    status: 'pending',
    requestedAt: Date.now()
  }

  const handoffs = getHandoffRequests()
  handoffs.push(request)
  store.set('team.handoffs', handoffs.slice(-200))

  await addActivityItem({
    leadId: options.leadId,
    type: 'handed_off',
    actor: options.from,
    actorRole: 'rep',
    target: options.to,
    message: `Handoff requested from ${options.from} to ${options.to}: ${options.reason}`,
    metadata: { handoffId: request.id }
  })

  return request
}

export async function respondToHandoff(
  handoffId: string,
  accepted: boolean,
  respondedBy: string
): Promise<boolean> {
  const handoffs = getHandoffRequests()
  const idx = handoffs.findIndex((h) => h.id === handoffId)
  if (idx < 0) return false

  handoffs[idx].status = accepted ? 'accepted' : 'rejected'
  handoffs[idx].respondedAt = Date.now()
  store.set('team.handoffs', handoffs)

  if (accepted) {
    await reassignLead(handoffs[idx].leadId, handoffs[idx].to, respondedBy, 'Handoff accepted')
    handoffs[idx].status = 'completed'
    handoffs[idx].completedAt = Date.now()
    store.set('team.handoffs', handoffs)
  }

  return true
}

export async function addInternalNote(options: {
  leadId: string
  author: string
  authorRole: string
  content: string
  priority?: InternalNote['priority']
  mentions?: string[]
}): Promise<InternalNote> {
  const note: InternalNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    leadId: options.leadId,
    author: options.author,
    authorRole: options.authorRole,
    content: options.content,
    priority: options.priority || 'medium',
    mentions: options.mentions || extractMentions(options.content),
    isPinned: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const notes = getInternalNotes()
  notes.push(note)
  store.set('team.notes', notes.slice(-500))

  await addActivityItem({
    leadId: options.leadId,
    type: 'note_added',
    actor: options.author,
    actorRole: options.authorRole,
    message: `Note added: ${options.content.slice(0, 100)}${options.content.length > 100 ? '...' : ''}`,
    metadata: { noteId: note.id, priority: note.priority }
  })

  return note
}

export function getInternalNotes(leadId?: string): InternalNote[] {
  const notes = (store.get('team.notes') as InternalNote[]) || []
  if (leadId)
    return notes.filter((n) => n.leadId === leadId).sort((a, b) => b.createdAt - a.createdAt)
  return notes.sort((a, b) => b.createdAt - a.createdAt)
}

export function getPinnedNotes(leadId: string): InternalNote[] {
  return getInternalNotes(leadId).filter((n) => n.isPinned)
}

export async function pinNote(noteId: string): Promise<boolean> {
  const notes = getInternalNotes()
  const idx = notes.findIndex((n) => n.id === noteId)
  if (idx < 0) return false
  notes[idx].isPinned = !notes[idx].isPinned
  notes[idx].updatedAt = Date.now()
  store.set('team.notes', notes)
  return true
}

export async function addActivityItem(
  item: Omit<ActivityFeedItem, 'id' | 'createdAt'>
): Promise<ActivityFeedItem> {
  const activity: ActivityFeedItem = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...item,
    createdAt: Date.now()
  }

  const feed = getActivityFeed()
  feed.push(activity)
  store.set('team.activity', feed.slice(-2000))

  eventBus.publish('team:activity', activity)
  return activity
}

export function getActivityFeed(leadId?: string, limit = 50): ActivityFeedItem[] {
  const feed = (store.get('team.activity') as ActivityFeedItem[]) || []
  let filtered = feed
  if (leadId) filtered = filtered.filter((a) => a.leadId === leadId)
  return filtered.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit)
}

export function getHandoffRequests(leadId?: string): HandoffRequest[] {
  const handoffs = (store.get('team.handoffs') as HandoffRequest[]) || []
  if (leadId)
    return handoffs.filter((h) => h.leadId === leadId).sort((a, b) => b.requestedAt - a.requestedAt)
  return handoffs.sort((a, b) => b.requestedAt - a.requestedAt)
}

export function getPendingHandoffs(): HandoffRequest[] {
  return getHandoffRequests().filter((h) => h.status === 'pending')
}

export async function getAssignmentStats(): Promise<{
  totalMembers: number
  activeMembers: number
  totalAssignments: number
  avgLoad: number
  overloadedMembers: TeamMember[]
  byRole: Record<string, number>
  recentActivity: ActivityFeedItem[]
  pendingHandoffs: number
}> {
  const members = getTeamMembers()
  const assignments = await db.select().from(leadAssignments).all()
  const recentActivity = getActivityFeed(undefined, 20)
  const pendingHandoffs = getPendingHandoffs().length

  const byRole: Record<string, number> = {}
  members.forEach((m) => {
    byRole[m.role] = (byRole[m.role] || 0) + 1
  })

  const overloaded = members.filter((m) => m.currentLoad > m.capacity * 0.9)
  const avgLoad =
    members.length > 0
      ? Math.round(members.reduce((sum, m) => sum + m.currentLoad, 0) / members.length)
      : 0

  return {
    totalMembers: members.length,
    activeMembers: members.filter((m) => m.active).length,
    totalAssignments: assignments.length,
    avgLoad,
    overloadedMembers: overloaded,
    byRole,
    recentActivity,
    pendingHandoffs
  }
}

export async function updateMemberLoads(): Promise<void> {
  const members = getTeamMembers()
  const assignments = await db.select().from(leadAssignments).all()

  const loadByAssignee = new Map<string, number>()
  assignments.forEach((a) => {
    loadByAssignee.set(a.assignee, (loadByAssignee.get(a.assignee) || 0) + 1)
  })

  for (const member of members) {
    member.currentLoad = loadByAssignee.get(member.name) || loadByAssignee.get(member.id) || 0
  }
  store.set('team.members', members)
}

export async function getLeadAssignmentHistory(leadId: string): Promise<any[]> {
  return db
    .select()
    .from(leadAssignments)
    .where(eq(leadAssignments.leadId, leadId))
    .orderBy(desc(leadAssignments.assignedAt))
    .all()
}

export async function getMemberWorkload(
  memberId: string
): Promise<{ member: TeamMember; leads: any[]; assignments: any[] }> {
  const member = getTeamMember(memberId)
  if (!member) throw new Error('Member not found')

  const assignments = await db
    .select()
    .from(leadAssignments)
    .where(eq(leadAssignments.assignee, member.name))
    .all()
  const leadIds = assignments.map((a) => a.leadId)
  const memberLeads =
    leadIds.length > 0
      ? await db
          .select()
          .from(leads)
          .where(sql`${leads.id} IN ${leadIds}`)
          .all()
      : []

  return { member, leads: memberLeads, assignments }
}

function selectAssignee(rule: AssignmentRule, lead: any): string | null {
  const assignees = Array.isArray(rule.assignTo) ? rule.assignTo : [rule.assignTo]
  if (assignees.length === 0) return null

  switch (rule.strategy) {
    case 'round_robin': {
      const members = getTeamMembers().filter(
        (m) => assignees.includes(m.id) || assignees.includes(m.name)
      )
      if (members.length === 0) return assignees[0]
      const lastAssignment = store.get(`team.lastAssignment.${rule.id}`) as string | undefined
      const idx = members.findIndex((m) => (m.id || m.name) === lastAssignment)
      const next = members[(idx + 1) % members.length]
      store.set(`team.lastAssignment.${rule.id}`, next.id || next.name)
      return next.id || next.name
    }
    case 'least_loaded': {
      const members = getTeamMembers().filter(
        (m) => assignees.includes(m.id) || assignees.includes(m.name)
      )
      if (members.length === 0) return assignees[0]
      return members.sort((a, b) => a.currentLoad - b.currentLoad)[0].id || members[0].name
    }
    case 'weighted': {
      const members = getTeamMembers().filter(
        (m) => assignees.includes(m.id) || assignees.includes(m.name)
      )
      if (members.length === 0) return assignees[0]
      const totalWeight = members.reduce((sum, m) => sum + (m.capacity || 1), 0)
      const rand = Math.random() * totalWeight
      let cumulative = 0
      for (const m of members) {
        cumulative += m.capacity || 1
        if (rand <= cumulative) return m.id || m.name
      }
      return members[0].id || members[0].name
    }
    case 'skill_match': {
      const leadCategory = lead.category || ''
      const leadSource = lead.leadSource || ''
      const members = getTeamMembers().filter(
        (m) => assignees.includes(m.id) || assignees.includes(m.name)
      )
      const best = members.find((m) =>
        m.specializations.some((s) => leadCategory.includes(s) || leadSource.includes(s))
      )
      return best ? best.id || best.name : assignees[0]
    }
    case 'territory': {
      const leadTerritory = lead.category || lead.leadSource || ''
      const members = getTeamMembers().filter(
        (m) => assignees.includes(m.id) || assignees.includes(m.name)
      )
      const best = members.find((m) => m.territories.some((t) => leadTerritory.includes(t)))
      return best ? best.id || best.name : assignees[0]
    }
    default:
      return assignees[0]
  }
}

function matchesRule(lead: any, rule: AssignmentRule): boolean {
  if (!rule.conditions || rule.conditions.length === 0) return true
  const condition = rule.conditions[0]
  const fieldVal = String(lead[condition.field] || '').toLowerCase()
  const ruleVal = String(condition.value).toLowerCase()

  switch (condition.operator) {
    case 'eq':
      return fieldVal === ruleVal
    case 'contains':
      return fieldVal.includes(ruleVal)
    case 'gte':
      return Number(lead[condition.field]) >= Number(condition.value)
    case 'lt':
      return Number(lead[condition.field]) < Number(condition.value)
    case 'in':
      return ruleVal
        .split(',')
        .map((s) => s.trim())
        .includes(fieldVal)
    case 'starts_with':
      return fieldVal.startsWith(ruleVal)
    default:
      return false
  }
}

function extractMentions(content: string): string[] {
  const mentions = content.match(/@(\w+)/g) || []
  return mentions.map((m) => m.slice(1))
}
