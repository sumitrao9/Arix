import type { Session, WebContents } from 'electron'
import { app, session } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

interface HeadlessTab {
  id: string
  webContents: WebContents
  url: string
  loading: boolean
}

export class HeadlessBrowserManager {
  private tabs = new Map<string, HeadlessTab>()
  private sessions = new Map<string, Session>()

  constructor() {}

  async createHeadlessTab(url: string, profileId: string = 'headless'): Promise<string> {
    const tabId = `htab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

    const ses = session.fromPartition(`persist:${profileId}-headless`, {
      cache: true
    })

    this.sessions.set(profileId, ses)

    const WebContentsCtor: any = (require('electron') as any).WebContents
    const webContents = new WebContentsCtor({
      session: ses,
      offscreen: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false
      }
    })

    const tab: HeadlessTab = { id: tabId, webContents, url, loading: true }
    this.tabs.set(tabId, tab)

    webContents.on('did-finish-load', () => {
      tab.loading = false
    })
    webContents.on('did-fail-load', () => {
      tab.loading = false
    })

    try {
      await webContents.loadURL(url)
    } catch (e: any) {
      console.error('HeadlessBrowserManager.createHeadlessTab error:', e)
    }

    return tabId
  }

  async waitForLoad(tabId: string, url: string, timeoutMs: number = 10000): Promise<void> {
    const tab = this.tabs.get(tabId)
    if (!tab) throw new Error(`Headless tab ${tabId} not found`)

    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      const currentUrl = tab.webContents.getURL()
      if (currentUrl === url && !tab.loading) {
        await new Promise((r) => setTimeout(r, 500))
        return
      }
      await new Promise((r) => setTimeout(r, 200))
    }
    throw new Error(`Timeout waiting for ${url} to load`)
  }

  async navigate(tabId: string, url: string): Promise<void> {
    const tab = this.tabs.get(tabId)
    if (!tab) throw new Error(`Headless tab ${tabId} not found`)
    tab.url = url
    await tab.webContents.loadURL(url)
  }

  async executeScript(tabId: string, script: string): Promise<any> {
    const tab = this.tabs.get(tabId)
    if (!tab) throw new Error(`Headless tab ${tabId} not found`)
    return tab.webContents.executeJavaScript(script)
  }

  async captureScreenshot(tabId: string): Promise<string> {
    const tab = this.tabs.get(tabId)
    if (!tab) throw new Error(`Headless tab ${tabId} not found`)

    if (tab.loading) {
      await new Promise((r) => setTimeout(r, 2000))
    }

    const image = await tab.webContents.capturePage()
    const buffer = image.toPNG()
    const filename = `headless-screenshot-${Date.now()}.png`
    const assetsDir = path.join(app.getPath('userData'), 'assets')
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true })
    }
    const savePath = path.join(assetsDir, filename)
    fs.writeFileSync(savePath, buffer)
    return savePath
  }

  async scrape(tabId: string, scrapeScript?: string): Promise<any[]> {
    const tab = this.tabs.get(tabId)
    if (!tab) throw new Error(`Headless tab ${tabId} not found`)

    if (tab.loading) {
      await new Promise((r) => setTimeout(r, 2000))
    }

    const defaultScript = `
      (function() {
        const results = [];
        const scripts = document.querySelectorAll('script[type="application/ld+json"]');
        scripts.forEach(function(s) {
          try {
            var data = JSON.parse(s.textContent);
            var items = Array.isArray(data) ? data : (data['@graph'] || [data]);
            items.forEach(function(item) {
              var type = item['@type'] || '';
              var types = Array.isArray(type) ? type : [type];
              if (types.some(function(t) { return /LocalBusiness|Organization|Restaurant/i.test(t); })) {
                results.push({
                  businessName: item.name || '',
                  phone: item.telephone || '',
                  address: item.address || '',
                  website: item.url || '',
                  email: item.email || '',
                  category: item['@type'] || ''
                });
              }
            });
          } catch(e) {}
        });
        return JSON.stringify(results);
      })();
    `

    const result = await tab.webContents.executeJavaScript(scrapeScript || defaultScript)
    try {
      return typeof result === 'string' ? JSON.parse(result) : result
    } catch {
      return []
    }
  }

  async closeTab(tabId: string): Promise<void> {
    const tab = this.tabs.get(tabId)
    if (!tab) return
    try {
      ;(tab.webContents as any).destroy()
    } catch (e) {
      console.error(`[HeadlessMode] Failed to destroy tab ${tabId}:`, e)
    }
    this.tabs.delete(tabId)
  }

  getActiveTabIds(): string[] {
    return Array.from(this.tabs.keys())
  }

  getTab(tabId: string): HeadlessTab | undefined {
    return this.tabs.get(tabId)
  }
}

export const headlessBrowserManager = new HeadlessBrowserManager()
