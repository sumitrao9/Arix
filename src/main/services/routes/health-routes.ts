export async function handleHealthRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/health' && method === 'GET') {
    sendResponse(res, 200, { status: 'ok', timestamp: Date.now() })
    return true
  }

  if (pathname === '/api/health/website' && method === 'GET') {
    const websiteUrl = url.searchParams.get('url')
    if (!websiteUrl) {
      sendResponse(res, 400, { error: 'url parameter is required' })
      return true
    }
    const { HealthService } = await import('../health')
    const result = await HealthService.checkWebsiteHealth(websiteUrl)
    sendResponse(res, 200, result)
    return true
  }

  if (pathname === '/api/health/website/batch' && method === 'POST') {
    const body = await readBody(req)
    const { HealthService } = await import('../health')
    const results = await HealthService.checkMultipleLeadsHealth(body.leads || [])
    sendResponse(res, 200, results)
    return true
  }

  if (pathname === '/api/health/stats' && method === 'GET') {
    const { getHealthStats } = await import('../customer-health')
    const stats = await getHealthStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/health/scores' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const { getHealthScore, calculateAllHealthScores } = await import('../customer-health')
    const scores = leadId
      ? [getHealthScore(leadId)].filter(Boolean)
      : await calculateAllHealthScores()
    sendResponse(res, 200, { scores })
    return true
  }

  if (pathname === '/api/health/record-score' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { recordNPSScore } = await import('../customer-health')
    await recordNPSScore(body.surveyId, body.score, body.feedback)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/health/churn-risks' && method === 'GET') {
    const threshold = parseInt(url.searchParams.get('threshold') || '70')
    const { getChurnRisks } = await import('../customer-health')
    const risks = await getChurnRisks(threshold)
    sendResponse(res, 200, { risks })
    return true
  }

  if (pathname === '/api/health/survey' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { sendNPSSurvey } = await import('../customer-health')
    await sendNPSSurvey(body.leadId, body.template)
    sendResponse(res, 200, { success: true })
    return true
  }

  return false
}
