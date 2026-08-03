import http from 'http'
import type { BrowserWindow } from 'electron'

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://mail.google.com/'
]

export interface GoogleOAuthResult {
  ok: boolean
  email?: string
  refreshToken?: string
  accessToken?: string
  redirectUri?: string
  error?: string
}

export interface GoogleOAuthOptions {
  clientId: string
  clientSecret: string
  openConsentWindow: (url: string) => BrowserWindow
}

export async function runGoogleOAuthFlow({
  clientId,
  clientSecret,
  openConsentWindow
}: GoogleOAuthOptions): Promise<GoogleOAuthResult> {
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      error:
        'Google OAuth client ID/secret not configured — set built-in env vars or add your own in Settings > Integrations'
    }
  }

  const google: any = require('googleapis').google

  return new Promise((resolve) => {
    let win: BrowserWindow | null = null
    let redirectUri = ''

    const cleanup = () => {
      try {
        server.close()
      } catch (e) {
        console.error('[GoogleOAuth] Failed to close loopback server:', e)
      }
      try {
        if (win && !win.isDestroyed()) win.close()
      } catch (e) {
        console.error('[GoogleOAuth] Failed to close consent window:', e)
      }
    }

    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url || '', 'http://127.0.0.1')
        const code = url.searchParams.get('code')
        const error = url.searchParams.get('error')

        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end('<html><body>Sign-in complete — you can close this window.</body></html>')

        if (error) {
          cleanup()
          resolve({ ok: false, error })
          return
        }
        if (!code) return

        const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri)
        const { tokens } = await oauth2Client.getToken(code)
        oauth2Client.setCredentials(tokens)
        const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client })
        const profile = await oauth2.userinfo.get()

        cleanup()
        resolve({
          ok: true,
          email: profile.data.email,
          refreshToken: tokens.refresh_token,
          accessToken: tokens.access_token,
          redirectUri
        })
      } catch (e: any) {
        cleanup()
        resolve({ ok: false, error: String(e.message || e) })
      }
    })

    server.on('error', (e: any) =>
      resolve({ ok: false, error: `Loopback server failed: ${e.message || e}` })
    )

    server.listen(0, '127.0.0.1', () => {
      const port = (server.address() as any).port
      redirectUri = `http://127.0.0.1:${port}`
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri)
      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: GOOGLE_SCOPES
      })
      win = openConsentWindow(authUrl)
    })
  })
}
