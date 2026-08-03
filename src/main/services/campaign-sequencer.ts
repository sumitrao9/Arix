import { db } from '../db/client'
import { leads, emailAccounts, emailSequences, jobQueue } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type ConditionOperator = 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'exists' | 'not_exists' | 'is_empty' | 'is_not_empty'

export interface Condition {
  id: string
  field: string
  operator: ConditionOperator
  value: any
  description: string
}

export interface Action {
  id: string
  type: 'send_email' | 'wait' | 'stop_drip' | 'change_status' | 'add_tag' | 'remove_tag' | 'enrich' | 'schedule_followup' | 'assign_owner' | 'create_task'
  config: any
  delayMs?: number
  description: string
}

export interface CampaignBranch {
  id: string
  condition: Condition
  actions: Action[]
  nextBranchId?: string
}

export interface CampaignStep {
  id: string
  name: string
  type: 'trigger' | 'condition' | 'action' | 'delay' | 'end'
  branchId?: string
  config: any
  order: number
}

export interface Campaign {
  id: string
  name: string
  description: string
  steps: CampaignStep[]
  branches: CampaignBranch[]
  active: boolean
  createdAt: number
  updatedAt: number
  leadCount: number
  completedCount: number
}

export interface CampaignExecutionResult {
  campaignId: string
  leadId: string
  stepId: string
  actionTaken: string
  result: 'success' | 'skipped' | 'failed' | 'waiting'
  nextStepId?: string
  error?: string
}

export function createCampaign(name: string, description: string = ''): Campaign {
  const now = Date.now()
  return {
    id: `camp-${now}`,
    name,
    description,
    steps: [],
    branches: [],
    active: false,
    createdAt: now,
    updatedAt: now,
    leadCount: 0,
    completedCount: 0
  }
}

export function addStep(campaign: Campaign, step: CampaignStep): Campaign {
  const existing = campaign.steps.find(s => s.id === step.id)
  if (existing) {
    return {
      ...campaign,
      steps: campaign.steps.map(s => s.id === step.id ? step : s),
      updatedAt: Date.now()
    }
  }
  return {
    ...campaign,
    steps: [...campaign.steps, step].sort((a, b) => a.order - b.order),
    updatedAt: Date.now()
  }
}

export function addBranch(campaign: Campaign, branch: CampaignBranch): Campaign {
  return {
    ...campaign,
    branches: [...campaign.branches, branch],
    updatedAt: Date.now()
  }
}

export function removeStep(campaign: Campaign, stepId: string): Campaign {
  return {
    ...campaign,
    steps: campaign.steps.filter(s => s.id !== stepId),
    updatedAt: Date.now()
  }
}

export function removeBranch(campaign: Campaign, branchId: string): Campaign {
  return {
    ...campaign,
    branches: campaign.branches.filter(b => b.id !== branchId),
    updatedAt: Date.now()
  }
}

export function evaluateCondition(lead: any, condition: Condition): boolean {
  const fieldValue = (lead as any)[condition.field]

  switch (condition.operator) {
    case 'equals':
      return fieldValue === condition.value
    case 'not_equals':
      return fieldValue !== condition.value
    case 'contains':
      return fieldValue && String(fieldValue).includes(String(condition.value))
    case 'not_contains':
      return !fieldValue || !String(fieldValue).includes(String(condition.value))
    case 'greater_than':
      return typeof fieldValue === 'number' && fieldValue > condition.value
    case 'less_than':
      return typeof fieldValue === 'number' && fieldValue < condition.value
    case 'exists':
      return fieldValue !== null && fieldValue !== undefined && fieldValue !== ''
    case 'not_exists':
      return fieldValue === null || fieldValue === undefined || fieldValue === ''
    case 'is_empty':
      return !fieldValue || fieldValue === ''
    case 'is_not_empty':
      return !!fieldValue && fieldValue !== ''
    default:
      return false
  }
}

export function findBranch(campaign: Campaign, branchId: string): CampaignBranch | undefined {
  return campaign.branches.find(b => b.id === branchId)
}

