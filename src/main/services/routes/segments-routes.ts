import { db } from '../../db/client'
import { leads } from '../../db/schema'
import { eq } from 'drizzle-orm'

export async function handleSegmentsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/segments' && method === 'GET') {
    const { getSegments } = await import('../segmentation-engine')
    const segments = getSegments()
    sendResponse(res, 200, { segments })
    return true
  }

  if (pathname === '/api/segments' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createSegment, saveSegment } = await import('../segmentation-engine')
    const segment = createSegment(body)
    await saveSegment(segment)
    sendResponse(res, 201, { success: true, segment })
    return true
  }

  if (pathname.startsWith('/api/segments/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const segmentId = pathname.split('/')[3]
    const { deleteSegment } = await import('../segmentation-engine')
    const success = await deleteSegment(segmentId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/segments/') && method === 'PUT') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const segmentId = pathname.split('/')[3]
    const body = await readBody(req)
    const { getSegment, saveSegment } = await import('../segmentation-engine')
    const segment = getSegment(segmentId)
    if (!segment) {
      sendResponse(res, 404, { error: 'Segment not found' })
      return true
    }
    const updated = { ...segment, ...body, updatedAt: Date.now() }
    const success = await saveSegment(updated)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname === '/api/segments/evaluate' && method === 'POST') {
    const body = await readBody(req)
    const { getSegment, evaluateRule } = await import('../segmentation-engine')
    const segment = getSegment(body.segmentId)
    if (!segment) {
      sendResponse(res, 404, { error: 'Segment not found' })
      return true
    }
    const lead = db.select().from(leads).where(eq(leads.id, body.leadId)).get()
    const result = lead ? evaluateRule(lead, segment.rules) : false
    sendResponse(res, 200, { result })
    return true
  }

  if (pathname === '/api/segments/defaults' && method === 'GET') {
    const { getDefaultSegments } = await import('../segmentation-engine')
    const defaults = await getDefaultSegments()
    sendResponse(res, 200, { defaults })
    return true
  }

  if (pathname === '/api/segments/refresh' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const { refreshAllSegments } = await import('../segmentation-engine')
    await refreshAllSegments()
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/segments/stats' && method === 'GET') {
    const { getSegmentStats } = await import('../segmentation-engine')
    const stats = await getSegmentStats()
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/segments/getMembers' && method === 'GET') {
    const segmentId = url.searchParams.get('segmentId') || ''
    const { getSegmentMembers } = await import('../segmentation-engine')
    const members = await getSegmentMembers(segmentId)
    sendResponse(res, 200, { members })
    return true
  }

  if (pathname === '/api/segments/getSmartLists' && method === 'GET') {
    const { getSmartLists } = await import('../segmentation-engine')
    const lists = getSmartLists()
    sendResponse(res, 200, { lists })
    return true
  }

  if (pathname === '/api/segments/getSmartListMembers' && method === 'GET') {
    const listId = url.searchParams.get('listId') || ''
    const { getSmartListMembers } = await import('../segmentation-engine')
    const members = await getSmartListMembers(listId)
    sendResponse(res, 200, { members })
    return true
  }

  if (pathname === '/api/segments/createSmartList' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createSmartList, saveSmartList } = await import('../segmentation-engine')
    const list = createSmartList(body)
    await saveSmartList(list)
    sendResponse(res, 201, { success: true, list })
    return true
  }

  return false
}
