import { ipcRenderer } from 'electron'

export const arixApi = {
  createTab: (url: string, profileId?: string, isIncognito?: boolean) =>
    ipcRenderer.invoke('tab:create', { url, profileId, isIncognito }),
  activateTab: (id: string) => ipcRenderer.invoke('tab:activate', { id }),
  destroyTab: (id: string) => ipcRenderer.invoke('tab:destroy', { id }),
  navigateTab: (id: string, url: string) => ipcRenderer.invoke('tab:navigate', { id, url }),
  updateTabBounds: (rect: any) => ipcRenderer.invoke('tab:updateBounds', rect),
  saveWorkspace: (id: string, name: string, layoutJson: string, tabsJson: string) =>
    ipcRenderer.invoke('workspace:save', { id, name, layoutJson, tabsJson }),
  loadWorkspace: (id: string) => ipcRenderer.invoke('workspace:load', { id }),
  loadExtension: () => ipcRenderer.invoke('extension:load'),
  listDirectory: (path: string) => ipcRenderer.invoke('fs:listDirectory', { path }),
  readFile: (path: string) => ipcRenderer.invoke('fs:readFile', { path }),
  writeFile: (path: string, content: string) =>
    ipcRenderer.invoke('fs:writeFile', { path, content }),
  getSystemStats: () => ipcRenderer.invoke('sys:getStats'),
  scrapeBrowser: () => ipcRenderer.invoke('browser:scrape'),
  // Terminal API
  createTerminal: () => ipcRenderer.invoke('terminal:create'),
  writeTerminal: (id: string, data: string) => ipcRenderer.send('terminal:write', id, data),
  resizeTerminal: (id: string, cols: number, rows: number) =>
    ipcRenderer.send('terminal:resize', id, cols, rows),
  killTerminal: (id: string) => ipcRenderer.send('terminal:kill', id),
  onTerminalData: (id: string, callback: (data: string) => void) => {
    const channel = `terminal:data-${id}`
    const listener = (_event: any, data: string) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  onTabCreatedByMain: (callback: (data: { id: string; url: string }) => void) => {
    const channel = 'tab:created-by-main'
    const listener = (_event: any, data: { id: string; url: string }) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  }
}
