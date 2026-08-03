import { db } from '../../db/client'
import { leads } from '../../db/schema'

export async function handleRevenueRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/revenue/save' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const forecast = await readBody(req)
    const { saveForecast } = await import('../revenue-forecasting')
    await saveForecast(forecast)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/revenue/historical' && method === 'GET') {
    const limit = parseInt(url.searchParams.get('limit') || '12')
    const { getHistoricalForecasts } = await import('../revenue-forecasting')
    const forecasts = await getHistoricalForecasts(limit)
    sendResponse(res, 200, { forecasts })
    return true
  }

  if (pathname === '/api/revenue/forecast' && method === 'GET') {
    const period = (url.searchParams.get('period') || 'month') as any
    const { calculateRevenueForecast } = await import('../revenue-forecasting')
    const forecast = calculateRevenueForecast({ period })
    sendResponse(res, 200, forecast)
    return true
  }

  if (pathname === '/api/revenue/by-month' && method === 'GET') {
    const months = parseInt(url.searchParams.get('months') || '6')
    const { getRevenueByMonth } = await import('../revenue-forecasting')
    const allLeads = await db.select().from(leads).all()
    const byMonth = getRevenueByMonth(allLeads, months)
    sendResponse(res, 200, { byMonth })
    return true
  }

  if (pathname === '/api/revenue/win-rates' && method === 'GET') {
    const { getWinRateBySource, getAverageDealValue } = await import('../revenue-forecasting')
    const allLeads = await db.select().from(leads).all()
    const sources = [...new Set(allLeads.map((l) => l.leadSource).filter(Boolean))]
    const winRates = sources.map((source) => ({
      source,
      winRate: Math.round(getWinRateBySource(source as string, allLeads) * 100)
    }))
    sendResponse(res, 200, { winRates, avgDealValue: getAverageDealValue(allLeads) })
    return true
  }

  if (pathname === '/api/revenue/velocity' && method === 'GET') {
    const { getPipelineVelocity } = await import('../revenue-forecasting')
    const allLeads = await db.select().from(leads).all()
    const velocity = getPipelineVelocity(allLeads)
    sendResponse(res, 200, velocity)
    return true
  }

  if (pathname === '/api/revenue/targets' && method === 'GET') {
    const { getRevenueTargets } = await import('../revenue-forecasting')
    const targets = await getRevenueTargets()
    sendResponse(res, 200, targets)
    return true
  }

  if (pathname === '/api/revenue/targets' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { setRevenueTargets } = await import('../revenue-forecasting')
    setRevenueTargets(body)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/revenue/record-actual' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { recordActualRevenue } = await import('../revenue-forecasting')
    await recordActualRevenue(body.leadId, body.amount)
    sendResponse(res, 200, { success: true })
    return true
  }

  return false
}
