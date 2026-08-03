import { db } from '../../db/client'
import { emailAccounts, messages, threads } from '../../db/schema'
import { eq } from 'drizzle-orm'

export async function handleEmailRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/email-accounts' && method === 'GET') {
    const rows = await db.select().from(emailAccounts)
    sendResponse(res, 200, { data: rows })
    return true
  }

  if (pathname === '/api/messages' && method === 'GET') {
    const rows = await db.select().from(messages).orderBy(messages.at).limit(50)
    sendResponse(res, 200, { data: rows, total: rows.length })
    return true
  }

  if (pathname === '/api/threads' && method === 'GET') {
    const rows = await db.select().from(threads).limit(50)
    sendResponse(res, 200, { data: rows, total: rows.length })
    return true
  }

  return false
}
