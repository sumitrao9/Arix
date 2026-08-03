import { EventEmitter } from 'events'
import { eventBus } from './event-bus'
import { app, BrowserWindow } from 'electron'
import { createServer } from 'http'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import Store from 'electron-store'
import log from 'electron-log'
import { db } from '../db/client'
import { dispatchRoute } from './routes'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

interface RestApiConfig {
  enabled: boolean
  port: number
  host: string
  corsOrigin: string
  apiKey: string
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

    if (!config.enabled) {
      log.log('[RestApi] Disabled via config; not starting')
      return
    }

    // Phase 1: Require authentication before binding. If the server is
    // enabled but no API key is configured, refuse to start rather than
    // running open to the network.
    if (!config.apiKey) {
      log.warn(
        '[RestApi] Enabled but no API key set — refusing to bind. ' +
          'Set restApi-apiKey to enable authenticated access.'
      )
      this.emit('error', new Error('REST API enabled but no API key configured'))
      return
    }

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
      eventBus.publish('rest-api:listening', { port: this.port, host: this.host })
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
      // Phase 1: CORS defaults to same-origin (127.0.0.1) instead of wildcard '*'
      corsOrigin: (store.get('restApi-corsOrigin', '127.0.0.1') as string) || '127.0.0.1',
      apiKey: (store.get('restApi-apiKey', '') as string) || ''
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

  private checkApiKey(req: any): boolean {
    const config = this.getConfig()
    // Phase 1: Authentication required by default. When no API key is
    // configured, deny all requests rather than letting the server run
    // open. The caller must set restApi-apiKey to enable access.
    if (!config.apiKey) {
      log.warn('[RestApi] No API key configured; denying request')
      return false
    }
    const auth = req.headers.authorization || ''
    const token = auth.replace(/^Bearer\s+/i, '')
    return token === config.apiKey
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
      const dispatched = await dispatchRoute(
        pathname,
        method,
        url,
        req,
        res,
        db,
        (r: any) => this.readBody(r),
        (r: any, s: number, d: any) => this.sendResponse(r, s, d),
        (r: any) => this.checkApiKey(r)
      )
      if (!dispatched) {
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
      req.on('data', (chunk: string) => {
        body += chunk
      })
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
