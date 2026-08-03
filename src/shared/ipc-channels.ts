export const IPC_CHANNELS = {
  // Window
  WINDOW_MINIMIZE: 'window:minimize' as const,
  WINDOW_MAXIMIZE: 'window:maximize' as const,
  WINDOW_CLOSE: 'window:close' as const,

  // Tab management
  TAB_CREATE: 'tab:create' as const,
  TAB_ACTIVATE: 'tab:activate' as const,
  TAB_DESTROY: 'tab:destroy' as const,
  TAB_NAVIGATE: 'tab:navigate' as const,
  TAB_UPDATE_BOUNDS: 'tab:updateBounds' as const,
  TAB_TOGGLE_DEVTOOLS: 'tab:toggleDevTools' as const,

  // Session
  SESSION_CONFIGURE: 'session:configure' as const,

  // Leads
  LEADS_LIST: 'leads:list' as const,
  LEADS_ADD: 'leads:add' as const,
  LEADS_UPDATE: 'leads:update' as const,
  LEADS_DELETE: 'leads:delete' as const,
  LEADS_CLEAR: 'leads:clear' as const,
  LEADS_IMPORT_CSV: 'leads:importCSV' as const,
  LEADS_ENRICH: 'leads:enrich' as const,
  LEADS_DEEP_ENRICH: 'leads:deep-enrich' as const,
  LEADS_GENERATE_PROPOSAL: 'leads:generate-proposal' as const,
  LEADS_AUTO_NOTE: 'leads:auto-note' as const,
  LEADS_LIST_DUPLICATES: 'leads:listDuplicates' as const,
  LEADS_MERGE: 'leads:merge' as const,
  LEADS_VALIDATE_EMAILS: 'leads:validateEmails' as const,
  LEADS_CAPTURE_SCREENSHOT: 'leads:captureScreenshot' as const,

  // Email
  EMAIL_SEND: 'email:send' as const,
  EMAIL_VERIFY: 'email:verify' as const,
  EMAIL_ACCOUNTS_LIST: 'email-accounts:list' as const,
  EMAIL_ACCOUNTS_ADD: 'email-accounts:add' as const,
  EMAIL_ACCOUNTS_SYNC: 'email-accounts:sync' as const,
  EMAIL_ACCOUNTS_DELETE: 'email-accounts:delete' as const,
  EMAIL_ACCOUNTS_VERIFY: 'email-accounts:verify' as const,
  EMAIL_OAUTH_GOOGLE: 'email:oauth:google' as const,
  EMAIL_OAUTH_OUTLOOK: 'email:oauth:outlook' as const,
  THREADS_LIST: 'threads:list' as const,
  MESSAGES_LIST: 'messages:list' as const,
  MESSAGES_LIST_SENT: 'messages:listSent' as const,

  // File system
  FS_LIST_DIRECTORY: 'fs:listDirectory' as const,
  FS_READ_FILE: 'fs:readFile' as const,
  FS_WRITE_FILE: 'fs:writeFile' as const,

  // Browser
  BROWSER_SCRAPE: 'browser:scrape' as const,
  BROWSER_READER_MODE: 'browser:readerMode' as const,
  BROWSER_SCREENSHOT: 'browser:screenshot' as const,
  BROWSER_AUTO_SCRAPE: 'browser:autoScrape' as const,
  BROWSER_STOP_AUTO_SCRAPE: 'browser:stopAutoScrape' as const,

  // Database
  DB_GET_AGGREGATES: 'db:get-aggregates' as const,
  DB_BACKUP: 'db:backup' as const,
  DB_RESTORE: 'db:restore' as const,
  DB_MIGRATE: 'db:migrate' as const,

  // Workspace
  WORKSPACE_SAVE: 'workspace:save' as const,
  WORKSPACE_LOAD: 'workspace:load' as const,
  WORKSPACE_LIST: 'workspace:list' as const,

  // History
  HISTORY_LIST: 'history:list' as const,
  HISTORY_ADD: 'history:add' as const,
  HISTORY_CLEAR: 'history:clear' as const,

  // Settings
  SETTINGS_GET_KEYS: 'settings:getKeys' as const,
  SETTINGS_SAVE_KEYS: 'settings:saveKeys' as const,
  SETTINGS_TEST_CONNECTION: 'settings:testConnection' as const,
  SETTINGS_IMPORT: 'settings:import' as const,
  SETTINGS_RESET: 'settings:reset' as const,

  // Vault
  VAULT_SET: 'vault:set' as const,
  VAULT_GET: 'vault:get' as const,
  VAULT_LIST: 'vault:list' as const,

  // Jobs
  JOBS_LIST: 'jobs:list' as const,
  JOBS_RETRY: 'jobs:retry' as const,

  // Blacklist
  BLACKLIST_LIST: 'blacklist:list' as const,
  BLACKLIST_ADD: 'blacklist:add' as const,
  BLACKLIST_DELETE: 'blacklist:delete' as const,

  // System
  SYS_GET_STATS: 'sys:getStats' as const,

  // Health
  HEALTH_CHECK_WEBSITE: 'health:checkWebsite' as const,
  HEALTH_CHECK_MULTIPLE_LEADS: 'health:checkMultipleLeads' as const,

  // App Lock
  APP_LOCK_IS_ENABLED: 'appLock:isEnabled' as const,
  APP_LOCK_SETUP: 'appLock:setup' as const,
  APP_LOCK_VALIDATE: 'appLock:validate' as const,
  APP_LOCK_DISABLE: 'appLock:disable' as const,

  // Reports
  REPORTS_EMAIL_STATS: 'reports:emailStats' as const,

  // Downloads
  DOWNLOADS_LIST: 'downloads:list' as const,

  // Automations
  AUTOMATIONS_LOAD: 'automations:load' as const,
  AUTOMATIONS_SAVE: 'automations:save' as const,

  // Templates
  TEMPLATES_LIST: 'templates:list' as const,
  TEMPLATES_SAVE: 'templates:save' as const,

  // Notes
  NOTES_LIST: 'notes:list' as const,
  NOTES_SAVE: 'notes:save' as const,
  NOTES_READ: 'notes:read' as const,
  NOTES_DELETE: 'notes:delete' as const,

  // Assets
  ASSETS_LIST: 'assets:list' as const,
  ASSETS_UPLOAD: 'assets:upload' as const,
  ASSETS_DELETE: 'assets:delete' as const,

  // Git
  GIT_STATUS: 'git:status' as const,
  GIT_LOG: 'git:log' as const,
  GIT_GET_CREDENTIALS: 'git:getCredentials' as const,
  GIT_SAVE_CREDENTIALS: 'git:saveCredentials' as const,
  GIT_COMMIT_AND_PUSH: 'git:commitAndPush' as const,

  // Terminal
  TERMINAL_CREATE: 'terminal:create' as const,
  TERMINAL_INPUT: 'terminal:input' as const,
  TERMINAL_RESIZE: 'terminal:resize' as const,
  TERMINAL_KILL: 'terminal:kill' as const,

  // Plugins
  PLUGIN_INSTALL: 'plugin:install' as const,
  PLUGIN_LIST: 'plugin:list' as const,
  PLUGIN_UNINSTALL: 'plugin:uninstall' as const,

  // Scoring
  SCORING_GET_RULES: 'scoring:getRules' as const,
  SCORING_SAVE_RULES: 'scoring:saveRules' as const,

  // Crawler
  CRAWLER_PLAN: 'crawler:plan' as const,

  // Extension
  EXTENSION_LOAD: 'extension:load' as const,
  LOAD_EXTENSION: 'loadExtension' as const,

  // Events (renderer -> main via send)
  EVENT_TAB_CREATED_BY_MAIN: 'tab:created-by-main' as const,
  EVENT_EMAIL_NEW_MESSAGES: 'email:new-messages' as const,
  EVENT_SCRAPE_PROGRESS: 'scrape:progress' as const,
  EVENT_WORKSPACE_LAUNCH_BROWSER: 'workspace:launch-browser' as const,

  // Event Bus
  EVENT_BUS_PUBLISH: 'event-bus:publish' as const,
  EVENT_BUS_SUBSCRIBE: 'event-bus:subscribe' as const,
  EVENT_BUS_UNSUBSCRIBE: 'event-bus:unsubscribe' as const
} as const

export type ChannelName = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS]