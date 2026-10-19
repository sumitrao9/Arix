import { ipcMain, app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq as eqDrizzle } from 'drizzle-orm'
import { randomUUID } from 'crypto'
import { JobQueue } from '../job-queue'
import { AutomationService } from '../services/automation'
import { ScreenshotService } from '../services/screenshot'
import { screenshotDiffTool } from '../services/screenshot-diff'
import {
  SCRAPE_PAGE_JS,
  AUTO_SCROLL_JS,
  HOVER_JS,
  DETECT_CAPTCHA_JS,
  CLICK_SEARCH_THIS_AREA_JS,
  ZOOM_IN_JS,
  ZOOM_OUT_JS,
  UNIVERSAL_SCRAPE_JS,
  UNIVERSAL_AUTO_SCROLL_JS,
  UNIVERSAL_NEXT_PAGE_JS,
  UNIVERSAL_DISMISS_JS
} from '../pageScraper'

export function setupBrowserHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'browser:scrape',
    'browser:readerMode',
    'browser:screenshot',
    'browser:autoScrape',
    'browser:stopAutoScrape',
    'screenshot:capture',
    'screenshot:compare',
    'screenshot:history'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('browser:scrape', async () => {
    return container.tabManager.executeScriptInActiveTab(SCRAPE_PAGE_JS)
  })

  ipcMain.handle('browser:readerMode', async () => {
    const READER_JS = `
      (() => {
        const DANGEROUS_TAGS = /^(script|iframe|object|embed|form|input|button|textarea|select|style|link|meta|base)$/i;
        const DANGEROUS_ATTRS = /^on[a-zA-Z0-9_]+$/i;
        function sanitize(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (DANGEROUS_TAGS.test(node.tagName)) {
              node.remove();
              return;
            }
            const attrs = Array.from(node.attributes);
            for (const attr of attrs) {
              if (DANGEROUS_ATTRS.test(attr.name) || /^javascript:/i.test(attr.value)) {
                node.removeAttribute(attr.name);
              }
            }
          }
          const child = node.firstChild;
          while (child) {
            const next = child.nextSibling;
            sanitize(child);
            child = next;
          }
        }
        const main = document.querySelector('main, article, [role="main"]') || document.body;
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'max-width:680px;margin:0 auto;padding:40px;font-size:18px;line-height:1.7;color:#fff;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;';
        const clone = main.cloneNode(true);
        clone.querySelectorAll('script, style, iframe, img, ad-component').forEach(el => el.remove());
        sanitize(clone);
        wrapper.appendChild(clone);
        document.body.replaceChildren();
        document.body.appendChild(wrapper);
        document.body.style.background = '#0d0a1b';
      })();
    `
    return container.tabManager.executeScriptInActiveTab(READER_JS)
  })

  ipcMain.handle('browser:screenshot', async () => {
    const { app } = require('electron')
    const view = container.tabManager.views.get(container.tabManager.activeId)
    if (!view) return { success: false, error: 'No active view' }
    const image = await view.webContents.capturePage()
    const buffer = image.toPNG()
    const filename = `screenshot-${Date.now()}.png`
    const assetsDir = path.join(app.getPath('userData'), 'assets')
    if (!fs.existsSync(assetsDir)) {
      fs.mkdirSync(assetsDir, { recursive: true })
    }
    const savePath = path.join(assetsDir, filename)
    fs.writeFileSync(savePath, buffer)
    return { success: true, filename, url: `file://${savePath}` }
  })

  let autoScrapeActive = false

  ipcMain.handle('browser:stopAutoScrape', async () => {
    autoScrapeActive = false
    return { stopped: true }
  })

  ipcMain.handle(
    'browser:autoScrape',
    async (event, { maxRounds = 20, delayMs = 2500, useUniversal = false } = {}) => {
      autoScrapeActive = true
      const seenNames = new Set<string>()
      let totalSaved = 0
      let round = 0

      const emit = (data: object) => {
        try {
          container.tabManager.sendToMainWorld('browser:scrapeProgress', data)
        } catch (e) {
          console.warn('browser:scrapeProgress emit error', e)
        }
      }

      emit({ status: 'started', totalSaved: 0, round: 0 })

      try {
        await container.tabManager.executeScriptInActiveTab(UNIVERSAL_DISMISS_JS).catch(() => {})
        await new Promise((r) => setTimeout(r, 800))
      } catch (e) {
        console.warn('browser:autoScrape dismiss error', e)
      }

      while (autoScrapeActive && round < maxRounds) {
        round++
        emit({ status: 'running', round, totalSaved })

        try {
          const hasCaptcha = await container.tabManager
            .executeScriptInActiveTab(DETECT_CAPTCHA_JS)
            .catch(() => false)
          if (hasCaptcha) {
            emit({
              status: 'captcha',
              round,
              totalSaved,
              message: 'CAPTCHA detected — please solve it manually and the scraper will resume.'
            })
            await new Promise((r) => setTimeout(r, 8000))
            continue
          }
        } catch (e) {
          console.warn('browser:autoScrape captcha check error', e)
        }

        try {
          await container.tabManager.executeScriptInActiveTab(HOVER_JS)
        } catch (e) {
          console.warn('browser:autoScrape hover error', e)
        }

        try {
          if (useUniversal) {
            await container.tabManager.executeScriptInActiveTab(UNIVERSAL_AUTO_SCROLL_JS)
          } else {
            await container.tabManager.executeScriptInActiveTab(AUTO_SCROLL_JS)
          }
        } catch (e) {
          console.warn('browser:autoScrape scroll error', e)
        }

        let rows: any[] = []
        try {
          const raw = await container.tabManager.executeScriptInActiveTab(
            useUniversal ? UNIVERSAL_SCRAPE_JS : SCRAPE_PAGE_JS
          )
          rows = Array.isArray(raw) ? raw : raw?.rows || []
        } catch (e: any) {
          emit({ status: 'error', round, totalSaved, message: e.message })
        }

        let roundSaved = 0
        for (const item of rows) {
          if (!item.businessName || seenNames.has(item.businessName)) continue
          seenNames.add(item.businessName)
          try {
            const leadId = randomUUID()
            const dedupeKey = item.email || item.website || `${item.businessName}-${Date.now()}`
            await db.insert(leads).values({
              id: leadId,
              businessName: item.businessName || 'Scraped Business',
              website: item.website || null,
              email: item.email || null,
              phone: item.phone || null,
              address: item.address || null,
              category: item.category || null,
              leadSource: 'auto-scrape',
              status: 'new',
              dedupeKey,
              createdAt: Date.now(),
              updatedAt: Date.now()
            })
            const q = (global as any).jobQueue || new JobQueue()
            await AutomationService.handleNewLead(leadId, q)

            roundSaved++
            totalSaved++
          } catch (e) {
            console.warn('browser:autoScrape lead insert error', e)
          }
        }

        emit({ status: 'running', round, totalSaved, roundSaved, rowsFound: rows.length })

        // 4. If Google Maps results plateau or every 4 rounds: trigger 'Search this area' or subtle zoom/pan
        if (!useUniversal && round % 3 === 0) {
          try {
            const searched =
              await container.tabManager.executeScriptInActiveTab(CLICK_SEARCH_THIS_AREA_JS)
            if (searched) {
              emit({
                status: 'running',
                round,
                totalSaved,
                message: '🗺️ Clicked "Search this area" for new local listings...'
              })
              await new Promise((r) => setTimeout(r, 2000))
            } else if (roundSaved === 0 && round > 2) {
              // Zoom out slightly to broaden discovery radius
              await container.tabManager.executeScriptInActiveTab(ZOOM_OUT_JS)
              await new Promise((r) => setTimeout(r, 1200))
              await container.tabManager
                .executeScriptInActiveTab(CLICK_SEARCH_THIS_AREA_JS)
                .catch(() => {})
            }
          } catch (e) {
            console.warn('browser:autoScrape search-this-area error', e)
          }
        }

        if (useUniversal && round > 2) {
          try {
            const nextUrl =
              await container.tabManager.executeScriptInActiveTab(UNIVERSAL_NEXT_PAGE_JS)
            if (nextUrl) {
              emit({ status: 'nextPage', round, totalSaved, url: nextUrl })
              await container.tabManager.navigate(container.tabManager.getActiveId()!, nextUrl)
              await new Promise((r) => setTimeout(r, delayMs + 1500))
              await container.tabManager
                .executeScriptInActiveTab(UNIVERSAL_DISMISS_JS)
                .catch(() => {})
            }
          } catch (e) {
            console.warn('browser:autoScrape next page error', e)
          }
        }

        const jitter = Math.random() * 800
        await new Promise((r) => setTimeout(r, delayMs + jitter))
      }

      autoScrapeActive = false
      emit({ status: 'completed', round, totalSaved })
      return { success: true, totalSaved, rounds: round }
    }
  )

  // --- Screenshot Capture/Compare (used by ScreenshotDiff component) ---
  ipcMain.handle('screenshot:capture', async () => {
    try {
      const result = await ScreenshotService.captureScreenshot()
      return result
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('screenshot:compare', async (_, { imageA, imageB }) => {
    try {
      const normalizePath = (p: string) => p.replace(/^file:\/\//, '')
      const result = await screenshotDiffTool.compareScreenshots(
        normalizePath(imageA),
        normalizePath(imageB)
      )
      return result
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('screenshot:history', async (_, { leadId }) => {
    try {
      const result = await screenshotDiffTool.getHistory(leadId)
      return result
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })
}
