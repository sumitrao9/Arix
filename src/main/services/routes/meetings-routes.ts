export async function handleMeetingsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/meetings' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const { getMeetingNotes } = await import('../meeting-notes')
    const notes = getMeetingNotes(leadId)
    sendResponse(res, 200, { notes })
    return true
  }

  if (pathname === '/api/meetings' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createMeetingNote, saveMeetingNote } = await import('../meeting-notes')
    const note = createMeetingNote(body)
    await saveMeetingNote(note)
    sendResponse(res, 201, { success: true, note })
    return true
  }

  if (pathname.startsWith('/api/meetings/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const meetingId = pathname.split('/')[3]
    const { deleteMeetingNote } = await import('../meeting-notes')
    const success = await deleteMeetingNote(meetingId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/meetings/') && pathname.endsWith('/summary') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const meetingId = pathname.split('/')[3]
    const { generateMeetingSummary } = await import('../meeting-notes')
    const summary = generateMeetingSummary(meetingId)
    sendResponse(res, summary ? 200 : 404, { summary })
    return true
  }

  if (pathname === '/api/meetings/actions' && method === 'GET') {
    const meetingId = url.searchParams.get('meetingId') || undefined
    const leadId = url.searchParams.get('leadId') || undefined
    const { getActionItems } = await import('../meeting-notes')
    const items = getActionItems(meetingId, leadId)
    sendResponse(res, 200, { items })
    return true
  }

  if (pathname === '/api/meetings/actions' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createActionItem, saveActionItem } = await import('../meeting-notes')
    const item = createActionItem(body)
    await saveActionItem(item)
    sendResponse(res, 201, { success: true, item })
    return true
  }

  if (pathname.startsWith('/api/meetings/actions/') && method === 'PATCH') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const actionId = pathname.split('/')[4]
    const body = await readBody(req)
    const { updateActionItemStatus } = await import('../meeting-notes')
    const success = await updateActionItemStatus(actionId, body.status)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/meetings/actions/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const actionId = pathname.split('/')[4]
    const { deleteActionItem } = await import('../meeting-notes')
    const success = await deleteActionItem(actionId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/meetings/stats' && method === 'GET') {
    const { getMeetingStats } = await import('../meeting-notes')
    const stats = await getMeetingStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/meetings/upcoming' && method === 'GET') {
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const { getUpcomingActions } = await import('../meeting-notes')
    const actions = await getUpcomingActions(limit)
    sendResponse(res, 200, { actions })
    return true
  }

  if (pathname === '/api/meetings/overdue' && method === 'GET') {
    const { getOverdueActions } = await import('../meeting-notes')
    const actions = await getOverdueActions()
    sendResponse(res, 200, { actions })
    return true
  }

  if (pathname === '/api/meetings/recent' && method === 'GET') {
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const { getRecentMeetings } = await import('../meeting-notes')
    const meetings = await getRecentMeetings(limit)
    sendResponse(res, 200, { meetings })
    return true
  }

  return false
}
