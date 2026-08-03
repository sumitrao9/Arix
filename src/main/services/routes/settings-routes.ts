import { db } from '../../db/client'
import { workspaces } from '../../db/schema'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export async function handleSettingsRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/settings' && method === 'GET') {
    const settings = {
      restApiEnabled: store.get('restApi-enabled', false),
      restApiPort: store.get('restApi-port', 3000),
      restApiHost: store.get('restApi-host', '127.0.0.1'),
      restApiCorsOrigin: store.get('restApi-corsOrigin', '*')
    }
    sendResponse(res, 200, { data: settings })
    return true
  }

  if (pathname === '/api/settings' && method === 'PUT') {
    const body = await readBody(req)
    if (body.restApiEnabled !== undefined) store.set('restApi-enabled', body.restApiEnabled)
    if (body.restApiPort !== undefined) store.set('restApi-port', body.restApiPort)
    if (body.restApiHost !== undefined) store.set('restApi-host', body.restApiHost)
    if (body.restApiCorsOrigin !== undefined)
      store.set('restApi-corsOrigin', body.restApiCorsOrigin)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/workspace/save' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const id = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await db.insert(workspaces).values({
      id,
      name: body.name || 'Workspace',
      layoutJson: JSON.stringify(body.layout || {}),
      tabsJson: JSON.stringify(body.tabs || [])
    })
    sendResponse(res, 201, { success: true, id })
    return true
  }

  return false
}
