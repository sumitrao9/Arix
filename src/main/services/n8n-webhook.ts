import { IncomingMessage, ServerResponse } from 'http'
import { db } from '../db/client'
import { workflows, workflowExecutions } from '../db/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface N8nWebhookPayload {
  workflowId: string
  trigger: string
  data?: Record<string, any>
}

interface N8nCompletePayload {
  executionId: string
  status: string
  outputData?: Record<string, any>
}

export function handleN8nWebhook(req: IncomingMessage, res: ServerResponse, url: string): boolean {
  if (url === '/webhook/n8n/trigger' && req.method === 'POST') {
    handleN8nTrigger(req, res)
    return true
  }

  if (url === '/webhook/n8n/complete' && req.method === 'POST') {
    handleN8nComplete(req, res)
    return true
  }

  if (url.startsWith('/webhook/n8n/status/') && req.method === 'GET') {
    const executionId = url.replace('/webhook/n8n/status/', '')
    handleN8nStatus(executionId, req, res)
    return true
  }

  return false
}

async function handleN8nTrigger(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const body = await readBody(req)
    const payload: N8nWebhookPayload = JSON.parse(body)

    if (!payload.workflowId) {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'workflowId is required' }))
      return
    }

    const workflow = await db
      .select()
      .from(workflows)
      .where(eq(workflows.id, payload.workflowId))[0]
    if (!workflow) {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Workflow not found' }))
      return
    }

    const executionId = randomUUID()
    const now = Date.now()
    await db.insert(workflowExecutions).values({
      id: executionId,
      workflowId: payload.workflowId,
      status: 'running',
      triggeredBy: payload.trigger || 'webhook',
      triggerData: JSON.stringify(payload.data || {}),
      startTime: now,
      createdAt: now,
      updatedAt: now
    })

    store.set(`n8n:execution:${executionId}`, {
      workflowId: payload.workflowId,
      trigger: payload.trigger,
      data: payload.data,
      status: 'running'
    })

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ executionId, status: 'triggered' }))
  } catch (err: any) {
    log.error('[n8n-webhook] Trigger error:', err.message)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: err.message }))
  }
}

async function handleN8nComplete(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const body = await readBody(req)
    const payload: N8nCompletePayload = JSON.parse(body)

    if (!payload.executionId) {
      res.writeHead(400, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'executionId is required' }))
      return
    }

    await db
      .update(workflowExecutions)
      .set({
        status: payload.status || 'completed',
        contextJson: JSON.stringify(payload.outputData || {}),
        endTime: Date.now()
      })
      .where(eq(workflowExecutions.id, payload.executionId))

    store.delete(`n8n:execution:${payload.executionId}`)

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ success: true }))
  } catch (err: any) {
    log.error('[n8n-webhook] Complete error:', err.message)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: err.message }))
  }
}

async function handleN8nStatus(
  executionId: string,
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const execution = await db
      .select()
      .from(workflowExecutions)
      .where(eq(workflowExecutions.id, executionId))[0]

    if (!execution) {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Execution not found' }))
      return
    }

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        id: execution.id,
        workflowId: execution.workflowId,
        status: execution.status,
        trigger: execution.triggeredBy,
        startTime: execution.startTime,
        endTime: execution.endTime,
        outputData: execution.contextJson
      })
    )
  } catch (err: any) {
    log.error('[n8n-webhook] Status error:', err.message)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: err.message }))
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}
