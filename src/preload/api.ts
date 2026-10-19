import { ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'

export const arixApi = {
  createTab: (url: string, profileId?: string, isIncognito?: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAB_CREATE, { url, profileId, isIncognito }),
  activateTab: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TAB_ACTIVATE, { id }),
  destroyTab: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TAB_DESTROY, { id }),
  navigateTab: (id: string, url: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAB_NAVIGATE, { id, url }),
  updateTabBounds: (rect: any) => ipcRenderer.invoke(IPC_CHANNELS.TAB_UPDATE_BOUNDS, rect),
  saveWorkspace: (name: string, layout: Record<string, unknown>, tabs?: unknown) =>
    ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_SAVE, { name, layout, tabs }),
  loadWorkspace: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LOAD, { id }),
  listWorkspaces: () => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LIST),
  loadExtension: () => ipcRenderer.invoke(IPC_CHANNELS.EXTENSION_LOAD),
  listDirectory: (path: string) => ipcRenderer.invoke(IPC_CHANNELS.FS_LIST_DIRECTORY, { path }),
  readFile: (path: string) => ipcRenderer.invoke(IPC_CHANNELS.FS_READ_FILE, { path }),
  writeFile: (path: string, content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FS_WRITE_FILE, { path, content }),
  getSystemStats: () => ipcRenderer.invoke(IPC_CHANNELS.SYS_GET_STATS),
  getStatsOverview: () => ipcRenderer.invoke(IPC_CHANNELS.STATS_OVERVIEW),
  filesGetMetadata: (filePath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_METADATA, { path: filePath }),
  filesGetPreview: (filePath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_PREVIEW, { path: filePath }),
  filesGetTags: (filePath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_TAGS, { path: filePath }),
  filesSetTags: (filePath: string, tags: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_SET_TAGS, { path: filePath, tags }),
  filesGetColors: () => ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_COLORS),
  filesSetColor: (filePath: string, color: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_SET_COLOR, { path: filePath, color }),
  filesGetFavorites: () => ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_FAVORITES),
  filesAddFavorite: (folder: { name: string; path: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_ADD_FAVORITE, { folder }),
  filesRemoveFavorite: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_REMOVE_FAVORITE, { id }),
  filesGetSmartFolders: () => ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_SMART_FOLDERS),
  filesSaveSmartFolder: (folder: { name: string; rule: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_SAVE_SMART_FOLDER, { folder }),
  filesDeleteSmartFolder: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_DELETE_SMART_FOLDER, { id }),
  filesFindDuplicates: (searchPath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_FIND_DUPLICATES, { path: searchPath }),
  filesCompareFiles: (path1: string, path2: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_COMPARE_FILES, { path1, path2 }),
  filesGetFolderSize: (folderPath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_FOLDER_SIZE, { path: folderPath }),
  filesGetRecentChanges: (limit?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_RECENT_CHANGES, { limit }),
  filesGetFileSize: (filePath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_FILE_SIZE, { path: filePath }),
  filesGetDirectorySize: (dirPath: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_GET_DIRECTORY_SIZE, { path: dirPath }),
  windowMinimize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MINIMIZE),
  windowMaximize: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MAXIMIZE),
  windowClose: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_CLOSE),
  windowToggleDevTools: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_TOGGLE_DEVTOOLS),
  windowAlwaysOnTop: (flag: boolean) => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_ALWAYS_ON_TOP, flag),
  tabToggleDevTools: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TAB_TOGGLE_DEVTOOLS, { id }),
  sessionConfigure: (profileId: string, config: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.SESSION_CONFIGURE, { profileId, config }),
  scrapeBrowser: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_SCRAPE),
  readerMode: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_READER_MODE),
  screenshot: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_SCREENSHOT),
  autoScrape: (url: string, maxPages?: number, delayMs?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.BROWSER_AUTO_SCRAPE, { url, maxPages, delayMs }),
  stopAutoScrape: () => ipcRenderer.invoke(IPC_CHANNELS.BROWSER_STOP_AUTO_SCRAPE),
  historySearch: (query: string, limit?: number) =>
    ipcRenderer.invoke('history:search', { query, limit }),
  historyList: () => ipcRenderer.invoke(IPC_CHANNELS.HISTORY_LIST),
  historyAdd: (url: string, title: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.HISTORY_ADD, { url, title }),
  historyClear: () => ipcRenderer.invoke(IPC_CHANNELS.HISTORY_CLEAR),
  getAggregates: (table: string, groupBy?: string, aggregate?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_AGGREGATES, { table, groupBy, aggregate }),
  dbVacuum: () => ipcRenderer.invoke(IPC_CHANNELS.DB_VACUUM),
  dbBackup: () => ipcRenderer.invoke(IPC_CHANNELS.DB_BACKUP),
  dbRestore: () => ipcRenderer.invoke(IPC_CHANNELS.DB_RESTORE),
  leadsList: () => ipcRenderer.invoke(IPC_CHANNELS.LEADS_LIST),
  leadsAdd: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_ADD, data),
  leadsUpdate: (leadId: string, updateData: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_UPDATE, { leadId, updateData }),
  leadsDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_DELETE, { id }),
  leadsClear: () => ipcRenderer.invoke(IPC_CHANNELS.LEADS_CLEAR),
  leadsListDuplicates: () => ipcRenderer.invoke(IPC_CHANNELS.LEADS_LIST_DUPLICATES),
  leadsMerge: (lead1Id: string, lead2Id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_MERGE, { lead1Id, lead2Id }),
  leadsValidateEmails: (leadIds?: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_VALIDATE_EMAILS, { leadIds }),
  leadsDedupe: (threshold?: number) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_DEDUPE, { threshold }),
  leadsGenerateProposal: (leadId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_GENERATE_PROPOSAL, { leadId }),
  leadsAutoNote: (leadId: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_AUTO_NOTE, { leadId }),
  leadsSetOwner: (leadId: string, owner: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_SET_OWNER, { leadId, owner }),
  leadsSetFollowUp: (leadId: string, dueAt: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_SET_FOLLOW_UP, { leadId, dueAt }),
  leadsAddReminder: (leadId: string, title: string, dueAt: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_ADD_REMINDER, { leadId, title, dueAt }),
  leadsListReminders: (leadId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_LIST_REMINDERS, { leadId }),
  leadsCompleteReminder: (reminderId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_COMPLETE_REMINDER, { reminderId }),
  leadsSetWinLoss: (leadId: string, reason: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_SET_WIN_LOSS, { leadId, reason }),
  leadsSetDoNotContact: (leadId: string, enabled: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_SET_DO_NOT_CONTACT, { leadId, enabled }),
  leadsSetTerritory: (leadId: string, territory: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_SET_TERRITORY, { leadId, territory }),
  leadsSetReferralSource: (leadId: string, referralSource: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_SET_REFERRAL_SOURCE, { leadId, referralSource }),
  leadsExportGoogleSheets: (leadIds?: string[], spreadsheetId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_EXPORT_GOOGLE_SHEETS, { leadIds, spreadsheetId }),
  leadsImportCSV: (content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_IMPORT_CSV, { content }),
  leadsEnrich: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_ENRICH, { id }),
  leadsDeepEnrich: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.LEADS_DEEP_ENRICH, { id }),
  leadsCaptureScreenshot: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.LEADS_CAPTURE_SCREENSHOT, { id }),
  emailSend: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_SEND, data),
  emailAccountsList: () => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_LIST),
  emailAccountsAdd: (config: any) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_ADD, config),
  emailAccountsSync: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_SYNC, { id }),
  emailAccountsDelete: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.EMAIL_ACCOUNTS_DELETE, { id }),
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
  importSettings: (config: any) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_IMPORT, { config }),
  resetSettings: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_RESET),
  generateTemplate: (niche: string, targetAudience: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.OPENAI_GENERATE_TEMPLATE, { niche, targetAudience }),
  appLockIsEnabled: () => ipcRenderer.invoke(IPC_CHANNELS.APP_LOCK_IS_ENABLED),
  appLockSetup: (pin: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_LOCK_SETUP, { pin }),
  appLockValidate: (pin: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_LOCK_VALIDATE, { pin }),
  appLockDisable: (pin: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_LOCK_DISABLE, { pin }),
  vaultSet: (label: string, secretType: string, plaintext: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.VAULT_SET, { label, secretType, plaintext }),
  vaultGet: (label: string, secretType: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.VAULT_GET, { label, secretType }),
  vaultList: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_LIST),
  jobsList: () => ipcRenderer.invoke(IPC_CHANNELS.JOBS_LIST),
  jobsRetry: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.JOBS_RETRY, { jobId: id }),
  blacklistList: () => ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_LIST),
  blacklistAdd: (pattern: string, reason?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_ADD, { pattern, reason }),
  blacklistDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_DELETE, { id }),
  blacklistImportFile: (content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BLACKLIST_IMPORT_FILE, { content }),
  checkWebsite: (url: string) => ipcRenderer.invoke(IPC_CHANNELS.HEALTH_CHECK_WEBSITE, { url }),
  checkMultipleLeads: (leadIds: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_CHECK_MULTIPLE_LEADS, { leadIds }),
  getEmailStats: () => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_EMAIL_STATS),
  getDownloads: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOADS_LIST),
  notificationsList: (filters?: { read?: boolean; limit?: number }) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_LIST, filters ?? {}),
  notificationsRead: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_READ, { id }),
  notificationsDismiss: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_DISMISS, { id }),
  notificationsDismissAll: () => ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_DISMISS_ALL),
  notificationsPrefs: () => ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_PREFS),
  notificationsPrefsUpdate: (prefs: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_PREFS_UPDATE, prefs),
  loadAutomations: () => ipcRenderer.invoke(IPC_CHANNELS.AUTOMATIONS_LOAD),
  saveAutomations: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.AUTOMATIONS_SAVE, data),
  automationStats: () => ipcRenderer.invoke(IPC_CHANNELS.AUTOMATION_STATS),
  startDrip: (leadId: string, accountId: string, toEmail: string) =>
    ipcRenderer.invoke('automation:startDrip', { leadId, accountId, toEmail }),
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
  gitCommitAndPush: (message: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.GIT_COMMIT_AND_PUSH, { message }),
  createTerminal: (cols?: number, rows?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.TERMINAL_CREATE, { cols, rows }),
  writeTerminal: (id: string, data: string) =>
    ipcRenderer.send(IPC_CHANNELS.TERMINAL_INPUT, id, data),
  resizeTerminal: (id: string, cols: number, rows: number) =>
    ipcRenderer.send(IPC_CHANNELS.TERMINAL_RESIZE, id, cols, rows),
  killTerminal: (id: string) => ipcRenderer.send(IPC_CHANNELS.TERMINAL_KILL, id),
  onTerminalData: (id: string, cb: (data: string) => void) => {
    const channel = `terminal:data-${id}`
    const listener = (_e: any, data: string) => cb(data)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  },
  installPlugin: (name: string, url: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLUGINS_INSTALL, { path: url }),
  listPlugins: () => ipcRenderer.invoke(IPC_CHANNELS.PLUGINS_LIST),
  uninstallPlugin: (name: string) => ipcRenderer.invoke(IPC_CHANNELS.PLUGINS_DELETE, { id: name }),
  getScoringRules: () => ipcRenderer.invoke(IPC_CHANNELS.SCORING_GET_RULES),
  saveScoringRules: (rules: any) => ipcRenderer.invoke(IPC_CHANNELS.SCORING_SAVE_RULES, rules),
  planCrawl: (url: string) => ipcRenderer.invoke(IPC_CHANNELS.CRAWLER_PLAN, { domain: url }),
  crawlDomain: (url: string, options?: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.CRAWLER_CRAWL, { domain: url, options }),
  // Browser configuration cluster (profiles, proxies, captcha, cookies,
  // fingerprints, headless browsing, scraper templates/validation)
  browserProfilesList: () => ipcRenderer.invoke('browser:profiles:list'),
  browserProfilesSave: (profile: any) => ipcRenderer.invoke('browser:profiles:save', profile),
  browserProfilesDelete: (id: string) => ipcRenderer.invoke('browser:profiles:delete', { id }),
  browserExtensionsList: () => ipcRenderer.invoke('browser:extensions:list'),
  browserExtensionsSave: (ext: any) => ipcRenderer.invoke('browser:extensions:save', ext),
  browserExtensionsDelete: (id: string) => ipcRenderer.invoke('browser:extensions:delete', { id }),
  proxyPoolList: () => ipcRenderer.invoke('proxy:pool:list'),
  proxyPoolSave: (proxy: any) => ipcRenderer.invoke('proxy:pool:save', proxy),
  proxyPoolDelete: (id: string) => ipcRenderer.invoke('proxy:pool:delete', { id }),
  proxyGetProfiles: () => ipcRenderer.invoke('proxy:get-profiles'),
  proxyCheckHealth: () => ipcRenderer.invoke('proxy:check-health'),
  proxyMonitor: () => ipcRenderer.invoke('proxy:monitor'),
  proxySetProxies: (profileId: string, proxies: any[]) =>
    ipcRenderer.invoke('proxy:set-proxies', { profileId, proxies }),
  proxyRotateProfile: (profileId: string) =>
    ipcRenderer.invoke('proxy:rotate-profile', { profileId }),
  captchaGetBalance: (provider: string, apiKey: string) =>
    ipcRenderer.invoke('captcha:get-balance', { provider, apiKey }),
  captchaGetConfig: () => ipcRenderer.invoke('captcha:get-config'),
  captchaSaveConfig: (provider: string, apiKey: string) =>
    ipcRenderer.invoke('captcha:save-config', { provider, apiKey }),
  cookieList: (profileId: string | undefined, url?: string) =>
    ipcRenderer.invoke('cookie:list', { profileId, url }),
  cookieSet: (profileId: string | undefined, cookie: any) =>
    ipcRenderer.invoke('cookie:set', { profileId, cookie }),
  cookieDelete: (profileId: string | undefined, url: string | undefined, name: string) =>
    ipcRenderer.invoke('cookie:delete', { profileId, url, name }),
  cookieImport: (profileId: string | undefined, data: any) =>
    ipcRenderer.invoke('cookie:import', { profileId, data }),
  cookieExport: (profileId: string | undefined, url?: string) =>
    ipcRenderer.invoke('cookie:export', { profileId, url }),
  fingerprintGet: (profileId: string) => ipcRenderer.invoke('fingerprint:get', { profileId }),
  fingerprintSave: (profileId: string, config: any) =>
    ipcRenderer.invoke('fingerprint:save', { profileId, config }),
  headlessGetProfiles: () => ipcRenderer.invoke('headless:get-profiles'),
  headlessSaveProfile: (profile: any) => ipcRenderer.invoke('headless:save-profile', { profile }),
  headlessGetTabs: () => ipcRenderer.invoke('headless:get-tabs'),
  headlessCreateTab: (url: string, profileId?: string) =>
    ipcRenderer.invoke('headless:create-tab', { url, profileId }),
  headlessCloseTab: (tabId: string) => ipcRenderer.invoke('headless:close-tab', { tabId }),
  headlessScrape: (url: string, profileId?: string) =>
    ipcRenderer.invoke('headless:scrape', { url, profileId }),
  headlessScreenshot: (options: { url?: string; profileId?: string; tabId?: string }) =>
    ipcRenderer.invoke('headless:screenshot', options),
  scraperTemplatesList: () => ipcRenderer.invoke('scraper:template:list'),
  scraperTemplateSave: (templateData: any) =>
    ipcRenderer.invoke('scraper:template:save', templateData),
  scraperTemplateDelete: (id: string) => ipcRenderer.invoke('scraper:template:delete', { id }),
  scraperTemplateApply: (tabId: string, templateId: string) =>
    ipcRenderer.invoke('scraper:template:apply', { tabId, templateId }),
  scraperTemplateGenerate: (tabId: string, url?: string) =>
    ipcRenderer.invoke('scraper:template:generate', { tabId, url }),
  scraperValidate: (rows: any[]) => ipcRenderer.invoke('scraper:validate', { rows }),
  onTabCreatedByMain: (callback: (data: { id: string; url: string }) => void) => {
    const channel = IPC_CHANNELS.EVENT_TAB_CREATED_BY_MAIN
    const listener = (_event: any, data: { id: string; url: string }) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  },
  onEmailNewMessages: (callback: (data: any) => void) => {
    const channel = IPC_CHANNELS.EVENT_EMAIL_NEW_MESSAGES
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  },
  onScrapeProgress: (callback: (data: any) => void) => {
    const channel = IPC_CHANNELS.EVENT_SCRAPE_PROGRESS
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  },
  onWorkspaceLaunchBrowser: (callback: () => void) => {
    const channel = IPC_CHANNELS.EVENT_WORKSPACE_LAUNCH_BROWSER
    const listener = () => callback()
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  },
  onLeadReplied: (callback: (data: any) => void) => {
    const channel = IPC_CHANNELS.EVENT_LEAD_REPLIED
    const listener = (_event: any, data: any) => callback(data)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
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
  },

  // Bulk Operations
  bulkImportPreview: (content: string, format: 'csv' | 'json') =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_IMPORT_PREVIEW, { content, format }),
  bulkImportRun: (job: any, content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_IMPORT_RUN, { job, content }),
  bulkImportPause: (jobId: string) => ipcRenderer.invoke(IPC_CHANNELS.BULK_IMPORT_PAUSE, { jobId }),
  bulkImportResume: (jobId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_IMPORT_RESUME, { jobId }),
  bulkImportCancel: (jobId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_IMPORT_CANCEL, { jobId }),
  bulkImportRollback: (jobId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_IMPORT_ROLLBACK, { jobId }),
  bulkExportRun: (job: any) => ipcRenderer.invoke(IPC_CHANNELS.BULK_EXPORT_RUN, { job }),
  bulkGetJob: (jobId: string) => ipcRenderer.invoke(IPC_CHANNELS.BULK_GET_JOB, { jobId }),
  bulkListJobs: () => ipcRenderer.invoke(IPC_CHANNELS.BULK_LIST_JOBS),
  bulkGetHistory: (type?: 'import' | 'export', limit?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_GET_HISTORY, { type, limit }),
  bulkGetStats: () => ipcRenderer.invoke(IPC_CHANNELS.BULK_GET_STATS),
  bulkGetFields: () => ipcRenderer.invoke(IPC_CHANNELS.BULK_GET_FIELDS),
  bulkValidateMappings: (mappings: any, headers: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_VALIDATE_MAPPINGS, { mappings, headers }),
  bulkGetExportContent: (jobId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.BULK_GET_EXPORT_CONTENT, { jobId }),
  bulkClearHistory: () => ipcRenderer.invoke(IPC_CHANNELS.BULK_CLEAR_HISTORY),

  // Team Assignment & Routing
  teamListMembers: () => ipcRenderer.invoke(IPC_CHANNELS.TEAM_LIST_MEMBERS),
  teamAddMember: (member: any) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_ADD_MEMBER, member),
  teamUpdateMember: (member: any) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_UPDATE_MEMBER, member),
  teamDeleteMember: (memberId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_DELETE_MEMBER, { memberId }),
  teamListRules: () => ipcRenderer.invoke(IPC_CHANNELS.TEAM_LIST_RULES),
  teamSaveRule: (rule: any) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_SAVE_RULE, rule),
  teamDeleteRule: (ruleId: string) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_DELETE_RULE, { ruleId }),
  teamAssignLead: (leadId: string, assignee: string, assignedBy: string, ruleId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_ASSIGN_LEAD, { leadId, assignee, assignedBy, ruleId }),
  teamAutoAssign: (leadId: string, strategy?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_AUTO_ASSIGN, { leadId, strategy }),
  teamReassignLead: (leadId: string, newAssignee: string, reassignedBy: string, reason?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_REASSIGN_LEAD, {
      leadId,
      newAssignee,
      reassignedBy,
      reason
    }),
  teamRequestHandoff: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_REQUEST_HANDOFF, data),
  teamRespondHandoff: (handoffId: string, accepted: boolean, respondedBy: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_RESPOND_HANDOFF, { handoffId, accepted, respondedBy }),
  teamGetHandoffs: (leadId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_GET_HANDOFFS, { leadId }),
  teamAddNote: (note: any) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_ADD_NOTE, note),
  teamGetNotes: (leadId?: string) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_GET_NOTES, { leadId }),
  teamPinNote: (noteId: string) => ipcRenderer.invoke(IPC_CHANNELS.TEAM_PIN_NOTE, { noteId }),
  teamGetActivity: (leadId?: string, limit?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_GET_ACTIVITY, { leadId, limit }),
  teamGetStats: () => ipcRenderer.invoke(IPC_CHANNELS.TEAM_GET_STATS),
  teamUpdateLoads: () => ipcRenderer.invoke(IPC_CHANNELS.TEAM_UPDATE_LOADS),
  teamGetAssignmentHistory: (leadId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_GET_ASSIGNMENT_HISTORY, { leadId }),
  teamGetMemberWorkload: (memberId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEAM_GET_MEMBER_WORKLOAD, { memberId }),

  // Custom Fields
  customFieldsList: (entityType?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_LIST, { entityType }),
  customFieldsSave: (field: any) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_SAVE, field),
  customFieldsDelete: (fieldId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_DELETE, { fieldId }),
  customFieldsGetSchema: (entityType: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_GET_SCHEMA, { entityType }),
  customFieldsValidate: (entityType: string, data: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_VALIDATE, { entityType, data }),
  customFieldsSetValue: (entityType: string, entityId: string, fieldId: string, value: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_SET_VALUE, {
      entityType,
      entityId,
      fieldId,
      value
    }),
  customFieldsGetValues: (entityType: string, entityId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_GET_VALUES, { entityType, entityId }),
  customFieldsReorder: (entityType: string, fieldIds: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_REORDER, { entityType, fieldIds }),
  customFieldsDuplicate: (fieldId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_DUPLICATE, { fieldId }),
  customFieldsExport: (entityType?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_EXPORT, { entityType }),
  customFieldsImport: (schema: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_IMPORT, { schema }),
  customFieldsGetGroups: (entityType: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_GET_GROUPS, { entityType }),
  customFieldsGetStats: () => ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_GET_STATS),
  customFieldsInitDefaults: () => ipcRenderer.invoke(IPC_CHANNELS.CUSTOM_FIELDS_INIT_DEFAULTS),

  // Integration Marketplace
  integrationsList: () => ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_LIST),
  integrationsSave: (integration: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_SAVE, integration),
  integrationsDelete: (integrationId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_DELETE, { integrationId }),
  integrationsGet: (integrationId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_GET, { integrationId }),
  integrationsGetBuiltins: () => ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_GET_BUILTINS),
  integrationsTest: (integrationId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_TEST, { integrationId }),
  integrationsGetStats: () => ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_GET_STATS),
  integrationsSyncConfigsList: (integrationId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_SYNC_CONFIGS_LIST, { integrationId }),
  integrationsSyncConfigsSave: (config: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_SYNC_CONFIGS_SAVE, config),
  integrationsSyncConfigsDelete: (configId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_SYNC_CONFIGS_DELETE, { configId }),
  integrationsSyncStart: (integrationId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_SYNC_START, { integrationId }),
  integrationsSyncQueue: (configId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_SYNC_QUEUE, { configId }),
  integrationsProcessQueue: () => ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_PROCESS_QUEUE),
  integrationsLogs: (integrationId?: string, configId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INTEGRATIONS_LOGS, { integrationId, configId }),

  // Advanced Search & Saved Filters
  searchAdvanced: (query: string, filters: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.SEARCH_ADVANCED, { query, filters }),
  searchFullText: (query: string, options?: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.SEARCH_FULL_TEXT, { query, options }),
  searchSavedFilters: () => ipcRenderer.invoke(IPC_CHANNELS.SEARCH_SAVED_FILTERS),
  searchSaveFilter: (filter: any) => ipcRenderer.invoke(IPC_CHANNELS.SEARCH_SAVE_FILTER, filter),
  searchDeleteFilter: (filterId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SEARCH_DELETE_FILTER, { filterId }),
  searchBuildQuery: (filters: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.SEARCH_BUILD_QUERY, { filters }),

  // Email Drip Campaigns
  dripList: () => ipcRenderer.invoke(IPC_CHANNELS.DRIP_LIST),
  dripCreate: (campaign: any) => ipcRenderer.invoke(IPC_CHANNELS.DRIP_CREATE, campaign),
  dripUpdate: (campaign: any) => ipcRenderer.invoke(IPC_CHANNELS.DRIP_UPDATE, campaign),
  dripDelete: (campaignId: string) => ipcRenderer.invoke(IPC_CHANNELS.DRIP_DELETE, { campaignId }),
  dripStart: (campaignId: string) => ipcRenderer.invoke(IPC_CHANNELS.DRIP_START, { campaignId }),
  dripPause: (campaignId: string) => ipcRenderer.invoke(IPC_CHANNELS.DRIP_PAUSE, { campaignId }),
  dripEnroll: (campaignId: string, leadIds: string[]) =>
    ipcRenderer.invoke(IPC_CHANNELS.DRIP_ENROLL, { campaignId, leadIds }),
  dripUnenroll: (campaignId: string, leadId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DRIP_UNENROLL, { campaignId, leadId }),
  dripGetEnrolled: (campaignId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DRIP_GET_ENROLLED, { campaignId }),
  dripStats: (campaignId?: string) => ipcRenderer.invoke(IPC_CHANNELS.DRIP_STATS, { campaignId }),

  // Document Generation
  docGenerate: (templateId: string, leadId: string, options?: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.DOC_GENERATE, { templateId, leadId, options }),
  docGetTemplates: (category?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DOC_GET_TEMPLATES, { category }),
  docSaveTemplate: (template: any) => ipcRenderer.invoke(IPC_CHANNELS.DOC_SAVE_TEMPLATE, template),
  docDeleteTemplate: (templateId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.DOC_DELETE_TEMPLATE, { templateId }),
  docGetById: (docId: string) => ipcRenderer.invoke(IPC_CHANNELS.DOC_GET_BY_ID, { docId }),
  docList: (leadId?: string) => ipcRenderer.invoke(IPC_CHANNELS.DOC_LIST, { leadId }),
  docDelete: (docId: string) => ipcRenderer.invoke(IPC_CHANNELS.DOC_DELETE, { docId }),

  // Customer Health & Churn
  healthGetScore: (leadId: string) => ipcRenderer.invoke(IPC_CHANNELS.HEALTH_GET_SCORE, { leadId }),
  healthListScores: (limit?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_LIST_SCORES, { limit }),
  healthGetTrend: (leadId: string, days?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_GET_TREND, { leadId, days }),
  healthGetChurnRisks: (limit?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_GET_CHURN_RISKS, { limit }),
  healthSurveySend: (leadId: string, template?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_SURVEY_SEND, { leadId, template }),
  healthSurveyAnswers: (leadId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.HEALTH_SURVEY_ANSWERS, { leadId }),
  healthGetStats: () => ipcRenderer.invoke(IPC_CHANNELS.HEALTH_GET_STATS),

  // SLA & Escalation
  slaTemplates: () => ipcRenderer.invoke(IPC_CHANNELS.SLA_TEMPLATES),
  slaSaveTemplate: (template: any) => ipcRenderer.invoke(IPC_CHANNELS.SLA_SAVE_TEMPLATE, template),
  slaDeleteTemplate: (templateId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SLA_DELETE_TEMPLATE, { templateId }),
  slaStartTimer: (leadId: string, templateId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SLA_START_TIMER, { leadId, templateId }),
  slaCheck: () => ipcRenderer.invoke(IPC_CHANNELS.SLA_CHECK),
  slaEscalate: (timerId: string, reason: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SLA_ESCALATE, { timerId, reason }),
  slaStats: () => ipcRenderer.invoke(IPC_CHANNELS.SLA_STATS),

  // Pipeline & Deal Tracker
  pipelineGetDeals: (leadId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_GET_DEALS, { leadId }),
  pipelineSaveDeal: (deal: any) => ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_SAVE_DEAL, deal),
  pipelineUpdateDeal: (dealId: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_UPDATE_DEAL, { dealId, updates }),
  pipelineDeleteDeal: (dealId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_DELETE_DEAL, { dealId }),
  pipelineGetStages: () => ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_GET_STAGES),
  pipelineForecast: (options?: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_FORECAST, { options }),
  pipelineWinLoss: () => ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_WIN_LOSS),
  pipelineStats: () => ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_STATS),
  pipelineGetView: () => ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_GET_VIEW),

  // Invoicing
  invoiceList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.INVOICE_LIST, { filters }),
  invoiceGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.INVOICE_GET, { id }),
  invoiceCreate: (options: any) => ipcRenderer.invoke(IPC_CHANNELS.INVOICE_CREATE, options),
  invoiceUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.INVOICE_UPDATE, { id, updates }),
  invoiceDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.INVOICE_DELETE, { id }),
  invoiceSend: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.INVOICE_SEND, { id }),
  invoiceRecordPayment: (id: string, payment: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.INVOICE_RECORD_PAYMENT, { id, payment }),
  invoiceStats: () => ipcRenderer.invoke(IPC_CHANNELS.INVOICE_GET_STATS),
  invoicePayments: (invoiceId?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.INVOICE_PAYMENTS, { invoiceId }),
  taskList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.TASK_LIST, { filters }),
  taskGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TASK_GET, { id }),
  taskCreate: (task: any) => ipcRenderer.invoke(IPC_CHANNELS.TASK_CREATE, task),
  taskUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.TASK_UPDATE, { id, updates }),
  taskDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TASK_DELETE, { id }),
  milestoneList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.MILESTONE_LIST, { filters }),
  milestoneGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.MILESTONE_GET, { id }),
  milestoneCreate: (milestone: any) => ipcRenderer.invoke(IPC_CHANNELS.MILESTONE_CREATE, milestone),
  milestoneUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.MILESTONE_UPDATE, { id, updates }),
  milestoneDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.MILESTONE_DELETE, { id }),
  timeList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.TIME_LIST, { filters }),
  timeGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TIME_GET, { id }),
  timeStart: (entry: any) => ipcRenderer.invoke(IPC_CHANNELS.TIME_START, entry),
  timeStop: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TIME_STOP, { id }),
  timeCreate: (entry: any) => ipcRenderer.invoke(IPC_CHANNELS.TIME_CREATE, entry),
  timeUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.TIME_UPDATE, { id, updates }),
  timeDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TIME_DELETE, { id }),
  timeStats: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.TIME_STATS, { filters }),
  templateList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATE_LIST, { filters }),
  templateGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATE_GET, { id }),
  templateCreate: (tpl: any) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATE_CREATE, tpl),
  templateUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.TEMPLATE_UPDATE, { id, updates }),
  templateDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATE_DELETE, { id }),
  templateClone: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TEMPLATE_CLONE, { id }),
  kickoffGet: (projectId: string) => ipcRenderer.invoke(IPC_CHANNELS.KICKOFF_GET, { projectId }),
  kickoffCreate: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.KICKOFF_CREATE, data),
  kickoffUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.KICKOFF_UPDATE, { id, updates }),
  portalList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.PORTAL_LIST, { filters }),
  portalGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.PORTAL_GET, { id }),
  portalCreate: (portal: any) => ipcRenderer.invoke(IPC_CHANNELS.PORTAL_CREATE, portal),
  portalUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.PORTAL_UPDATE, { id, updates }),
  portalDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.PORTAL_DELETE, { id }),
  testCaseList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.TESTCASE_LIST, { filters }),
  testCaseGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TESTCASE_GET, { id }),
  testCaseCreate: (tc: any) => ipcRenderer.invoke(IPC_CHANNELS.TESTCASE_CREATE, tc),
  testCaseUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.TESTCASE_UPDATE, { id, updates }),
  testCaseDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TESTCASE_DELETE, { id }),
  testCaseRun: (id: string, status: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TESTCASE_RUN, { id, status }),
  qualityGateGet: (moduleName?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.QUALITYGATE_GET, { moduleName }),
  cicdList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.CICD_LIST, { filters }),
  cicdGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.CICD_GET, { id }),
  cicdCreate: (pipe: any) => ipcRenderer.invoke(IPC_CHANNELS.CICD_CREATE, pipe),
  cicdUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.CICD_UPDATE, { id, updates }),
  cicdDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.CICD_DELETE, { id }),
  cicdRun: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.CICD_RUN, { id }),
  riskList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.RISK_LIST, { filters }),
  riskGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.RISK_GET, { id }),
  riskCreate: (risk: any) => ipcRenderer.invoke(IPC_CHANNELS.RISK_CREATE, risk),
  riskUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.RISK_UPDATE, { id, updates }),
  riskDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.RISK_DELETE, { id }),
  dependencyList: () => ipcRenderer.invoke(IPC_CHANNELS.DEPENDENCY_LIST, {}),
  dependencyAdd: (dep: any) => ipcRenderer.invoke(IPC_CHANNELS.DEPENDENCY_ADD, dep),
  dependencyRemove: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.DEPENDENCY_REMOVE, { id }),
  rbacRoles: () => ipcRenderer.invoke(IPC_CHANNELS.RBAC_ROLES, {}),
  rbacPermissions: () => ipcRenderer.invoke(IPC_CHANNELS.RBAC_PERMISSIONS, {}),
  rbacUserRoles: (userId: string) => ipcRenderer.invoke(IPC_CHANNELS.RBAC_USER_ROLES, { userId }),
  rbacCreateRole: (role: any) => ipcRenderer.invoke(IPC_CHANNELS.RBAC_CREATE_ROLE, role),
  rbacUpdateRole: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.RBAC_UPDATE_ROLE, { id, updates }),
  rbacDeleteRole: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.RBAC_DELETE_ROLE, { id }),
  rbacAssignRole: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.RBAC_ASSIGN_ROLE, data),
  rbacRemoveRole: (data: any) => ipcRenderer.invoke(IPC_CHANNELS.RBAC_REMOVE_ROLE, data),
  vendorList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.VENDOR_LIST, { filters }),
  vendorGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.VENDOR_GET, { id }),
  vendorCreate: (vendor: any) => ipcRenderer.invoke(IPC_CHANNELS.VENDOR_CREATE, vendor),
  vendorUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.VENDOR_UPDATE, { id, updates }),
  vendorDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.VENDOR_DELETE, { id }),
  ticketList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.TICKET_LIST, { filters }),
  ticketGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TICKET_GET, { id }),
  ticketCreate: (ticket: any) => ipcRenderer.invoke(IPC_CHANNELS.TICKET_CREATE, ticket),
  ticketUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.TICKET_UPDATE, { id, updates }),
  ticketDelete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.TICKET_DELETE, { id }),
  changeList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.CHANGE_LIST, { filters }),
  changeGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.CHANGE_GET, { id }),
  changeCreate: (cr: any) => ipcRenderer.invoke(IPC_CHANNELS.CHANGE_CREATE, cr),
  changeUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHANGE_UPDATE, { id, updates }),
  changeApprove: (id: string, approver: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHANGE_APPROVE, { id, approver }),
  changeReject: (id: string, approver: string, reason?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHANGE_REJECT, { id, approver, reason }),
  renewalList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.RENEWAL_LIST, { filters }),
  renewalGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.RENEWAL_GET, { id }),
  renewalCreate: (r: any) => ipcRenderer.invoke(IPC_CHANNELS.RENEWAL_CREATE, r),
  renewalUpdate: (id: string, updates: any) =>
    ipcRenderer.invoke(IPC_CHANNELS.RENEWAL_UPDATE, { id, updates }),
  pluginHotReload: (pluginId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLUGINS_RELOAD, { id: pluginId }),
  activityList: (filters?: any) => ipcRenderer.invoke(IPC_CHANNELS.ACTIVITY_LIST, { filters }),
  activityGet: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.ACTIVITY_GET, { id }),

  // System Control (Jarvis-style PC automation)
  shellExecute: (options: {
    command: string
    mode?: 'cmd' | 'powershell' | 'bash'
    cwd?: string
    timeoutMs?: number
    env?: Record<string, string>
  }) => ipcRenderer.invoke('shell:execute', options),
  shellExecutePowerShell: (command: string, timeoutMs?: number) =>
    ipcRenderer.invoke('shell:executePowerShell', command, timeoutMs),
  shellExecuteBash: (command: string, timeoutMs?: number) =>
    ipcRenderer.invoke('shell:executeBash', command, timeoutMs),
  processList: () => ipcRenderer.invoke('process:list'),
  processKill: (pid: number, signal?: string) =>
    ipcRenderer.invoke('process:kill', { pid, signal }),
  appLaunch: (appPath: string) => ipcRenderer.invoke('app:launch', appPath),
  appList: () => ipcRenderer.invoke('app:list'),
  screenCapture: () => ipcRenderer.invoke('screen:capture'),
  screenCaptureWindow: () => ipcRenderer.invoke('screen:captureWindow'),

  // Unified Automation Engine
  automationStatus: () => ipcRenderer.invoke('automation:status'),
  automationSetMode: (mode: 'rule-based' | 'ai-assisted') =>
    ipcRenderer.invoke('automation:setMode', mode),
  automationSetDryRun: (enabled: boolean) => ipcRenderer.invoke('automation:setDryRun', enabled),
  automationRegisterTrigger: (trigger: any) =>
    ipcRenderer.invoke('automation:registerTrigger', trigger),
  automationRemoveTrigger: (triggerId: string) =>
    ipcRenderer.invoke('automation:removeTrigger', { triggerId }),
  automationListTriggers: () => ipcRenderer.invoke('automation:listTriggers'),
  automationFireEvent: (event: string, module: string, payload: any) =>
    ipcRenderer.invoke('automation:fireEvent', { event, module, payload }),
  automationExecuteWorkflow: (workflowId: string, context: any) =>
    ipcRenderer.invoke('automation:executeWorkflow', { workflowId, context }),
  automationListWorkflows: () => ipcRenderer.invoke('automation:listWorkflows'),

  // AI Personalization
  aiPersonalizeOpeners: (leadId: string, options?: any) =>
    ipcRenderer.invoke('ai:personalizeOpeners', { leadId, options }),
  aiIsEnabled: () => ipcRenderer.invoke('ai:isEnabled')
}