export function findStep(campaign: Campaign, stepId: string): CampaignStep | undefined {
  return campaign.steps.find(s => s.id === stepId)
}

export function getNextStep(campaign: Campaign, currentStepId: string): CampaignStep | undefined {
  const currentIndex = campaign.steps.findIndex(s => s.id === currentStepId)
  if (currentIndex < campaign.steps.length - 1) {
    return campaign.steps[currentIndex + 1]
  }
  return undefined
}

export function getBranchForStep(campaign: Campaign, stepId: string): CampaignBranch | undefined {
  return campaign.branches.find(b => b.condition && b.condition.id === stepId)
}

export async function executeCampaignStep(
  campaign: Campaign,
  lead: any,
  stepId: string
): Promise<CampaignExecutionResult> {
  const step = findStep(campaign, stepId)
  if (!step) {
    return {
      campaignId: campaign.id,
      leadId: lead.id,
      stepId,
      actionTaken: 'none',
      result: 'skipped',
      error: 'Step not found'
    }
  }

  try {
    switch (step.type) {
      case 'trigger':
        return {
          campaignId: campaign.id,
          leadId: lead.id,
          stepId,
          actionTaken: 'trigger_fired',
          result: 'success'
        }

      case 'condition': {
        const branch = findBranch(campaign, step.branchId || '')
        if (!branch) {
          return {
            campaignId: campaign.id,
            leadId: lead.id,
            stepId,
            actionTaken: 'no_branch',
            result: 'skipped'
          }
        }

        const conditionMet = evaluateCondition(lead, branch.condition)
        if (conditionMet) {
          const nextBranch = findBranch(campaign, branch.nextBranchId || '')
          if (nextBranch) {
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'condition_met',
              result: 'success',
              nextStepId: nextBranch.actions[0]?.id
            }
          }
        }

        return {
          campaignId: campaign.id,
          leadId: lead.id,
          stepId,
          actionTaken: 'condition_not_met',
          result: 'skipped'
        }
      }

      case 'action': {
        const action = step.config as Action
        switch (action.type) {
          case 'send_email': {
            const { EmailService } = await import('./email')
            const emailService = new EmailService()
            const account = (await db.select().from(emailAccounts).where(eq(emailAccounts.status, 'active')).limit(1))[0]
            if (!account) {
              return {
                campaignId: campaign.id,
                leadId: lead.id,
                stepId,
                actionTaken: 'send_email',
                result: 'failed',
                error: 'No active email account'
              }
            }
            const sent = await emailService.sendEmail(
              {
                email: account.email,
                provider: account.provider,
                authType: account.authType,
                credentials: account.credentials
              },
              lead.email || '',
              action.config.subject || 'Follow up',
              action.config.body || ''
            )
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'send_email',
              result: sent ? 'success' : 'failed'
            }
          }

          case 'wait': {
            const delayMs = action.config.delayMs || action.delayMs || 86400000
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'wait',
              result: 'waiting',
              nextStepId: getNextStep(campaign, stepId)?.id
            }
          }

          case 'stop_drip': {
            await db.update(leads).set({ status: 'Drip Stopped', updatedAt: Date.now() }).where(eq(leads.id, lead.id))
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'stop_drip',
              result: 'success'
            }
          }

          case 'change_status': {
            const newStatus = action.config.status || 'Contacted'
            await db.update(leads).set({ status: newStatus, updatedAt: Date.now() }).where(eq(leads.id, lead.id))
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'change_status',
              result: 'success'
            }
          }

          case 'add_tag': {
            const currentTags = lead.tags ? JSON.parse(lead.tags) : []
            const newTag = action.config.tag
            if (newTag && !currentTags.includes(newTag)) {
              currentTags.push(newTag)
              await db.update(leads).set({ tags: JSON.stringify(currentTags), updatedAt: Date.now() }).where(eq(leads.id, lead.id))
            }
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'add_tag',
              result: 'success'
            }
          }

          case 'remove_tag': {
            const currentTags2 = lead.tags ? JSON.parse(lead.tags) : []
            const tagToRemove = action.config.tag
            const filtered = currentTags2.filter((t: string) => t !== tagToRemove)
            await db.update(leads).set({ tags: JSON.stringify(filtered), updatedAt: Date.now() }).where(eq(leads.id, lead.id))
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'remove_tag',
              result: 'success'
            }
          }

          case 'enrich': {
            const { ScraperService } = await import('./scraper')
            await ScraperService.enrichLead(lead.id)
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'enrich',
              result: 'success'
            }
          }

          case 'schedule_followup': {
            const delayMs = action.config.delayMs || 3 * 24 * 60 * 60 * 1000
            const runAt = Date.now() + delayMs
            await db.insert(jobQueue).values({
              id: `campaign-followup-${lead.id}-${Date.now()}`,
              type: 'campaign:followup',
              payload: JSON.stringify({ leadId: lead.id, campaignId: campaign.id, stepId }),
              status: 'queued',
              runAt,
              priority: 3,
              maxRetries: 3,
              createdAt: Date.now(),
              updatedAt: Date.now()
            })
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'schedule_followup',
              result: 'waiting',
              nextStepId: getNextStep(campaign, stepId)?.id
            }
          }

          case 'assign_owner': {
            const owner = action.config.owner
            await db.update(leads).set({ owner, updatedAt: Date.now() }).where(eq(leads.id, lead.id))
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'assign_owner',
              result: 'success'
            }
          }

          case 'create_task': {
            await db.insert(jobQueue).values({
              id: `campaign-task-${lead.id}-${Date.now()}`,
              type: 'campaign:task',
              payload: JSON.stringify({ leadId: lead.id, campaignId: campaign.id, stepId, task: action.config.task }),
              status: 'queued',
              runAt: Date.now(),
              priority: 2,
              maxRetries: 1,
              createdAt: Date.now(),
              updatedAt: Date.now()
            })
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: 'create_task',
              result: 'success'
            }
          }

          default:
            return {
              campaignId: campaign.id,
              leadId: lead.id,
              stepId,
              actionTaken: action.type,
              result: 'skipped',
              error: 'Unknown action type'
            }
        }
      }

      case 'delay': {
        const delayMs = step.config.delayMs || 86400000
        return {
          campaignId: campaign.id,
          leadId: lead.id,
          stepId,
          actionTaken: 'delay',
          result: 'waiting',
          nextStepId: getNextStep(campaign, stepId)?.id
        }
      }

      case 'end':
        return {
          campaignId: campaign.id,
          leadId: lead.id,
          stepId,
          actionTaken: 'campaign_ended',
          result: 'success'
        }

      default:
        return {
          campaignId: campaign.id,
          leadId: lead.id,
          stepId,
          actionTaken: 'unknown_step_type',
          result: 'skipped',
          error: `Unknown step type: ${step.type}`
        }
    }
  } catch (err: any) {
    return {
      campaignId: campaign.id,
      leadId: lead.id,
      stepId,
      actionTaken: step.type,
      result: 'failed',
      error: err.message
    }
  }
}

