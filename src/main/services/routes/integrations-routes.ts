export async function handleIntegrationsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/integrations' && method === 'GET') {
    const { getIntegrations } = await import('../integration-marketplace')
    const integrations = getIntegrations()
    sendResponse(res, 200, { integrations })
    return true
  }

  if (pathname === '/api/integrations/builtins' && method === 'GET') {
    const { BUILT_IN_INTEGRATIONS } = await import('../integration-marketplace')
    sendResponse(res, 200, { integrations: BUILT_IN_INTEGRATIONS })
    return true
  }

  if (pathname === '/api/integrations/sync-configs' && method === 'GET') {
    const { getSyncConfigs } = await import('../integration-marketplace')
    const configs = getSyncConfigs()
    sendResponse(res, 200, { configs })
    return true
  }

  if (pathname === '/api/integrations/sync-configs' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { saveSyncConfig } = await import('../integration-marketplace')
    await saveSyncConfig(body)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/integrations/sync-queue' && method === 'GET') {
    const { getSyncQueue } = await import('../integration-marketplace')
    const queue = getSyncQueue()
    sendResponse(res, 200, { queue })
    return true
  }

  if (pathname === '/api/integrations/sync-queue/process' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { processSyncQueue } = await import('../integration-marketplace')
    const result = await processSyncQueue()
    sendResponse(res, 200, { success: true, result })
    return true
  }

  if (pathname === '/api/integrations/logs' && method === 'GET') {
    const integrationId = url.searchParams.get('integrationId') || undefined
    const { getSyncLogs } = await import('../integration-marketplace')
    const logs = await getSyncLogs(integrationId)
    sendResponse(res, 200, { logs })
    return true
  }

  if (pathname === '/api/integrations/stats' && method === 'GET') {
    const { getIntegrationStats } = await import('../integration-marketplace')
    const stats = await getIntegrationStats()
    sendResponse(res, 200, stats)
    return true
  }

  return false
}
