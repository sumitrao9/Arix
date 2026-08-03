import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export function isSafePath(targetPath: string): boolean {
  if (!targetPath || targetPath.includes('\0')) return false

  const basePath = path.resolve(app.getPath('userData'))
  const resolved = path.resolve(targetPath)

  let realBase: string
  try {
    realBase = fs.realpathSync(basePath)
  } catch {
    realBase = basePath
  }

  try {
    const realPath = fs.realpathSync(resolved)
    const relative = path.relative(realBase, realPath)
    if (relative.startsWith('..')) {
      return false
    }
  } catch {
    const relative = path.relative(realBase, resolved)
    if (relative.startsWith('..')) {
      return false
    }
  }

  return true
}
