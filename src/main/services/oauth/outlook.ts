import http from 'http'
import type { BrowserWindow } from 'electron'

export const MS_SCOPES = ['Mail.Send', 'Mail.Read', 'User.Read', 'offline_access']

export interface OutlookOAuthResult {
  ok: boolean
  email?: string
  refreshToken?: string
  accessToken?: string
  redirectUri?: string
  error?: string
}

export interface OutlookOAuthOptions {
  clientId: string
  clientSecret: string
  tenantId?: string
  openConsentWindow: (url: string) => BrowserWindow
}

export async function runOutlookOAuthFlow({
  clientId,
  clientSecret,
  tenantId,
  openConsentWindow
}: OutlookOAuthOptions): Promise<OutlookOAuthResult> {
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      error:
        'Microsoft OAuth client ID/secret not configured — set built-in env vars or add your own in Settings > Integrations'
    }
  }

  const msal: any = require('@azure/msal-node')
  const authority = `https://login.microsoftonline.com/${tenantId || 'common'}`

  return new Promise((resolve) => {
    const pca = new msal.ConfidentialClientApplication({
      auth: { clientId, authority, clientSecret }
    })

    let win: BrowserWindow | null = null
    let redirectUri = ''

    const cleanup = () => {
      try {
        server.close()
      } catch (e) {
        console.error('[OutlookOAuth] Failed to close loopback server:', e)
      }
      try {
        if (win && !win.isDestroyed()) win.close()
      } catch (e) {
        console.error('[OutlookOAuth] Failed to close consent window:', e)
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

        const result = await pca.acquireTokenByCode({
          code,
          scopes: MS_SCOPES,
          redirectUri
        })

        cleanup()
        resolve({
          ok: true,
          email: result.account?.username,
          refreshToken: result.refreshToken,
          accessToken: result.accessToken,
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
      pca
        .getAuthCodeUrl({ scopes: MS_SCOPES, redirectUri })
        .then((authUrl) => {
          win = openConsentWindow(authUrl)
        })
        .catch((e: any) => {
          cleanup()
          resolve({ ok: false, error: String(e.message || e) })
        })
    })
  })
}
