import { db } from '../db/client'
import {
  leads,
  emailSequences,
  scheduledSends,
  emailBounces,
  emailUnsubscribes
} from '../db/schema'
import { eq, desc, gte, lt, and, count } from 'drizzle-orm'
import Store from 'electron-store'
import log from 'electron-log'
import { eventBus } from './event-bus'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type StepType = 'email' | 'task' | 'wait' | 'condition' | 'webhook' | 'tag'
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived'
export type EnrollmentStatus = 'active' | 'completed' | 'paused' | 'dropped' | 'error'

export interface DripStep {
  id: string
  name: string
  type: StepType
  config: Record<string, any>
  delayMinutes: number
  condition?: {
    field: string
    operator: 'eq' | 'contains' | 'gte' | 'lt' | 'in' | 'exists'
    value: any
  }
  branchTo?: string
  abortIfTrue?: boolean
  abortIfFalse?: boolean
  stepOrder: number
  createdAt?: number
  updatedAt?: number
}

export interface DripCampaign {
  id: string
  name: string
  description: string
  status: CampaignStatus
  steps: DripStep[]
  settings: {
    allowReEnroll: boolean
    exitOnReply: boolean
    exitOnConversion: boolean
    maxEnrollments: number
    timezoneScheduling: boolean
  }
  trigger: {
    event: string
    conditions: Record<string, any>
  }
  tags: string[]
  stats: {
    totalEnrolled: number
    activeEnrollments: number
    completed: number
    dropped: number
  }
  createdAt: number
  updatedAt: number
  startedAt?: number
  stoppedAt?: number
}

export interface CampaignEnrollment {
  id: string
  campaignId: string
  leadId: string
  status: EnrollmentStatus
  currentStepIndex: number
  stepHistory: Array<{ stepId: string; action: string; timestamp: number; result?: any }>
  enrolledAt: number
  startedAt?: number
  completedAt?: number
  droppedAt?: number
  droppedReason?: string
  nextStepAt?: number
  metadata: Record<string, any>
}

export interface CampaignStats {
  totalCampaigns: number
  activeCampaigns: number
  totalEnrollments: number
  activeEnrollments: number
  completedCampaigns: number
  byStatus: Record<string, number>
  topPerforming: Array<{
    campaignId: string
    name: string
    openRate: number
    replyRate: number
    conversionRate: number
  }>
}