export async function runCampaign(campaign: Campaign, leadId: string): Promise<CampaignExecutionResult[]> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
  if (!lead) {
    return [{
      campaignId: campaign.id,
      leadId,
      stepId: '',
      actionTaken: 'none',
      result: 'failed',
      error: 'Lead not found'
    }]
  }

  const results: CampaignExecutionResult[] = []
  let currentStepId = campaign.steps[0]?.id

  while (currentStepId) {
    const step = findStep(campaign, currentStepId)
    if (!step) break

    const result = await executeCampaignStep(campaign, lead, currentStepId)
    results.push(result)

    if (result.result === 'failed') break

    if (result.nextStepId) {
      currentStepId = result.nextStepId
    } else {
      currentStepId = getNextStep(campaign, currentStepId)?.id
    }
  }

  return results
}

export async function saveCampaign(campaign: Campaign): Promise<boolean> {
  try {
    const existing = await db.select().from(emailSequences).where(eq(emailSequences.leadId, campaign.id)).limit(1)
    const now = Date.now()

    if (existing.length > 0) {
      await db.update(emailSequences).set({
        name: campaign.name,
        status: campaign.active ? 'active' : 'paused',
        updatedAt: now
      }).where(eq(emailSequences.leadId, campaign.id))
    } else {
      await db.insert(emailSequences).values({
        id: campaign.id,
        leadId: campaign.id,
        name: campaign.name,
        status: campaign.active ? 'active' : 'paused',
        steps: JSON.stringify(campaign.steps),
        createdAt: now,
        updatedAt: now
      })
    }

    return true
  } catch (err) {
    console.error('[Campaign Sequencer] Save error:', err)
    return false
  }
}

