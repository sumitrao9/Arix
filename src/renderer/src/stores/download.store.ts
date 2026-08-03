import { create } from 'zustand'

export type DownloadState = 'progressing' | 'completed' | 'cancelled' | 'interrupted' | 'paused'

export interface DownloadItem {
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

interface DownloadState2 {
  downloads: DownloadItem[]
  isLoading: boolean
  refresh: () => Promise<void>
  pause: (id: string) => Promise<void>
  resume: (id: string) => Promise<void>
  retry: (id: string) => Promise<void>
  cancel: (id: string) => Promise<void>
  formatBytes: (bytes: number) => string
}

const formatBytesInternal = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export const useDownloadStore = create<DownloadState2>((set, get) => ({
  downloads: [],
  isLoading: false,

  refresh: async () => {
    set({ isLoading: true })
    try {
      const list = await (window as any).electron?.ipcRenderer.invoke('downloads:list')
      set({ downloads: list || [], isLoading: false })
    } catch (e) {
      set({ downloads: [], isLoading: false })
    }
  },

  pause: async (id: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('downloads:pause', { id })
      await get().refresh()
    } catch (e: any) {
      console.error('Failed to pause download:', e)
    }
  },

  resume: async (id: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('downloads:resume', { id })
      await get().refresh()
    } catch (e: any) {
      console.error('Failed to resume download:', e)
    }
  },

  retry: async (id: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('downloads:retry', { id })
      await get().refresh()
    } catch (e: any) {
      console.error('Failed to retry download:', e)
    }
  },

  cancel: async (id: string) => {
    try {
      await (window as any).electron?.ipcRenderer.invoke('downloads:cancel', { id })
      await get().refresh()
    } catch (e: any) {
      console.error('Failed to cancel download:', e)
    }
  },

  formatBytes: formatBytesInternal
}))
