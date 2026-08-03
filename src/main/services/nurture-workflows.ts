import { db } from '../db/client'
import { leads, emailAccounts, emailTracking, emailTrackingEvents } from '../db/schema'
import { eq, desc } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type NurtureTriggerType =
  | 'lead.created'
  | 'email.opened'
  | 'email.clicked'
  | 'email.replied'
  | 'page.viewed'
  | 'link.clicked'
  | 'time.elapsed'
  | 'status.changed'
  | 'score.threshold'
  | 'tag.added'

export interface NurtureTrigger {
  type: NurtureTriggerType
  conditions?: Record<string, any>
  delayMinutes?: number
}

export interface NurtureStep {
  id: string
  type: 'email' | 'task' | 'wait' | 'condition' | 'webhook' | 'tag' | 'update_field'
  config: Record<string, any>
  delayMinutes?: number
}

export interface NurtureWorkflow {
  id: string
  name: string
  description: string
  status: 'draft' | 'active' | 'paused' | 'completed'
  triggers: NurtureTrigger[]
  steps: NurtureStep[]
  enrollmentRules?: Record<string, any>
  exitRules?: Record<string, any>
  stats: {
    enrolled: number
    completed: number
    active: number
    droppedOff: number
  }
  createdAt: number
  updatedAt: number
  startedAt?: number
}

export interface NurtureEnrollment {
  id: string
  workflowId: string
  leadId: string
  currentStepIndex: number
  status: 'active' | 'completed' | 'dropped_off' | 'paused'
  enrolledAt: number
  completedAt?: number
  lastActionAt: number
  actions: Array<{ stepId: string; action: string; timestamp: number; data?: any }>
}

export interface NurtureStepExecution {
  enrollmentId: string
  stepId: string
  status: 'pending' | 'executing' | 'completed' | 'failed'
  executedAt?: number
  result?: any
  error?: string
}

export function createNurtureWorkflow(options: {
  name: string
  description?: string
  triggers: NurtureTrigger[]
  steps: NurtureStep[]
  enrollmentRules?: Record<string, any>
  exitRules?: Record<string, any>
}): NurtureWorkflow {
  const now = Date.now()
  return {
    id: `nurture-${now}`,
    name: options.name,
    description: options.description || '',
    status: 'draft',
    triggers: options.triggers,
    steps: options.steps,
    enrollmentRules: options.enrollmentRules,
    exitRules: options.exitRules,
    stats: { enrolled: 0, completed: 0, active: 0, droppedOff: 0 },
    createdAt: now,
    updatedAt: now
  }
}

export async function saveNurtureWorkflow(workflow: NurtureWorkflow): Promise<boolean> {
  try {
    const workflows = getNurtureWorkflows()
    const idx = workflows.findIndex((w) => w.id === workflow.id)
    if (idx >= 0) workflows[idx] = workflow
    else workflows.push(workflow)
    store.set('nurture.workflows', workflows)
    return true
  } catch (err) {
    console.error('[Nurture] Save workflow error:', err)
    return false
  }
}

export function getNurtureWorkflows(): NurtureWorkflow[] {
  return (store.get('nurture.workflows') as NurtureWorkflow[]) || []
}

export function getNurtureWorkflow(workflowId: string): NurtureWorkflow | undefined {
  return getNurtureWorkflows().find((w) => w.id === workflowId)
}

export async function deleteNurtureWorkflow(workflowId: string): Promise<boolean> {
  try {
    store.set(
      'nurture.workflows',
      getNurtureWorkflows().filter((w) => w.id !== workflowId)
    )
    return true
  } catch {
    return false
  }
}

export async function updateNurtureWorkflowStatus(
  workflowId: string,
  status: NurtureWorkflow['status']
): Promise<boolean> {
  const workflow = getNurtureWorkflow(workflowId)
  if (!workflow) return false
  workflow.status = status
  workflow.updatedAt = Date.now()
  if (status === 'active' && !workflow.startedAt) workflow.startedAt = Date.now()
  await saveNurtureWorkflow(workflow)
  return true
}

