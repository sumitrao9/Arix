export async function handleMessagingRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/messaging/sms/send' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { sendSms } = await import('../messaging')
    const message = await sendSms(body.to, body.body, {
      from: body.from,
      templateId: body.templateId,
      leadId: body.leadId
    })
    sendResponse(res, message.status === 'failed' ? 400 : 200, message)
    return true
  }

  if (pathname === '/api/messaging/whatsapp/send' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { sendWhatsApp } = await import('../messaging')
    const message = await sendWhatsApp(body.to, body.body, {
      from: body.from,
      templateId: body.templateId,
      leadId: body.leadId
    })
    sendResponse(res, message.status === 'failed' ? 400 : 200, message)
    return true
  }

  if (pathname === '/api/messaging/templates' && method === 'GET') {
    const channel = url.searchParams.get('channel') as any
    const { getTemplatesByChannel, getTemplates } = await import('../messaging')
    const templates = channel ? getTemplatesByChannel(channel) : getTemplates()
    sendResponse(res, 200, { templates })
    return true
  }

  if (pathname === '/api/messaging/templates' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createTemplate, saveTemplate } = await import('../messaging')
    const template = createTemplate(body)
    await saveTemplate(template)
    sendResponse(res, 201, { success: true, template })
    return true
  }

  if (pathname.startsWith('/api/messaging/templates/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const templateId = pathname.split('/')[4]
    const { deleteTemplate } = await import('../messaging')
    const success = await deleteTemplate(templateId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/messaging/opt-in' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { optIn } = await import('../messaging')
    const status = await optIn(body.phone, body.channel, body.source, body.ipAddress)
    sendResponse(res, 200, { success: true, status })
    return true
  }

  if (pathname === '/api/messaging/opt-out' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { optOut } = await import('../messaging')
    const status = await optOut(body.phone, body.channel, body.reason)
    sendResponse(res, 200, { success: true, status })
    return true
  }

  if (pathname === '/api/messaging/opted-out' && method === 'GET') {
    const channel = url.searchParams.get('channel') as any
    const { getOptedOutPhones } = await import('../messaging')
    const phones = await getOptedOutPhones(channel || undefined)
    sendResponse(res, 200, { phones })
    return true
  }

  if (pathname === '/api/messaging/stats' && method === 'GET') {
    const { getMessagingStats } = await import('../messaging')
    const stats = await getMessagingStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/messaging/getMessage' && method === 'GET') {
    const messageId = url.searchParams.get('messageId') || ''
    const { getMessage } = await import('../messaging')
    const message = getMessage(messageId)
    sendResponse(res, 200, { message })
    return true
  }

  if (pathname === '/api/messaging/getMessagesByLead' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || ''
    const { getMessagesByLead } = await import('../messaging')
    const messages = getMessagesByLead(leadId)
    sendResponse(res, 200, { messages })
    return true
  }

  if (pathname === '/api/messaging/getMessagesByPhone' && method === 'GET') {
    const phone = url.searchParams.get('phone') || ''
    const { getMessagesByPhone } = await import('../messaging')
    const messages = getMessagesByPhone(phone)
    sendResponse(res, 200, { messages })
    return true
  }

  if (pathname === '/api/messaging/checkOptIn' && method === 'GET') {
    const phone = url.searchParams.get('phone') || ''
    const channel = url.searchParams.get('channel') || 'sms'
    const { checkOptIn } = await import('../messaging')
    const result = await checkOptIn(phone, channel as any)
    sendResponse(res, 200, { optedIn: result })
    return true
  }

  if (pathname === '/api/messaging/saveSmsConfig' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { saveSmsConfig } = await import('../messaging')
    await saveSmsConfig(body)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/messaging/saveWhatsAppConfig' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { saveWhatsAppConfig } = await import('../messaging')
    await saveWhatsAppConfig(body)
    sendResponse(res, 200, { success: true })
    return true
  }

  return false
}
