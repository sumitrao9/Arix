import { db } from '../db/client'
import { leads, slaTimers, slaEscalations, leadReminders, slackNotifications } from '../db/schema'
import { eq, desc, lte, and } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from './event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type SLAStatus = 'pending' | 'active' | 'completed' | 'breached' | 'escalated'
export type SLAEscalationAction =
  'notify' | 'assign' | 'reassign' | 'webhook' | 'task' | 'email' | 'pause'

export interface SLATemplate {
  id: string
  name: string
  description: string
  leadStatus: string
  triggerEvent: string
  responseHours: number
  firstResponseHours: number
  followUpHours: number
  escalationAction: SLAEscalationAction
  escalationTarget?: string
  escalationDelayHours: number
  maxEscalations: number
  active: boolean
  priority: number
  createdAt: number
  updatedAt: number
}

export interface SLATimer {
  id: string
  templateId: string
  leadId: string
  status: SLAStatus
  startedAt: number
  firstResponseDue: number
  responseDue: number
  followUpDue: number
  escalated: boolean
  escalationCount: number
  completedAt?: number
  breachedAt?: number
  notes?: string
  createdAt: number
  updatedAt: number
}

export interface SLAEscalation {
  id: string
  timerId: string
  leadId: string
  triggeredAt: number
  dueAt: number
  escalated: boolean
  escalatedAt?: number
  action: SLAEscalationAction
  target?: string
  status: 'pending' | 'completed' | 'failed'
  result?: string
  createdAt: number
}

export interface SLAStats {
  totalTimers: number
  activeTimers: number
  completedTimers: number
  breachedTimers: number
  escalatedTimers: number
  avgResponseTime: number
  slaCompliance: number
  byTemplate: Array<{ templateId: string; name: string; timers: number; compliance: number }>
  recentBreaches: SLATimer[]
}

