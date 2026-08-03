import { ipcMain } from 'electron'
import { db } from '../db/client'
import {
  browserProfiles,
  browserExtensions,
  proxyPool
} from '../db/schema'
import { eq as eqDrizzle } from 'drizzle-orm'
import { randomUUID } from 'crypto'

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
    'proxy:pool:delete'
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
}
