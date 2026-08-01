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
  // History
  historySearch: (query: string, limit?: number) =>
    ipcRenderer.invoke('history:search', { query, limit }),
  // Database aggregates
  getAggregates: (table: string, groupBy?: string, aggregate?: string, whereClause?: string) =>
    ipcRenderer.invoke('db:get-aggregates', { table, groupBy, aggregate, whereClause }),
  // Browser Profiles
  browserProfilesList: () => ipcRenderer.invoke('browser:profiles:list'),
  browserProfilesSave: (profile: any) => ipcRenderer.invoke('browser:profiles:save', profile),
  browserProfilesDelete: (id: string) => ipcRenderer.invoke('browser:profiles:delete', { id }),
  // Browser Extensions
  browserExtensionsList: () => ipcRenderer.invoke('browser:extensions:list'),
  browserExtensionsSave: (ext: any) => ipcRenderer.invoke('browser:extensions:save', ext),
  browserExtensionsDelete: (id: string) => ipcRenderer.invoke('browser:extensions:delete', { id }),
  // Proxy Pool
  proxyPoolList: () => ipcRenderer.invoke('proxy:pool:list'),
  proxyPoolSave: (proxy: any) => ipcRenderer.invoke('proxy:pool:save', proxy),
  proxyPoolDelete: (id: string) => ipcRenderer.invoke('proxy:pool:delete', { id }),
  // Dashboard Widgets
  dashboardWidgetsList: () => ipcRenderer.invoke('dashboard:widgets:list'),
  dashboardWidgetsSave: (widget: any) => ipcRenderer.invoke('dashboard:widgets:save', widget),
  dashboardWidgetsDelete: (id: string) => ipcRenderer.invoke('dashboard:widgets:delete', { id }),
  // Vault
  vaultSet: (label: string, secretType: string, plaintext: string) =>
    ipcRenderer.invoke('vault:set', { label, secretType, plaintext }),
  vaultGet: (label: string, secretType: string) =>
    ipcRenderer.invoke('vault:get', { label, secretType }),
  vaultList: () => ipcRenderer.invoke('vault:list'),
  // Directory Watcher
  directoryWatcherList: () => ipcRenderer.invoke('directory:watcher:list'),
  directoryWatcherSave: (watcher: any) => ipcRenderer.invoke('directory:watcher:save', watcher),
  directoryWatcherDelete: (id: string) => ipcRenderer.invoke('directory:watcher:delete', { id }),
  // Execution Logs
  executionLogsList: (limit?: number) => ipcRenderer.invoke('execution:logs:list', { limit }),
  executionLogsSave: (log: any) => ipcRenderer.invoke('execution:logs:save', log),
  // Cron Schedules
  cronSchedulesList: () => ipcRenderer.invoke('cron:schedules:list'),
  cronSchedulesSave: (schedule: any) => ipcRenderer.invoke('cron:schedules:save', schedule),
  cronSchedulesDelete: (id: string) => ipcRenderer.invoke('cron:schedules:delete', { id }),
  // Attachments
  attachmentsList: (messageId?: string, threadId?: string, accountId?: string) =>
    ipcRenderer.invoke('attachments:list', { messageId, threadId, accountId }),
  attachmentsAdd: (attachment: any) => ipcRenderer.invoke('attachments:add', attachment),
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
  },
  onEmailNewMessages: (callback: (data: any) => void) => {
    const channel = 'email:new-messages'
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  }
}
