export async function handleReferralsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/referrals' && method === 'GET') {
    const { getReferrals } = await import('../referral-tracker')
    const referrals = getReferrals()
    sendResponse(res, 200, { referrals })
    return true
  }

  if (pathname === '/api/referrals' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createReferral, saveReferral } = await import('../referral-tracker')
    const referral = createReferral(body)
    await saveReferral(referral)
    sendResponse(res, 201, { success: true, referral })
    return true
  }

  if (pathname.startsWith('/api/referrals/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const referralId = pathname.split('/')[3]
    const { deleteReferral } = await import('../referral-tracker')
    const success = await deleteReferral(referralId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/referrals/programs' && method === 'GET') {
    const { getReferralPrograms } = await import('../referral-tracker')
    const programs = getReferralPrograms()
    sendResponse(res, 200, { programs })
    return true
  }

  if (pathname === '/api/referrals/programs' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createReferralProgram, saveReferralProgram } = await import('../referral-tracker')
    const program = createReferralProgram(body)
    await saveReferralProgram(program)
    sendResponse(res, 201, { success: true, program })
    return true
  }

  if (pathname.startsWith('/api/referrals/programs/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const programId = pathname.split('/')[4]
    const { deleteReferralProgram } = await import('../referral-tracker')
    const success = await deleteReferralProgram(programId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/referrals/defaults' && method === 'GET') {
    const { getDefaultPrograms } = await import('../referral-tracker')
    const defaults = await getDefaultPrograms()
    sendResponse(res, 200, { defaults })
    return true
  }

  if (pathname === '/api/referrals/stats' && method === 'GET') {
    const { getReferralStats } = await import('../referral-tracker')
    const stats = await getReferralStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/referrals/issueReward' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { issueReferralReward } = await import('../referral-tracker')
    const success = await issueReferralReward(body.referralId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/referrals/check-expired' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { checkExpiredReferrals } = await import('../referral-tracker')
    const result = await checkExpiredReferrals()
    sendResponse(res, 200, { success: true, result })
    return true
  }

  if (pathname === '/api/referrals/lead' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || ''
    const { getReferralsForLead } = await import('../referral-tracker')
    const referral = await getReferralsForLead(leadId)
    sendResponse(res, 200, { referral })
    return true
  }

  if (pathname === '/api/referrals/updateStatus' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { updateReferralStatus } = await import('../referral-tracker')
    const success = await updateReferralStatus(body.referralId, body.status)
    sendResponse(res, 200, { success })
    return true
  }

  return false
}
