import { BrowserWindow, WebContentsView } from 'electron'
import { SessionManager } from './session-manager'

export class TabManager {
  public views = new Map<string, WebContentsView>()
  private activeId: string | null = null
  private contentBounds = { x: 56, y: 76, width: 1200, height: 700 }
  private wcToProfile = new Map<number, string>()

  constructor(
    private win: BrowserWindow,
    private sessionManager: SessionManager
  ) {}

  createTab(url: string = 'https://google.com', profileId: string = 'default'): string {
    const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const ses = this.sessionManager.getSession(profileId)
    const view = new WebContentsView({
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        session: ses
      }
    })

    this.wcToProfile.set(view.webContents.id, profileId)

    // Ad blocker / Tracker request interception
    const AD_HOSTS = [
      'doubleclick.net',
      'googlesyndication.com',
      'google-analytics.com',
      'facebook.net',
      'facebook.com/tr',
      'hotjar.com',
      'intercom.io',
      'scorecardresearch.com',
      'quantserve.com',
      'adnxs.com',
      'adsystem.com',
      'smartadserver.com',
      'rubiconproject.com',
      'pubmatic.com',
      'openx.net'
    ]
    ses.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
      const blocked = AD_HOSTS.some((host) => details.url.includes(host))
      callback({ cancel: blocked })
    })

    // Listen to title and url changes
    view.webContents.on('page-title-updated', (_event, title) => {
      this.win.webContents.send('tab:titleUpdated', { id, title })
    })

    view.webContents.on('did-navigate', (_event, targetUrl) => {
      this.win.webContents.send('tab:urlUpdated', { id, url: targetUrl })
      this.win.webContents.send('tab:loadFailed', { id, error: null }) // Reset error on successful navigation
    })

    view.webContents.on('did-navigate-in-page', (_event, targetUrl) => {
      this.win.webContents.send('tab:urlUpdated', { id, url: targetUrl })
    })

    view.webContents.on('did-start-loading', () => {
      this.win.webContents.send('tab:loadingUpdated', { id, loading: true })
    })

    view.webContents.on('did-stop-loading', () => {
      this.win.webContents.send('tab:loadingUpdated', { id, loading: false })
    })

    view.webContents.on(
      'did-fail-load',
      (_event, _errorCode, errorDescription, _validatedURL, isMainFrame) => {
        if (isMainFrame) {
          this.win.webContents.send('tab:loadFailed', { id, error: errorDescription })
        }
      }
    )

    // Intercept popups/links inside this tab's webContents to open internally
    view.webContents.setWindowOpenHandler((details) => {
      const newTabId = this.createTab(details.url, profileId)
      this.win.webContents.send('tab:created-by-main', { id: newTabId, url: details.url })
      return { action: 'deny' }
    })

    view.webContents.loadURL(url)
    this.views.set(id, view)
    this.activateTab(id)
    return id
  }

  activateTab(id: string) {
    this.views.forEach((v) => this.win.contentView.removeChildView(v))
    const view = this.views.get(id)
    if (view) {
      this.win.contentView.addChildView(view)
      view.setBounds(this.contentBounds)
      this.activeId = id
    }
  }

  updateBounds(rect: { x: number; y: number; width: number; height: number }) {
    this.contentBounds = rect
    if (this.activeId) {
      const activeView = this.views.get(this.activeId)
      if (activeView) activeView.setBounds(rect)
    }
  }

  destroyTab(id: string) {
    const view = this.views.get(id)
    if (view) {
      this.win.contentView.removeChildView(view)
      this.wcToProfile.delete(view.webContents.id)
      ;(view.webContents as any).close?.()
      this.views.delete(id)
    }
  }

  getProfileIdForWebContentsId(wcId: number): string | undefined {
    return this.wcToProfile.get(wcId)
  }

  navigate(id: string, url: string) {
    const view = this.views.get(id)
    if (view) view.webContents.loadURL(url)
  }

  async executeScriptInActiveTab(script: string): Promise<any> {
    if (!this.activeId) throw new Error('No active tab to execute script on')
    const view = this.views.get(this.activeId)
    if (!view) throw new Error('Active view not found')
    return view.webContents.executeJavaScript(script)
  }

  getActiveUrl(): string {
    if (!this.activeId) return ''
    const view = this.views.get(this.activeId)
    return view ? view.webContents.getURL() : ''
  }

  getActiveId(): string | null {
    return this.activeId
  }

  sendToMainWorld(channel: string, data: any) {
    this.win.webContents.send(channel, data)
  }
}
