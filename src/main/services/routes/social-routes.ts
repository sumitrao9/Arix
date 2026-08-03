export async function handleSocialRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/social/linkedin' && method === 'POST') {
    const body = await readBody(req)
    const { scrapeLinkedInCompany } = await import('../social-scraper')
    const data = await scrapeLinkedInCompany(body.linkedinUrl)
    sendResponse(res, data ? 200 : 404, { success: !!data, data })
    return true
  }

  if (pathname === '/api/social/twitter' && method === 'POST') {
    const body = await readBody(req)
    const { scrapeTwitterProfile } = await import('../social-scraper')
    const data = await scrapeTwitterProfile(body.username)
    sendResponse(res, data ? 200 : 404, { success: !!data, data })
    return true
  }

  if (pathname === '/api/social/crunchbase' && method === 'POST') {
    const body = await readBody(req)
    const { scrapeCrunchbase } = await import('../social-scraper')
    const data = await scrapeCrunchbase(body.crunchbaseUrl)
    sendResponse(res, data ? 200 : 404, { success: !!data, data })
    return true
  }

  if (pathname === '/api/social/enrich' && method === 'POST') {
    const body = await readBody(req)
    const { enrichLeadFromSocial } = await import('../social-scraper')
    const result = await enrichLeadFromSocial(body.leadId, body)
    sendResponse(res, result ? 200 : 404, { success: !!result, result })
    return true
  }

  if (pathname === '/api/social/stats' && method === 'GET') {
    const { getSocialEnrichmentStats } = await import('../social-scraper')
    const stats = await getSocialEnrichmentStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/social/history' && method === 'GET') {
    const leadId = url.searchParams.get('leadId') || ''
    const { getSocialEnrichmentHistory } = await import('../social-scraper')
    const history = await getSocialEnrichmentHistory(leadId)
    sendResponse(res, 200, { history })
    return true
  }

  return false
}
