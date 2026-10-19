/**
 * AutomationEngine — unified facade for WorkflowEngine + AutomationService.
 *
 * This is the single entry point for all automation operations.
 * It delegates to the underlying systems but presents one API.
 *
 * Rule-based mode: deterministic logic, no AI required.
 * AI-assisted mode: optional AI enhancements on top of rule-based core.
 */

import { WorkflowEngine } from './workflow-engine'
import { AutomationService } from './automation'
import { JobQueue } from '../job-queue'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface AutomationEngineOptions {
  mode?: 'rule-based' | 'ai-assisted'
  dryRun?: boolean
}

export interface TriggerDefinition {
  id: string
  event: string
  module: string
  action: string
  conditions?: Record<string, any>
  enabled: boolean
}

export class AutomationEngine {
  private workflowEngine: WorkflowEngine
  private mode: 'rule-based' | 'ai-assisted'
  private dryRun: boolean
  private triggers: TriggerDefinition[]

  constructor(options: AutomationEngineOptions = {}) {
    this.workflowEngine = new WorkflowEngine()
    this.mode = options.mode || 'rule-based'
    this.dryRun = options.dryRun || false
    this.triggers = this.loadTriggers()
  }

  // ─── Trigger System ─────────────────────────────────────────────────────────

  private loadTriggers(): TriggerDefinition[] {
    try {
      return store.get('automation:triggers', [])
    } catch {
      return []
    }
  }

  private saveTriggers() {
    try {
      store.set('automation:triggers', this.triggers)
    } catch {}
  }

  registerTrigger(trigger: Omit<TriggerDefinition, 'id'>) {
    const fullTrigger: TriggerDefinition = {
      ...trigger,
      id: randomUUID()
    }
    this.triggers.push(fullTrigger)
    this.saveTriggers()
    return fullTrigger
  }

  removeTrigger(id: string) {
    this.triggers = this.triggers.filter((t) => t.id !== id)
    this.saveTriggers()
  }

  getTriggers() {
    return [...this.triggers]
  }

  /**
   * Fire an event through the trigger system.
   * If a trigger matches, execute its action.
   */
  async fireEvent(event: string, module: string, payload: Record<string, any>) {
    const matchingTriggers = this.triggers.filter(
      (t) => t.event === event && t.module === module && t.enabled
    )

    for (const trigger of matchingTriggers) {
      if (trigger.conditions && !this.evaluateConditions(trigger.conditions, payload)) {
        continue
      }

      if (this.dryRun) {
        console.log(
          `[AutomationEngine] Dry-run: would execute trigger ${trigger.id} action=${trigger.action}`
        )
        continue
      }

      await this.executeTriggerAction(trigger, payload)
    }
  }

  private evaluateConditions(
    conditions: Record<string, any>,
    payload: Record<string, any>
  ): boolean {
    for (const [key, expected] of Object.entries(conditions)) {
      const actual = payload[key]
      if (actual !== expected) return false
    }
    return true
  }

  private async executeTriggerAction(trigger: TriggerDefinition, payload: Record<string, any>) {
    switch (trigger.action) {
      case 'enrich':
        if (payload.leadId) {
          const { enrichLeadData } = await import('./enricher')
          await enrichLeadData(payload.leadId)
        }
        break

      case 'route':
        if (payload.leadId) {
          await AutomationService.handleLeadEnriched(payload.leadId, {} as any)
        }
        break

      case 'notify':
        console.log(`[AutomationEngine] Notification trigger:`, trigger.id, payload)
        break

      default:
        console.log(`[AutomationEngine] Unknown trigger action: ${trigger.action}`)
    }
  }

  // ─── Workflow Execution ─────────────────────────────────────────────────────

  async executeWorkflow(workflowId: string, context: Record<string, any>) {
    const ctx = {
      variables: context.variables || context,
      leadId: context.leadId,
      accountId: context.accountId,
      payload: context.payload || {}
    }
    return this.workflowEngine.executeWorkflowById(workflowId, ctx)
  }

  async saveWorkflow(workflow: any) {
    return this.workflowEngine.saveWorkflow(workflow)
  }

  async loadWorkflow(workflowId: string) {
    return this.workflowEngine.getWorkflow(workflowId)
  }

  async listWorkflows() {
    return await this.workflowEngine.listWorkflows()
  }

  // ─── Drip / Sequence Execution ──────────────────────────────────────────────

  async startDripSequence(leadId: string, campaignId: string, queue: JobQueue) {
    return AutomationService.enqueueDripSequence(leadId, campaignId, null, queue)
  }

  async pauseDripSequence(campaignId: string) {
    // Delegates to drip-campaigns service
    const { pauseCampaign } = await import('../services/drip-campaigns')
    return pauseCampaign(campaignId)
  }

  // ─── Lead Lifecycle Hooks ───────────────────────────────────────────────────

  async onNewLead(leadId: string, queue: JobQueue) {
    if (this.dryRun) {
      console.log(`[AutomationEngine] Dry-run: onNewLead ${leadId}`)
      return
    }

    // Fire trigger
    await this.fireEvent('lead.created', 'leads', { leadId })

    // Auto-enrich
    await queue.enqueue({
      type: 'lead:enrich',
      payload: { leadId }
    })
  }

  async onLeadEnriched(leadId: string, queue: JobQueue) {
    if (this.dryRun) {
      console.log(`[AutomationEngine] Dry-run: onLeadEnriched ${leadId}`)
      return
    }

    // Fire trigger
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return

    await this.fireEvent('lead.enriched', 'leads', {
      leadId,
      score: lead.enrichmentScore,
      priority: lead.priority
    })

    // Route based on score
    await AutomationService.handleLeadEnriched(leadId, queue)
  }

  async onLeadReplied(leadId: string, replyData: Record<string, any>) {
    if (this.dryRun) {
      console.log(`[AutomationEngine] Dry-run: onLeadReplied ${leadId}`)
      return
    }

    await this.fireEvent('lead.replied', 'leads', { leadId, ...replyData })

    // Note: Stopping active sequences requires campaign enrollment lookup
    // which depends on drip-campaigns API (not yet implemented)
  }

  // ─── Configuration ─────────────────────────────────────────────────────────

  setMode(mode: 'rule-based' | 'ai-assisted') {
    this.mode = mode
  }

  getMode() {
    return this.mode
  }

  setDryRun(enabled: boolean) {
    this.dryRun = enabled
  }

  isDryRun() {
    return this.dryRun
  }

  async getStatus() {
    const workflows = await this.listWorkflows()
    return {
      mode: this.mode,
      dryRun: this.dryRun,
      triggerCount: this.triggers.length,
      workflowCount: workflows.length
    }
  }
}

// Singleton instance
export const automationEngine = new AutomationEngine()
