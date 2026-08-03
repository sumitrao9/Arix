export async function handleNurtureRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/nurture/workflows' && method === 'GET') {
    const { getNurtureWorkflows } = await import('../nurture-workflows')
    const workflows = getNurtureWorkflows()
    sendResponse(res, 200, { workflows })
    return true
  }

  if (pathname === '/api/nurture/workflows' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createNurtureWorkflow, saveNurtureWorkflow } = await import('../nurture-workflows')
    const workflow = createNurtureWorkflow(body)
    await saveNurtureWorkflow(workflow)
    sendResponse(res, 201, { success: true, workflow })
    return true
  }

  if (pathname.startsWith('/api/nurture/workflows/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const workflowId = pathname.split('/')[4]
    const { deleteNurtureWorkflow } = await import('../nurture-workflows')
    const success = await deleteNurtureWorkflow(workflowId)
    sendResponse(res, 200, { success })
    return true
  }

  if (
    pathname.startsWith('/api/nurture/workflows/') &&
    pathname.endsWith('/start') &&
    method === 'POST'
  ) {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const workflowId = pathname.split('/')[4]
    const { updateNurtureWorkflowStatus } = await import('../nurture-workflows')
    const success = await updateNurtureWorkflowStatus(workflowId, 'active')
    sendResponse(res, 200, { success })
    return true
  }

  if (
    pathname.startsWith('/api/nurture/workflows/') &&
    pathname.endsWith('/pause') &&
    method === 'POST'
  ) {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const workflowId = pathname.split('/')[4]
    const { updateNurtureWorkflowStatus } = await import('../nurture-workflows')
    const success = await updateNurtureWorkflowStatus(workflowId, 'paused')
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/nurture/enroll' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { enrollLeadInWorkflow } = await import('../nurture-workflows')
    const enrollment = await enrollLeadInWorkflow(body.leadId, body.workflowId)
    sendResponse(res, enrollment ? 201 : 400, { success: !!enrollment, enrollment })
    return true
  }

  if (pathname === '/api/nurture/check-triggers' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { checkNurtureTriggers } = await import('../nurture-workflows')
    await checkNurtureTriggers(body.leadId, body.triggerType, body.data)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/nurture/process-queue' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { processNurtureQueue } = await import('../nurture-workflows')
    await processNurtureQueue()
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/nurture/enrollments' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const workflowId = url.searchParams.get('workflowId') || undefined
    const { getEnrollmentsForLead, getEnrollmentsForWorkflow } =
      await import('../nurture-workflows')
    let enrollments: any[] = []
    if (leadId) enrollments = getEnrollmentsForLead(leadId)
    else if (workflowId) enrollments = getEnrollmentsForWorkflow(workflowId)
    sendResponse(res, 200, { enrollments })
    return true
  }

  if (pathname === '/api/nurture/stats' && method === 'GET') {
    const { getNurtureStats } = await import('../nurture-workflows')
    const stats = await getNurtureStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/nurture/defaults' && method === 'GET') {
    const { getDefaultWorkflows } = await import('../nurture-workflows')
    const workflows = await getDefaultWorkflows()
    sendResponse(res, 200, { workflows })
    return true
  }

  return false
}
