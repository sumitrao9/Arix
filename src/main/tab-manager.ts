import { BrowserWindow, WebContentsView } from 'electron'
import { SessionManager } from './session-manager'

export class TabManager {
  private views = new Map<string, WebContentsView>()
  private activeId: string | null = null
  private contentBounds = { x: 56, y: 76, width: 1200, height: 700 }

  constructor(
    private win: BrowserWindow,
    private sessionManager: SessionManager
  ) {}

  createTab(url: string = 'https://google.com', profileId: string = 'default'): string {
    const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const view = new WebContentsView({
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        session: this.sessionManager.getSession(profileId)
      }
    })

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
      ;(view.webContents as any).close?.()
      this.views.delete(id)
    }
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
}
