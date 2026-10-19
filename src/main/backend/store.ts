import Store from 'electron-store'

/**
 * Shared electron-store factory.
 *
 * Eliminates the repeated `typeof Store === 'function' ? Store : (Store as any).default`
 * pattern that was copy-pasted across 40+ service files.
 *
 * The `as any` on `.default` is unavoidable due to electron-store's CJS/ESM
 * interop, but it is now isolated in a single location.
 */
const StoreClass = (typeof Store === 'function' ? Store : (Store as any).default) as any

let storeInstance: any = null

export function getStore(): any {
  if (!storeInstance) {
    storeInstance = new StoreClass()
  }
  return storeInstance
}

export const store = getStore()
