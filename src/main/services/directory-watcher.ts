import * as fs from 'fs'
import * as path from 'path'
import { db } from '../db/client'
import { leads } from '../db/schema'
import { eq } from 'drizzle-orm'
import { EventEmitter } from 'events'
import { eventBus } from './event-bus'

export interface WatchedDirectory {
  id: string
  localFolderPath: string
  autoImportEnabled: boolean
  targetSchema: string
}

export interface WatchedFileEvent {
  directoryId: string
  filePath: string
  fileName: string
  action: 'add' | 'change' | 'unlink'
}

export class DirectoryWatcherService extends EventEmitter {
  private watchers = new Map<string, fs.FSWatcher>()
  private processedFiles = new Set<string>()

  startWatching(directory: WatchedDirectory): void {
    this.stopWatching(directory.id)

    if (!fs.existsSync(directory.localFolderPath)) {
      fs.mkdirSync(directory.localFolderPath, { recursive: true })
    }

    const watcher = fs.watch(
      directory.localFolderPath,
      { recursive: false },
      async (eventType, filename) => {
        if (!filename || !directory.autoImportEnabled) return
        const fullPath = path.join(directory.localFolderPath, filename)
        const fileKey = `${directory.id}:${fullPath}:${eventType}`

        if (this.processedFiles.has(fileKey)) return
        this.processedFiles.add(fileKey)
        setTimeout(() => this.processedFiles.delete(fileKey), 5000)

        this.emit('file:event', {
          directoryId: directory.id,
          filePath: fullPath,
          fileName: filename,
          action: (eventType as any) === 'rename' ? 'add' : (eventType as any)
        } as WatchedFileEvent)
        eventBus.publish('directory:file:event', {
          directoryId: directory.id,
          filePath: fullPath,
          fileName: filename,
          action: (eventType as any) === 'rename' ? 'add' : (eventType as any)
        } as WatchedFileEvent)

        if ((eventType as any) === 'rename' || (eventType as any) === 'change') {
          if (filename.toLowerCase().endsWith('.csv')) {
            await this.importCsv(fullPath, directory.targetSchema)
          }
        }
      }
    )

    this.watchers.set(directory.id, watcher)
  }

  stopWatching(directoryId: string): void {
    const watcher = this.watchers.get(directoryId)
    if (watcher) {
      watcher.close()
      this.watchers.delete(directoryId)
    }
  }

  stopAll(): void {
    for (const [id] of this.watchers) {
      this.stopWatching(id)
    }
  }

  private async importCsv(filePath: string, targetSchema: string): Promise<void> {
    if (!db || targetSchema !== 'leads') return

    const content = await fs.promises.readFile(filePath, 'utf-8')
    const lines = content.split(/\r?\n/).filter((line) => line.trim())
    if (lines.length < 2) return

    const headers = this.parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim())
    const records: any[] = []
    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCsvLine(lines[i])
      const row: any = {}
      headers.forEach((header, idx) => {
        row[header] = (values[idx] || '').trim()
      })
      records.push(row)
    }

    if (records.length === 0) return

    const existingEmails = new Set(
      db
        .select()
        .from(leads)
        .all()
        .map((l: any) => (l.email || '').toLowerCase().trim())
    )

    const now = Date.now()
    for (const row of records) {
      const email = (row.email || '').toLowerCase().trim()
      if (!email || existingEmails.has(email)) continue

      db.insert(leads)
        .values({
          id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          businessName:
            row.business_name || row.businessname || row.name || row.company || 'Unknown',
          category: row.category || '',
          website: row.website || row.url || '',
          phone: row.phone || row.telephone || '',
          email,
          address: row.address || row.street || '',
          googleMapsUrl: row.google_maps_url || row.googlemapsurl || '',
          rating: row.rating || '',
          reviewCount: parseInt(row.review_count || row.reviewcount || '0', 10) || 0,
          tags: JSON.stringify([]),
          priority: row.priority || 'B',
          leadSource: 'csv-auto-import',
          createdAt: now,
          updatedAt: now,
          status: 'New',
          dedupeKey: `${email}-${(row.website || row.url || '').toLowerCase().trim()}`
        })
        .run()
      existingEmails.add(email)
    }

    this.emit('csv:imported', {
      filePath,
      targetSchema,
      importedCount: records.length
    })
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"'
          i++
        } else {
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current)
        current = ''
      } else {
        current += char
      }
    }
    result.push(current)
    return result
  }
}
