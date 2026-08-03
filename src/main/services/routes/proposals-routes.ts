export async function handleProposalsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/proposals' && method === 'GET') {
    const { getProposals } = await import('../proposal-builder')
    const proposals = getProposals()
    sendResponse(res, 200, { proposals })
    return true
  }

  if (pathname === '/api/proposals' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createProposal, saveProposal } = await import('../proposal-builder')
    const proposal = createProposal(body)
    await saveProposal(proposal)
    sendResponse(res, 201, { success: true, proposal })
    return true
  }

  if (pathname.startsWith('/api/proposals/') && method === 'GET') {
    const proposalId = pathname.split('/')[3]
    const { getProposal } = await import('../proposal-builder')
    const proposal = getProposal(proposalId)
    if (!proposal) {
      sendResponse(res, 404, { error: 'Proposal not found' })
      return true
    }
    sendResponse(res, 200, { proposal })
    return true
  }

  if (pathname.startsWith('/api/proposals/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const proposalId = pathname.split('/')[3]
    const { deleteProposal } = await import('../proposal-builder')
    const success = await deleteProposal(proposalId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/proposals/calculate' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { calculateProposalPricing } = await import('../proposal-builder')
    const result = await calculateProposalPricing(body.basePrice, body.rules || [], body.quantity)
    sendResponse(res, 200, { success: true, result })
    return true
  }

  if (pathname === '/api/proposals/templates' && method === 'GET') {
    const { getProposalTemplates } = await import('../proposal-builder')
    const templates = getProposalTemplates()
    sendResponse(res, 200, { templates })
    return true
  }

  if (pathname === '/api/proposals/templates' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createProposalTemplate, saveProposalTemplate } = await import('../proposal-builder')
    const template = createProposalTemplate(body)
    await saveProposalTemplate(template)
    sendResponse(res, 201, { success: true, template })
    return true
  }

  if (pathname.startsWith('/api/proposals/templates/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const templateId = pathname.split('/')[4]
    const { deleteProposalTemplate } = await import('../proposal-builder')
    const success = await deleteProposalTemplate(templateId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/proposals/defaults' && method === 'GET') {
    const { getDefaultTemplates } = await import('../proposal-builder')
    const defaults = await getDefaultTemplates()
    sendResponse(res, 200, { defaults })
    return true
  }

  if (pathname === '/api/proposals/stats' && method === 'GET') {
    const { getProposalStats } = await import('../proposal-builder')
    const stats = await getProposalStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/proposals/updateStatus' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { updateProposalStatus } = await import('../proposal-builder')
    const success = await updateProposalStatus(body.proposalId, body.status)
    sendResponse(res, 200, { success })
    return true
  }

  return false
}