export async function loadCampaign(campaignId: string): Promise<Campaign | null> {
  try {
    const row = await db.select().from(emailSequences).where(eq(emailSequences.leadId, campaignId)).limit(1)
    if (!row.length) return null

    return {
      id: row[0].id,
      name: row[0].name,
      description: '',
      steps: JSON.parse(row[0].steps || '[]'),
      branches: [],
      active: row[0].status === 'active',
      createdAt: row[0].createdAt,
      updatedAt: row[0].updatedAt,
      leadCount: 0,
      completedCount: 0
    }
  } catch (err) {
    console.error('[Campaign Sequencer] Load error:', err)
    return null
  }
}

export function getCampaignTemplates(): Campaign[] {
  const now = Date.now()

  const welcomeCampaign = createCampaign('Welcome Drip', '3-email welcome sequence for new leads')
  welcomeCampaign.steps = [
    { id: 'w1', name: 'Send Welcome Email', type: 'action', order: 1, config: { type: 'send_email', subject: 'Welcome!', body: 'Hi, welcome to our community.' } },
    { id: 'w2', name: 'Wait 3 Days', type: 'delay', order: 2, config: { delayMs: 3 * 24 * 60 * 60 * 1000 } },
    { id: 'w3', name: 'Send Follow-up', type: 'action', order: 3, config: { type: 'send_email', subject: 'Following up', body: 'Just checking in.' } },
    { id: 'w4', name: 'End Campaign', type: 'end', order: 4, config: {} }
  ]

  const reEngagementCampaign = createCampaign('Re-engagement', 'Win back inactive leads')
  reEngagementCampaign.steps = [
    { id: 'r1', name: 'Check Engagement', type: 'condition', order: 1, config: {}, branchId: 'r-b1' },
    { id: 'r2', name: 'Send Re-engagement Email', type: 'action', order: 2, config: { type: 'send_email', subject: 'We miss you!', body: 'We noticed you have not engaged recently.' } },
    { id: 'r3', name: 'Stop if Replied', type: 'action', order: 3, config: { type: 'stop_drip' } },
    { id: 'r4', name: 'End Campaign', type: 'end', order: 4, config: {} }
  ]

  const nurtureCampaign = createCampaign('Nurture Sequence', 'Long-term nurture for warm leads')
  nurtureCampaign.steps = [
    { id: 'n1', name: 'Send Value Email', type: 'action', order: 1, config: { type: 'send_email', subject: 'Industry Insight', body: 'Here is a valuable resource for you.' } },
    { id: 'n2', name: 'Wait 7 Days', type: 'delay', order: 2, config: { delayMs: 7 * 24 * 60 * 60 * 1000 } },
    { id: 'n3', name: 'Send Case Study', type: 'action', order: 3, config: { type: 'send_email', subject: 'Case Study', body: 'See how we helped a similar company.' } },
    { id: 'n4', name: 'Wait 14 Days', type: 'delay', order: 4, config: { delayMs: 14 * 24 * 60 * 60 * 1000 } },
    { id: 'n5', name: 'Send Final Offer', type: 'action', order: 5, config: { type: 'send_email', subject: 'Special Offer', body: 'Exclusive offer for you.' } },
    { id: 'n6', name: 'End Campaign', type: 'end', order: 6, config: {} }
  ]

  return [welcomeCampaign, reEngagementCampaign, nurtureCampaign]
}