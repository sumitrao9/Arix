export async function handleCustomFieldsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/custom-fields' && method === 'GET') {
    const entityType = (url.searchParams.get('entityType') as any) || undefined
    const { getCustomFields } = await import('../custom-fields')
    const fields = getCustomFields(entityType)
    sendResponse(res, 200, { fields })
    return true
  }

  if (pathname === '/api/custom-fields' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createCustomField, saveCustomField } = await import('../custom-fields')
    const field = createCustomField(body)
    await saveCustomField(field)
    sendResponse(res, 201, { success: true, field })
    return true
  }

  if (pathname.startsWith('/api/custom-fields/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const fieldId = pathname.split('/')[3]
    const { deleteCustomField } = await import('../custom-fields')
    const success = await deleteCustomField(fieldId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/custom-fields/schema' && method === 'GET') {
    const entityType = (url.searchParams.get('entityType') as any) || 'lead'
    const { getFieldSchema } = await import('../custom-fields')
    const schema = await getFieldSchema(entityType)
    sendResponse(res, 200, { schema })
    return true
  }

  if (pathname === '/api/custom-fields/validate' && method === 'POST') {
    const body = await readBody(req)
    const { validateEntityFields } = await import('../custom-fields')
    const result = await validateEntityFields(body.entityType, body.data)
    sendResponse(res, result.valid ? 200 : 400, result)
    return true
  }

  if (pathname === '/api/custom-fields/set-value' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { setCustomFieldValue } = await import('../custom-fields')
    const result = await setCustomFieldValue(
      body.entityType,
      body.entityId,
      body.fieldId,
      body.value
    )
    sendResponse(res, result.valid ? 200 : 400, result)
    return true
  }

  if (pathname === '/api/custom-fields/values' && method === 'GET') {
    const entityType = (url.searchParams.get('entityType') as any) || 'lead'
    const entityId = url.searchParams.get('entityId')
    if (!entityId) {
      sendResponse(res, 400, { error: 'entityId is required' })
      return true
    }
    const { getCustomFieldValues } = await import('../custom-fields')
    const values = getCustomFieldValues(entityType, entityId)
    sendResponse(res, 200, { values })
    return true
  }

  if (pathname === '/api/custom-fields/reorder' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { reorderFields } = await import('../custom-fields')
    const success = await reorderFields(body.entityType, body.fieldIds)
    sendResponse(res, 200, { success })
    return true
  }

  if (
    pathname.startsWith('/api/custom-fields/') &&
    pathname.endsWith('/duplicate') &&
    method === 'POST'
  ) {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const fieldId = pathname.split('/')[3]
    const { duplicateField } = await import('../custom-fields')
    const field = await duplicateField(fieldId)
    sendResponse(res, field ? 201 : 404, { field })
    return true
  }

  if (pathname === '/api/custom-fields/export' && method === 'GET') {
    const entityType = (url.searchParams.get('entityType') as any) || undefined
    const { exportFieldSchema } = await import('../custom-fields')
    const schema = await exportFieldSchema(entityType)
    sendResponse(res, 200, { schema })
    return true
  }

  if (pathname === '/api/custom-fields/import' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { importFieldSchema } = await import('../custom-fields')
    const result = await importFieldSchema(body.schema)
    sendResponse(res, 200, { success: true, ...result })
    return true
  }

  if (pathname === '/api/custom-fields/groups' && method === 'GET') {
    const entityType = (url.searchParams.get('entityType') as any) || 'lead'
    const { getFieldGroups } = await import('../custom-fields')
    const groups = getFieldGroups(entityType)
    sendResponse(res, 200, { groups })
    return true
  }

  if (pathname === '/api/custom-fields/stats' && method === 'GET') {
    const { getCustomFieldsStats } = await import('../custom-fields')
    const stats = await getCustomFieldsStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/custom-fields/init-defaults' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { initDefaultFields } = await import('../custom-fields')
    await initDefaultFields()
    sendResponse(res, 200, { success: true })
    return true
  }

  return false
}