export function createSLATemplate(
  options: Omit<SLATemplate, 'id' | 'createdAt' | 'updatedAt'>
): SLATemplate {
  return {
    ...options,
    id: `sla-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

export async function saveSLATemplate(template: SLATemplate): Promise<boolean> {
  try {
    const templates = getSLATemplates()
    const idx = templates.findIndex((t) => t.id === template.id)
    if (idx >= 0) templates[idx] = template
    else templates.push(template)
    await db
      .insert(slaTimers)
      .values({
        id: template.id,
        name: template.name,
        leadStatus: template.leadStatus,
        triggerEvent: template.triggerEvent,
        responseHours: template.responseHours,
        escalationAction: template.escalationAction,
        escalationTarget: template.escalationTarget || '',
        active: true,
        createdAt: template.createdAt,
        updatedAt: template.updatedAt
      })
      .onConflictDoUpdate({
        target: slaTimers.id,
        set: {
          name: template.name,
          leadStatus: template.leadStatus,
          triggerEvent: template.triggerEvent,
          responseHours: template.responseHours,
          escalationAction: template.escalationAction,
          escalationTarget: template.escalationTarget || '',
          active: template.active,
          updatedAt: template.updatedAt
        }
      })
    store.set('sla.templates', templates)
    return true
  } catch (err: any) {
    log.error('[SLA] Save template error:', err.message)
    store.set(
      'sla.templates',
      ((store.get('sla.templates') as SLATemplate[]) || []).filter((t) => t.id !== template.id)
    )
    const templates = (store.get('sla.templates') as SLATemplate[]) || []
    templates.push({
      ...template,
      id: template.id,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt
    })
    store.set('sla.templates', templates)
    return true
  }
}

export function getSLATemplates(activeOnly: boolean = true): SLATemplate[] {
  let templates = (store.get('sla.templates') as SLATemplate[]) || []
  if (activeOnly) templates = templates.filter((t) => t.active)
  return templates.sort((a, b) => b.priority - a.priority)
}

export function getSLATemplate(templateId: string): SLATemplate | undefined {
  return ((store.get('sla.templates') as SLATemplate[]) || []).find((t) => t.id === templateId)
}

export async function deleteSLATemplate(templateId: string): Promise<boolean> {
  try {
    store.set(
      'sla.templates',
      getSLATemplates().filter((t) => t.id !== templateId)
    )
    await db.delete(slaTimers).where(eq(slaTimers.id, templateId))
    return true
  } catch {
    return false
  }
}

export async function startTimer(leadId: string, templateId: string): Promise<SLATimer | null> {
  const template = getSLATemplate(templateId)
  if (!template || !template.active) return null

  const now = Date.now()
  const id = `timer-${now}-${Math.random().toString(36).slice(2, 6)}`

  const timer: SLATimer = {
    id,
    templateId,
    leadId,
    status: 'active',
    startedAt: now,
    firstResponseDue: now + template.firstResponseHours * 3600000,
    responseDue: now + template.responseHours * 3600000,
    followUpDue: now + template.followUpHours * 3600000,
    escalated: false,
    escalationCount: 0,
    createdAt: now,
    updatedAt: now
  }

  try {
    await db
      .insert(slaTimers)
      .values({
        id: timer.id,
        name: template.name,
        leadStatus: template.leadStatus,
        triggerEvent: template.triggerEvent,
        responseHours: template.responseHours,
        escalationAction: template.escalationAction,
        escalationTarget: template.escalationTarget || '',
        active: true,
        createdAt: now,
        updatedAt: now
      } as any)
      .onConflictDoUpdate({
        target: slaTimers.id,
        set: { active: true, updatedAt: now }
      })
  } catch (err) {
    log.warn('[SLA] DB insert failed, using store fallback:', (err as any).message)
  }

  const timers = getActiveTimers()
  timers.push(timer)
  store.set('sla.activeTimers', timers)

  eventBus.publish('sla:timer:started', { timerId: timer.id, leadId, templateId })
  return timer
}

export async function completeTimer(timerId: string): Promise<boolean> {
  const timer = getTimer(timerId)
  if (!timer) return false

  timer.status = 'completed'
  timer.completedAt = Date.now()
  timer.updatedAt = Date.now()

  try {
    await db
      .update(slaTimers)
      .set({ breachedAt: timer.completedAt, updatedAt: timer.completedAt } as any)
      .where(eq(slaTimers.id, timerId))
    await db
      .update(slaEscalations)
      .set({ status: 'completed' } as any)
      .where(eq(slaEscalations.slaTimerId, timerId))
  } catch {
    const timers = getActiveTimers()
    const idx = timers.findIndex((t) => t.id === timerId)
    if (idx >= 0) {
      timers[idx] = timer
      store.set('sla.activeTimers', timers)
    }
  }

  eventBus.publish('sla:timer:completed', { timerId, leadId: timer.leadId })
  return true
}

export async function checkSLAs(): Promise<{
  checked: number
  breached: number
  escalated: number
}> {
  const timers = getActiveTimers().filter((t) => t.status === 'active')
  const now = Date.now()
  let breached = 0
  let escalated = 0

  for (const timer of timers) {
    if (timer.responseDue <= now && !timer.breachedAt) {
      timer.breachedAt = now
      timer.updatedAt = now
      breached++
      eventBus.publish('sla:breach', {
        timerId: timer.id,
        leadId: timer.leadId,
        templateId: timer.templateId
      })

      try {
        await db
          .update(slaTimers)
          .set({ breachedAt: now, updatedAt: now })
          .where(eq(slaTimers.id, timer.id))
      } catch (e) {
        console.error(`[SLA Manager] Failed to update SLA timer ${timer.id}:`, e)
      }

      if (timer.escalationCount < (getTemplate(timer.templateId)?.maxEscalations || Infinity)) {
        const escalated_ = await escalateTimer(
          timer.id,
          getTemplate(timer.templateId)?.escalationAction || 'notify',
          getTemplate(timer.templateId)?.escalationTarget
        )
        if (escalated_) {
          escalated++
        }
      }
    }
  }

  return { checked: timers.length, breached, escalated }
}

export async function escalateTimer(
  timerId: string,
  action: SLAEscalationAction,
  target?: string
): Promise<boolean> {
  const timer = getTimer(timerId)
  const template = timer ? getSLATemplate(timer.templateId) : undefined

  if (!timer || !template) return false

  timer.escalated = true
  timer.escalationCount++
  timer.updatedAt = Date.now()

  const escalation: SLAEscalation = {
    id: `esc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timerId,
    leadId: timer.leadId,
    triggeredAt: Date.now(),
    dueAt: Date.now() + template.escalationDelayHours * 3600000,
    escalated: true,
    escalatedAt: Date.now(),
    action,
    target,
    status: 'pending',
    createdAt: Date.now()
  }

  try {
    await db.insert(slaEscalations).values({
      id: escalation.id,
      slaTimerId: timerId,
      leadId: timer.leadId,
      triggeredAt: escalation.triggeredAt,
      dueAt: escalation.dueAt,
      escalated: true,
      escalatedAt: escalation.escalatedAt,
      status: 'pending'
    } as any)
  } catch (e) {
    console.error(`[SLA Manager] Failed to insert escalation for timer ${timerId}:`, e)
  }

  const escalations = getEscalations()
  escalations.push(escalation)
  store.set('sla.escalations', escalations.slice(-1000))

  await executeEscalationAction(timer, escalation, template)

  eventBus.publish('sla:escalated', { timerId, leadId: timer.leadId, action, target })
  return true
}

