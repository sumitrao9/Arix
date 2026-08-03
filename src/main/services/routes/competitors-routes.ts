export async function handleCompetitorsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/competitors' && method === 'GET') {
    const { getCompetitors } = await import('../competitor-intelligence')
    const competitors = getCompetitors()
    sendResponse(res, 200, { competitors })
    return true
  }

  if (pathname === '/api/competitors' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createCompetitor, saveCompetitor } = await import('../competitor-intelligence')
    const competitor = createCompetitor(body)
    await saveCompetitor(competitor)
    sendResponse(res, 201, { success: true, competitor })
    return true
  }

  if (pathname.startsWith('/api/competitors/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const competitorId = pathname.split('/')[3]
    const { deleteCompetitor } = await import('../competitor-intelligence')
    const success = await deleteCompetitor(competitorId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/competitors/') && method === 'PUT') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const competitorId = pathname.split('/')[3]
    const body = await readBody(req)
    const { getCompetitors, saveCompetitor } = await import('../competitor-intelligence')
    const list = getCompetitors()
    const competitor = list.find((c) => c.id === competitorId)
    if (!competitor) {
      sendResponse(res, 404, { error: 'Competitor not found' })
      return true
    }
    const updated = { ...competitor, ...body, updatedAt: Date.now() }
    await saveCompetitor(updated)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/competitors/defaults' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { addDefaultCompetitors } = await import('../competitor-intelligence')
    await addDefaultCompetitors()
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/competitors/detect' && method === 'POST') {
    const body = await readBody(req)
    const { detectCompetitorMentions } = await import('../competitor-intelligence')
    const matches = detectCompetitorMentions(body.content, body.competitorId)
    sendResponse(res, 200, { matches })
    return true
  }

  if (pathname === '/api/competitors/scan' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { scanEmailsForCompetitors } = await import('../competitor-intelligence')
    const mentions = await scanEmailsForCompetitors()
    sendResponse(res, 200, { success: true, mentions })
    return true
  }

  if (pathname === '/api/competitors/mentions' && method === 'GET') {
    const competitorId = url.searchParams.get('competitorId') || undefined
    const leadId = url.searchParams.get('leadId') || undefined
    const { getCompetitorMentions, getMentionsForLead } = await import('../competitor-intelligence')
    let mentions: any[] = []
    if (competitorId) mentions = getCompetitorMentions(competitorId)
    else if (leadId) mentions = getMentionsForLead(leadId)
    sendResponse(res, 200, { mentions })
    return true
  }

  if (pathname === '/api/competitors/stats' && method === 'GET') {
    const { getCompetitorStats } = await import('../competitor-intelligence')
    const stats = await getCompetitorStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/competitors/insights' && method === 'GET') {
    const { getAllCompetitorInsights } = await import('../competitor-intelligence')
    const insights = getAllCompetitorInsights()
    sendResponse(res, 200, { insights })
    return true
  }

  if (
    pathname.startsWith('/api/competitors/') &&
    pathname.endsWith('/insight') &&
    method === 'GET'
  ) {
    const competitorId = pathname.split('/')[3]
    const { getCompetitorInsight } = await import('../competitor-intelligence')
    const insight = getCompetitorInsight(competitorId)
    sendResponse(res, insight ? 200 : 404, { insight })
    return true
  }

  return false
}
