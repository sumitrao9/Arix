import { ipcMain, session } from 'electron'
import { basename } from 'path'
import { db } from '../db/client'
import { browserProfiles, browserExtensions, proxyPool } from '../db/schema'
import { eq as eqDrizzle } from 'drizzle-orm'
import { CaptchaSolver } from '../services/captcha-solver'
import { CookieManager } from '../services/cookie-manager'
import { FingerprintRandomizer } from '../services/fingerprint-randomizer'
import { HeadlessBrowserManager } from '../services/headless-mode'
import { ScraperTemplateManager } from '../services/scraper-template'
import { ScraperValidator } from '../services/scraper-validation'
import { ProxyRotationScheduler, ProxyConfig } from '../services/proxy-rotation'

export function setupBrowserConfigHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'browser:profiles:list',
    'browser:profiles:save',
    'browser:profiles:delete',
    'browser:extensions:list',
    'browser:extensions:save',
    'browser:extensions:delete',
    'proxy:pool:list',
    'proxy:pool:save',
    'proxy:pool:delete',
    'proxy:get-profiles',
    'proxy:check-health',
    'proxy:monitor',
    'captcha:get-balance',
    'captcha:get-config',
    'captcha:save-config',
    'cookie:list',
    'cookie:set',
    'cookie:delete',
    'cookie:import',
    'cookie:export',
    'fingerprint:get',
    'fingerprint:save',
    'headless:get-profiles',
    'headless:save-profile',
    'headless:get-tabs',
    'headless:create-tab',
    'headless:close-tab',
    'headless:scrape',
    'headless:screenshot',
    'scraper:validate',
    'scraper:template:list',
    'scraper:template:save',
    'scraper:template:delete',
    'scraper:template:apply',
    'scraper:template:generate',
    'proxy:set-proxies',
    'proxy:rotate-profile',
    'proxy:mark-failure',
    'proxy:mark-success',
    'proxy:start-rotation'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  // --- Browser Profiles ---
  ipcMain.handle('browser:profiles:list', async () => {
    return await db.select().from(browserProfiles)
  })

  ipcMain.handle('browser:profiles:save', async (_, profile: any) => {
    const id = profile.id || `bp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (profile.id) {
      await db
        .update(browserProfiles)
        .set({ ...profile, updatedAt: now })
        .where(eqDrizzle(browserProfiles.id, profile.id))
    } else {
      await db.insert(browserProfiles).values({
        id,
        ...profile,
        createdAt: now,
        updatedAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('browser:profiles:delete', async (_, { id }) => {
    await db.delete(browserProfiles).where(eqDrizzle(browserProfiles.id, id))
    return { success: true }
  })

  // --- Browser Extensions ---
  ipcMain.handle('browser:extensions:list', async () => {
    return await db.select().from(browserExtensions)
  })

  ipcMain.handle('browser:extensions:save', async (_, ext: any) => {
    const id = ext.id || `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (ext.id) {
      await db
        .update(browserExtensions)
        .set({ ...ext })
        .where(eqDrizzle(browserExtensions.id, ext.id))
    } else {
      await db.insert(browserExtensions).values({
        id,
        ...ext,
        createdAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('browser:extensions:delete', async (_, { id }) => {
    await db.delete(browserExtensions).where(eqDrizzle(browserExtensions.id, id))
    return { success: true }
  })

  // --- Proxy Pool ---
  ipcMain.handle('proxy:pool:list', async () => {
    return await db.select().from(proxyPool)
  })

  ipcMain.handle('proxy:pool:save', async (_, proxy: any) => {
    const id = proxy.id || `px-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()
    if (proxy.id) {
      await db
        .update(proxyPool)
        .set({ ...proxy, lastCheckedAt: now })
        .where(eqDrizzle(proxyPool.id, proxy.id))
    } else {
      await db.insert(proxyPool).values({
        id,
        ...proxy,
        lastCheckedAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('proxy:pool:delete', async (_, { id }) => {
    await db.delete(proxyPool).where(eqDrizzle(proxyPool.id, id))
    return { success: true }
  })

  // --- Proxy Profiles (used by HeadlessSettings, ProxyHealthMonitor) ---
  ipcMain.handle('proxy:get-profiles', async () => {
    return await db.select().from(proxyPool)
  })

  ipcMain.handle('proxy:check-health', async () => {
    const { proxyHealthMonitor } = await import('../services/proxy-health-monitor')
    const profiles = await db.select().from(proxyPool)
    const monitorProxies = profiles.map((p) => ({
      id: p.id,
      host: p.host,
      port: p.port,
      username: p.username,
      password: p.password
    }))
    proxyHealthMonitor.setProxies(monitorProxies)
    const results = await proxyHealthMonitor.checkAllProxies(monitorProxies)
    const arr = Array.from(results.entries()).map(([key, result]) => ({
      proxy: key,
      ...result
    }))
    return arr
  })

  ipcMain.handle('proxy:monitor', async () => {
    const { proxyHealthMonitor } = await import('../services/proxy-health-monitor')
    return proxyHealthMonitor.getAllHealthStats()
  })

  // --- Proxy Rotation (ProxyRotationScheduler with SessionManager) ---
  const sessionManager = container?.sessionManager
  let rotationScheduler: ProxyRotationScheduler | null = null

  function getRotationScheduler(): ProxyRotationScheduler {
    if (!rotationScheduler) {
      if (!sessionManager) {
        throw new Error('SessionManager is not available for proxy rotation')
      }
      rotationScheduler = new ProxyRotationScheduler(sessionManager)
    }
    return rotationScheduler
  }

  ipcMain.handle(
    'proxy:set-proxies',
    async (_, { profileId, proxies }: { profileId: string; proxies: ProxyConfig[] }) => {
      try {
        const scheduler = getRotationScheduler()
        scheduler.setProxies(profileId, proxies)
        return { success: true, count: proxies.length }
      } catch (e: any) {
        return { success: false, error: e.message }
      }
    }
  )

  ipcMain.handle('proxy:rotate-profile', async (_, { profileId }: { profileId: string }) => {
    try {
      const scheduler = getRotationScheduler()
      const nextProxy = await scheduler.rotateProxy(profileId)
      return { success: true, proxy: nextProxy }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle(
    'proxy:mark-failure',
    async (_, { profileId, proxy }: { profileId: string; proxy: ProxyConfig }) => {
      try {
        const scheduler = getRotationScheduler()
        scheduler.onProxyFailure(profileId, proxy)
        return { success: true }
      } catch (e: any) {
        return { success: false, error: e.message }
      }
    }
  )

  ipcMain.handle(
    'proxy:mark-success',
    async (_, { profileId, proxy }: { profileId: string; proxy: ProxyConfig }) => {
      try {
        const scheduler = getRotationScheduler()
        scheduler.markProxySuccess(profileId, proxy)
        return { success: true }
      } catch (e: any) {
        return { success: false, error: e.message }
      }
    }
  )

  ipcMain.handle(
    'proxy:start-rotation',
    async (_, { profileId, intervalMs }: { profileId: string; intervalMs?: number }) => {
      try {
        const scheduler = getRotationScheduler()
        scheduler.startRotationTimer(profileId, intervalMs)
        return { success: true }
      } catch (e: any) {
        return { success: false, error: e.message }
      }
    }
  )

  // --- Captcha ---
  ipcMain.handle('captcha:get-config', async () => {
    return store.get('captchaConfig', { provider: '2captcha', apiKey: '' })
  })

  ipcMain.handle('captcha:save-config', async (_, { provider, apiKey }) => {
    store.set('captchaConfig', { provider, apiKey })
    const solver = new CaptchaSolver()
    solver.setApiKey(provider, apiKey)
    return { success: true }
  })

  ipcMain.handle('captcha:get-balance', async (_, { provider, apiKey }) => {
    try {
      const solver = new CaptchaSolver()
      solver.setApiKey(provider, apiKey)
      const balance = await solver.getBalance()
      return { success: true, balance }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- Cookie Management ---
  ipcMain.handle('cookie:list', async (_, { profileId, url }) => {
    try {
      const sessionId = profileId && profileId !== 'default' ? `profile-${profileId}` : 'default'
      const targetSession = profileId
        ? session.fromPartition?.(sessionId) || session.defaultSession
        : session.defaultSession
      const manager = new CookieManager(targetSession)
      return await manager.getCookies(url)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('cookie:set', async (_, { profileId, cookie }) => {
    try {
      const sessionId = profileId && profileId !== 'default' ? `profile-${profileId}` : 'default'
      const targetSession = profileId
        ? session.fromPartition?.(sessionId) || session.defaultSession
        : session.defaultSession
      const manager = new CookieManager(targetSession)
      await manager.setCookie(cookie)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('cookie:delete', async (_, { profileId, url, name }) => {
    try {
      const sessionId = profileId && profileId !== 'default' ? `profile-${profileId}` : 'default'
      const targetSession = profileId
        ? session.fromPartition?.(sessionId) || session.defaultSession
        : session.defaultSession
      const manager = new CookieManager(targetSession)
      await manager.deleteCookie(name, undefined, undefined, url)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('cookie:export', async (_, { profileId, url }) => {
    try {
      const sessionId = profileId && profileId !== 'default' ? `profile-${profileId}` : 'default'
      const targetSession = profileId
        ? session.fromPartition?.(sessionId) || session.defaultSession
        : session.defaultSession
      const manager = new CookieManager(targetSession)
      // exportCookies writes a JSON file and returns its path.
      const filePath = await manager.exportCookies(profileId, url)
      return { success: true, path: filePath, filename: basename(filePath), data: filePath }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('cookie:import', async (_, { profileId, data }) => {
    try {
      const sessionId = profileId && profileId !== 'default' ? `profile-${profileId}` : 'default'
      const targetSession = profileId
        ? session.fromPartition?.(sessionId) || session.defaultSession
        : session.defaultSession
      const manager = new CookieManager(targetSession)
      return await manager.importCookies(profileId, data)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- Fingerprint ---
  ipcMain.handle('fingerprint:get', async (_, { profileId }) => {
    try {
      const configs = store.get('fingerprintConfigs', {})
      return configs[profileId] || configs['default'] || null
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('fingerprint:save', async (_, { profileId, config }) => {
    try {
      const configs = store.get('fingerprintConfigs', {})
      configs[profileId] = config
      store.set('fingerprintConfigs', configs)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- Headless Browser ---
  ipcMain.handle('headless:get-profiles', async () => {
    return await db.select().from(browserProfiles)
  })

  ipcMain.handle('headless:save-profile', async (_, { profile }) => {
    const now = Date.now()
    const id = profile.id || `hp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    if (profile.id) {
      await db
        .update(browserProfiles)
        .set({ ...profile, updatedAt: now })
        .where(eqDrizzle(browserProfiles.id, profile.id))
    } else {
      await db.insert(browserProfiles).values({
        id,
        ...profile,
        createdAt: now,
        updatedAt: now
      })
    }
    return { success: true, id }
  })

  ipcMain.handle('headless:get-tabs', async () => {
    const manager = new HeadlessBrowserManager()
    return manager.getActiveTabIds()
  })

  ipcMain.handle('headless:create-tab', async (_, { url, profileId }) => {
    const manager = new HeadlessBrowserManager()
    const tabId = await manager.createHeadlessTab(url, profileId || 'headless')
    return { success: true, tabId }
  })

  ipcMain.handle('headless:close-tab', async (_, { tabId }) => {
    const manager = new HeadlessBrowserManager()
    await manager.closeTab(tabId)
    return { success: true }
  })

  ipcMain.handle('headless:scrape', async (_, { url, profileId }) => {
    const manager = new HeadlessBrowserManager()
    try {
      const tabId = await manager.createHeadlessTab(url, profileId || 'headless')
      await manager.waitForLoad(tabId, url)
      const data = await manager.scrape(tabId)
      await manager.closeTab(tabId)
      return { success: true, data }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // Accepts either an existing tabId (screenshot that tab in place) or a url
  // (open a throwaway headless tab, capture, close). Returns a bare filesystem
  // path -- callers add their own file:// prefix.
  ipcMain.handle('headless:screenshot', async (_, { url, profileId, tabId } = {}) => {
    const manager = new HeadlessBrowserManager()
    try {
      let targetTab = tabId
      let ephemeral = false
      if (!targetTab) {
        if (!url) return { success: false, error: 'Either tabId or url is required' }
        targetTab = await manager.createHeadlessTab(url, profileId || 'headless')
        ephemeral = true
        await manager.waitForLoad(targetTab, url)
      }
      const filePath = await manager.captureScreenshot(targetTab)
      if (ephemeral) await manager.closeTab(targetTab)
      return { success: true, path: filePath, filename: basename(filePath) }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- Scraper Templates ---
  ipcMain.handle('scraper:template:list', async () => {
    const manager = new ScraperTemplateManager()
    return await manager.listTemplates()
  })

  ipcMain.handle('scraper:template:save', async (_, templateData) => {
    try {
      const manager = new ScraperTemplateManager()
      const id = await manager.saveTemplate(templateData)
      return { success: true, id }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('scraper:template:delete', async (_, { id }) => {
    try {
      const manager = new ScraperTemplateManager()
      await manager.deleteTemplate(id)
      return { success: true }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('scraper:template:apply', async (_, { tabId, templateId }) => {
    try {
      const manager = new ScraperTemplateManager()
      const template = await manager.getTemplate(templateId)
      if (!template) return { success: false, error: 'Template not found' }
      const view = container?.tabManager?.views?.get(tabId)
      if (!view) return { success: false, error: 'Tab not found' }
      const data = await manager.applyTemplate(view.webContents, template)
      return { success: true, data }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  ipcMain.handle('scraper:template:generate', async (_, { tabId, url }) => {
    try {
      const manager = new ScraperTemplateManager()
      const view = container?.tabManager?.views?.get(tabId)
      if (!view) return { success: false, error: 'Tab not found' }
      const template = await manager.generateFromUrl(
        view.webContents,
        url || view.webContents.getURL()
      )
      return { success: true, template }
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })

  // --- Scraper Validation ---
  ipcMain.handle('scraper:validate', async (_, { rows }) => {
    try {
      const validator = new ScraperValidator()
      return await validator.validateBatch(rows)
    } catch (e: any) {
      return { success: false, error: e.message }
    }
  })
}