export async function executeEscalationAction(
  timer: SLATimer,
  escalation: SLAEscalation,
  template: SLATemplate
): Promise<void> {
  switch (escalation.action) {
    case 'notify':
      eventBus.publish('sla:escalation:notification', {
        leadId: timer.leadId,
        timerId: timer.id,
        message: `SLA breached for lead ${timer.leadId}`
      })
      break
    case 'assign':
      if (escalation.target) {
        await db.update(leads).set({ owner: escalation.target }).where(eq(leads.id, timer.leadId))
      }
      break
    case 'webhook': {
      const { triggerWebhook } = await import('./webhooks')
      await triggerWebhook('sla:escalation', { timer, escalation, template })
      break
    }
    case 'task': {
      const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      await db.insert(leadReminders).values({
        id,
        leadId: timer.leadId,
        title: `SLA Escalation: ${template.name}`,
        dueAt: Date.now() + 30 * 60 * 1000,
        status: 'pending',
        createdAt: Date.now()
      })
      break
    }
    case 'email': {
      const lead = (await db
        .select()
        .from(leads)
        .where(eq(leads.id, timer.leadId))
        .then((r) => r[0])) as any
      if (lead && lead.email) {
        eventBus.publish('sla:escalation:email', {
          leadId: timer.leadId,
          to: lead.email,
          template: template
        })
      }
      break
    }
  }
}

export function getActiveTimers(): SLATimer[] {
  return (store.get('sla.activeTimers') as SLATimer[]) || []
}

export function getTimer(timerId: string): SLATimer | undefined {
  return getActiveTimers().find((t) => t.id === timerId)
}

export function getEscalations(): SLAEscalation[] {
  return (store.get('sla.escalations') as SLAEscalation[]) || []
}

export function getTemplate(templateId: string): SLATemplate | undefined {
  return ((store.get('sla.templates') as SLATemplate[]) || []).find((t) => t.id === templateId)
}

