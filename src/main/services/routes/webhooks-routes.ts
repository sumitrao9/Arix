export async function handleWebhooksRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/webhooks' && method === 'GET') {
    const { getWebhookEndpoints } = await import('../webhooks')
    const endpoints = getWebhookEndpoints()
    sendResponse(res, 200, { endpoints })
    return true
  }

  if (pathname === '/api/webhooks' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createWebhookEndpoint, saveWebhookEndpoint } = await import('../webhooks')
    const endpoint = createWebhookEndpoint(body)
    await saveWebhookEndpoint(endpoint)
    sendResponse(res, 201, { success: true, endpoint })
    return true
  }

  if (pathname.startsWith('/api/webhooks/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const endpointId = pathname.split('/')[3]
    const { deleteWebhookEndpoint } = await import('../webhooks')
    const success = await deleteWebhookEndpoint(endpointId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/webhooks/') && pathname.endsWith('/test') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const endpointId = pathname.split('/')[3]
    const { testWebhook } = await import('../webhooks')
    const log = await testWebhook(endpointId)
    sendResponse(res, log.success ? 200 : 400, { success: log.success, log })
    return true
  }

  if (pathname === '/api/webhooks/logs' && method === 'GET') {
    const endpointId = url.searchParams.get('endpointId') || undefined
    const limit = parseInt(url.searchParams.get('limit') || '100')
    const { getWebhookLogs } = await import('../webhooks')
    const logs = await getWebhookLogs(endpointId, limit)
    sendResponse(res, 200, { logs })
    return true
  }

  if (pathname === '/api/webhooks/stats' && method === 'GET') {
    const { getWebhookStats } = await import('../webhooks')
    const stats = await getWebhookStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/webhooks/zapier-templates' && method === 'GET') {
    const { getZapierTemplates } = await import('../webhooks')
    const templates = getZapierTemplates()
    sendResponse(res, 200, { templates })
    return true
  }

  if (pathname === '/api/webhooks/zapier' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createZapierWebhook } = await import('../webhooks')
    const endpoint = await createZapierWebhook(body.zapierHookId, body.events)
    sendResponse(res, 201, { success: true, endpoint })
    return true
  }

  if (pathname === '/api/webhooks/events' && method === 'GET') {
    const { getWebhookEventCategories } = await import('../webhooks')
    const categories = getWebhookEventCategories()
    sendResponse(res, 200, { categories })
    return true
  }

  if (pathname === '/api/webhooks/update' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { getWebhookEndpoint, saveWebhookEndpoint } = await import('../webhooks')
    const endpoint = getWebhookEndpoint(body.id)
    if (!endpoint) {
      sendResponse(res, 404, { error: 'Webhook not found' })
      return true
    }
    const updated = { ...endpoint, ...body, updatedAt: Date.now() }
    const success = await saveWebhookEndpoint(updated)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/webhooks/trigger' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { triggerWebhook } = await import('../webhooks')
    const result = await triggerWebhook(body.endpointId, body.payload)
    sendResponse(res, 200, { success: true, result })
    return true
  }

  return false
}
