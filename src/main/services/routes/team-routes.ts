export async function handleTeamRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/team/members' && method === 'GET') {
    const { getTeamMembers } = await import('../team-assignment')
    const members = getTeamMembers()
    sendResponse(res, 200, { members })
    return true
  }

  if (pathname === '/api/team/members' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createTeamMember, saveTeamMember } = await import('../team-assignment')
    const member = createTeamMember(body)
    await saveTeamMember(member)
    sendResponse(res, 201, { success: true, member })
    return true
  }

  if (pathname.startsWith('/api/team/members/') && method === 'PUT') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const memberId = pathname.split('/')[3]
    const body = await readBody(req)
    const { getTeamMember, saveTeamMember } = await import('../team-assignment')
    const existing = getTeamMember(memberId)
    if (!existing) {
      sendResponse(res, 404, { error: 'Member not found' })
      return true
    }
    const updated = { ...existing, ...body }
    await saveTeamMember(updated)
    sendResponse(res, 200, { success: true, member: updated })
    return true
  }

  if (pathname.startsWith('/api/team/members/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const memberId = pathname.split('/')[3]
    const { deleteTeamMember } = await import('../team-assignment')
    const success = await deleteTeamMember(memberId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/team/rules' && method === 'GET') {
    const { getAssignmentRules } = await import('../team-assignment')
    const rules = getAssignmentRules()
    sendResponse(res, 200, { rules })
    return true
  }

  if (pathname === '/api/team/rules' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createAssignmentRule, saveAssignmentRule } = await import('../team-assignment')
    const rule = createAssignmentRule(body)
    await saveAssignmentRule(rule)
    sendResponse(res, 201, { success: true, rule })
    return true
  }

  if (pathname.startsWith('/api/team/rules/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const ruleId = pathname.split('/')[3]
    const { deleteAssignmentRule } = await import('../team-assignment')
    const success = await deleteAssignmentRule(ruleId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/team/assign' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { assignLead } = await import('../team-assignment')
    const success = await assignLead(body.leadId, body.assignee, body.assignedBy, body.ruleId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/team/auto-assign' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { autoAssignLead } = await import('../team-assignment')
    const assignee = await autoAssignLead(body.leadId, body.strategy)
    sendResponse(res, 200, { success: !!assignee, assignee })
    return true
  }

  if (pathname === '/api/team/reassign' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { reassignLead } = await import('../team-assignment')
    const success = await reassignLead(
      body.leadId,
      body.newAssignee,
      body.reassignedBy,
      body.reason
    )
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/team/handoffs' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const { getHandoffRequests } = await import('../team-assignment')
    const handoffs = getHandoffRequests(leadId)
    sendResponse(res, 200, { handoffs })
    return true
  }

  if (pathname === '/api/team/handoffs' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { requestHandoff } = await import('../team-assignment')
    const request = await requestHandoff(body)
    sendResponse(res, 201, { success: true, request })
    return true
  }

  if (
    pathname.startsWith('/api/team/handoffs/') &&
    pathname.endsWith('/respond') &&
    method === 'POST'
  ) {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const handoffId = pathname.split('/')[3]
    const body = await readBody(req)
    const { respondToHandoff } = await import('../team-assignment')
    const success = await respondToHandoff(handoffId, body.accepted, body.respondedBy)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/team/notes' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const { getInternalNotes } = await import('../team-assignment')
    const notes = getInternalNotes(leadId)
    sendResponse(res, 200, { notes })
    return true
  }

  if (pathname === '/api/team/notes' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { addInternalNote } = await import('../team-assignment')
    const note = await addInternalNote(body)
    sendResponse(res, 201, { success: true, note })
    return true
  }

  if (pathname.startsWith('/api/team/notes/') && pathname.endsWith('/pin') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const noteId = pathname.split('/')[3]
    const { pinNote } = await import('../team-assignment')
    const success = await pinNote(noteId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/team/activity' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const { getActivityFeed } = await import('../team-assignment')
    const activity = getActivityFeed(leadId, limit)
    sendResponse(res, 200, { activity })
    return true
  }

  if (pathname === '/api/team/stats' && method === 'GET') {
    const { getAssignmentStats } = await import('../team-assignment')
    const stats = await getAssignmentStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/team/update-loads' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { updateMemberLoads } = await import('../team-assignment')
    await updateMemberLoads()
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/team/assignment-history' && method === 'GET') {
    const leadId = url.searchParams.get('leadId')
    if (!leadId) {
      sendResponse(res, 400, { error: 'leadId is required' })
      return true
    }
    const { getLeadAssignmentHistory } = await import('../team-assignment')
    const history = await getLeadAssignmentHistory(leadId)
    sendResponse(res, 200, { history })
    return true
  }

  if (
    pathname.startsWith('/api/team/members/') &&
    pathname.endsWith('/workload') &&
    method === 'GET'
  ) {
    const memberId = pathname.split('/')[3]
    const { getMemberWorkload } = await import('../team-assignment')
    const workload = await getMemberWorkload(memberId)
    sendResponse(res, 200, workload)
    return true
  }

  return false
}
