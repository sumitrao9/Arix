export async function handleComplianceRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/compliance/consent' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { recordConsent } = await import('../compliance')
    const record = recordConsent(body)
    sendResponse(res, 201, { success: true, record })
    return true
  }

  if (pathname === '/api/compliance/consent/check' && method === 'GET') {
    const email = url.searchParams.get('email') || ''
    const phone = url.searchParams.get('phone') || undefined
    const consentTypes = (url.searchParams.get('types') || 'email_marketing').split(',')
    const { checkConsent } = await import('../compliance')
    const records = await checkConsent(email, phone || undefined, consentTypes as any)
    const hasConsent = records.some(
      (r) => r.status === 'granted' && (!r.expiresAt || r.expiresAt > Date.now())
    )
    sendResponse(res, 200, { hasConsent, records })
    return true
  }

  if (pathname === '/api/compliance/consent/withdraw' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { withdrawConsent } = await import('../compliance')
    const record = await withdrawConsent(body.leadId, body.consentType)
    sendResponse(res, record ? 200 : 404, { success: !!record, record })
    return true
  }

  if (pathname === '/api/compliance/dsr' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createDataSubjectRequest } = await import('../compliance')
    const request = await createDataSubjectRequest(body)
    sendResponse(res, 201, { success: true, request })
    return true
  }

  if (
    pathname.startsWith('/api/compliance/dsr/') &&
    method === 'POST' &&
    pathname.endsWith('/process')
  ) {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const requestId = pathname.split('/')[4]
    const { processDataSubjectRequest } = await import('../compliance')
    const request = await processDataSubjectRequest(requestId)
    sendResponse(res, request ? 200 : 404, { success: !!request, request })
    return true
  }

  if (pathname === '/api/compliance/dsr' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || undefined
    const { getDataSubjectRequests } = await import('../compliance')
    const requests = await getDataSubjectRequests(leadId)
    sendResponse(res, 200, { requests })
    return true
  }

  if (pathname === '/api/compliance/check' && method === 'GET') {
    const framework = (url.searchParams.get('framework') || 'GDPR') as any
    const { runComplianceCheck } = await import('../compliance')
    const report = await runComplianceCheck(framework)
    sendResponse(res, 200, report)
    return true
  }

  if (pathname === '/api/compliance/consent-text' && method === 'GET') {
    const consentType = (url.searchParams.get('type') || 'email_marketing') as any
    const framework = (url.searchParams.get('framework') || 'GDPR') as any
    const { generateConsentText } = await import('../compliance')
    const text = generateConsentText(consentType, framework)
    sendResponse(res, 200, { text })
    return true
  }

  if (pathname === '/api/compliance/consent-records' && method === 'GET') {
    const { getConsentRecords } = await import('../compliance')
    const records = await getConsentRecords()
    sendResponse(res, 200, { records })
    return true
  }

  return false
}
