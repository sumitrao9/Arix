import { ipcMain } from 'electron'
import { app } from 'electron'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import Store from 'electron-store'
import { isSafePath } from '../security'

export function setupFilesHandlers(container: any, db: any, store: any) {
  const ALL_CHANNELS = [
    'files:getMetadata',
    'files:getPreview',
    'files:getTags',
    'files:setTags',
    'files:getColors',
    'files:setColor',
    'files:getFavorites',
    'files:addFavorite',
    'files:removeFavorite',
    'files:getSmartFolders',
    'files:saveSmartFolder',
    'files:deleteSmartFolder',
    'files:findDuplicates',
    'files:compareFiles',
    'files:getFolderSize',
    'files:getRecentChanges',
    'files:getFileSize',
    'files:getDirectorySize'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  const StoreClass = Store as any
  const fileTagsStore = new StoreClass({ name: 'file-tags' })
  const fileColorsStore = new StoreClass({ name: 'file-colors' })
  const favoritesStore = new StoreClass({ name: 'favorites' })
  const smartFoldersStore = new StoreClass({ name: 'smart-folders' })

  ipcMain.handle('files:getMetadata', async (_, { path: filePath }: { path: string }) => {
    try {
      if (!isSafePath(filePath)) return { error: 'Access denied' }
      const stats = fs.statSync(filePath)
      const ext = path.extname(filePath).toLowerCase()
      const mimeMap: Record<string, string> = {
        '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
        '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
        '.pdf': 'application/pdf',
        '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.avi': 'video/x-msvideo',
        '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac',
        '.md': 'text/markdown', '.txt': 'text/plain',
        '.ts': 'text/typescript', '.tsx': 'text/typescript', '.js': 'text/javascript', '.jsx': 'text/javascript',
        '.json': 'application/json', '.yaml': 'application/yaml', '.yml': 'application/yaml',
        '.html': 'text/html', '.css': 'text/css', '.xml': 'application/xml'
      }
      return {
        path: filePath,
        name: path.basename(filePath),
        isDirectory: stats.isDirectory(),
        size: stats.size,
        modified: stats.mtimeMs,
        created: stats.birthtimeMs,
        extension: ext,
        mimeType: mimeMap[ext] || 'application/octet-stream'
      }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getPreview', async (_, { path: filePath }: { path: string }) => {
    try {
      if (!isSafePath(filePath)) return { error: 'Access denied' }
      const stats = fs.statSync(filePath)
      if (stats.isDirectory()) return { error: 'Cannot preview a directory' }
      const ext = path.extname(filePath).toLowerCase()
      const imageExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.bmp']
      const videoExts = ['.mp4', '.webm', '.mov', '.avi']
      const audioExts = ['.mp3', '.wav', '.ogg', '.flac']
      const pdfExts = ['.pdf']
      const markdownExts = ['.md', '.txt']
      const codeExts = ['.ts', '.tsx', '.js', '.jsx', '.json', '.yaml', '.yml', '.html', '.css', '.xml']

      if (imageExts.includes(ext)) {
        const data = fs.readFileSync(filePath)
        const base64 = data.toString('base64')
        const mime = `image/${ext === '.jpg' ? 'jpeg' : ext.slice(1)}`
        return { previewType: 'image', data: `data:${mime};base64,${base64}`, mimeType: mime }
      }
      if (videoExts.includes(ext)) {
        return { previewType: 'video', mimeType: `video/${ext.slice(1)}`, filePath }
      }
      if (audioExts.includes(ext)) {
        return { previewType: 'audio', mimeType: `audio/${ext.slice(1)}`, filePath }
      }
      if (pdfExts.includes(ext)) {
        return { previewType: 'pdf', mimeType: 'application/pdf', filePath }
      }
      if (markdownExts.includes(ext) || codeExts.includes(ext)) {
        const content = fs.readFileSync(filePath, 'utf-8')
        return { previewType: 'text', content, mimeType: 'text/plain' }
      }
      return { previewType: 'unsupported', mimeType: 'application/octet-stream' }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getTags', async (_, { path: filePath }: { path: string }) => {
    try {
      return fileTagsStore.get(filePath, [])
    } catch {
      return []
    }
  })

  ipcMain.handle('files:setTags', async (_, { path: filePath, tags }: { path: string; tags: string[] }) => {
    try {
      fileTagsStore.set(filePath, tags)
      return { success: true }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getColors', async () => {
    try {
      return fileColorsStore.get('colors', {})
    } catch {
      return {}
    }
  })

  ipcMain.handle('files:setColor', async (_, { path: filePath, color }: { path: string; color: string }) => {
    try {
      const colors = fileColorsStore.get('colors', {})
      colors[filePath] = color
      fileColorsStore.set('colors', colors)
      return { success: true }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getFavorites', async () => {
    try {
      return favoritesStore.get('folders', [])
    } catch {
      return []
    }
  })

  ipcMain.handle('files:addFavorite', async (_, { folder }: { folder: { name: string; path: string } }) => {
    try {
      const favorites = favoritesStore.get('folders', [])
      const id = `fav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      favorites.push({ id, ...folder })
      favoritesStore.set('folders', favorites)
      return { success: true, favorites }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:removeFavorite', async (_, { id }: { id: string }) => {
    try {
      const favorites = favoritesStore.get('folders', [])
      const filtered = favorites.filter((f: any) => f.id !== id)
      favoritesStore.set('folders', filtered)
      return { success: true, favorites: filtered }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getSmartFolders', async () => {
    try {
      return smartFoldersStore.get('folders', [])
    } catch {
      return []
    }
  })

  ipcMain.handle('files:saveSmartFolder', async (_, { folder }: { folder: { name: string; rule: string } }) => {
    try {
      const folders = smartFoldersStore.get('folders', [])
      const id = `sf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      folders.push({ id, ...folder })
      smartFoldersStore.set('folders', folders)
      return { success: true, folders }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:deleteSmartFolder', async (_, { id }: { id: string }) => {
    try {
      const folders = smartFoldersStore.get('folders', [])
      const filtered = folders.filter((f: any) => f.id !== id)
      smartFoldersStore.set('folders', filtered)
      return { success: true, folders: filtered }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:findDuplicates', async (_, { path: searchPath }: { path: string }) => {
    try {
      let targetPath = searchPath
      if (searchPath === '~') targetPath = os.homedir()
      if (!isSafePath(targetPath)) return { error: 'Access denied' }

      const hashMap = new Map<string, string[]>()
      const duplicates: any[] = []

      const scanDir = (dir: string) => {
        if (!fs.existsSync(dir)) return
        const entries = fs.readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            scanDir(fullPath)
          } else if (entry.isFile()) {
            try {
              const content = fs.readFileSync(fullPath)
              const hash = require('crypto').createHash('md5').update(content).digest('hex')
              if (!hashMap.has(hash)) hashMap.set(hash, [])
              hashMap.get(hash)!.push(fullPath)
            } catch {}
          }
        }
      }

      scanDir(targetPath)

      for (const [hash, paths] of hashMap) {
        if (paths.length > 1) {
          for (let i = 0; i < paths.length - 1; i++) {
            const stat1 = fs.statSync(paths[i])
            const stat2 = fs.statSync(paths[i + 1])
            duplicates.push({
              id: `dup-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
              file1: { path: paths[i], name: path.basename(paths[i]), size: stat1.size, hash },
              file2: { path: paths[i + 1], name: path.basename(paths[i + 1]), size: stat2.size, hash },
              similarity: 100
            })
          }
        }
      }

      return { success: true, duplicates }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:compareFiles', async (_, { path1, path2 }: { path1: string; path2: string }) => {
    try {
      if (!isSafePath(path1) || !isSafePath(path2)) return { error: 'Access denied' }
      const content1 = fs.readFileSync(path1, 'utf-8')
      const content2 = fs.readFileSync(path2, 'utf-8')
      const identical = content1 === content2

      let diff = ''
      if (!identical) {
        const lines1 = content1.split('\n')
        const lines2 = content2.split('\n')
        const maxLen = Math.max(lines1.length, lines2.length)
        const diffLines: string[] = []
        for (let i = 0; i < maxLen; i++) {
          const l1 = lines1[i] || ''
          const l2 = lines2[i] || ''
          if (l1 !== l2) {
            diffLines.push(`- ${l1}`)
            diffLines.push(`+ ${l2}`)
          }
        }
        diff = diffLines.join('\n')
      }

      return {
        path1, path2,
        name1: path.basename(path1), name2: path.basename(path2),
        identical, diff
      }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getFolderSize', async (_, { path: folderPath }: { path: string }) => {
    try {
      let targetPath = folderPath
      if (folderPath === '~') targetPath = os.homedir()
      if (!isSafePath(targetPath)) return { error: 'Access denied' }

      let totalSize = 0
      const calculateSize = (dir: string) => {
        if (!fs.existsSync(dir)) return
        const entries = fs.readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            calculateSize(fullPath)
          } else {
            try {
              totalSize += fs.statSync(fullPath).size
            } catch {}
          }
        }
      }
      calculateSize(targetPath)
      return { success: true, size: totalSize }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getRecentChanges', async (_, { limit = 50 }: { limit?: number }) => {
    try {
      const userData = app.getPath('userData')
      const changes: any[] = []

      const scanForChanges = (dir: string, depth: number = 0) => {
        if (depth > 5 || !fs.existsSync(dir)) return
        const entries = fs.readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)
          try {
            const stats = fs.statSync(fullPath)
            if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
              scanForChanges(fullPath, depth + 1)
            } else if (entry.isFile()) {
              changes.push({
                path: fullPath,
                name: entry.name,
                type: 'modified' as const,
                size: stats.size,
                timestamp: stats.mtimeMs
              })
            }
          } catch {}
        }
      }

      scanForChanges(userData)
      changes.sort((a, b) => b.timestamp - a.timestamp)
      return changes.slice(0, limit)
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getFileSize', async (_, { path: filePath }: { path: string }) => {
    try {
      if (!isSafePath(filePath)) return { error: 'Access denied' }
      const stats = fs.statSync(filePath)
      return { size: stats.size }
    } catch (e: any) {
      return { error: e.message }
    }
  })

  ipcMain.handle('files:getDirectorySize', async (_, { path: dirPath }: { path: string }) => {
    try {
      let targetPath = dirPath
      if (dirPath === '~') targetPath = os.homedir()
      if (!isSafePath(targetPath)) return { error: 'Access denied' }

      let totalSize = 0
      const calculateSize = (dir: string) => {
        if (!fs.existsSync(dir)) return
        const entries = fs.readdirSync(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            calculateSize(fullPath)
          } else {
            try {
              totalSize += fs.statSync(fullPath).size
            } catch {}
          }
        }
      }
      calculateSize(targetPath)
      return { size: totalSize }
    } catch (e: any) {
      return { error: e.message }
    }
  })
}