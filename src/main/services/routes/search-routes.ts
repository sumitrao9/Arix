export async function handleSearchRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/search/fulltext' && method === 'GET') {
    const q = url.searchParams.get('q') || ''
    const { fullTextSearch } = await import('../search-engine')
    const results = fullTextSearch(q)
    sendResponse(res, 200, { results })
    return true
  }

  if (pathname === '/api/search/advanced' && method === 'GET') {
    const query = url.searchParams.get('q') || ''
    const filtersStr = url.searchParams.get('filters') || ''
    let filters = undefined
    try {
      if (filtersStr) filters = JSON.parse(filtersStr)
    } catch {}
    const { advancedSearch } = await import('../search-engine')
    const results = advancedSearch({ query, filters })
    sendResponse(res, 200, { results })
    return true
  }

  if (pathname === '/api/search/build-query' && method === 'POST') {
    const body = await readBody(req)
    const { buildQuery } = await import('../search-engine')
    const query = buildQuery(body)
    sendResponse(res, 200, { query })
    return true
  }

  if (pathname === '/api/search/save-filter' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { saveFilter } = await import('../search-engine')
    const savedFilter = await saveFilter(body)
    sendResponse(res, 200, { success: true, filter: savedFilter })
    return true
  }

  if (pathname === '/api/search/saved-filters' && method === 'GET') {
    const { getSavedFilters } = await import('../search-engine')
    const filters = getSavedFilters()
    sendResponse(res, 200, { filters })
    return true
  }

  if (pathname === '/api/search/stats' && method === 'GET') {
    const { getSearchStats } = await import('../search-engine')
    const stats = await getSearchStats()
    sendResponse(res, 200, stats)
    return true
  }

  return false
}
