import { ipcMain } from 'electron'
import { db } from '../../db/client'
import { leads } from '../../db/schema'

export function setupRevenueHandlers(container: any, _db: any) {
  ipcMain.handle('revenue:save', async (_, body) => {
    try {
      const { saveForecast } = await import('../../services/revenue-forecasting')
      await saveForecast(body)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:historical', async () => {
    try {
      const { getHistoricalForecasts } = await import('../../services/revenue-forecasting')
      const revenue = await getHistoricalForecasts(12)
      return { success: true, revenue }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:forecast', async () => {
    try {
      const { calculateRevenueForecast } = await import('../../services/revenue-forecasting')
      const forecast = calculateRevenueForecast({ period: 'month' })
      return { success: true, forecast }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:byMonth', async () => {
    try {
      const { getRevenueByMonth } = await import('../../services/revenue-forecasting')
      const allLeads = await db.select().from(leads).all()
      const data = getRevenueByMonth(allLeads, 6)
      return { success: true, data }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:targets', async () => {
    try {
      const { getRevenueTargets } = await import('../../services/revenue-forecasting')
      const targets = await getRevenueTargets()
      return { success: true, targets }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:setTargets', async (_, body) => {
    try {
      const { setRevenueTargets } = await import('../../services/revenue-forecasting')
      setRevenueTargets(body)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:recordActual', async (_, body) => {
    try {
      const { recordActualRevenue } = await import('../../services/revenue-forecasting')
      await recordActualRevenue(body.leadId, body.amount)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:saveForecast', async (_, body) => {
    try {
      const { saveForecast } = await import('../../services/revenue-forecasting')
      await saveForecast(body)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:velocity', async () => {
    try {
      const { getPipelineVelocity } = await import('../../services/revenue-forecasting')
      const allLeads = await db.select().from(leads).all()
      const velocity = getPipelineVelocity(allLeads)
      return { success: true, velocity }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('revenue:winRates', async () => {
    try {
      const { getWinRateBySource, getAverageDealValue } =
        await import('../../services/revenue-forecasting')
      const allLeads = await db.select().from(leads).all()
      const sources = [...new Set(allLeads.map((l) => l.leadSource).filter(Boolean))]
      const winRates = sources.map((source) => ({
        source,
        winRate: Math.round(getWinRateBySource(source as string, allLeads) * 100)
      }))
      return { success: true, rates: { winRates, avgDealValue: getAverageDealValue(allLeads) } }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
