import { ipcMain } from 'electron'
import { db } from '../../db/client'
import { emailTrackingEvents } from '../../db/schema'
import { eq, desc } from 'drizzle-orm'

export function setupTrackingHandlers(container: any, _db: any) {
  ipcMain.handle('tracking:byLead', async (_, { leadId }) => {
    try {
      const { getLeadTrackingHistory } = await import('../../services/email-tracking')
      const history = await getLeadTrackingHistory(leadId)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:byThread', async (_, { threadId }) => {
    try {
      const events = db
        .select()
        .from(emailTrackingEvents)
        .where(eq(emailTrackingEvents.messageId, threadId))
        .orderBy(desc(emailTrackingEvents.createdAt))
        .all()
      return { success: true, history: events }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:campaignStats', async (_, { accountId }) => {
    try {
      const { getCampaignTrackingStats } = await import('../../services/email-tracking')
      const stats = await getCampaignTrackingStats(accountId || undefined)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:stats', async () => {
    try {
      const { getCampaignTrackingStats } = await import('../../services/email-tracking')
      const stats = await getCampaignTrackingStats(undefined)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:topLinks', async (_, { limit }) => {
    try {
      const { getTopClickedLinks } = await import('../../services/email-tracking')
      const links = await getTopClickedLinks(limit || 20)
      return { success: true, links }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:heatmap', async (_, { days }) => {
    try {
      const { getTrackingHeatmap } = await import('../../services/email-tracking')
      const heatmap = await getTrackingHeatmap(days || 30)
      return { success: true, heatmap }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:engagementProfile', async (_, { leadId }) => {
    try {
      const { getEngagementProfile } = await import('../../services/email-tracking')
      const profile = await getEngagementProfile(leadId)
      return { success: true, profile }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:cleanup', async () => {
    try {
      const { cleanupOldTrackingEvents } = await import('../../services/email-tracking')
      await cleanupOldTrackingEvents()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('tracking:leadHistory', async (_, { leadId }) => {
    try {
      const { getLeadTrackingHistory } = await import('../../services/email-tracking')
      const history = await getLeadTrackingHistory(leadId)
      return { success: true, history }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
