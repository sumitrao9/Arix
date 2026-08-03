import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { db } from '../db/client'
import { evaluateCondition, evaluateExpression } from './workflow-expression'
import {
  workflows,
  workflowExecutions,
  workflowExecutionLogs,
  leads,
  jobQueue,
  emailAccounts,
  messages,
  threads,
  leadRoutingRules,
  leadAssignments,
  slaTimers,
  slaEscalations,
  sentimentAnalyses,
  crmSyncConfigs,
  slackNotifications,
  revenueAttribution,
  emailTrackingEvents
} from '../db/schema'
import { isUrlSafe } from '../security'
import { eq, desc, and, gte, lte, isNull } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import Store from 'electron-store'
import { AutomationService } from './automation'
import { scoreToPriority } from './scoring'
import { withRetry } from './retry'
import { todayString, rampLimitFor } from './providers/provider-base'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface WorkflowNode {
  id: string
  type: string
  title: string
  subtitle?: string
  position?: { x: number; y: number }
  color?: string
  data?: Record<string, any>
}

export interface WorkflowConnection {
  from: string
  to: string
  sourceHandle?: string
  targetHandle?: string
  condition?: string
  label?: string
}

export interface WorkflowDefinition {
  id: string
  name: string
  description?: string | null
  nodesJson: string
  connectionsJson: string
  active: boolean | null
}

export type ExecutionStatus = 'running' | 'completed' | 'failed' | 'paused'

export interface ExecutionContext {
  leadId?: string
  lead?: any
  accountId?: string
  messageId?: string
  payload?: Record<string, any>
  variables: Record<string, any>
  triggerData?: Record<string, any>
}

const LOG_LEVELS = ['info', 'warn', 'error'] as const

