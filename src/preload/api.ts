import { ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'

export const arixApi = {
  createTab: (url: string, profileId?: string, isIncognito?: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAB_CREATE, { url, profileId, isIncognito }),
  activateTab: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TAB_ACTIVATE, { id }),
  destroyTab: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TAB_DESTROY, { id }),
  navigateTab: (id: string, url: string) => ipcRenderer.invoke(IPC_CHANNELS.TAB_NAVIGATE, { id, url }),
  updateTabBounds: (rect: any) => ipcRenderer.invoke(IPC_CHANNELS.TAB_UPDATE_BOUNDS, rect),
  saveWorkspace: (name: string, layout: Record<string, unknown>) =>
    ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_SAVE, { name, layout }),
  loadWorkspace: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LOAD, { id }),
  listWorkspaces: () => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LIST),
  loadExtension: () => ipcRenderer.invoke(IPC_CHANNELS.EXTENSION_LOAD),
  listDirectory: (path: string) => ipcRenderer.invoke(IPC_CHANNELS.FS_LIST_DIRECTORY, { path }),
  readFile: (path: string) => ipcRenderer.invoke(IPC_CHANNELS.FS_READ_FILE, { path }),
  writeFile: (path: string, content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FS_WRITE_FILE, { path, content }),
  getSystemStats: () => ipcRenderer.invoke(IPC_CHANNELS.SYS_GET_STATS),
  scrapeBrowser: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_SCRAPE),
  readerMode: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_READER_MODE),
  screenshot: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_SCREENSHOT),
  autoScrape: (url: string, maxPages?: number, delayMs?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.BROWSER_AUTO_SCRAPE, { url, maxPages, delayMs }),
  stopAutoScrape: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_STOP_AUTO_SCRAPE),
  historySearch: (query: string, limit?: number) =>
    ipcRenderer.invoke('history:search', { query, limit }),
  getAggregates: (table: string, groupBy?: string, aggregate?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_AGGREGATES, { table, groupBy, aggregate }),
  leadsList: () => ipcRenderer.invoke(IPC_CHANNELS.LEADS_LIST),
  leadsAdd: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_ADD, data),
  leadsDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_DELETE, { id }),
  leadsImportCSV: (content: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_IMPORT_CSV, { content }),
  leadsEnrich: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_ENRICH, { id }),
  leadsDeepEnrich: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_DEEP_ENRICH, { id }),
  leadsCaptureScreenshot: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_CAPTURE_SCREENSHOT, { id }),
  emailSend: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_SEND, data),
  emailAccountsList: () => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_LIST),
  emailAccountsAdd: (config: any) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_ADD, config),
  emailAccountsSync: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_SYNC, { id }),
  emailAccountsDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_DELETE, { id }),
  emailVerify: (email: string) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_VERIFY, { email }),
  threadsList: () => ipcRenderer.invoke(IPC_CHANNELS.THREADS_LIST),
  messagesList: () => ipcRenderer.invoke(IPC_CHANNELS.MESSAGES_LIST),
  messagesListSent: () => ipcRenderer.invoke(IPC_CHANNELS.MESSAGES_LIST_SENT),
  oauthGoogle: () => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_OAUTH_GOOGLE),
  oauthOutlook: () => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_OAUTH_OUTLOOK),
  getSettingsKeys: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_KEYS),
  saveSettingsKeys: (keys: any) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SAVE_KEYS, keys),
  testConnection: (provider: string, key: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_TEST_CONNECTION, { provider, key }),
  vaultSet: (label: string, secretType: string, plaintext: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.VAULT_SET, { label, secretType, plaintext }),
  vaultGet: (label: string, secretType: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.VAULT_GET, { label, secretType }),
  vaultList: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_LIST),
  jobsList: () => ipcRenderer.invoke(IPC_CHANNELS.JOBS_LIST),
  jobsRetry: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.JOBS_RETRY, { id }),
  blacklistList: () => ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_LIST),
  blacklistAdd: (pattern: string, reason?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_ADD, { pattern, reason }),
  blacklistDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_DELETE, { id }),
  checkWebsite: (url: string) => ipcRenderer.invoke(IPC_CHANNELS.HEALTH_CHECK_WEBSITE, { url }),
  checkMultipleLeads: (leadIds: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_CHECK_MULTIPLE_LEADS, { leadIds }),
  getEmailStats: () => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_EMAIL_STATS),
  getDownloads: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS_LIST),
  loadAutomations: () => ipcRenderer.invoke(IPC_CHANNELS.AUTOMATIONS_LOAD),
  saveAutomations: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.AUTOMATIONS_SAVE, data),
  listTemplates: () => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_LIST),
  saveTemplate: (name: string, content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEMPLATES_SAVE, { name, content }),
  listNotes: () => ipcRenderer.invoke(IPC_CHANNELS.NOTES_LIST),
  saveNote: (title: string, content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTES_SAVE, { title, content }),
  readNote: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_READ, { id }),
  deleteNote: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_DELETE, { id }),
  listAssets: () => ipcRenderer.invoke(IPC_CHANNELS.ASSETS_LIST),
  uploadAsset: (file: any) => ipcRenderer.invoke(IPC_CHANNELS.ASSETS_UPLOAD, file),
  deleteAsset: (filename: string) => ipcRenderer.invoke(IPC_CHANNELS.ASSETS_DELETE, { filename }),
  gitStatus: () => ipcRenderer.invoke(IPC_CHANNELS.GIT_STATUS),
  gitLog: () => ipcRenderer.invoke(IPC_CHANNELS.GIT_LOG),
  gitGetCredentials: () => ipcRenderer.invoke(IPC_CHANNELS.GIT_GET_CREDENTIALS),
  gitSaveCredentials: (creds: any) => ipcRenderer.invoke(IPC_CHANNELS.GIT_SAVE_CREDENTIALS, creds),
  gitCommitAndPush: (message: string) => ipcRenderer.invoke(IPC_CHANNELS.GIT_COMMIT_AND_PUSH, { message }),
  createTerminal: (cols?: number, rows?: number) => ipcRenderer.invoke(IPC_CHANNELS.TERMINAL_CREATE, { cols, rows }),
  writeTerminal: (id: string, data: string) => ipcRenderer.send(IPC_CHANNELS.TERMINAL_INPUT, id, data),
  resizeTerminal: (id: string, cols: number, rows: number) =>
    ipcRenderer.send(IPC_CHANNELS.TERMINAL_RESIZE, id, cols, rows),
  killTerminal: (id: string) => ipcRenderer.send(IPC_CHANNELS.TERMINAL_KILL, id),
  installPlugin: (name: string, url: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLUGIN_INSTALL, { name, url }),
  listPlugins: () => ipcRenderer.invoke(IPC_CHANNELS.PLUGIN_LIST),
  uninstallPlugin: (name: string) => ipcRenderer.invoke(IPC_CHANNELS.PLUGIN_UNINSTALL, { name }),
  getScoringRules: () => ipcRenderer.invoke(IPC_CHANNELS.SCORING_GET_RULES),
  saveScoringRules: (rules: any) => ipcRenderer.invoke(IPC_CHANNELS.SCORING_SAVE_RULES, rules),
  planCrawl: (url: string) => ipcRenderer.invoke(IPC_CHANNELS.CRAWLER_PLAN, { url }),
  onTabCreatedByMain: (callback: (data: { id: string; url: string }) => void) => {
    const channel = IPC_CHANNELS.EVENT_TAB_CREATED_BY_MAIN
    const listener = (_event: any, data: { id: string; url: string }) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  onEmailNewMessages: (callback: (data: any) => void) => {
    const channel = IPC_CHANNELS.EVENT_EMAIL_NEW_MESSAGES
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  onScrapeProgress: (callback: (data: any) => void) => {
    const channel = IPC_CHANNELS.EVENT_SCRAPE_PROGRESS
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  onWorkspaceLaunchBrowser: (callback: () => void) => {
    const channel = IPC_CHANNELS.EVENT_WORKSPACE_LAUNCH_BROWSER
    const listener = () => callback()
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  eventPublish: (topic: string, data?: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.EVENT_BUS_PUBLISH, { topic, data }),
  eventOn: (topic: string, callback: (data: any) => void) => {
    const channel = `event-bus:${topic}`
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    ipcRenderer.send(IPC_CHANNELS.EVENT_BUS_SUBSCRIBE, { topic })
    return () => {
      ipcRenderer.removeListener(channel, listener)
      ipcRenderer.send(IPC_CHANNELS.EVENT_BUS_UNSUBSCRIBE, { topic })
    }
  },
  eventOff: (topic: string) => {
    ipcRenderer.send(IPC_CHANNELS.EVENT_BUS_UNSUBSCRIBE, { topic })
  }
}
