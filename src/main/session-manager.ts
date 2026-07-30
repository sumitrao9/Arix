import { session } from 'electron'

export class SessionManager {
  private sessions: Map<string, Electron.Session> = new Map()

  getSession(profileId: string = 'default'): Electron.Session {
    if (profileId === 'default') return session.defaultSession
    if (this.sessions.has(profileId)) return this.sessions.get(profileId)!

    const newSession = session.fromPartition(`persist:${profileId}`)
    this.sessions.set(profileId, newSession)
    return newSession
  }
}
