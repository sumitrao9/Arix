export const IPC_CHANNELS = {
  // Window
  WINDOW_MINIMIZE: 'window:minimize' as const,
  WINDOW_MAXIMIZE: 'window:maximize' as const,
  WINDOW_CLOSE: 'window:close' as const,
  WINDOW_TOGGLE_DEVTOOLS: 'window:toggleDevTools' as const,
  WINDOW_ALWAYS_ON_TOP: 'window:alwaysOnTop' as const,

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
  LEADS_DEDUPE: 'leads:dedupe' as const,
  LEADS_CAPTURE_SCREENSHOT: 'leads:captureScreenshot' as const,
  LEADS_SET_OWNER: 'leads:setOwner' as const,
  LEADS_SET_FOLLOW_UP: 'leads:setFollowUp' as const,
  LEADS_ADD_REMINDER: 'leads:addReminder' as const,
  LEADS_LIST_REMINDERS: 'leads:listReminders' as const,
  LEADS_COMPLETE_REMINDER: 'leads:completeReminder' as const,
  LEADS_SET_WIN_LOSS: 'leads:setWinLoss' as const,
  LEADS_SET_DO_NOT_CONTACT: 'leads:setDoNotContact' as const,
  LEADS_SET_TERRITORY: 'leads:setTerritory' as const,
  LEADS_SET_REFERRAL_SOURCE: 'leads:setReferralSource' as const,
  LEADS_EXPORT_GOOGLE_SHEETS: 'leads:exportGoogleSheets' as const,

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
  DB_VACUUM: 'db:vacuum' as const,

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
  OPENAI_GENERATE_TEMPLATE: 'openai:generateTemplate' as const,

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
  BLACKLIST_IMPORT_FILE: 'blacklist:importFile' as const,

  // System
  SYS_GET_STATS: 'sys:getStats' as const,
  STATS_OVERVIEW: 'stats:overview' as const,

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
  REPORTS_TREND_STATS: 'reports:trendStats' as const,
  REPORTS_WEEKLY_EMAIL_STATS: 'reports:weeklyEmailStats' as const,

  // Downloads
  DOWNLOADS_LIST: 'downloads:list' as const,

  // Email Tracking Events
  EMAIL_GET_TRACKING_EVENTS: 'email:getTrackingEvents' as const,

  // Automations
  AUTOMATIONS_LOAD: 'automations:load' as const,
  AUTOMATIONS_SAVE: 'automations:save' as const,
  AUTOMATION_STATS: 'automation:stats' as const,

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
  TERMINAL_INPUT: 'terminal:write' as const,
  TERMINAL_RESIZE: 'terminal:resize' as const,
  TERMINAL_KILL: 'terminal:kill' as const,

  // Plugins (plural naming is canonical — used by renderer)
  PLUGINS_LIST: 'plugins:list' as const,
  PLUGINS_INSTALL: 'plugins:install' as const,
  PLUGINS_DELETE: 'plugins:delete' as const,
  PLUGINS_LOAD: 'plugins:load' as const,
  PLUGINS_UNLOAD: 'plugins:unload' as const,
  PLUGINS_RELOAD: 'plugins:reload' as const,

  // Scoring
  SCORING_GET_RULES: 'scoring:getRules' as const,
  SCORING_SAVE_RULES: 'scoring:saveRules' as const,

  // Crawler
  CRAWLER_PLAN: 'crawler:plan' as const,
  CRAWLER_CRAWL: 'crawler:crawl' as const,

  // Extension
  EXTENSION_LOAD: 'extension:load' as const,
  LOAD_EXTENSION: 'loadExtension' as const,

  // Events (renderer -> main via send)
  EVENT_TAB_CREATED_BY_MAIN: 'tab:created-by-main' as const,
  EVENT_EMAIL_NEW_MESSAGES: 'email:new-messages' as const,
  EVENT_SCRAPE_PROGRESS: 'browser:scrapeProgress' as const,
  EVENT_WORKSPACE_LAUNCH_BROWSER: 'workspace:launch-browser' as const,
  EVENT_LEAD_REPLIED: 'lead:replied' as const,

  // Event Bus
  EVENT_BUS_PUBLISH: 'event-bus:publish' as const,
  EVENT_BUS_SUBSCRIBE: 'event-bus:subscribe' as const,
  EVENT_BUS_UNSUBSCRIBE: 'event-bus:unsubscribe' as const,

  // Bulk Operations
  BULK_IMPORT_PREVIEW: 'bulk:importPreview' as const,
  BULK_IMPORT_RUN: 'bulk:importRun' as const,
  BULK_IMPORT_PAUSE: 'bulk:importPause' as const,
  BULK_IMPORT_RESUME: 'bulk:importResume' as const,
  BULK_IMPORT_CANCEL: 'bulk:importCancel' as const,
  BULK_IMPORT_ROLLBACK: 'bulk:importRollback' as const,
  BULK_EXPORT_RUN: 'bulk:exportRun' as const,
  BULK_GET_JOB: 'bulk:getJob' as const,
  BULK_LIST_JOBS: 'bulk:listJobs' as const,
  BULK_GET_HISTORY: 'bulk:getHistory' as const,
  BULK_GET_STATS: 'bulk:getStats' as const,
  BULK_GET_FIELDS: 'bulk:getFields' as const,
  BULK_VALIDATE_MAPPINGS: 'bulk:validateMappings' as const,
  BULK_GET_EXPORT_CONTENT: 'bulk:getExportContent' as const,
  BULK_CLEAR_HISTORY: 'bulk:clearHistory' as const,

  // Team Assignment & Routing
  TEAM_LIST_MEMBERS: 'team:listMembers' as const,
  TEAM_ADD_MEMBER: 'team:addMember' as const,
  TEAM_UPDATE_MEMBER: 'team:updateMember' as const,
  TEAM_DELETE_MEMBER: 'team:deleteMember' as const,
  TEAM_LIST_RULES: 'team:listRules' as const,
  TEAM_SAVE_RULE: 'team:saveRule' as const,
  TEAM_DELETE_RULE: 'team:deleteRule' as const,
  TEAM_ASSIGN_LEAD: 'team:assignLead' as const,
  TEAM_AUTO_ASSIGN: 'team:autoAssign' as const,
  TEAM_REASSIGN_LEAD: 'team:reassignLead' as const,
  TEAM_REQUEST_HANDOFF: 'team:requestHandoff' as const,
  TEAM_RESPOND_HANDOFF: 'team:respondHandoff' as const,
  TEAM_GET_HANDOFFS: 'team:getHandoffs' as const,
  TEAM_ADD_NOTE: 'team:addNote' as const,
  TEAM_GET_NOTES: 'team:getNotes' as const,
  TEAM_PIN_NOTE: 'team:pinNote' as const,
  TEAM_GET_ACTIVITY: 'team:getActivity' as const,
  TEAM_GET_STATS: 'team:getStats' as const,
  TEAM_UPDATE_LOADS: 'team:updateLoads' as const,
  TEAM_GET_ASSIGNMENT_HISTORY: 'team:getAssignmentHistory' as const,
  TEAM_GET_MEMBER_WORKLOAD: 'team:getMemberWorkload' as const,

  // Custom Fields
  CUSTOM_FIELDS_LIST: 'customFields:list' as const,
  CUSTOM_FIELDS_SAVE: 'customFields:save' as const,
  CUSTOM_FIELDS_DELETE: 'customFields:delete' as const,
  CUSTOM_FIELDS_GET_SCHEMA: 'customFields:getSchema' as const,
  CUSTOM_FIELDS_VALIDATE: 'customFields:validate' as const,
  CUSTOM_FIELDS_SET_VALUE: 'customFields:setValue' as const,
  CUSTOM_FIELDS_GET_VALUES: 'customFields:getValues' as const,
  CUSTOM_FIELDS_REORDER: 'customFields:reorder' as const,
  CUSTOM_FIELDS_DUPLICATE: 'customFields:duplicate' as const,
  CUSTOM_FIELDS_EXPORT: 'customFields:export' as const,
  CUSTOM_FIELDS_IMPORT: 'customFields:import' as const,
  CUSTOM_FIELDS_GET_GROUPS: 'customFields:getGroups' as const,
  CUSTOM_FIELDS_GET_STATS: 'customFields:getStats' as const,
  CUSTOM_FIELDS_INIT_DEFAULTS: 'customFields:initDefaults' as const,

  // Integration Marketplace
  INTEGRATIONS_LIST: 'integrations:list' as const,
  INTEGRATIONS_SAVE: 'integrations:save' as const,
  INTEGRATIONS_DELETE: 'integrations:delete' as const,
  INTEGRATIONS_GET: 'integrations:get' as const,
  INTEGRATIONS_GET_BUILTINS: 'integrations:getBuiltins' as const,
  INTEGRATIONS_TEST: 'integrations:test' as const,
  INTEGRATIONS_GET_STATS: 'integrations:getStats' as const,
  INTEGRATIONS_SYNC_CONFIGS_LIST: 'integrations:syncConfigsList' as const,
  INTEGRATIONS_SYNC_CONFIGS_SAVE: 'integrations:syncConfigsSave' as const,
  INTEGRATIONS_SYNC_CONFIGS_DELETE: 'integrations:syncConfigsDelete' as const,
  INTEGRATIONS_SYNC_START: 'integrations:syncStart' as const,
  INTEGRATIONS_SYNC_QUEUE: 'integrations:syncQueue' as const,
  INTEGRATIONS_PROCESS_QUEUE: 'integrations:processQueue' as const,
  INTEGRATIONS_LOGS: 'integrations:logs' as const,

  // Advanced Search & Saved Filters
  SEARCH_ADVANCED: 'search:advanced' as const,
  SEARCH_FULL_TEXT: 'search:fullText' as const,
  SEARCH_SAVED_FILTERS: 'search:savedFilters' as const,
  SEARCH_SAVE_FILTER: 'search:saveFilter' as const,
  SEARCH_DELETE_FILTER: 'search:deleteFilter' as const,
  SEARCH_BUILD_QUERY: 'search:buildQuery' as const,

  // Email Drip Campaigns
  DRIP_LIST: 'drip:list' as const,
  DRIP_CREATE: 'drip:create' as const,
  DRIP_UPDATE: 'drip:update' as const,
  DRIP_DELETE: 'drip:delete' as const,
  DRIP_START: 'drip:start' as const,
  DRIP_PAUSE: 'drip:pause' as const,
  DRIP_ENROLL: 'drip:enroll' as const,
  DRIP_UNENROLL: 'drip:unenroll' as const,
  DRIP_GET_ENROLLED: 'drip:getEnrolled' as const,
  DRIP_STATS: 'drip:stats' as const,

  // Document Generation
  DOC_GENERATE: 'doc:generate' as const,
  DOC_GET_TEMPLATES: 'doc:getTemplates' as const,
  DOC_SAVE_TEMPLATE: 'doc:saveTemplate' as const,
  DOC_DELETE_TEMPLATE: 'doc:deleteTemplate' as const,
  DOC_GET_BY_ID: 'doc:getById' as const,
  DOC_LIST: 'doc:list' as const,
  DOC_DELETE: 'doc:delete' as const,

  // Customer Health & Churn
  HEALTH_GET_SCORE: 'health:getScore' as const,
  HEALTH_LIST_SCORES: 'health:listScores' as const,
  HEALTH_GET_TREND: 'health:getTrend' as const,
  HEALTH_GET_CHURN_RISKS: 'health:getChurnRisks' as const,
  HEALTH_SURVEY_SEND: 'health:surveySend' as const,
  HEALTH_SURVEY_ANSWERS: 'health:surveyAnswers' as const,
  HEALTH_GET_STATS: 'health:getStats' as const,

  // SLA & Escalation
  SLA_TEMPLATES: 'sla:templates' as const,
  SLA_SAVE_TEMPLATE: 'sla:saveTemplate' as const,
  SLA_DELETE_TEMPLATE: 'sla:deleteTemplate' as const,
  SLA_START_TIMER: 'sla:startTimer' as const,
  SLA_CHECK: 'sla:check' as const,
  SLA_ESCALATE: 'sla:escalate' as const,
  SLA_STATS: 'sla:stats' as const,

  // Pipeline & Deal Tracker
  // Pipeline & Deal Tracker
  PIPELINE_GET_DEALS: 'pipeline:getDeals' as const,
  PIPELINE_SAVE_DEAL: 'pipeline:saveDeal' as const,
  PIPELINE_UPDATE_DEAL: 'pipeline:updateDeal' as const,
  PIPELINE_DELETE_DEAL: 'pipeline:deleteDeal' as const,
  PIPELINE_GET_STAGES: 'pipeline:getStages' as const,
  PIPELINE_FORECAST: 'pipeline:forecast' as const,
  PIPELINE_WIN_LOSS: 'pipeline:winLoss' as const,
  PIPELINE_STATS: 'pipeline:stats' as const,
  PIPELINE_GET_VIEW: 'pipeline:getPipelineView' as const,

  // Invoicing
  INVOICE_LIST: 'invoice:list' as const,
  INVOICE_GET: 'invoice:getById' as const,
  INVOICE_CREATE: 'invoice:create' as const,
  INVOICE_UPDATE: 'invoice:update' as const,
  INVOICE_DELETE: 'invoice:delete' as const,
  INVOICE_SEND: 'invoice:send' as const,
  INVOICE_RECORD_PAYMENT: 'invoice:recordPayment' as const,
  INVOICE_GET_STATS: 'invoice:stats' as const,
  INVOICE_PAYMENTS: 'invoice:payments' as const,

  // Tasks
  TASK_LIST: 'tasks:list' as const,
  TASK_GET: 'tasks:get' as const,
  TASK_CREATE: 'tasks:create' as const,
  TASK_UPDATE: 'tasks:update' as const,
  TASK_DELETE: 'tasks:delete' as const,

  // Milestones
  MILESTONE_LIST: 'milestones:list' as const,
  MILESTONE_GET: 'milestones:get' as const,
  MILESTONE_CREATE: 'milestones:create' as const,
  MILESTONE_UPDATE: 'milestones:update' as const,
  MILESTONE_DELETE: 'milestones:delete' as const,

  // Time Tracking
  TIME_LIST: 'time:list' as const,
  TIME_GET: 'time:get' as const,
  TIME_START: 'time:start' as const,
  TIME_STOP: 'time:stop' as const,
  TIME_CREATE: 'time:create' as const,
  TIME_UPDATE: 'time:update' as const,
  TIME_DELETE: 'time:delete' as const,
  TIME_STATS: 'time:stats' as const,

  // Project Templates
  TEMPLATE_LIST: 'templates:list' as const,
  TEMPLATE_GET: 'templates:get' as const,
  TEMPLATE_CREATE: 'templates:create' as const,
  TEMPLATE_UPDATE: 'templates:update' as const,
  TEMPLATE_DELETE: 'templates:delete' as const,
  TEMPLATE_CLONE: 'templates:clone' as const,
  KICKOFF_GET: 'kickoff:get' as const,
  KICKOFF_CREATE: 'kickoff:create' as const,
  KICKOFF_UPDATE: 'kickoff:update' as const,

  // Client Portal
  PORTAL_LIST: 'portal:list' as const,
  PORTAL_GET: 'portal:get' as const,
  PORTAL_CREATE: 'portal:create' as const,
  PORTAL_UPDATE: 'portal:update' as const,
  PORTAL_DELETE: 'portal:delete' as const,

  // Test Cases / QA
  TESTCASE_LIST: 'testcase:list' as const,
  TESTCASE_GET: 'testcase:get' as const,
  TESTCASE_CREATE: 'testcase:create' as const,
  TESTCASE_UPDATE: 'testcase:update' as const,
  TESTCASE_DELETE: 'testcase:delete' as const,
  TESTCASE_RUN: 'testcase:run' as const,
  QUALITYGATE_GET: 'qualitygate:get' as const,

  // CI/CD Pipelines
  CICD_LIST: 'cicd:list' as const,
  CICD_GET: 'cicd:get' as const,
  CICD_CREATE: 'cicd:create' as const,
  CICD_UPDATE: 'cicd:update' as const,
  CICD_DELETE: 'cicd:delete' as const,
  CICD_RUN: 'cicd:run' as const,

  // Risk Register
  RISK_LIST: 'risk:list' as const,
  RISK_GET: 'risk:get' as const,
  RISK_CREATE: 'risk:create' as const,
  RISK_UPDATE: 'risk:update' as const,
  RISK_DELETE: 'risk:delete' as const,
  DEPENDENCY_LIST: 'dependency:list' as const,
  DEPENDENCY_ADD: 'dependency:add' as const,
  DEPENDENCY_REMOVE: 'dependency:remove' as const,

  // RBAC
  RBAC_ROLES: 'rbac:roles' as const,
  RBAC_PERMISSIONS: 'rbac:permissions' as const,
  RBAC_USER_ROLES: 'rbac:userRoles' as const,
  RBAC_CREATE_ROLE: 'rbac:createRole' as const,
  RBAC_UPDATE_ROLE: 'rbac:updateRole' as const,
  RBAC_DELETE_ROLE: 'rbac:deleteRole' as const,
  RBAC_ASSIGN_ROLE: 'rbac:assignRole' as const,
  RBAC_REMOVE_ROLE: 'rbac:removeRole' as const,

  // Vendors
  VENDOR_LIST: 'vendor:list' as const,
  VENDOR_GET: 'vendor:get' as const,
  VENDOR_CREATE: 'vendor:create' as const,
  VENDOR_UPDATE: 'vendor:update' as const,
  VENDOR_DELETE: 'vendor:delete' as const,

  // Tickets
  TICKET_LIST: 'ticket:list' as const,
  TICKET_GET: 'ticket:get' as const,
  TICKET_CREATE: 'ticket:create' as const,
  TICKET_UPDATE: 'ticket:update' as const,
  TICKET_DELETE: 'ticket:delete' as const,

  // Change Requests
  CHANGE_LIST: 'change:list' as const,
  CHANGE_GET: 'change:get' as const,
  CHANGE_CREATE: 'change:create' as const,
  CHANGE_UPDATE: 'change:update' as const,
  CHANGE_APPROVE: 'change:approve' as const,
  CHANGE_REJECT: 'change:reject' as const,

  // Renewal Pipeline
  RENEWAL_LIST: 'renewal:list' as const,
  RENEWAL_GET: 'renewal:get' as const,
  RENEWAL_CREATE: 'renewal:create' as const,
  RENEWAL_UPDATE: 'renewal:update' as const,

  // Plugins (hot-reload uses existing reload channel)
  PLUGIN_HOT_RELOAD: 'plugins:reload' as const,

  // Activity Timeline
  ACTIVITY_LIST: 'activity:list' as const,
  ACTIVITY_GET: 'activity:get' as const,

  // Files
  FILES_GET_METADATA: 'files:getMetadata' as const,
  FILES_GET_PREVIEW: 'files:getPreview' as const,
  FILES_GET_TAGS: 'files:getTags' as const,
  FILES_SET_TAGS: 'files:setTags' as const,
  FILES_GET_COLORS: 'files:getColors' as const,
  FILES_SET_COLOR: 'files:setColor' as const,
  FILES_GET_FAVORITES: 'files:getFavorites' as const,
  FILES_ADD_FAVORITE: 'files:addFavorite' as const,
  FILES_REMOVE_FAVORITE: 'files:removeFavorite' as const,
  FILES_GET_SMART_FOLDERS: 'files:getSmartFolders' as const,
  FILES_SAVE_SMART_FOLDER: 'files:saveSmartFolder' as const,
  FILES_DELETE_SMART_FOLDER: 'files:deleteSmartFolder' as const,
  FILES_FIND_DUPLICATES: 'files:findDuplicates' as const,
  FILES_COMPARE_FILES: 'files:compareFiles' as const,
  FILES_GET_FOLDER_SIZE: 'files:getFolderSize' as const,
  FILES_GET_RECENT_CHANGES: 'files:getRecentChanges' as const,
  FILES_GET_FILE_SIZE: 'files:getFileSize' as const,
  FILES_GET_DIRECTORY_SIZE: 'files:getDirectorySize' as const,

  // Notifications
  NOTIFICATIONS_LIST: 'notifications:list' as const,
  NOTIFICATIONS_READ: 'notifications:read' as const,
  NOTIFICATIONS_DISMISS: 'notifications:dismiss' as const,
  NOTIFICATIONS_DISMISS_ALL: 'notifications:dismiss-all' as const,
  NOTIFICATIONS_PREFS: 'notifications:prefs' as const,
  NOTIFICATIONS_PREFS_UPDATE: 'notifications:prefs:update' as const
} as const

export type ChannelName = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]
