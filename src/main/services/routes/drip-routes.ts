export async function handleDripRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/drip/campaigns' && method === 'GET') {
    const { getDripCampaigns } = await import('../drip-campaigns')
    const campaigns = getDripCampaigns()
    sendResponse(res, 200, { campaigns })
    return true
  }

  if (pathname === '/api/drip/campaigns' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createDripCampaign, saveDripCampaign } = await import('../drip-campaigns')
    const campaign = createDripCampaign(body)
    await saveDripCampaign(campaign)
    sendResponse(res, 201, { success: true, campaign })
    return true
  }

  if (pathname.startsWith('/api/drip/campaigns/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const campaignId = pathname.split('/')[4]
    const { deleteDripCampaign } = await import('../drip-campaigns')
    const success = await deleteDripCampaign(campaignId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/drip/clone' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { getDripCampaign, saveDripCampaign } = await import('../drip-campaigns')
    const campaign = getDripCampaign(body.sourceId)
    if (!campaign) {
      sendResponse(res, 404, { error: 'Source campaign not found' })
      return true
    }
    const cloned = {
      ...campaign,
      id: `drip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: body.name || `${campaign.name} (Copy)`,
      status: 'draft' as const,
      stats: { totalEnrolled: 0, activeEnrollments: 0, completed: 0, dropped: 0 },
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    const success = await saveDripCampaign(cloned)
    sendResponse(res, success ? 201 : 500, { success, campaign: cloned })
    return true
  }

  if (pathname === '/api/drip/trigger' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { enrollLead } = await import('../drip-campaigns')
    const result = await enrollLead(body.campaignId, body.leadId)
    sendResponse(res, result ? 200 : 400, { success: !!result, result })
    return true
  }

  if (pathname === '/api/drip/process-queue' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { processPendingEnrollments } = await import('../drip-campaigns')
    await processPendingEnrollments()
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/drip/stats' && method === 'GET') {
    const { getDripStats } = await import('../drip-campaigns')
    const stats = await getDripStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/drip/templates' && method === 'GET') {
    const { getDripTemplates } = await import('../drip-campaigns')
    const templates = getDripTemplates()
    sendResponse(res, 200, { templates })
    return true
  }

  return false
}
