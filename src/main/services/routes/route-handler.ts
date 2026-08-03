export interface RouteHandler {
  pathname: string
  method: string
  url: URL
  req: any
  res: any
  db: any
  readBody: (req: any) => Promise<any>
  sendResponse: (res: any, status: number, data: any) => void
  checkApiKey: (req: any) => boolean
}

export type RouteMatchFn = (pathname: string, method: string) => boolean

export type RouteHandlerFn = (route: RouteHandler) => Promise<void>

export interface RouteDefinition {
  match: RouteMatchFn
  handle: RouteHandlerFn
}
