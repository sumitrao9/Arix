import { ipcMain } from 'electron'
import {
  createDeal,
  saveDeal,
  getDeals,
  getDeal,
  updateDealStage,
  deleteDeal,
  getPipelineView,
  getForecast,
  getWinLossRecords,
  recordWinLoss,
  getPipelineStats,
  getStageConfig,
  getDefaultStages
} from '../services/pipeline-tracker'

export function setupPipelineHandlers() {
  const ALL_CHANNELS = [
    'pipeline:getDeals',
    'pipeline:saveDeal',
    'pipeline:updateDeal',
    'pipeline:deleteDeal',
    'pipeline:getStages',
    'pipeline:forecast',
    'pipeline:winLoss',
    'pipeline:stats',
    'pipeline:getPipelineView'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('pipeline:getDeals', async (_, { leadId }) => {
    try {
      const deals = getDeals(leadId)
      return { success: true, deals }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:saveDeal', async (_, deal) => {
    try {
      const newDeal = createDeal(deal)
      await saveDeal(newDeal)
      return { success: true, deal: newDeal }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:updateDeal', async (_, { dealId, updates }) => {
    try {
      const deal = getDeal(dealId)
      if (!deal) return { success: false, error: 'Deal not found' }
      const updated = { ...deal, ...updates, updatedAt: Date.now() }
      await saveDeal(updated)
      return { success: true, deal: updated }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:deleteDeal', async (_, { dealId }) => {
    try {
      const success = await deleteDeal(dealId)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:getStages', async () => {
    try {
      const stages = getDefaultStages()
      return { success: true, stages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:forecast', async (_, { options }) => {
    try {
      const forecast = await getForecast(options)
      return { success: true, forecast }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:winLoss', async () => {
    try {
      const records = await getWinLossRecords()
      return { success: true, records }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:stats', async () => {
    try {
      const stats = await getPipelineStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:updateStage', async (_, { dealId, stage, probability }) => {
    try {
      const success = await updateDealStage(dealId, stage, probability)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:getStageConfig', async (_, { stage }) => {
    try {
      const config = getStageConfig(stage)
      return { success: !!config, config }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:recordWinLoss', async (_, { dealId, outcome, reason, dealValue }) => {
    try {
      const entry = await recordWinLoss(dealId, outcome, reason, dealValue)
      return { success: true, entry }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pipeline:getPipelineView', async () => {
    try {
      const view = getPipelineView()
      return { success: true, view }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
