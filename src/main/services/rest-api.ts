import { EventEmitter } from 'events'
import { app, BrowserWindow } from 'electron'
import { createServer } from 'http'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import Store from 'electron-store'
import log from 'electron-log'
import { db } from '../db/client'
import { leads, emailAccounts, messages, threads, workspaces } from '../db/schema'
import { eq } from 'drizzle-orm'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface RestApiConfig {
  enabled: boolean
  port: number
  host: string
  corsOrigin: string
}

export class RestApiServer extends EventEmitter {
  private server: any
  private port: number
  private host: string
  private listening: boolean = false
  private mainWindow: BrowserWindow | null = null

  constructor(port = 3000, host = '127.0.0.1') {
    super()
    this.port = port
    this.host = host
  }

  setMainWindow(window: BrowserWindow) {
    this.mainWindow = window
  }

  start(): void {
    if (this.listening) return

    const config = this.getConfig()
    this.port = config.port
    this.host = config.host

    this.server = createServer(async (req, res) => {
      try {
        await this.handleRequest(req, res)
      } catch (err: any) {
        log.error('[RestApi] Request error:', err.message)
        this.sendResponse(res, 500, { error: err.message })
      }
    })

    this.server.listen(this.port, this.host, () => {
      this.listening = true
      log.log(`[RestApi] Listening on http://${this.host}:${this.port}`)
      this.emit('listening', { port: this.port, host: this.host })
    })

    this.server.on('error', (err: any) => {
      log.error('[RestApi] Server error:', err.message)
      this.emit('error', err)
    })
  }

  stop(): void {
    if (this.server) {
      this.server.close()
      this.server = null
    }
    this.listening = false
    this.emit('stopped')
  }

  isListening(): boolean {
    return this.listening
  }

  getPort(): number {
    return this.port
  }

  private getConfig(): RestApiConfig {
    return {
      enabled: store.get('restApi-enabled', false) as boolean,
      port: (store.get('restApi-port', 3000) as number) || 3000,
      host: (store.get('restApi-host', '127.0.0.1') as string) || '127.0.0.1',
      corsOrigin: (store.get('restApi-corsOrigin', '*') as string) || '*'
    }
  }

  private sendResponse(res: any, status: number, data: any) {
    const body = JSON.stringify(data)
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': this.getConfig().corsOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    })
    res.end(body)
  }

  private async handleRequest(req: any, res: any) {
    const url = new URL(req.url || '/', `http://${req.headers.host}`)
    const method = req.method || 'GET'
    const pathname = url.pathname

    if (method === 'OPTIONS') {
      this.sendResponse(res, 200, {})
      return
    }

    log.log(`[RestApi] ${method} ${pathname}`)

    try {
      if (pathname === '/api/health') {
        this.sendResponse(res, 200, { status: 'ok', timestamp: Date.now() })
      } else if (pathname === '/api/leads' && method === 'GET') {
        const rows = await db.select().from(leads).limit(100)
        this.sendResponse(res, 200, { data: rows, total: rows.length })
      } else if (pathname === '/api/leads' && method === 'POST') {
        const body = await this.readBody(req)
        const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        await db.insert(leads).values({
          id,
          businessName: body.businessName || 'Unknown',
          email: body.email || null,
          phone: body.phone || null,
          website: body.website || null,
          category: body.category || null,
          leadSource: body.leadSource || 'api',
          status: body.status || 'new',
          priority: body.priority || 'B',
          dedupeKey: body.email || body.website || `${body.businessName}-${Date.now()}`,
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
        this.sendResponse(res, 201, { success: true, id })
      } else if (pathname.startsWith('/api/leads/') && method === 'GET') {
        const id = pathname.split('/')[3]
        const row = db.select().from(leads).where(eq(leads.id, id)).get()
        if (!row) {
          this.sendResponse(res, 404, { error: 'Lead not found' })
          return
        }
        this.sendResponse(res, 200, { data: row })
      } else if (pathname.startsWith('/api/leads/') && method === 'PUT') {
        const id = pathname.split('/')[3]
        const body = await this.readBody(req)
        await db.update(leads).set(body).where(eq(leads.id, id))
        this.sendResponse(res, 200, { success: true })
      } else if (pathname.startsWith('/api/leads/') && method === 'DELETE') {
        const id = pathname.split('/')[3]
        await db.delete(leads).where(eq(leads.id, id))
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/email-accounts' && method === 'GET') {
        const rows = await db.select().from(emailAccounts)
        this.sendResponse(res, 200, { data: rows })
      } else if (pathname === '/api/messages' && method === 'GET') {
        const rows = await db.select().from(messages).orderBy(messages.at).limit(50)
        this.sendResponse(res, 200, { data: rows, total: rows.length })
      } else if (pathname === '/api/threads' && method === 'GET') {
        const rows = await db.select().from(threads).limit(50)
        this.sendResponse(res, 200, { data: rows, total: rows.length })
      } else if (pathname === '/api/settings' && method === 'GET') {
        const settings = {
          restApiEnabled: store.get('restApi-enabled', false),
          restApiPort: store.get('restApi-port', 3000),
          restApiHost: store.get('restApi-host', '127.0.0.1'),
          restApiCorsOrigin: store.get('restApi-corsOrigin', '*')
        }
        this.sendResponse(res, 200, { data: settings })
      } else if (pathname === '/api/settings' && method === 'PUT') {
        const body = await this.readBody(req)
        if (body.restApiEnabled !== undefined) store.set('restApi-enabled', body.restApiEnabled)
        if (body.restApiPort !== undefined) store.set('restApi-port', body.restApiPort)
        if (body.restApiHost !== undefined) store.set('restApi-host', body.restApiHost)
        if (body.restApiCorsOrigin !== undefined) store.set('restApi-corsOrigin', body.restApiCorsOrigin)
        this.sendResponse(res, 200, { success: true })
      } else if (pathname === '/api/exec' && method === 'POST') {
        const body = await this.readBody(req)
        const { command, args } = body
        if (!command) {
          this.sendResponse(res, 400, { error: 'command is required' })
          return
        }
        const { exec } = require('child_process')
        exec(`${command} ${(args || []).join(' ')}`, (error: any, stdout: string, stderr: string) => {
          if (error) {
            this.sendResponse(res, 500, { error: error.message, stderr })
            return
          }
          this.sendResponse(res, 200, { stdout, stderr })
        })
      } else if (pathname === '/api/workspace/save' && method === 'POST') {
        const body = await this.readBody(req)
        const id = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        await db.insert(workspaces).values({
          id,
          name: body.name || 'Workspace',
          layoutJson: JSON.stringify(body.layout || {}),
          tabsJson: JSON.stringify(body.tabs || [])
        })
        this.sendResponse(res, 201, { success: true, id })
      } else {
        this.sendResponse(res, 404, { error: `Not found: ${method} ${pathname}` })
      }
    } catch (err: any) {
      log.error('[RestApi] Handler error:', err.message)
      this.sendResponse(res, 500, { error: err.message })
    }
  }

  private readBody(req: any): Promise<any> {
    return new Promise((resolve, reject) => {
      let body = ''
      req.on('data', (chunk: string) => { body += chunk })
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {})
        } catch (e) {
          reject(new Error('Invalid JSON body'))
        }
      })
      req.on('error', reject)
    })
  }
}