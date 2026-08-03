export async function handleAssignmentRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/assignment/owners' && method === 'GET') {
    const { getOwners } = await import('../lead-assignment')
    const owners = getOwners()
    sendResponse(res, 200, { owners })
    return true
  }

  if (pathname === '/api/assignment/owners' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createOwner, saveOwner } = await import('../lead-assignment')
    const owner = createOwner(body)
    await saveOwner(owner)
    sendResponse(res, 201, { success: true, owner })
    return true
  }

  if (pathname.startsWith('/api/assignment/owners/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const ownerId = pathname.split('/')[4]
    const { deleteOwner } = await import('../lead-assignment')
    const success = await deleteOwner(ownerId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/assignment/rules' && method === 'GET') {
    const { getRules } = await import('../lead-assignment')
    const rules = getRules()
    sendResponse(res, 200, { rules })
    return true
  }

  if (pathname === '/api/assignment/rules' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createRule, saveRule } = await import('../lead-assignment')
    const rule = createRule(body)
    await saveRule(rule)
    sendResponse(res, 201, { success: true, rule })
    return true
  }

  if (pathname.startsWith('/api/assignment/rules/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const ruleId = pathname.split('/')[4]
    const { deleteRule } = await import('../lead-assignment')
    const success = await deleteRule(ruleId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/assignment/assign' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { assignLead } = await import('../lead-assignment')
    const result = await assignLead(body.leadId, body.strategy)
    sendResponse(res, 200, result)
    return true
  }

  if (pathname === '/api/assignment/auto-assign' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { autoAssignUnassignedLeads } = await import('../lead-assignment')
    const results = await autoAssignUnassignedLeads(body.strategy)
    const assignedCount = results.filter((r) => r.success).length
    sendResponse(res, 200, { success: true, results, assignedCount })
    return true
  }

  if (pathname === '/api/assignment/stats' && method === 'GET') {
    const { getAssignmentStats } = await import('../lead-assignment')
    const stats = await getAssignmentStats()
    sendResponse(res, 200, stats)
    return true
  }

  return false
}