function log(
  executionId: string,
  nodeId: string | undefined,
  level: 'info' | 'warn' | 'error',
  message: string
) {
  if (!db) return
  const id = `wlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  db.insert(workflowExecutionLogs)
    .values({
      id,
      executionId,
      nodeId,
      level,
      message,
      timestamp: Date.now()
    })
    .run()
}

function emitLog(
  engine: any,
  executionId: string,
  nodeId: string | undefined,
  level: string,
  message: string
) {
  log(executionId, nodeId, level as any, message)
  engine.emit('execution:log', { executionId, nodeId, level, message, at: Date.now() })
}

type NodeHandler = (node: WorkflowNode, ctx: ExecutionContext, executionId: string) => Promise<void>

function buildAdjacency(
  nodes: WorkflowNode[],
  connections: WorkflowConnection[]
): Map<string, WorkflowConnection[]> {
  const adj = new Map<string, WorkflowConnection[]>()
  for (const node of nodes) {
    adj.set(node.id, [])
  }
  for (const conn of connections) {
    if (!adj.has(conn.from)) adj.set(conn.from, [])
    adj.get(conn.from)!.push(conn)
  }
  return adj
}

function findStartNodes(nodes: WorkflowNode[], connections: WorkflowConnection[]): WorkflowNode[] {
  const hasIncoming = new Set<string>()
  for (const c of connections) {
    hasIncoming.add(c.to)
  }
  return nodes.filter((n) => !hasIncoming.has(n.id))
}

function getChildren(
  nodeId: string,
  connections: WorkflowConnection[]
): { conn: WorkflowConnection; nodeId: string }[] {
  const result: { conn: WorkflowConnection; nodeId: string }[] = []
  for (const conn of connections) {
    if (conn.from === nodeId) {
      result.push({ conn, nodeId: conn.to })
    }
  }
  return result
}

export class WorkflowEngine extends EventEmitter {
  private nodeHandlers: Map<string, NodeHandler>
  private runningExecutions: Map<string, boolean>
  private queue: { workflowId: string; ctx: ExecutionContext }[]

  constructor() {
    super()
    this.nodeHandlers = new Map()
    this.runningExecutions = new Map()
    this.queue = []
    this.registerDefaultHandlers()
    this.startQueueProcessor()
  }

  private registerDefaultHandlers() {
    this.registerHandler('trigger', this.handleTrigger.bind(this))
    this.registerHandler('condition', this.handleCondition.bind(this))
    this.registerHandler('if', this.handleIf.bind(this))
    this.registerHandler('switch', this.handleSwitch.bind(this))
    this.registerHandler('action', this.handleAction.bind(this))
    this.registerHandler('email', this.handleEmail.bind(this))
    this.registerHandler('delay', this.handleDelay.bind(this))
    this.registerHandler('webhook', this.handleWebhook.bind(this))
    this.registerHandler('sla', this.handleSla.bind(this))
    this.registerHandler('sentiment', this.handleSentiment.bind(this))
    this.registerHandler('crmSync', this.handleCrmSync.bind(this))
  }

  registerHandler(type: string, handler: NodeHandler) {
    this.nodeHandlers.set(type, handler)
  }

  private startQueueProcessor() {
    setInterval(() => {
      if (this.queue.length > 0) {
        const job = this.queue.shift()!
        this.executeWorkflowById(job.workflowId, job.ctx).catch((e) =>
          console.error('[WorkflowEngine] Execution error:', e)
        )
      }
    }, 1000)
  }

  async listWorkflows(): Promise<WorkflowDefinition[]> {
    if (!db) return []
    return await db.select().from(workflows).orderBy(desc(workflows.createdAt))
  }

  async getWorkflow(id: string): Promise<WorkflowDefinition | null> {
    if (!db) return null
    const result = await db.select().from(workflows).where(eq(workflows.id, id))
    return result[0] || null
  }

  async saveWorkflow(workflow: {
    id?: string
    name: string
    description?: string
    nodes: WorkflowNode[]
    connections: WorkflowConnection[]
    active?: boolean
  }): Promise<string> {
    const id = workflow.id || `wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    const nodesJson = JSON.stringify(workflow.nodes)
    const connectionsJson = JSON.stringify(workflow.connections)

    if (!db) throw new Error('Database not available')

    const existing = await db.select().from(workflows).where(eq(workflows.id, id))
    if (existing.length > 0) {
      await db
        .update(workflows)
        .set({
          name: workflow.name,
          description: workflow.description || null,
          nodesJson,
          connectionsJson,
          active: workflow.active ?? false,
          updatedAt: now
        })
        .where(eq(workflows.id, id))
    } else {
      await db.insert(workflows).values({
        id,
        name: workflow.name,
        description: workflow.description || null,
        nodesJson,
        connectionsJson,
        active: workflow.active ?? false,
        createdAt: now,
        updatedAt: now
      })
    }

    return id
  }

  async deleteWorkflow(id: string): Promise<void> {
    if (!db) return
    await db.delete(workflows).where(eq(workflows.id, id))
    await db.delete(workflowExecutions).where(eq(workflowExecutions.workflowId, id))
    await db.delete(workflowExecutionLogs).where(eq(workflowExecutionLogs.executionId, id))
  }

  async activateWorkflow(id: string, active: boolean): Promise<void> {
    if (!db) return
    await db.update(workflows).set({ active, updatedAt: Date.now() }).where(eq(workflows.id, id))
    this.emit('workflow:activated', { id, active })
    eventBus.publish('workflow:activated', { id, active })
  }

  async triggerWorkflow(
    workflowId: string,
    trigger: string,
    ctx: Partial<ExecutionContext> = {}
  ): Promise<string | null> {
    if (!db) return null
    const wf = await this.getWorkflow(workflowId)
    if (!wf || !wf.active) return null

    const fullCtx: ExecutionContext = {
      ...ctx,
      variables: ctx.variables || {},
      triggerData: { ...(ctx.triggerData || {}), trigger, triggeredAt: Date.now() }
    }

    this.queue.push({ workflowId, ctx: fullCtx })
    return workflowId
  }

  async runWorkflowNow(workflowId: string, ctx: Partial<ExecutionContext> = {}): Promise<string> {
    if (!db) return ''
    const wf = await this.getWorkflow(workflowId)
    if (!wf) throw new Error(`Workflow ${workflowId} not found`)

    const fullCtx: ExecutionContext = {
      ...ctx,
      variables: ctx.variables || {},
      triggerData: { ...(ctx.triggerData || {}), trigger: 'manual', triggeredAt: Date.now() }
    }

    return this.executeWorkflowById(workflowId, fullCtx)
  }

  async executeWorkflowById(workflowId: string, ctx: ExecutionContext): Promise<string> {
    if (!db) throw new Error('Database not available')

    const wf = await this.getWorkflow(workflowId)
    if (!wf) throw new Error(`Workflow ${workflowId} not found`)

    const nodes: WorkflowNode[] = JSON.parse(wf.nodesJson)
    const connections: WorkflowConnection[] = JSON.parse(wf.connectionsJson)

    const executionId = `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()

    await db.insert(workflowExecutions).values({
      id: executionId,
      workflowId,
      status: 'running',
      triggeredBy: ctx.triggerData?.trigger || 'manual',
      triggerData: ctx.triggerData ? JSON.stringify(ctx.triggerData) : null,
      startTime: now,
      contextJson: JSON.stringify({
        leadId: ctx.leadId,
        accountId: ctx.accountId,
        messageId: ctx.messageId,
        variables: ctx.variables
      }),
      createdAt: now,
      updatedAt: now
    })

    emitLog(
      this,
      executionId,
      undefined,
      'info',
      `Workflow "${wf.name}" started (trigger: ${ctx.triggerData?.trigger})`
    )

    this.runningExecutions.set(executionId, true)
    ctx.variables.workflowId = workflowId

    try {
      await this.executeGraph(nodes, connections, ctx, executionId)
      await db
        .update(workflowExecutions)
        .set({ status: 'completed', endTime: Date.now(), updatedAt: Date.now() })
        .where(eq(workflowExecutions.id, executionId))
      emitLog(this, executionId, undefined, 'info', 'Workflow completed successfully')
      this.emit('execution:completed', { executionId, workflowId })
      eventBus.publish('workflow:execution:completed', { executionId, workflowId })
    } catch (err: any) {
      console.error(`[WorkflowEngine] Execution ${executionId} failed:`, err)
      await db
        .update(workflowExecutions)
        .set({ status: 'failed', endTime: Date.now(), updatedAt: Date.now() })
        .where(eq(workflowExecutions.id, executionId))
      emitLog(this, executionId, undefined, 'error', `Workflow failed: ${err.message}`)
      this.emit('execution:failed', { executionId, workflowId, error: err.message })
      eventBus.publish('workflow:execution:failed', { executionId, workflowId, error: err.message })
    } finally {
      this.runningExecutions.delete(executionId)
    }

    return executionId
  }

  private async executeGraph(
    nodes: WorkflowNode[],
    connections: WorkflowConnection[],
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const adj = buildAdjacency(nodes, connections)
    const visited = new Set<string>()

    const visit = async (
      nodeId: string,
      parentCtx: ExecutionContext
    ): Promise<ExecutionContext> => {
      if (visited.has(nodeId)) return parentCtx
      visited.add(nodeId)

      const node = nodes.find((n) => n.id === nodeId)
      if (!node) {
        emitLog(this, executionId, nodeId, 'warn', `Node ${nodeId} not found, skipping`)
        return parentCtx
      }

      const handler = this.nodeHandlers.get(node.type)
      const localCtx = { ...parentCtx }

      if (handler) {
        try {
          await handler(node, localCtx, executionId)
        } catch (err: any) {
          emitLog(this, executionId, nodeId, 'error', `Node "${node.title}" failed: ${err.message}`)
          throw err
        }
      } else {
        emitLog(
          this,
          executionId,
          nodeId,
          'warn',
          `No handler registered for node type "${node.type}"`
        )
      }

      const children = getChildren(nodeId, connections)
      if (children.length === 0) return localCtx

      if (node.type === 'if' || node.type === 'condition') {
        if (node.type === 'condition')
          await this.executeChildrenSequentially(children, localCtx, executionId, visit)
        else {
          const ifResult = evaluateCondition(
            node.data?.condition || node.subtitle || 'true',
            localCtx
          )
          const elseConn = children.find(
            (c) => c.conn.condition === 'else' || c.conn.label === 'false'
          )
          const ifConn = children.find(
            (c) =>
              c.conn.condition === 'if' ||
              c.conn.label === 'true' ||
              (!c.conn.condition && !c.conn.label)
          )

          if (ifResult && ifConn) {
            const childNode = nodes.find((n) => n.id === ifConn.nodeId)
            if (childNode) await visit(childNode.id, localCtx)
          } else if (elseConn) {
            const childNode = nodes.find((n) => n.id === elseConn.nodeId)
            if (childNode) await visit(childNode.id, localCtx)
          } else if (ifConn) {
            const childNode = nodes.find((n) => n.id === ifConn.nodeId)
            if (childNode) await visit(childNode.id, localCtx)
          }
        }
      } else if (node.type === 'switch') {
        const switchValue = this.evaluateExpression(node.data?.switchValue || '', localCtx)
        let matched = false
        for (const child of children) {
          const caseValue = child.conn.condition || child.conn.label || ''
          if (caseValue === switchValue || caseValue === '*') {
            const childNode = nodes.find((n) => n.id === child.nodeId)
            if (childNode) {
              await visit(childNode.id, localCtx)
              matched = true
              break
            }
          }
        }
        if (!matched && children.length > 0) {
          const defaultChild = children.find(
            (c) => c.conn.condition === 'default' || c.conn.label === 'default'
          )
          if (defaultChild) {
            const childNode = nodes.find((n) => n.id === defaultChild.nodeId)
            if (childNode) await visit(childNode.id, localCtx)
          }
        }
      } else {
        await this.executeChildrenSequentially(children, localCtx, executionId, visit)
      }

      return localCtx
    }

    const startNodes = findStartNodes(nodes, connections)
    if (startNodes.length === 0 && nodes.length > 0) {
      await visit(nodes[0].id, ctx)
    }
    for (const startNode of startNodes) {
      await visit(startNode.id, ctx)
    }
  }

  private async executeChildrenSequentially(
    children: { conn: WorkflowConnection; nodeId: string }[],
    ctx: ExecutionContext,
    executionId: string,
    visit: (nodeId: string, ctx: ExecutionContext) => Promise<ExecutionContext>
  ): Promise<void> {
    for (const child of children) {
      await visit(child.nodeId, ctx)
    }
  }

  private evaluateExpression(expr: string, ctx: ExecutionContext): any {
    return evaluateExpression(expr, ctx as any)
  }

  // ─── Node Handlers ──────────────────────────────────────────────────────

  private async handleTrigger(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    emitLog(this, executionId, node.id, 'info', `Trigger "${node.title}" activated`)
    if (node.data?.delayMs) {
      emitLog(
        this,
        executionId,
        node.id,
        'info',
        `Triggering with ${node.data.delayMs}ms initial delay`
      )
      await new Promise((r) => setTimeout(r, node.data!.delayMs))
    }
  }

  private async handleCondition(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const expr = node.data?.condition || node.subtitle || 'true'
    const result = evaluateCondition(expr, ctx)
    emitLog(this, executionId, node.id, 'info', `Condition "${node.title}": ${expr} → ${result}`)
    ctx.variables._lastConditionResult = result
  }

  private async handleIf(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const expr = node.data?.condition || node.subtitle || 'true'
    const result = evaluateCondition(expr, ctx)
    emitLog(this, executionId, node.id, 'info', `If "${node.title}": ${expr} → ${result}`)
    ctx.variables._lastIfResult = result
  }

  private async handleSwitch(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const expr = node.data?.switchValue || node.title || ''
    const value = this.evaluateExpression(expr, ctx)
    emitLog(this, executionId, node.id, 'info', `Switch "${node.title}": value=${value}`)
    ctx.variables._lastSwitchValue = value
  }

  private async handleAction(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const actionType = node.data?.actionType || node.subtitle || ''
    emitLog(this, executionId, node.id, 'info', `Action "${node.title}" (${actionType}) executing`)

    if (actionType.includes('enrich') && ctx.leadId) {
      const { enrichLeadData } = await import('./enricher')
      await enrichLeadData(ctx.leadId)
      emitLog(this, executionId, node.id, 'info', `Lead enrichment triggered for ${ctx.leadId}`)
    } else if (actionType.includes('assign') && ctx.leadId) {
      await this.applyLeadRouting(ctx.leadId, executionId)
      emitLog(this, executionId, node.id, 'info', `Lead routing applied for ${ctx.leadId}`)
    } else if (actionType.includes('escalate') && ctx.leadId) {
      if (!db) return
      const now = Date.now()
      await db.insert(slaEscalations).values({
        id: `esc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slaTimerId: node.id,
        leadId: ctx.leadId,
        triggeredAt: now,
        dueAt: now,
        escalated: true,
        status: 'escalated'
      })
      emitLog(this, executionId, node.id, 'info', `SLA escalation triggered for ${ctx.leadId}`)
    } else if (actionType.includes('sentiment') && ctx.messageId) {
      await this.analyzeSentiment(ctx.messageId, ctx.leadId, executionId)
      emitLog(
        this,
        executionId,
        node.id,
        'info',
        `Sentiment analysis triggered for message ${ctx.messageId}`
      )
    } else {
      emitLog(this, executionId, node.id, 'info', `Action completed: ${actionType}`)
    }
  }

  private async handleEmail(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const data = node.data || {}
    const toEmail = data.to || ctx.lead?.email || ''
    const subject = data.subject || 'Automated Message'
    const body = data.body || node.subtitle || 'Message body'
    const accountId = data.accountId || ctx.accountId

    emitLog(
      this,
      executionId,
      node.id,
      'info',
      `Sending email to ${toEmail} via account ${accountId}`
    )

    if (!db) return

    const account = accountId
      ? (await db.select().from(emailAccounts).where(eq(emailAccounts.id, accountId)))[0]
      : await this.getAvailableSenderAccount()

    if (!account) {
      emitLog(
        this,
        executionId,
        node.id,
        'warn',
        'No available email account found, queuing for retry'
      )
      this.queueWorkflowForRetry(ctx, executionId)
      return
    }

    const { MailEngine } = await import('./mail-engine')
    const mailEngine =
      (global as any).mailEngine ||
      new MailEngine({ accountManager: await this.getAccountManager() })
    const result = await mailEngine.send(account.id, {
      to: toEmail,
      subject,
      body,
      leadId: ctx.leadId
    })

    if (result.ok) {
      emitLog(
        this,
        executionId,
        node.id,
        'info',
        `Email sent successfully to ${toEmail} (msgId: ${result.messageId})`
      )
      if (data.trackOpens) {
        await this.createTrackingPixel(result.messageId!, ctx.leadId)
      }
    } else {
      emitLog(this, executionId, node.id, 'error', `Email send failed: ${result.error}`)
      if (result.limitReached) {
        this.queueWorkflowForRetry(ctx, executionId)
      }
    }
  }

  private async handleDelay(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const delayMs = node.data?.delayMs || this.parseDelay(node.subtitle || '0s')
    emitLog(this, executionId, node.id, 'info', `Delaying execution for ${delayMs}ms`)
    await new Promise((r) => setTimeout(r, delayMs))
  }

  private async handleWebhook(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const data = node.data || {}
    const url = data.url || ctx.variables.webhookUrl || ''
    const method = data.method || 'POST'
    const payload = data.payload || ctx.payload || {}

    emitLog(this, executionId, node.id, 'info', `Outbound webhook → ${method} ${url}`)

    if (!url) {
      emitLog(this, executionId, node.id, 'warn', 'No webhook URL configured')
      return
    }

    if (!(await isUrlSafe(url))) {
      emitLog(this, executionId, node.id, 'warn', `Webhook URL blocked by security policy: ${url}`)
      return
    }

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(data.headers || {}) },
        body: JSON.stringify({ ...payload, executionId, variables: ctx.variables })
      })

      const responseBody = (await response.text()).slice(0, 1000)
      emitLog(
        this,
        executionId,
        node.id,
        response.ok ? 'info' : 'warn',
        `Webhook ${url} responded ${response.status}: ${responseBody}`
      )

      if (!response.ok) {
        emitLog(
          this,
          executionId,
          node.id,
          'error',
          `Webhook to ${url} failed with status ${response.status}`
        )
      }
    } catch (err: any) {
      emitLog(this, executionId, node.id, 'error', `Webhook to ${url} failed: ${err.message}`)
    }
  }

  private async handleSla(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const data = node.data || {}
    const leadId = ctx.leadId
    if (!leadId) {
      emitLog(this, executionId, node.id, 'warn', 'SLA node has no lead context')
      return
    }

    const responseHours = data.responseHours || 24
    const escalationAction = data.escalationAction || 'notify'
    const escalationTarget = data.escalationTarget || ''

    const now = Date.now()
    const dueAt = now + responseHours * 3600000

    if (!db) return
    await db.insert(slaEscalations).values({
      id: `sla-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slaTimerId: data.slaTimerId || node.id,
      leadId,
      triggeredAt: now,
      dueAt,
      escalated: false,
      status: 'pending'
    })

    emitLog(
      this,
      executionId,
      node.id,
      'info',
      `SLA timer set for lead ${leadId} — due in ${responseHours}h`
    )

    const slaTimerRow = await db
      .select()
      .from(slaTimers)
      .where(eq(slaTimers.id, data.slaTimerId || node.id))
    if (slaTimerRow.length > 0) {
      const timer = slaTimerRow[0]
      setTimeout(
        () => {
          this.checkAndEscalate(timer.id, leadId, executionId)
        },
        Math.min(responseHours * 3600000, 86400000)
      )
    }
  }

  private async handleSentiment(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    if (ctx.messageId) {
      await this.analyzeSentiment(ctx.messageId, ctx.leadId, executionId)
    } else {
      emitLog(this, executionId, node.id, 'warn', 'Sentiment node has no message context')
    }
  }

  private async handleCrmSync(
    node: WorkflowNode,
    ctx: ExecutionContext,
    executionId: string
  ): Promise<void> {
    const data = node.data || {}
    const provider = data.provider || 'hubspot'
    const entityType = data.entityType || 'lead'
    const leadId = ctx.leadId || ''

    if (!leadId) {
      emitLog(this, executionId, node.id, 'warn', 'CRM sync node has no lead context')
      return
    }

    emitLog(
      this,
      executionId,
      node.id,
      'info',
      `CRM sync to ${provider} for ${entityType} ${leadId}`
    )

    const { CrmSyncService } = await import('./crm-sync-service')
    const service = new CrmSyncService()
    await service.syncLeadToCrm(provider, leadId, executionId)
  }

  // ─── Helper Methods ─────────────────────────────────────────────────────

  private parseDelay(text: string): number {
    const match = text.match(/(\d+)\s*(second|sec|s|minute|min|m|hour|hr|h|day|d)/i)
    if (!match) {
      const num = parseInt(text, 10)
      return num > 0 ? num : 0
    }
    const val = parseInt(match[1], 10)
    const unit = match[2].toLowerCase()
    if (unit.startsWith('s')) return val * 1000
    if (unit.startsWith('m')) return val * 60 * 1000
    if (unit.startsWith('h')) return val * 3600 * 1000
    if (unit.startsWith('d')) return val * 86400 * 1000
    return val
  }

  private async getAvailableSenderAccount(): Promise<any> {
    const active = await db!.select().from(emailAccounts).where(eq(emailAccounts.status, 'active'))
    if (!active.length) return null
    const today = todayString()
    const available = active
      .map((a) => ({
        account: a,
        sent: a.dailySendDate === today ? a.dailySendCount || 0 : 0
      }))
      .filter(({ account, sent }) => sent < rampLimitFor(account))
      .sort((a, b) => a.sent - b.sent)
    return available.length > 0 ? available[0].account : null
  }

  private async getAccountManager(): Promise<any> {
    const { EmailAccountManager } = await import('./email-account-manager')
    return new EmailAccountManager()
  }

  async applyLeadRouting(leadId: string, executionId?: string): Promise<void> {
    if (!db) return
    const lead = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
    if (!lead) return

    const rules = await db
      .select()
      .from(leadRoutingRules)
      .where(eq(leadRoutingRules.active, true))
      .orderBy(leadRoutingRules.priority)

    for (const rule of rules) {
      if (this.evaluateRoutingRule(rule, lead)) {
        const now = Date.now()
        await db.insert(leadAssignments).values({
          id: `la-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          leadId,
          assignee: rule.assignTo,
          assignedAt: now,
          assignedBy: 'workflow',
          ruleId: rule.id
        })
        await db
          .update(leads)
          .set({ owner: rule.assignTo, updatedAt: now })
          .where(eq(leads.id, leadId))
        if (executionId)
          emitLog(
            this,
            executionId,
            undefined,
            'info',
            `Lead ${leadId} assigned to ${rule.assignTo} via rule "${rule.name}"`
          )
        return
      }
    }
    if (executionId)
      emitLog(this, executionId, undefined, 'info', `No routing rule matched lead ${leadId}`)
  }

  private evaluateRoutingRule(rule: any, lead: any): boolean {
    const fieldVal = lead[rule.field] || (rule.field === 'score' ? lead.enrichmentScore : '')
    const ruleVal = rule.value
    switch (rule.operator) {
      case 'eq':
        return String(fieldVal) === String(ruleVal)
      case 'contains':
        return String(fieldVal || '')
          .toLowerCase()
          .includes(String(ruleVal).toLowerCase())
      case 'gte':
        return Number(fieldVal) >= Number(ruleVal)
      case 'lt':
        return Number(fieldVal) < Number(ruleVal)
      case 'in':
        return String(ruleVal)
          .split(',')
          .map((s) => s.trim())
          .includes(String(fieldVal))
      case 'starts_with':
        return String(fieldVal || '')
          .toLowerCase()
          .startsWith(String(ruleVal).toLowerCase())
      default:
        return false
    }
  }

  async checkAndEscalate(slaTimerId: string, leadId?: string, executionId?: string): Promise<void> {
    if (!db) return
    const overdue = await db
      .select()
      .from(slaEscalations)
      .where(and(eq(slaEscalations.status, 'pending'), lte(slaEscalations.dueAt, Date.now())))

    for (const esc of overdue) {
      const timer = (await db.select().from(slaTimers).where(eq(slaTimers.id, esc.slaTimerId)))[0]
      if (!timer) continue

      await db
        .update(slaEscalations)
        .set({ escalated: true, escalatedAt: Date.now(), status: 'escalated' })
        .where(eq(slaEscalations.id, esc.id))

      const lead = (await db.select().from(leads).where(eq(leads.id, esc.leadId)))[0]

      if (timer.escalationAction === 'reassign' && timer.escalationTarget) {
        await db
          .update(leads)
          .set({ owner: timer.escalationTarget, priority: 'A', updatedAt: Date.now() })
          .where(eq(leads.id, esc.leadId))
      }

      const { SlackNotifier } = await import('./slack-notifier')
      const slack = new SlackNotifier()
      await slack.notify('lead_escalation', {
        leadId: esc.leadId,
        businessName: lead?.businessName || 'Unknown',
        slaTimerId,
        timerName: timer.name,
        escalationAction: timer.escalationAction,
        escalationTarget: timer.escalationTarget
      })

      if (executionId)
        emitLog(
          this,
          executionId,
          undefined,
          'warn',
          `SLA escalated for lead ${esc.leadId} — action: ${timer.escalationAction}`
        )
      this.emit('sla:escalated', { leadId: esc.leadId, slaTimerId, timer })
      eventBus.publish('workflow:sla:escalated', { leadId: esc.leadId, slaTimerId, timer })
    }
  }

  private async analyzeSentiment(
    messageId: string,
    leadId?: string,
    executionId?: string
  ): Promise<void> {
    const { SentimentAnalyzer } = await import('./sentiment-analyzer')
    const analyzer = new SentimentAnalyzer()
    const result = await analyzer.analyzeMessage(messageId, leadId, executionId)
  }

  private async createTrackingPixel(messageId: string, leadId?: string): Promise<void> {
    const { TrackingService } = await import('./tracking-service')
    const tracking = new TrackingService()
    await tracking.createTrackingEvent(messageId, leadId, 'open')
  }

  private queueWorkflowForRetry(ctx: ExecutionContext, executionId: string): void {
    const retryTime = Date.now() + 5 * 60 * 1000
    if (ctx.variables._retryCount && ctx.variables._retryCount > 2) return
    ctx.variables._retryCount = (ctx.variables._retryCount || 0) + 1
    const workflowId = ctx.variables.workflowId
    if (!workflowId) return
    emitLog(
      this,
      executionId,
      undefined,
      'warn',
      `Queuing workflow retry #${ctx.variables._retryCount} at ${new Date(retryTime).toISOString()}`
    )
    this.queue.push({ workflowId, ctx })
  }

  getExecutions(): ExecutionStatus[] {
    return Array.from(this.runningExecutions.keys()).map((id) => id as ExecutionStatus)
  }

  getExecutionLogs(executionId: string): any[] {
    if (!db) return []
    return db
      .select()
      .from(workflowExecutionLogs)
      .where(eq(workflowExecutionLogs.executionId, executionId))
      .orderBy(workflowExecutionLogs.timestamp)
      .all()
  }
}

export const workflowEngine = new WorkflowEngine()

// Re-export for external use
export { buildAdjacency, findStartNodes, getChildren, evaluateCondition }
