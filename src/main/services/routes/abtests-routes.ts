export async function handleABTestsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/abtests' && method === 'GET') {
    const { getABTests } = await import('../ab-testing')
    const tests = getABTests()
    sendResponse(res, 200, { tests })
    return true
  }

  if (pathname === '/api/abtests' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createABTest, saveABTest } = await import('../ab-testing')
    const test = createABTest(body)
    await saveABTest(test)
    sendResponse(res, 201, { success: true, test })
    return true
  }

  if (pathname.startsWith('/api/abtests/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const testId = pathname.split('/')[3]
    const { deleteABTest } = await import('../ab-testing')
    const success = await deleteABTest(testId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/start') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const testId = pathname.split('/')[3]
    const { startABTest } = await import('../ab-testing')
    const success = await startABTest(testId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/pause') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const testId = pathname.split('/')[3]
    const { pauseABTest } = await import('../ab-testing')
    const success = await pauseABTest(testId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/complete') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const testId = pathname.split('/')[3]
    const { completeABTest } = await import('../ab-testing')
    const success = await completeABTest(testId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/results') && method === 'GET') {
    const testId = pathname.split('/')[3]
    const { getABTestResults } = await import('../ab-testing')
    const results = getABTestResults(testId)
    sendResponse(res, 200, { results })
    return true
  }

  if (pathname.startsWith('/api/abtests/') && pathname.endsWith('/event') && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const testId = pathname.split('/')[3]
    const body = await readBody(req)
    const { recordABTestEvent } = await import('../ab-testing')
    recordABTestEvent(testId, body.variantId, body.event)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (
    pathname.startsWith('/api/abtests/') &&
    pathname.endsWith('/next-variant') &&
    method === 'GET'
  ) {
    const testId = pathname.split('/')[3]
    const { getABTest, getNextVariant } = await import('../ab-testing')
    const test = getABTest(testId)
    const variant = test ? getNextVariant(test) : undefined
    sendResponse(res, variant ? 200 : 404, { variant })
    return true
  }

  if (pathname === '/api/abtests/stats' && method === 'GET') {
    const { getABTestStats } = await import('../ab-testing')
    const stats = await getABTestStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/abtests/history' && method === 'GET') {
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const { getABTestHistory } = await import('../ab-testing')
    const history = await getABTestHistory(limit)
    sendResponse(res, 200, { history })
    return true
  }

  return false
}
