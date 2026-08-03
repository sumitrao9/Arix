export async function handlePipelineRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/pipeline/deals' && method === 'GET') {
    const { getDeals } = await import('../pipeline-tracker')
    const deals = getDeals()
    sendResponse(res, 200, { deals })
    return true
  }

  if (pathname === '/api/pipeline/deals' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createDeal, saveDeal } = await import('../pipeline-tracker')
    const deal = createDeal(body)
    await saveDeal(deal)
    sendResponse(res, 201, { success: true, deal })
    return true
  }

  if (pathname.startsWith('/api/pipeline/deals/') && method === 'GET') {
    const dealId = pathname.split('/')[4]
    const { getDeal } = await import('../pipeline-tracker')
    const deal = getDeal(dealId)
    if (!deal) {
      sendResponse(res, 404, { error: 'Deal not found' })
      return true
    }
    sendResponse(res, 200, { deal })
    return true
  }

  if (pathname.startsWith('/api/pipeline/deals/') && method === 'PUT') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const dealId = pathname.split('/')[4]
    const body = await readBody(req)
    const { getDeal, saveDeal } = await import('../pipeline-tracker')
    const existing = getDeal(dealId)
    if (!existing) {
      sendResponse(res, 404, { error: 'Deal not found' })
      return true
    }
    const updated = { ...existing, ...body, updatedAt: Date.now() }
    const success = await saveDeal(updated)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/pipeline/deals/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const dealId = pathname.split('/')[4]
    const { deleteDeal } = await import('../pipeline-tracker')
    const success = await deleteDeal(dealId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/pipeline/stages' && method === 'GET') {
    const { getDefaultStages } = await import('../pipeline-tracker')
    const stages = getDefaultStages()
    sendResponse(res, 200, { stages })
    return true
  }

  if (pathname === '/api/pipeline/view' && method === 'GET') {
    const { getPipelineView } = await import('../pipeline-tracker')
    const view = getPipelineView()
    sendResponse(res, 200, { view })
    return true
  }

  if (pathname === '/api/pipeline/stats' && method === 'GET') {
    const { getPipelineStats } = await import('../pipeline-tracker')
    const stats = await getPipelineStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/pipeline/record-win-loss' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { recordWinLoss } = await import('../pipeline-tracker')
    await recordWinLoss(body.dealId, body.won ? 'won' : 'lost', body.reason, body.dealValue)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/pipeline/forecast' && method === 'GET') {
    const { getForecast } = await import('../pipeline-tracker')
    const forecast = await getForecast()
    sendResponse(res, 200, { forecast })
    return true
  }

  if (pathname === '/api/pipeline/win-loss' && method === 'GET') {
    const { getWinLossRecords } = await import('../pipeline-tracker')
    const data = await getWinLossRecords()
    sendResponse(res, 200, { data })
    return true
  }

  return false
}
