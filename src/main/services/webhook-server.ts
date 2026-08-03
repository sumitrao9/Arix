import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { WorkflowEngine } from './workflow-engine'
import Store from 'electron-store'
import { createHmac, timingSafeEqual } from 'crypto'
import { eq } from 'drizzle-orm'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface WebhookPayload {
  event: string
  workflowId: string
  data?: Record<string, any>
  trigger: string
}

export class WebhookServer extends EventEmitter {
  private engine: WorkflowEngine
  private server: any
  private port: number
  private listening: boolean

  constructor(engine: WorkflowEngine, port = 0) {
    super()
    this.engine = engine
    this.port = port
    this.listening = false
  }

  start(port?: number): void {
    if (port) this.port = port
    if (this.listening) return

    const http = require('http')
    const finalPort = this.port || store.get('webhook-port') || 4090

    this.server = http.createServer(async (req: any, res: any) => {
      try {
        await this.handleRequest(req, res)
      } catch (err: any) {
        console.error('[WebhookServer] ReqDrizzleuest error:', err.message)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Internal server error' }))
      }
    })

    this.server.listen(finalPort, '127.0.0.1', () => {
      this.listening = true
      log.log(`[WebhookServer] Listening on port ${finalPort}`)
      this.emit('listening', { port: finalPort })
      eventBus.publish('webhook:listening', { port: finalPort })
    })

    this.server.on('error', (err: any) => {
      console.error('[WebhookServer] Server error:', err)
      this.emit('error', err)
      eventBus.publish('webhook:error', err)
    })
  }

  stop(): void {
    if (this.server) {
      this.server.close()
      this.server = null
    }
    this.listening = false
    this.emit('stopped')
    eventBus.publish('webhook:stopped')
  }

  isListening(): boolean {
    return this.listening
  }

  getPort(): number {
    return this.listening && this.server ? this.server.address()?.port || this.port : this.port
  }

  private async handleRequest(req: any, res: any): Promise<void> {
    const chunks: Buffer[] = []
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
    }
    const rawBody = Buffer.concat(chunks)
    const body = rawBody.toString('utf8')

    let payload: any = {}
    try {
      payload = JSON.parse(body)
    } catch {
      payload = { raw: body }
    }

    const eventType = req.headers['x-arix-event'] || payload.event || 'webhook'
    const workflowId = payload.workflowId || req.url.split('/').pop()

    const { db } = await import('../db/client')
    const { webhookEndpoints } = await import('../db/schema')
    const { eq, and } = await import('drizzle-orm')

    let endpointMatch: any = null
    if (db && payload.endpointId) {
      endpointMatch = (
        await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, payload.endpointId))
      )[0]
    }
    if (!endpointMatch && payload.event) {
      endpointMatch = (
        await db!
          .select()
          .from(webhookEndpoints)
          .where(
            and(eq(webhookEndpoints.eventType, payload.event), eq(webhookEndpoints.active, 1))
          )
      )[0]
    }
    if (!endpointMatch && workflowId && db) {
      endpointMatch = (
        await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.workflowId, workflowId))
      )[0]
    }

    if (endpointMatch?.secret && req.headers['x-arix-signature']) {
      const signature = req.headers['x-arix-signature'] as string
      const expected = createHmac('sha256', endpointMatch.secret).update(body).digest('hex')
      const provided = Buffer.from(signature.replace('sha256=', ''), 'utf8')
      const expectedBuf = Buffer.from(expected, 'utf8')
      if (provided.length !== expectedBuf.length || !timingSafeEqual(provided, expectedBuf)) {
        res.writeHead(401, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid signature' }))
        this.emit('auth:failed', { eventType, ip: req.socket.remoteAddress })
        eventBus.publish('webhook:auth:failed', { eventType, ip: req.socket.remoteAddress })
        return
      }
    }

    if (endpointMatch && endpointMatch.id && db) {
      const { webhookDeliveries } = await import('../db/schema')
      db.insert(webhookDeliveries)
        .values({
          id: `wd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          endpointId: endpointMatch.id,
          payload: body.slice(0, 2000),
          responseStatus: 200,
          success: true,
          deliveredAt: Date.now()
        })
        .run()
    }

    const trigger = payload.trigger || endpointMatch?.eventType || eventType
    const resolvedWorkflowId = endpointMatch?.workflowId || workflowId

    if (resolvedWorkflowId) {
      const executionId = await this.engine.triggerWorkflow(resolvedWorkflowId, trigger, {
        variables: payload.data || {},
        triggerData: { ...payload, source: 'webhook', eventType, ip: req.socket.remoteAddress }
      })
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          received: true,
          workflowId: resolvedWorkflowId,
          executionId,
          eventType
        })
      )
      this.emit('webhook:received', {
        event: eventType,
        workflowId: resolvedWorkflowId,
        executionId
      })
      eventBus.publish('webhook:received', {
        event: eventType,
        workflowId: resolvedWorkflowId,
        executionId
      })
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          received: true,
          workflowId: null,
          eventType,
          message: 'No workflow matched'
        })
      )
      this.emit('webhook:received', { event: eventType, workflowId: null })
      eventBus.publish('webhook:received', { event: eventType, workflowId: null })
    }
  }

  static async listEndpoints(): Promise<any[]> {
    const { db } = await import('../db/client')
    const { webhookEndpoints } = await import('../db/schema')
    const { desc } = await import('drizzle-orm')
    if (!db) return []
    return await db.select().from(webhookEndpoints).orderBy(desc(webhookEndpoints.createdAt))
  }

  static async saveEndpoint(endpoint: {
    id?: string
    name: string
    eventType: string
    workflowId?: string
    secret?: string
    active?: boolean
  }): Promise<string> {
    const { db } = await import('../db/client')
    const { webhookEndpoints } = await import('../db/schema')
    if (!db) throw new Error('Database not available')

    const id = endpoint.id || `wh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    const existing = await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, id))
    if (existing.length > 0) {
      await db
        .update(webhookEndpoints)
        .set({
          name: endpoint.name,
          eventType: endpoint.eventType,
          workflowId: endpoint.workflowId || null,
          secret: endpoint.secret || null,
          active: endpoint.active ? 1 : 0,
          createdAt: now
        })
        .where(eq(webhookEndpoints.id, id))
    } else {
      await db.insert(webhookEndpoints).values({
        id,
        name: endpoint.name,
        eventType: endpoint.eventType,
        workflowId: endpoint.workflowId || null,
        secret: endpoint.secret || null,
        active: endpoint.active ? 1 : 0,
        createdAt: now
      })
    }
    return id
  }

  static async deleteEndpoint(id: string): Promise<void> {
    const { db } = await import('../db/client')
    const { webhookEndpoints } = await import('../db/schema')
    if (!db) return
    await db.delete(webhookEndpoints).where(eq(webhookEndpoints.id, id))
  }

  static async listDeliveries(limit = 100): Promise<any[]> {
    const { db } = await import('../db/client')
    const { webhookDeliveries } = await import('../db/schema')
    const { desc } = await import('drizzle-orm')
    if (!db) return []
    return await db
      .select()
      .from(webhookDeliveries)
      .orderBy(desc(webhookDeliveries.deliveredAt))
      .limit(limit)
  }
}