export async function getSLAStats(): Promise<SLAStats> {
  const timers = getActiveTimers()
  const completed = timers.filter((t) => t.status === 'completed')
  const breached = timers.filter((t) => t.breachedAt)
  const escalated = timers.filter((t) => t.escalated)

  const responseTimes = completed
    .filter((t) => t.completedAt && t.startedAt)
    .map((t) => t.completedAt! - t.startedAt)
  const avgResponseTime =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0

  const complianceRate =
    completed.length > 0
      ? Math.round(((completed.length - breached.length) / completed.length) * 100)
      : 0

  const templates = getSLATemplates(true)
  const byTemplate = templates.map((t) => {
    const templateTimers = timers.filter((tt) => tt.templateId === t.id)
    const templateCompleted = templateTimers.filter((tt) => tt.status === 'completed')
    const templateBreached = templateTimers.filter((tt) => tt.breachedAt)
    return {
      templateId: t.id,
      name: t.name,
      timers: templateTimers.length,
      compliance:
        templateCompleted.length > 0
          ? Math.round(
              ((templateCompleted.length - templateBreached.length) / templateCompleted.length) *
                100
            )
          : 100
    }
  })

  return {
    totalTimers: timers.length,
    activeTimers: timers.filter((t) => t.status === 'active').length,
    completedTimers: completed.length,
    breachedTimers: breached.length,
    escalatedTimers: escalated.length,
    avgResponseTime,
    slaCompliance: complianceRate,
    byTemplate,
    recentBreaches: breached.sort((a, b) => (b.breachedAt || 0) - (a.breachedAt || 0)).slice(0, 10)
  }
}

export async function initializeDefaultTemplates(): Promise<void> {
  const defaults: Omit<SLATemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
    {
      name: 'New Lead Follow-up',
      description: 'First response to new leads',
      leadStatus: 'New',
      triggerEvent: 'lead.created',
      responseHours: 2,
      firstResponseHours: 1,
      followUpHours: 24,
      escalationAction: 'notify',
      escalationDelayHours: 1,
      maxEscalations: 3,
      active: true,
      priority: 1
    },
    {
      name: 'Replied Lead Response',
      description: 'Respond to lead replies within 4 hours',
      leadStatus: 'Replied',
      triggerEvent: 'lead.replied',
      responseHours: 4,
      firstResponseHours: 2,
      followUpHours: 12,
      escalationAction: 'assign',
      escalationTarget: 'team_lead',
      escalationDelayHours: 2,
      maxEscalations: 2,
      active: true,
      priority: 2
    },
    {
      name: 'Hot Lead Follow-up',
      description: 'Urgent follow-up for high-priority leads',
      leadStatus: 'Interested',
      triggerEvent: 'lead.interested',
      responseHours: 1,
      firstResponseHours: 0.5,
      followUpHours: 4,
      escalationAction: 'notify',
      escalationDelayHours: 0.5,
      maxEscalations: 1,
      active: true,
      priority: 3
    }
  ]

  for (const tmpl of defaults) {
    const existing = getSLATemplates(false).find((t) => t.name === tmpl.name)
    if (!existing) {
      const template = createSLATemplate(tmpl)
      await saveSLATemplate(template)
    }
  }
}

export async function cancelAllTimersForLead(leadId: string): Promise<void> {
  const timers = getActiveTimers()
  const remaining = timers.filter((t) => t.leadId !== leadId)
  store.set('sla.activeTimers', remaining)
}

export async function triggerOnStatusChange(leadId: string, newStatus: string): Promise<void> {
  const templates = getSLATemplates(true).filter((t) => t.leadStatus === newStatus)
  for (const template of templates) {
    await startTimer(leadId, template.id)
  }
}

export async function resolveEscalation(escalationId: string): Promise<boolean> {
  const escalations = getEscalations()
  const escalation = escalations.find((e) => e.id === escalationId)
  if (!escalation) return false
  if (escalation.status === 'completed') return true

  escalation.status = 'completed'
  escalation.escalated = true
  escalation.escalatedAt = escalation.escalatedAt || Date.now()
  store.set('sla.escalations', escalations)

  try {
    await db
      .update(slaEscalations)
      .set({ status: 'completed', escalatedAt: escalation.escalatedAt } as any)
      .where(eq(slaEscalations.id, escalationId))
  } catch (e) {
    console.error(`[SLA Manager] Failed to persist resolution for escalation ${escalationId}:`, e)
  }

  eventBus.publish('sla:escalation:resolved', {
    escalationId,
    timerId: escalation.timerId,
    leadId: escalation.leadId
  })
  return true
}

export async function getSLAEscalations(leadId?: string): Promise<SLAEscalation[]> {
  const all = getEscalations()
  if (leadId) return all.filter((e) => e.leadId === leadId)
  return all.sort((a, b) => b.createdAt - a.createdAt)
}