export async function enrollLeadInWorkflow(
  leadId: string,
  workflowId: string
): Promise<NurtureEnrollment | null> {
  const workflow = getNurtureWorkflow(workflowId)
  if (!workflow || workflow.status !== 'active') return null

  const enrollments = getNurtureEnrollments()
  if (
    enrollments.some(
      (e) => e.leadId === leadId && e.workflowId === workflowId && e.status === 'active'
    )
  )
    return null

  const enrollment: NurtureEnrollment = {
    id: `enrollment-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    workflowId,
    leadId,
    currentStepIndex: 0,
    status: 'active',
    enrolledAt: Date.now(),
    lastActionAt: Date.now(),
    actions: []
  }

  enrollments.push(enrollment)
  store.set('nurture.enrollments', enrollments)

  workflow.stats.enrolled++
  workflow.stats.active++
  await saveNurtureWorkflow(workflow)

  await executeStep(enrollment, workflow.steps[0])
  return enrollment
}

export async function executeStep(enrollment: NurtureEnrollment, step: NurtureStep): Promise<void> {
  const enrollments = getNurtureEnrollments()
  const idx = enrollments.findIndex((e) => e.id === enrollment.id)
  if (idx < 0) return

  enrollments[idx].lastActionAt = Date.now()
  store.set('nurture.enrollments', enrollments)

  try {
    switch (step.type) {
      case 'email': {
        await sendNurtureEmail(enrollment.leadId, step.config)
        break
      }
      case 'tag': {
        const lead = db.select().from(leads).where(eq(leads.id, enrollment.leadId)).get()
        if (lead) {
          const tags = lead.tags ? [...lead.tags, ...(step.config.tags || [])] : step.config.tags
          await updateLeadTags(enrollment.leadId, tags)
        }
        break
      }
      case 'update_field': {
        await updateLeadField(enrollment.leadId, step.config)
        break
      }
      case 'webhook': {
        const { triggerWebhook } = await import('./webhooks')
        await triggerWebhook('automation.step_executed', {
          enrollment,
          step,
          leadId: enrollment.leadId
        })
        break
      }
    }

    enrollment.actions.push({
      stepId: step.id,
      action: `executed_${step.type}`,
      timestamp: Date.now(),
      data: step.config
    })
    await advanceEnrollment(enrollment.id)
  } catch (err) {
    console.error(`[Nurture] Step execution error for enrollment ${enrollment.id}:`, err)
  }
}

export async function advanceEnrollment(enrollmentId: string): Promise<void> {
  const enrollments = getNurtureEnrollments()
  const idx = enrollments.findIndex((e) => e.id === enrollmentId)
  if (idx < 0) return

  const enrollment = enrollments[idx]
  const workflow = getNurtureWorkflow(enrollment.workflowId)
  if (!workflow) return

  const nextStepIndex = enrollment.currentStepIndex + 1
  if (nextStepIndex >= workflow.steps.length) {
    enrollment.status = 'completed'
    enrollment.completedAt = Date.now()
    workflow.stats.active--
    workflow.stats.completed++
    await saveNurtureWorkflow(workflow)
  } else {
    enrollment.currentStepIndex = nextStepIndex
  }

  enrollments[idx] = enrollment
  store.set('nurture.enrollments', enrollments)

  if (enrollment.status === 'active') {
    const nextStep = workflow.steps[nextStepIndex]
    if (nextStep) {
      if (nextStep.delayMinutes && nextStep.delayMinutes > 0) {
        scheduleStep(enrollment, nextStep, nextStep.delayMinutes)
      } else {
        await executeStep(enrollment, nextStep)
      }
    }
  }
}

export async function dropOffEnrollment(enrollmentId: string, reason?: string): Promise<void> {
  const enrollments = getNurtureEnrollments()
  const idx = enrollments.findIndex((e) => e.id === enrollmentId)
  if (idx < 0) return

  enrollments[idx].status = 'dropped_off'
  enrollments[idx].actions.push({
    stepId: 'system',
    action: 'dropped_off',
    timestamp: Date.now(),
    data: { reason }
  })
  store.set('nurture.enrollments', enrollments)

  const workflow = getNurtureWorkflow(enrollments[idx].workflowId)
  if (workflow) {
    workflow.stats.active--
    workflow.stats.droppedOff++
    await saveNurtureWorkflow(workflow)
  }
}

export async function checkNurtureTriggers(
  leadId: string,
  triggerType: NurtureTriggerType,
  data?: Record<string, any>
): Promise<void> {
  const workflows = getNurtureWorkflows().filter((w) => w.status === 'active')
  const enrollments = getNurtureEnrollments()

  for (const workflow of workflows) {
    if (!workflow.triggers.some((t) => t.type === triggerType)) continue

    if (
      enrollments.some(
        (e) => e.leadId === leadId && e.workflowId === workflow.id && e.status === 'active'
      )
    )
      continue

    if (workflow.enrollmentRules) {
      const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
      if (lead && !matchesEnrollmentRules(lead, workflow.enrollmentRules)) continue
    }

    await enrollLeadInWorkflow(leadId, workflow.id)
  }
}

export async function processNurtureQueue(): Promise<void> {
  const now = Date.now()
  const enrollments = getNurtureEnrollments().filter((e) => e.status === 'active')
  const workflows = getNurtureWorkflows()

  for (const enrollment of enrollments) {
    const workflow = workflows.find((w) => w.id === enrollment.workflowId)
    if (!workflow || workflow.status !== 'active') {
      await dropOffEnrollment(enrollment.id, 'workflow_inactive')
      continue
    }

    const lastActionTime =
      enrollment.actions.length > 0
        ? enrollment.actions[enrollment.actions.length - 1].timestamp
        : enrollment.enrolledAt
    const currentStep = workflow.steps[enrollment.currentStepIndex]
    if (!currentStep) continue

    const elapsedMinutes = (now - lastActionTime) / (1000 * 60)
    const requiredDelay = currentStep.delayMinutes || 0

    if (elapsedMinutes >= requiredDelay) {
      await executeStep(enrollment, currentStep)
    }
  }
}

export function getNurtureEnrollments(): NurtureEnrollment[] {
  return (store.get('nurture.enrollments') as NurtureEnrollment[]) || []
}

export function getEnrollment(enrollmentId: string): NurtureEnrollment | undefined {
  return getNurtureEnrollments().find((e) => e.id === enrollmentId)
}

export function getEnrollmentsForLead(leadId: string): NurtureEnrollment[] {
  return getNurtureEnrollments().filter((e) => e.leadId === leadId)
}

export function getEnrollmentsForWorkflow(workflowId: string): NurtureEnrollment[] {
  return getNurtureEnrollments().filter((e) => e.workflowId === workflowId)
}

export async function getNurtureStats(): Promise<{
  totalWorkflows: number
  activeWorkflows: number
  totalEnrollments: number
  activeEnrollments: number
  completedEnrollments: number
  droppedOff: number
  avgCompletionRate: number
}> {
  const workflows = getNurtureWorkflows()
  const enrollments = getNurtureEnrollments()
  const active = enrollments.filter((e) => e.status === 'active').length
  const completed = enrollments.filter((e) => e.status === 'completed').length
  const dropped = enrollments.filter((e) => e.status === 'dropped_off').length
  const completionRate =
    enrollments.length > 0 ? Math.round((completed / enrollments.length) * 100) : 0

  return {
    totalWorkflows: workflows.length,
    activeWorkflows: workflows.filter((w) => w.status === 'active').length,
    totalEnrollments: enrollments.length,
    activeEnrollments: active,
    completedEnrollments: completed,
    droppedOff: dropped,
    avgCompletionRate: completionRate
  }
}

export async function getDefaultWorkflows(): Promise<NurtureWorkflow[]> {
  const now = Date.now()
  return [
    createNurtureWorkflow({
      name: 'New Lead Welcome Sequence',
      description: 'Automated welcome sequence for new leads',
      triggers: [{ type: 'lead.created', conditions: { status: 'New' }, delayMinutes: 0 }],
      steps: [
        {
          id: `step-${now}-1`,
          type: 'email',
          config: { template: 'welcome_email_1', subject: 'Welcome! Quick intro' },
          delayMinutes: 0
        },
        { id: `step-${now}-2`, type: 'wait', config: {}, delayMinutes: 60 * 24 },
        {
          id: `step-${now}-3`,
          type: 'email',
          config: { template: 'welcome_email_2', subject: 'Following up' },
          delayMinutes: 0
        },
        { id: `step-${now}-4`, type: 'wait', config: {}, delayMinutes: 60 * 24 * 3 },
        {
          id: `step-${now}-5`,
          type: 'email',
          config: { template: 'welcome_email_3', subject: 'Last check-in' },
          delayMinutes: 0
        }
      ]
    }),
    createNurtureWorkflow({
      name: 'Post-Reply Nurture',
      description: "Nurture leads who replied but didn't convert",
      triggers: [{ type: 'email.replied', conditions: { converted: false } }],
      steps: [
        {
          id: `step-${now}-6`,
          type: 'task',
          config: { task: 'Call lead to discuss reply', priority: 'high' },
          delayMinutes: 120
        },
        { id: `step-${now}-7`, type: 'wait', config: {}, delayMinutes: 60 * 24 },
        {
          id: `step-${now}-8`,
          type: 'email',
          config: { template: 'post_reply_followup', subject: 'Following up on our conversation' },
          delayMinutes: 0
        }
      ]
    }),
    createNurtureWorkflow({
      name: 'Re-engagement Sequence',
      description: 'Re-engage cold leads after 30 days',
      triggers: [{ type: 'time.elapsed', conditions: { daysSinceLastContact: 30 } }],
      steps: [
        {
          id: `step-${now}-9`,
          type: 'email',
          config: { template: 're_engagement_1', subject: 'We miss you!' },
          delayMinutes: 0
        },
        { id: `step-${now}-10`, type: 'wait', config: {}, delayMinutes: 60 * 24 * 3 },
        {
          id: `step-${now}-11`,
          type: 'email',
          config: { template: 're_engagement_2', subject: 'Quick question' },
          delayMinutes: 0
        }
      ]
    })
  ]
}

function matchesEnrollmentRules(lead: any, rules: Record<string, any>): boolean {
  if (rules.status && lead.status !== rules.status) return false
  if (rules.minScore && (lead.enrichmentScore || 0) < rules.minScore) return false
  if (rules.maxScore && (lead.enrichmentScore || 0) > rules.maxScore) return false
  if (rules.sources && !rules.sources.includes(lead.leadSource)) return false
  if (rules.tags && !rules.tags.some((t: string) => (lead.tags || []).includes(t))) return false
  return true
}

async function sendNurtureEmail(leadId: string, config: Record<string, any>): Promise<void> {
  const { MailEngine } = await import('./mail-engine')
  const engine = new MailEngine()
  const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
  if (!lead) return

  const subject = config.subject || 'Nurture Email'
  const body = config.body || 'This is a nurture email.'

  const accounts = db
    .select()
    .from(emailAccounts)
    .where(eq(emailAccounts.status, 'active'))
    .limit(1)
    .all() as any[]
  if (!accounts.length) return

  const result = await engine.send(accounts[0].id, {
    to: lead.email!,
    subject,
    body,
    leadId
  })
  if (!result.ok) {
    console.error('[Nurture] Email send failed:', result.error)
  }
}

async function updateLeadTags(leadId: string, tags: string[]): Promise<void> {
  await db
    .update(leads)
    .set({ tags: JSON.stringify([...new Set(tags)]), updatedAt: Date.now() })
    .where(eq(leads.id, leadId))
}

async function updateLeadField(leadId: string, config: Record<string, any>): Promise<void> {
  await db
    .update(leads)
    .set({ ...config, updatedAt: Date.now() })
    .where(eq(leads.id, leadId))
}

function scheduleStep(
  enrollment: NurtureEnrollment,
  step: NurtureStep,
  delayMinutes: number
): void {
  const queue = (store.get('jobQueue') as any[]) || []
  queue.push({
    id: `nurture-${enrollment.id}-${step.id}`,
    type: 'nurture_step',
    enrollmentId: enrollment.id,
    stepId: step.id,
    executeAt: Date.now() + delayMinutes * 60 * 1000,
    data: { enrollment, step }
  })
  store.set('jobQueue', queue)
}