export function createDripCampaign(options: {
  name: string
  description?: string
  steps: DripStep[]
  settings?: DripCampaign['settings']
  trigger?: DripCampaign['trigger']
  tags?: string[]
}): DripCampaign {
  const now = Date.now()
  return {
    id: `drip-${now}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    description: options.description || '',
    status: 'draft',
    steps: options.steps.map((s, i) => ({ ...s, stepOrder: i })),
    settings: options.settings || {
      allowReEnroll: true,
      exitOnReply: true,
      exitOnConversion: true,
      maxEnrollments: 1000,
      timezoneScheduling: true
    },
    trigger: options.trigger || { event: 'lead.created', conditions: {} },
    tags: options.tags || [],
    stats: { totalEnrolled: 0, activeEnrollments: 0, completed: 0, dropped: 0 },
    createdAt: now,
    updatedAt: now
  }
}

export async function saveDripCampaign(campaign: DripCampaign): Promise<boolean> {
  try {
    const campaigns = getDripCampaigns()
    const idx = campaigns.findIndex((c) => c.id === campaign.id)
    if (idx >= 0) campaigns[idx] = campaign
    else campaigns.push(campaign)
    store.set('drip.campaigns', campaigns)
    return true
  } catch {
    return false
  }
}

export function getDripCampaigns(): DripCampaign[] {
  return (store.get('drip.campaigns') as DripCampaign[]) || []
}

export function getDripCampaign(campaignId: string): DripCampaign | undefined {
  return getDripCampaigns().find((c) => c.id === campaignId)
}

export async function deleteDripCampaign(campaignId: string): Promise<boolean> {
  try {
    store.set(
      'drip.campaigns',
      getDripCampaigns().filter((c) => c.id !== campaignId)
    )
    return true
  } catch {
    return false
  }
}

export async function updateCampaignStatus(
  campaignId: string,
  status: CampaignStatus
): Promise<boolean> {
  const campaign = getDripCampaign(campaignId)
  if (!campaign) return false
  campaign.status = status
  campaign.updatedAt = Date.now()
  if (status === 'active' && !campaign.startedAt) campaign.startedAt = Date.now()
  if (status === 'completed' || status === 'archived') {
    if (!campaign.stoppedAt) campaign.stoppedAt = Date.now()
  }
  await saveDripCampaign(campaign)
  eventBus.publish('drip:campaign:status', { campaignId, status })
  return true
}

export async function enrollLead(
  campaignId: string,
  leadId: string
): Promise<CampaignEnrollment | null> {
  const campaign = getDripCampaign(campaignId)
  if (!campaign || campaign.status !== 'active') return null

  const enrollments = getEnrollments()
  if (
    enrollments.some(
      (e) => e.campaignId === campaignId && e.leadId === leadId && e.status === 'active'
    )
  )
    return null

  const now = Date.now()
  const enrollment: CampaignEnrollment = {
    id: `enr-${now}-${Math.random().toString(36).slice(2, 8)}`,
    campaignId,
    leadId,
    status: 'active',
    currentStepIndex: 0,
    stepHistory: [],
    enrolledAt: now,
    startedAt: now,
    metadata: {}
  }

  enrollments.push(enrollment)
  store.set('drip.enrollments', enrollments.slice(-5000))

  campaign.stats.totalEnrolled++
  campaign.stats.activeEnrollments++
  await saveDripCampaign(campaign)

  const firstStep = campaign.steps[0]
  if (firstStep && firstStep.delayMinutes === 0) {
    await executeStep(enrollment, firstStep, campaign)
  }

  eventBus.publish('drip:enrollment:created', { campaignId, leadId })
  return enrollment
}

export async function unenrollLead(
  campaignId: string,
  leadId: string,
  reason?: string
): Promise<boolean> {
  const enrollments = getEnrollments()
  const idx = enrollments.findIndex((e) => e.campaignId === campaignId && e.leadId === leadId)
  if (idx < 0) return false

  enrollments[idx].status = 'dropped'
  enrollments[idx].droppedAt = Date.now()
  enrollments[idx].droppedReason = reason || 'manually removed'
  store.set('drip.enrollments', enrollments)

  const campaign = getDripCampaign(campaignId)
  if (campaign) {
    if (campaign.stats.activeEnrollments > 0) campaign.stats.activeEnrollments--
    if (reason === 'completed') campaign.stats.completed++
    else campaign.stats.dropped++
    await saveDripCampaign(campaign)
  }

  eventBus.publish('drip:enrollment:dropped', { campaignId, leadId, reason })
  return true
}

export async function executeStep(
  enrollment: CampaignEnrollment,
  step: DripStep,
  campaign: DripCampaign
): Promise<void> {
  const enrollments = getEnrollments()
  const idx = enrollments.findIndex((e) => e.id === enrollment.id)
  if (idx < 0) return

  enrollment.stepHistory.push({ stepId: step.id, action: 'started', timestamp: Date.now() })
  store.set('drip.enrollments', enrollments)

  try {
    switch (step.type) {
      case 'email': {
        const { scheduledSends } = await import('../db/schema')
        const now = Date.now()
        await db.insert(scheduledSends).values({
          id: `sched-${now}-${Math.random().toString(36).slice(2, 6)}`,
          accountId: step.config.accountId || '',
          leadId: enrollment.leadId,
          to: step.config.to || '',
          subject: step.config.subject || '',
          body: step.config.body || '',
          sendAt: Date.now() + step.delayMinutes * 60 * 1000,
          timezone: step.config.timezone || 'UTC',
          status: 'scheduled',
          createdAt: now,
          updatedAt: now
        })
        break
      }
      case 'task': {
        break
      }
      case 'wait': {
        enrollment.nextStepAt = Date.now() + step.delayMinutes * 60 * 1000
        store.set('drip.enrollments', getEnrollments())
        return
      }
      case 'condition': {
        const lead = await db
          .select()
          .from(leads)
          .where(eq(leads.id, enrollment.leadId))
          .then((r) => r[0])
        if (lead && step.condition) {
          const result = evaluateCondition(lead, step.condition)
          if (step.branchTo)
            enrollment.currentStepIndex = campaign.steps.findIndex((s) => s.id === step.branchTo)
          if (result && step.abortIfTrue) {
            enrollment.status = 'dropped'
            enrollment.droppedReason = `Condition matched: ${step.condition.field}`
          } else if (!result && step.abortIfFalse) {
            enrollment.status = 'dropped'
            enrollment.droppedReason = `Condition not matched: ${step.condition.field}`
          }
        }
        break
      }
      case 'webhook': {
        const { triggerWebhook } = await import('./webhooks')
        await triggerWebhook(step.config.event || 'drip.step', { enrollment, step, campaign })
        break
      }
      case 'tag': {
        const lead = await db
          .select()
          .from(leads)
          .where(eq(leads.id, enrollment.leadId))
          .then((r) => r[0])
        if (lead) {
          const tags = lead.tags
            ? [...(JSON.parse(lead.tags) || []), ...(step.config.tags || [])]
            : step.config.tags
          await db
            .update(leads)
            .set({ tags: JSON.stringify([...new Set(tags)]), updatedAt: Date.now() })
            .where(eq(leads.id, enrollment.leadId))
        }
        break
      }
    }

    enrollment.stepHistory.push({ stepId: step.id, action: 'completed', timestamp: Date.now() })

    if (step.condition || campaign.settings.exitOnReply) {
      const shouldExit = await checkExitConditions(enrollment, campaign)
      if (shouldExit) {
        enrollment.status = 'dropped'
        enrollment.droppedReason = 'Exit condition met'
        enrollment.droppedAt = Date.now()
        store.set('drip.enrollments', getEnrollments())
        eventBus.publish('drip:enrollment:dropped', {
          campaignId: campaign.id,
          leadId: enrollment.leadId,
          reason: 'Exit condition'
        })
        return
      }
    }

    await advanceEnrollment(enrollment, campaign)
  } catch (err: any) {
    log.error('[Drip] Step execution error:', err.message)
    enrollment.stepHistory.push({
      stepId: step.id,
      action: 'failed',
      timestamp: Date.now(),
      result: err.message
    })
    store.set('drip.enrollments', getEnrollments())
  }
}

export async function processPendingEnrollments(): Promise<void> {
  const now = Date.now()
  const enrollments = getEnrollments().filter(
    (e) => e.status === 'active' && e.nextStepAt && e.nextStepAt <= now
  )
  const campaigns = new Map(getDripCampaigns().map((c) => [c.id, c]))

  for (const enrollment of enrollments) {
    const campaign = campaigns.get(enrollment.campaignId)
    if (!campaign || campaign.status !== 'active') continue

    const step = campaign.steps[enrollment.currentStepIndex]
    if (step) await executeStep(enrollment, step, campaign)
  }
}

export function getEnrollments(campaignId?: string, leadId?: string): CampaignEnrollment[] {
  const enrollments = (store.get('drip.enrollments') as CampaignEnrollment[]) || []
  let filtered = enrollments
  if (campaignId) filtered = filtered.filter((e) => e.campaignId === campaignId)
  if (leadId) filtered = filtered.filter((e) => e.leadId === leadId)
  return filtered.sort((a, b) => b.enrolledAt - a.enrolledAt)
}

export async function getDripStats(): Promise<CampaignStats> {
  const campaigns = getDripCampaigns()
  const enrollments = getEnrollments()
  const activeEnrollments = enrollments.filter((e) => e.status === 'active').length
  const completed = enrollments.filter(
    (e) => e.status === 'completed' || e.status === 'dropped'
  ).length

  const byStatus: Record<string, number> = {}
  campaigns.forEach((c) => {
    byStatus[c.status] = (byStatus[c.status] || 0) + 1
  })

  return {
    totalCampaigns: campaigns.length,
    activeCampaigns: campaigns.filter((c) => c.status === 'active').length,
    totalEnrollments: enrollments.length,
    activeEnrollments,
    completedCampaigns: campaigns.filter((c) => c.status === 'completed').length,
    byStatus,
    topPerforming: campaigns
      .map((c) => ({
        campaignId: c.id,
        name: c.name,
        openRate: 0,
        replyRate: 0,
        conversionRate: 0
      }))
      .sort((a, b) => b.conversionRate - a.conversionRate)
      .slice(0, 10)
  }
}

export function getDripTemplates(): DripStep[] {
  return [
    {
      id: `tpl-${Date.now()}-1`,
      name: 'Welcome Email',
      type: 'email',
      config: {
        subject: 'Welcome to {{company}}!',
        body: 'Hi {{name}},\n\nThanks for signing up...'
      },
      delayMinutes: 0,
      stepOrder: 0
    },
    {
      id: `tpl-${Date.now()}-2`,
      name: 'Follow-up Email',
      type: 'email',
      config: { subject: 'Quick follow-up', body: 'Just checking in...' },
      delayMinutes: 1440,
      stepOrder: 1
    },
    {
      id: `tpl-${Date.now()}-3`,
      name: 'Case Study Email',
      type: 'email',
      config: { subject: 'How we helped {{company}}', body: 'Check out this case study...' },
      delayMinutes: 2880,
      stepOrder: 2
    },
    {
      id: `tpl-${Date.now()}-4`,
      name: 'Wait 3 Days',
      type: 'wait',
      config: {},
      delayMinutes: 4320,
      stepOrder: 3
    }
  ]
}

async function advanceEnrollment(
  enrollment: CampaignEnrollment,
  campaign: DripCampaign
): Promise<void> {
  const nextIdx = enrollment.currentStepIndex + 1
  if (nextIdx >= campaign.steps.length) {
    enrollment.status = 'completed'
    enrollment.completedAt = Date.now()
    campaign.stats.activeEnrollments = Math.max(0, campaign.stats.activeEnrollments - 1)
    campaign.stats.completed++
    await saveDripCampaign(campaign)
  } else {
    enrollment.currentStepIndex = nextIdx
  }
  store.set('drip.enrollments', getEnrollments())

  if (enrollment.status === 'active') {
    const nextStep = campaign.steps[nextIdx]
    if (nextStep && nextStep.delayMinutes > 0) {
      enrollment.nextStepAt = Date.now() + nextStep.delayMinutes * 60 * 1000
      store.set('drip.enrollments', getEnrollments())
    }
  }
}

async function checkExitConditions(
  enrollment: CampaignEnrollment,
  campaign: DripCampaign
): Promise<boolean> {
  if (campaign.settings.exitOnReply) {
    const replies = await db
      .select()
      .from(emailSequences)
      .where(eq(emailSequences.leadId, enrollment.leadId))
      .all()
    if (replies.length > 0) return true
  }
  if (campaign.settings.exitOnConversion) {
    const lead = await db
      .select()
      .from(leads)
      .where(eq(leads.id, enrollment.leadId))
      .then((r) => r[0])
    if (lead && lead.status === 'Won') return true
  }
  return false
}

function evaluateCondition(lead: any, condition: NonNullable<DripStep['condition']>): boolean {
  const val = String(lead[condition.field] || '').toLowerCase()
  const compare = String(condition.value).toLowerCase()
  switch (condition.operator) {
    case 'eq':
      return val === compare
    case 'contains':
      return val.includes(compare)
    case 'gte':
      return Number(lead[condition.field]) >= Number(condition.value)
    case 'lt':
      return Number(lead[condition.field]) < Number(condition.value)
    case 'in':
      return compare
        .split(',')
        .map((s) => s.trim())
        .includes(val)
    case 'exists':
      return lead[condition.field] !== undefined && lead[condition.field] !== null
    default:
      return false
  }
}

export async function getCampaignEnrollments(campaignId: string): Promise<CampaignEnrollment[]> {
  return getEnrollments(campaignId)
}

export function getDripCampaignsSorted(): DripCampaign[] {
  return getDripCampaigns().sort((a, b) => {
    const statusOrder = { active: 0, draft: 1, paused: 2, completed: 3, archived: 4 }
    return statusOrder[a.status] - statusOrder[b.status]
  })
}

export async function triggerOnLeadEvent(event: string, leadId: string): Promise<void> {
  const campaigns = getDripCampaigns().filter(
    (c) => c.status === 'active' && c.trigger.event === event
  )
  for (const campaign of campaigns) {
    const existing = getEnrollments(campaign.id, leadId).find((e) => e.status === 'active')
    if (!existing && campaign.settings.allowReEnroll) {
      await enrollLead(campaign.id, leadId)
    }
  }
}

export async function pauseCampaign(campaignId: string): Promise<boolean> {
  return await updateCampaignStatus(campaignId, 'paused')
}

export async function startCampaign(campaignId: string): Promise<boolean> {
  return await updateCampaignStatus(campaignId, 'active')
}

export async function cloneCampaign(campaignId: string): Promise<DripCampaign | null> {
  const campaign = getDripCampaign(campaignId)
  if (!campaign) return null
  return createDripCampaign({
    name: `${campaign.name} (Copy)`,
    description: campaign.description,
    steps: campaign.steps,
    settings: campaign.settings,
    trigger: campaign.trigger,
    tags: campaign.tags
  })
}
