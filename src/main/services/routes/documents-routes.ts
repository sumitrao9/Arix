export async function handleDocumentsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/documents' && method === 'GET') {
    const { getDocuments } = await import('../document-generation')
    const docs = getDocuments()
    sendResponse(res, 200, { documents: docs })
    return true
  }

  if (pathname === '/api/documents' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { generateDocument } = await import('../document-generation')
    const doc = await generateDocument(body.templateId, body.leadId, body)
    sendResponse(res, 201, { success: true, document: doc })
    return true
  }

  if (pathname.startsWith('/api/documents/') && method === 'GET') {
    const docId = pathname.split('/')[3]
    const { getDocument } = await import('../document-generation')
    const doc = getDocument(docId)
    if (!doc) {
      sendResponse(res, 404, { error: 'Document not found' })
      return true
    }
    sendResponse(res, 200, { document: doc })
    return true
  }

  if (pathname.startsWith('/api/documents/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const docId = pathname.split('/')[3]
    const { deleteDocument } = await import('../document-generation')
    const success = await deleteDocument(docId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/documents/generate' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { generateDocument } = await import('../document-generation')
    const doc = await generateDocument(body.templateId, body.leadId, body)
    sendResponse(res, 201, { success: true, document: doc })
    return true
  }

  if (pathname === '/api/documents/templates' && method === 'GET') {
    const { getDocumentTemplates } = await import('../document-generation')
    const templates = getDocumentTemplates()
    sendResponse(res, 200, { templates })
    return true
  }

  if (pathname === '/api/documents/templates' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createDocumentTemplate, saveDocumentTemplate } = await import('../document-generation')
    const template = createDocumentTemplate(body)
    await saveDocumentTemplate(template)
    sendResponse(res, 201, { success: true, template })
    return true
  }

  if (pathname.startsWith('/api/documents/templates/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const templateId = pathname.split('/')[4]
    const { deleteDocumentTemplate } = await import('../document-generation')
    const success = await deleteDocumentTemplate(templateId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/documents/stats' && method === 'GET') {
    const { getDocStats } = await import('../document-generation')
    const stats = await getDocStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/documents/signature' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { recordSignature } = await import('../document-generation')
    const result = await recordSignature(body.documentId, body.signerName)
    sendResponse(res, result ? 200 : 400, { success: result })
    return true
  }

  if (pathname === '/api/documents/send-signature' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createSignatureRequest } = await import('../document-generation')
    const result = await createSignatureRequest(
      body.documentId,
      body.signerEmail,
      body.signerName,
      body
    )
    sendResponse(res, 200, { success: true, result })
    return true
  }

  if (pathname === '/api/documents/signatures' && method === 'GET') {
    const docId = url.searchParams.get('docId') || ''
    const { getSignatureRequests } = await import('../document-generation')
    const signatures = getSignatureRequests(docId)
    sendResponse(res, 200, { signatures })
    return true
  }

  return false
}
