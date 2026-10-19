import { ipcMain } from 'electron'
import {
  calculateHealthScore,
  calculateAllHealthScores,
  getHealthScore,
  getChurnRisks,
  getHealthTrend,
  sendNPSSurvey,
  getNPSSurveys,
  recordNPSScore,
  getHealthStats
} from '../services/customer-health'
import {
  checkDomainHealth,
  getSendingDomains,
  runDomainHealthCheck
} from '../services/domain-health'

export function setupHealthHandlers() {
  const ALL_CHANNELS = [
    'health:getScore',
    'health:listScores',
    'health:getTrend',
    'health:getChurnRisks',
    'health:surveySend',
    'health:surveyAnswers',
    'health:getStats'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('health:getScore', async (_, { leadId }) => {
    try {
      const score = getHealthScore(leadId) || (await calculateHealthScore(leadId))
      return { success: true, score }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:listScores', async (_, { limit }) => {
    try {
      await calculateAllHealthScores()
      const { getHealthScore } = await import('../services/customer-health')
      const allLeads = (await import('../db/schema')).leads
      const { db } = await import('../db/client')
      const leads = await db.select().from(allLeads).all()
      const scores: any[] = []
      for (const lead of leads.slice(0, limit || 50)) {
        const score = getHealthScore(lead.id) || (await calculateHealthScore(lead.id))
        scores.push(score)
      }
      return { success: true, scores }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:getTrend', async (_, { leadId, days }) => {
    try {
      const { leads } = await import('../db/schema')
      const { db } = await import('../db/client')
      const { eq } = await import('drizzle-orm')
      const leadData = (await db.select().from(leads).where(eq(leads.id, leadId)))[0]
      const trend = getHealthTrend(leadId, leadData)
      return { success: true, trend }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:getChurnRisks', async (_, { limit }) => {
    try {
      const risks = getChurnRisks(limit || 50)
      return { success: true, risks }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:surveySend', async (_, { leadId, template }) => {
    try {
      const survey = await sendNPSSurvey(leadId, template)
      return { success: true, survey }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:surveyAnswers', async (_, { leadId }) => {
    try {
      const surveys = getNPSSurveys(leadId)
      return { success: true, surveys }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:recordScore', async (_, { surveyId, score, feedback }) => {
    try {
      const success = await recordNPSScore(surveyId, score, feedback)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:getStats', async () => {
    try {
      const stats = await getHealthStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  // Domain Health
  ipcMain.handle('health:checkWebsite', async (_, { url }) => {
    try {
      const report = await checkDomainHealth(url)
      return { success: true, report }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('health:checkMultipleLeads', async (_, { leadIds }) => {
    try {
      const leadsTable = await import('../db/schema').then((m) => m.leads)
      const { db } = await import('../db/client')
      const { eq } = await import('drizzle-orm')

      const results: any[] = []
      for (const id of leadIds || []) {
        const lead = (await db.select().from(leadsTable).where(eq(leadsTable.id, id)))[0]
        if (!lead || !lead.website) {
          results.push({ leadId: id, success: false, error: 'No website found' })
          continue
        }
        const report = await checkDomainHealth(lead.website)
        results.push({ leadId: id, success: true, report })
      }
      return { success: true, results }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
