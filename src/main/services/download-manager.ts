import { app } from 'electron'
import type { DownloadItem, Session, WebContents } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export type DownloadState = 'progressing' | 'completed' | 'cancelled' | 'interrupted' | 'paused'

export interface DownloadItemRecord {
  id: string
  filename: string
  url: string
  progress: number
  state: DownloadState
  totalBytes: number
  receivedBytes: number
  downloadPath: string | null
  startedAt: number
  completedAt: number | null
}

export class DownloadManager {
  private activeDownloads = new Map<string, DownloadItemRecord>()
  private cancelledDownloads = new Set<string>()
  private pausedDownloads = new Set<string>()
  private itemMap = new Map<string, any>()
  private storePath: string

  constructor() {
    this.storePath = path.join(app.getPath('userData'), 'downloads.json')
    this.loadFromDisk()
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(this.storePath)) {
        const raw = fs.readFileSync(this.storePath, 'utf-8')
        const data: DownloadItemRecord[] = JSON.parse(raw)
        for (const d of data) {
          this.activeDownloads.set(d.id, d)
        }
      }
    } catch (e: any) {
      console.error('DownloadManager.loadFromDisk error:', e)
    }
  }

  private saveToDisk(): void {
    try {
      const dir = path.dirname(this.storePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(
        this.storePath,
        JSON.stringify(Array.from(this.activeDownloads.values()), null, 2),
        'utf-8'
      )
    } catch (e: any) {
      console.error('DownloadManager.saveToDisk error:', e)
    }
  }

  bindToSession(session: Session): void {
    session.on('will-download', (event, item: DownloadItem, webContents: WebContents) => {
      const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const filename = item.getFilename()
      const totalBytes = item.getTotalBytes()

      const record: DownloadItemRecord = {
        id,
        filename,
        url: item.getURL(),
        progress: 0,
        state: 'progressing',
        totalBytes,
        receivedBytes: 0,
        downloadPath: null,
        startedAt: Date.now(),
        completedAt: null
      }

      this.activeDownloads.set(id, record)
      this.itemMap.set(id, item)
      this.saveToDisk()

      item.on('updated', (_event, state) => {
        if (state === 'interrupted') {
          record.state = 'interrupted'
          record.progress = 0
        } else if (state === 'progressing') {
          const received = item.getReceivedBytes()
          const progress = totalBytes > 0 ? Math.round((received / totalBytes) * 100) : 0
          record.progress = progress
          record.receivedBytes = received
          record.state = 'progressing'
          this.saveToDisk()
        }
      })

      item.once('done', (_event, state) => {
        if (state === 'completed') {
          record.state = 'completed'
          record.progress = 100
          record.completedAt = Date.now()
          record.downloadPath = item.getSavePath() || null
        } else {
          record.state = state === 'cancelled' ? 'cancelled' : 'interrupted'
          record.progress = state === 'cancelled' ? 0 : record.progress
        }
        this.saveToDisk()
        this.itemMap.delete(id)
      })
    })
  }

  async list(): Promise<DownloadItemRecord[]> {
    return Array.from(this.activeDownloads.values()).sort((a, b) => b.startedAt - a.startedAt)
  }

  async pause(downloadId: string): Promise<void> {
    const item = this.itemMap.get(downloadId)
    if (item) {
      item.setPaused(true)
      const record = this.activeDownloads.get(downloadId)
      if (record) {
        record.state = 'paused'
        this.saveToDisk()
      }
    }
  }

  async resume(downloadId: string): Promise<void> {
    const item = this.itemMap.get(downloadId)
    if (item) {
      item.setPaused(false)
      const record = this.activeDownloads.get(downloadId)
      if (record) {
        record.state = 'progressing'
        this.saveToDisk()
      }
    } else {
      const record = this.activeDownloads.get(downloadId)
      if (record && record.state === 'interrupted' && record.url) {
        await this.retry(downloadId)
      }
    }
  }

  async retry(downloadId: string): Promise<void> {
    const record = this.activeDownloads.get(downloadId)
    if (!record || !record.url) {
      throw new Error(`Cannot retry download ${downloadId}: no URL available`)
    }

    const newId = `dl-retry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const newRecord: DownloadItemRecord = {
      ...record,
      id: newId,
      state: 'progressing',
      progress: 0,
      receivedBytes: 0,
      completedAt: null,
      startedAt: Date.now()
    }

    this.activeDownloads.set(newId, newRecord)
    this.cancelledDownloads.delete(downloadId)
    this.saveToDisk()

    record.state = 'cancelled'
    record.completedAt = Date.now()
  }

  async cancel(downloadId: string): Promise<void> {
    const item = this.itemMap.get(downloadId)
    if (item) {
      item.cancel()
      this.itemMap.delete(downloadId)
    }
    const record = this.activeDownloads.get(downloadId)
    if (record) {
      record.state = 'cancelled'
      record.completedAt = Date.now()
      this.saveToDisk()
    }
  }

  getDownloadPath(downloadId: string): string | null {
    const record = this.activeDownloads.get(downloadId)
    return record?.downloadPath || null
  }

  static formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

export const downloadManager = new DownloadManager()
