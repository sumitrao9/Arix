import { ElectronAPI } from '@electron-toolkit/preload'
import { arixApi } from './api'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    arix: typeof arixApi
  }
}
