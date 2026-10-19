import { ipcMain } from 'electron'
import {
  createDripCampaign,
  saveDripCampaign,
  getDripCampaigns,
  getDripCampaign,
  deleteDripCampaign,
  updateCampaignStatus,
  enrollLead,
  unenrollLead,
  processPendingEnrollments,
  getEnrollments,
  getDripStats,
  getDripTemplates,
  triggerOnLeadEvent,
  pauseCampaign,
  startCampaign,
  cloneCampaign,
  getCampaignEnrollments
} from '../services/drip-campaigns'

export function setupDripCampaignHandlers() {
  const ALL_CHANNELS = [
    'drip:list',
    'drip:create',
    'drip:update',
    'drip:delete',
    'drip:start',
    'drip:pause',
    'drip:enroll',
    'drip:unenroll',
    'drip:getEnrolled',
    'drip:stats',
    'campaigns:list'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('drip:list', async () => {
    try {
      const campaigns = getDripCampaigns()
      return { success: true, campaigns }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:create', async (_, campaign) => {
    try {
      const newCampaign = createDripCampaign(campaign)
      await saveDripCampaign(newCampaign)
      return { success: true, campaign: newCampaign }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:update', async (_, campaign) => {
    try {
      const success = await saveDripCampaign(campaign)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:delete', async (_, { campaignId }) => {
    try {
      const success = await deleteDripCampaign(campaignId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:start', async (_, { campaignId }) => {
    try {
      const success = await startCampaign(campaignId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:pause', async (_, { campaignId }) => {
    try {
      const success = await pauseCampaign(campaignId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:enroll', async (_, { campaignId, leadIds }) => {
    try {
      const results: Array<{ leadId: string; enrollment: any }> = []
      for (const leadId of leadIds) {
        const enrollment = await enrollLead(campaignId, leadId)
        results.push({ leadId, enrollment })
      }
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:unenroll', async (_, { campaignId, leadId, reason }) => {
    try {
      const success = await unenrollLead(campaignId, leadId, reason)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:getEnrolled', async (_, { campaignId } = {}) => {
    try {
      const enrollments = await getCampaignEnrollments(campaignId)
      return { success: true, enrollments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // Campaigns a given lead is enrolled in, flattened for the Client 360 view.
  ipcMain.handle('campaigns:list', async (_, { leadId } = {}) => {
    try {
      const enrollments = getEnrollments(undefined, leadId)
      const campaigns = enrollments.map((e) => {
        const campaign = getDripCampaign(e.campaignId)
        return {
          id: e.campaignId,
          name: campaign?.name || 'Unknown campaign',
          status: e.status,
          type: 'drip',
          createdAt: e.enrolledAt
        }
      })
      return { success: true, campaigns }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:stats', async (_, { campaignId }) => {
    try {
      const stats = await getDripStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:processQueue', async () => {
    try {
      await processPendingEnrollments()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:getTemplates', async () => {
    try {
      const templates = getDripTemplates()
      return { success: true, templates }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:trigger', async (_, { event, leadId }) => {
    try {
      await triggerOnLeadEvent(event, leadId)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('drip:clone', async (_, { campaignId }) => {
    try {
      const campaign = await cloneCampaign(campaignId)
      return { success: !!campaign, campaign }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
