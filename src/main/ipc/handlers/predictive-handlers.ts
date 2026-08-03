import { ipcMain } from 'electron'

export function setupPredictiveHandlers(container: any, db: any) {
  ipcMain.handle('predictive:scoreLead', async (_, { leadId }) => {
    try {
      const { calculatePredictiveScore } = await import('../../services/predictive-scoring')
      const score = calculatePredictiveScore(leadId)
      return { success: !!score, score }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:batchScore', async (_, { leadIds }) => {
    try {
      const { batchCalculatePredictiveScores } = await import('../../services/predictive-scoring')
      const scores = await batchCalculatePredictiveScores(leadIds || [])
      return { success: true, scores }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:hotLeads', async (_, { threshold }) => {
    try {
      const { getHotLeads } = await import('../../services/predictive-scoring')
      const leads = await getHotLeads(threshold || 70)
      return { success: true, leads }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:nurtureLeads', async () => {
    try {
      const { getLeadsToNurture } = await import('../../services/predictive-scoring')
      const leads = await getLeadsToNurture()
      return { success: true, leads }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:patterns', async () => {
    try {
      const { getConversionPatterns } = await import('../../services/predictive-scoring')
      const patterns = getConversionPatterns()
      return { success: true, patterns }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:accuracy', async () => {
    try {
      const { getPredictionAccuracy } = await import('../../services/predictive-scoring')
      const accuracy = await getPredictionAccuracy()
      return { success: true, accuracy }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle(
    'predictive:recordAccuracy',
    async (_, { leadId, predictedScore, actualStatus }) => {
      try {
        const { recordPredictionAccuracy } = await import('../../services/predictive-scoring')
        await recordPredictionAccuracy(leadId, predictedScore, actualStatus)
        return { success: true }
      } catch (err: any) {
        return { success: false, error: err.message }
      }
    }
  )

  ipcMain.handle('predictive:trend', async (_, { days }) => {
    try {
      const { getLeadScoringTrend } = await import('../../services/predictive-scoring')
      const trend = await getLeadScoringTrend(days || 30)
      return { success: true, trend }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:topSources', async () => {
    try {
      const { getTopConversionSources } = await import('../../services/predictive-scoring')
      const sources = await getTopConversionSources()
      return { success: true, sources }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('predictive:worstSources', async () => {
    try {
      const { getWorstConversionSources } = await import('../../services/predictive-scoring')
      const sources = await getWorstConversionSources()
      return { success: true, sources }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
