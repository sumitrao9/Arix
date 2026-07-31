import { session } from 'electron'
import { AdblockService } from './services/adblock'

export interface ProxyCreds {
  host: string
  port: string
  username?: string
  password?: string
}

export class SessionManager {
  private sessions: Map<string, Electron.Session> = new Map()
  private proxyCredentials: Map<string, ProxyCreds> = new Map()

  getSession(profileId: string = 'default'): Electron.Session {
    if (profileId === 'default') {
      const ses = session.defaultSession
      if (!this.sessions.has('default')) {
        this.sessions.set('default', ses)
        AdblockService.enableBlocking(ses)
      }
      return ses
    }
    if (this.sessions.has(profileId)) return this.sessions.get(profileId)!

    const newSession = session.fromPartition(`persist:${profileId}`)
    this.sessions.set(profileId, newSession)
    AdblockService.enableBlocking(newSession)
    return newSession
  }

  async configureSession(
    profileId: string,
    config: {
      proxy?: {
        enabled: boolean
        host: string
        port: string
        username?: string
        password?: string
        protocol?: string
      }
      userAgent?: string
    }
  ): Promise<void> {
    const ses = this.getSession(profileId)

    if (config.userAgent) {
      ses.setUserAgent(config.userAgent)
    }

    if (config.proxy && config.proxy.enabled && config.proxy.host && config.proxy.port) {
      const { protocol = 'http', host, port, username, password } = config.proxy

      // Store credentials for login handler
      if (username || password) {
        this.proxyCredentials.set(profileId, { host, port, username, password })
      } else {
        this.proxyCredentials.delete(profileId)
      }

      await ses.setProxy({
        proxyRules: `${protocol}://${host}:${port}`
      })
    } else {
      this.proxyCredentials.delete(profileId)
      await ses.setProxy({ proxyRules: '' })
    }
  }

  getProxyCredentials(profileId: string): ProxyCreds | undefined {
    return this.proxyCredentials.get(profileId)
  }
}
