import type { Session, Cookie } from 'electron'
import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export interface CookieRecord {
  name: string
  value: string
  domain: string
  path: string
  expires: number
  httpOnly: boolean
  secure: boolean
  sameSite: 'no_restriction' | 'lax' | 'strict' | 'unspecified'
  session: boolean
  url?: string
}

export class CookieManager {
  private session: Session

  constructor(session: Session) {
    this.session = session
  }

  async getCookies(url?: string): Promise<CookieRecord[]> {
    try {
      const filter: Electron.CookiesGetFilter = url ? { url } : {}
      const cookies = await this.session.cookies.get(filter)
      return cookies.map(this.cookieToRecord)
    } catch (e: any) {
      console.error('CookieManager.getCookies error:', e)
      return []
    }
  }

  async setCookie(cookie: Partial<Cookie> & { url: string }): Promise<void> {
    await this.session.cookies.set(cookie)
  }

  async deleteCookie(name: string, domain?: string, path?: string, url?: string): Promise<void> {
    await this.session.cookies.remove(url || `https://${domain || ''}${path || ''}`, name)
  }

  async exportCookies(profileId: string, url?: string): Promise<string> {
    const cookies = await this.getCookies(url)
    const exportDir = path.join(app.getPath('userData'), 'exports')
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true })
    }
    const filename = `cookies-${profileId}-${Date.now()}.json`
    const filePath = path.join(exportDir, filename)
    fs.writeFileSync(filePath, JSON.stringify(cookies, null, 2), 'utf-8')
    return filePath
  }

  async importCookies(
    profileId: string,
    cookieJson: string
  ): Promise<{ imported: number; errors: string[] }> {
    let cookies: CookieRecord[]
    try {
      cookies = JSON.parse(cookieJson)
    } catch (e) {
      return { imported: 0, errors: ['Invalid JSON format'] }
    }

    if (!Array.isArray(cookies)) {
      return { imported: 0, errors: ['Expected an array of cookie objects'] }
    }

    let imported = 0
    const errors: string[] = []

    for (const c of cookies) {
      try {
        await this.session.cookies.set({
          url: c.url || `https://${c.domain || 'localhost'}`,
          name: c.name,
          value: c.value,
          domain: c.domain,
          path: c.path || '/',
          secure: c.secure,
          httpOnly: c.httpOnly,
          sameSite: c.sameSite,
          expirationDate: c.expires
        })
        imported++
      } catch (e: any) {
        errors.push(`Failed to import cookie "${c.name}": ${e.message}`)
      }
    }

    return { imported, errors }
  }

  private cookieToRecord(c: Cookie): CookieRecord {
    return {
      name: c.name,
      value: c.value,
      domain: c.domain || '',
      path: c.path || '/',
      expires: c.expirationDate || 0,
      httpOnly: c.httpOnly || false,
      secure: c.secure || false,
      sameSite: (c.sameSite as any) || 'no_restriction',
      session: c.session || false
    }
  }
}
