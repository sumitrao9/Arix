export async function handleFollowupRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/followup/suggestions' && method === 'GET') {
    const leadId = url.searchParams.get('leadId')
    if (!leadId) {
      sendResponse(res, 400, { error: 'leadId is required' })
      return true
    }
    const { getFollowUpSuggestionsForLead } = await import('../follow-up-suggestions')
    const suggestions = await getFollowUpSuggestionsForLead(leadId)
    sendResponse(res, 200, { suggestions })
    return true
  }

  if (pathname === '/api/followup/top-actions' && method === 'GET') {
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const { getTopSuggestedActions } = await import('../follow-up-suggestions')
    const actions = await getTopSuggestedActions(limit)
    sendResponse(res, 200, { actions })
    return true
  }

  if (
    pathname.startsWith('/api/followup/suggestions/') &&
    method === 'POST' &&
    pathname.endsWith('/complete')
  ) {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const suggestionId = pathname.split('/')[4]
    const { markSuggestionCompleted } = await import('../follow-up-suggestions')
    const success = await markSuggestionCompleted(suggestionId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/followup/stats' && method === 'GET') {
    const { getFollowUpStats } = await import('../follow-up-suggestions')
    const stats = await getFollowUpStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/followup/rules' && method === 'GET') {
    const { getFollowUpRules } = await import('../follow-up-suggestions')
    const rules = getFollowUpRules()
    sendResponse(res, 200, { rules })
    return true
  }

  return false
}
