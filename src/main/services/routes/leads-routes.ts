import { db } from '../../db/client'
import { leads, emailAccounts, messages, threads, workspaces } from '../../db/schema'
import { eq } from 'drizzle-orm'

export async function handleLeadsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/leads' && method === 'GET') {
    const rows = await db.select().from(leads).limit(100)
    sendResponse(res, 200, { data: rows, total: rows.length })
    return true
  }

  if (pathname === '/api/leads' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(leads).values({
      id,
      businessName: body.businessName || 'Unknown',
      email: body.email || null,
      phone: body.phone || null,
      website: body.website || null,
      category: body.category || null,
      leadSource: body.leadSource || 'api',
      status: body.status || 'new',
      priority: body.priority || 'B',
      dedupeKey: body.email || body.website || `${body.businessName}-${Date.now()}`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
    sendResponse(res, 201, { success: true, id })
    return true
  }

  if (pathname.startsWith('/api/leads/') && method === 'GET') {
    const id = pathname.split('/')[3]
    const row = db.select().from(leads).where(eq(leads.id, id)).get()
    if (!row) {
      sendResponse(res, 404, { error: 'Lead not found' })
      return true
    }
    sendResponse(res, 200, { data: row })
    return true
  }

  if (pathname.startsWith('/api/leads/') && method === 'PUT') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const id = pathname.split('/')[3]
    const body = await readBody(req)
    const allowed = [
      'businessName',
      'email',
      'phone',
      'status',
      'priority',
      'tags',
      'notes',
      'owner'
    ]
    const updates = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)))
    await db.update(leads).set(updates).where(eq(leads.id, id))
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname.startsWith('/api/leads/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const id = pathname.split('/')[3]
    await db.delete(leads).where(eq(leads.id, id))
    sendResponse(res, 200, { success: true })
    return true
  }

  return false
}
