import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export function isSafePath(targetPath: string): boolean {
  if (!targetPath || targetPath.includes('\0')) return false

  const basePath = path.resolve(app.getPath('userData'))
  const resolved = path.resolve(targetPath)

  try {
    const realPath = fs.realpathSync(resolved)
    const realBase = fs.realpathSync(basePath)
    const relative = path.relative(realBase, realPath)
    if (relative.startsWith('..')) {
      return false
    }
  } catch {
    const parentDir = path.dirname(resolved)
    try {
      const realParent = fs.realpathSync(parentDir)
      const realBase = fs.realpathSync(basePath)
      const relative = path.relative(realBase, realParent)
      if (relative.startsWith('..')) {
        return false
      }
    } catch {
      return false
    }
  }

  return true
}
