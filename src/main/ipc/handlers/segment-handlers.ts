import { ipcMain } from 'electron'
import { db } from '../../db/client'
import { leads } from '../../db/schema'
import { eq } from 'drizzle-orm'

export function setupSegmentHandlers(container: any, _db: any) {
  ipcMain.handle('segment:list', async () => {
    try {
      const { getSegments } = await import('../../services/segmentation-engine')
      const segments = getSegments()
      return { success: true, segments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:create', async (_, body) => {
    try {
      const { createSegment, saveSegment } = await import('../../services/segmentation-engine')
      const segment = createSegment(body)
      await saveSegment(segment)
      return { success: true, segment }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:update', async (_, body) => {
    try {
      const { getSegment, saveSegment } = await import('../../services/segmentation-engine')
      const segment = getSegment(body.id)
      if (!segment) return { success: false, error: 'Segment not found' }
      const updated = { ...segment, ...body, updatedAt: Date.now() }
      const success = await saveSegment(updated)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:delete', async (_, { id }) => {
    try {
      const { deleteSegment } = await import('../../services/segmentation-engine')
      const success = await deleteSegment(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:get', async (_, { id }) => {
    try {
      const { getSegment } = await import('../../services/segmentation-engine')
      const segment = getSegment(id)
      return { success: true, segment }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:evaluate', async (_, { segmentId, leadId }) => {
    try {
      const { getSegment, evaluateRule } = await import('../../services/segmentation-engine')
      const segment = getSegment(segmentId)
      if (!segment) return { success: false, error: 'Segment not found' }
      const lead = db.select().from(leads).where(eq(leads.id, leadId)).get()
      const result = lead ? evaluateRule(lead, segment.rules) : false
      return { success: true, result }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getDefaults', async () => {
    try {
      const { getDefaultSegments } = await import('../../services/segmentation-engine')
      const defaults = await getDefaultSegments()
      return { success: true, defaults }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:refresh', async () => {
    try {
      const { refreshAllSegments } = await import('../../services/segmentation-engine')
      await refreshAllSegments()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getStats', async () => {
    try {
      const { getSegmentStats } = await import('../../services/segmentation-engine')
      const stats = await getSegmentStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getMembers', async (_, { segmentId }) => {
    try {
      const { getSegmentMembers } = await import('../../services/segmentation-engine')
      const members = await getSegmentMembers(segmentId)
      return { success: true, members }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getSmartLists', async () => {
    try {
      const { getSmartLists } = await import('../../services/segmentation-engine')
      const lists = getSmartLists()
      return { success: true, lists }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:getSmartListMembers', async (_, { listId }) => {
    try {
      const { getSmartListMembers } = await import('../../services/segmentation-engine')
      const members = await getSmartListMembers(listId)
      return { success: true, members }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('segment:createSmartList', async (_, body) => {
    try {
      const { createSmartList, saveSmartList } = await import('../../services/segmentation-engine')
      const list = createSmartList(body)
      await saveSmartList(list)
      return { success: true, list }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
