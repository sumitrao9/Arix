import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core'

export const history = sqliteTable('history', {
  id: text('id').primaryKey(),
  url: text('url').notNull(),
  title: text('title').notNull(),
  visitedAt: integer('visited_at').notNull()
})

export const workspaces = sqliteTable('workspaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  layoutJson: text('layout_json').notNull(),
  tabsJson: text('tabs_json').notNull()
})

export const leads = sqliteTable(
  'leads',
  {
    id: text('id').primaryKey(),
    businessName: text('business_name').notNull(),
    category: text('category'),
    website: text('website'),
    phone: text('phone'),
    email: text('email'),
    address: text('address'),
    googleMapsUrl: text('google_maps_url'),
    rating: text('rating'),
    reviewCount: integer('review_count'),
    tags: text('tags'), // JSON stringified array
    priority: text('priority').default('B'),
    leadSource: text('lead_source').default('chrome-extension'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    status: text('status').default('New'),
    owner: text('owner'),
    notes: text('notes'),
    history: text('history'), // JSON stringified array
    customFields: text('custom_fields'), // JSON stringified object
    dedupeKey: text('dedupe_key').notNull(),
    decisionMaker: text('decision_maker'), // JSON stringified object
    companySize: text('company_size'),
    enrichmentScore: integer('enrichment_score'),
    enrichedAt: integer('enriched_at'),
    scoringVersion: text('scoring_version'),
    screenshotPath: text('screenshot_path')
  },
  (table) => {
    return {
      dedupeKeyIdx: uniqueIndex('idx_leads_dedupe').on(table.dedupeKey),
      statusIdx: index('idx_leads_status').on(table.status),
      createdAtIdx: index('idx_leads_created').on(table.createdAt)
    }
  }
)

export const blacklist = sqliteTable(
  'blacklist',
  {
    id: text('id').primaryKey(),
    matchType: text('match_type').notNull(),
    value: text('value').notNull(),
    reason: text('reason'),
    createdAt: integer('created_at').notNull()
  },
  (table) => {
    return {
      matchTypeValIdx: uniqueIndex('idx_blacklist_match').on(table.matchType, table.value)
    }
  }
)

export const emailAccounts = sqliteTable('email_accounts', {
  id: text('id').primaryKey(),
  email: text('email').notNull(),
  provider: text('provider').notNull(),
  authType: text('auth_type').notNull(),
  credentials: text('credentials').notNull(), // Encrypted JSON
  displayName: text('display_name'),
  signature: text('signature'),
  imapHost: text('imap_host'),
  imapPort: integer('imap_port'),
  smtpHost: text('smtp_host'),
  smtpPort: integer('smtp_port'),
  status: text('status').default('active'),
  dailySendCount: integer('daily_send_count').default(0),
  dailySendDate: text('daily_send_date'), // 'YYYY-MM-DD'
  lastSyncUid: integer('last_sync_uid').default(0),
  lastError: text('last_error'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const threads = sqliteTable('threads', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  subject: text('subject'),
  lastMessageAt: integer('last_message_at').notNull()
})

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  direction: text('direction').notNull(), // 'inbound' | 'outbound'
  fromAddr: text('from_addr').notNull(),
  toAddr: text('to_addr').notNull(),
  subject: text('subject'),
  bodyText: text('body_text'),
  bodyHtml: text('body_html'),
  snippet: text('snippet'),
  messageId: text('message_id'),
  inReplyTo: text('in_reply_to'),
  references: text('references'),
  uid: integer('uid'),
  status: text('status').default('sent'), // 'sent' | 'received'
  at: integer('at').notNull()
})

export const jobQueue = sqliteTable(
  'job_queue',
  {
    id: text('id').primaryKey(),
    type: text('type').notNull(),
    payload: text('payload').notNull(),
    status: text('status').notNull().default('queued'),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(3),
    runAt: integer('run_at').notNull(),
    lockedAt: integer('locked_at'),
    lockedBy: text('locked_by'),
    lastError: text('last_error'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => {
    return {
      statusRunAtIdx: index('idx_job_status_run').on(table.status, table.runAt)
    }
  }
)

export const scoringRules = sqliteTable('scoring_rules', {
  id: text('id').primaryKey(),
  conditionType: text('condition_type').notNull(), // 'has_website', 'phone_missing', 'reviews_less', etc.
  value: text('value'), // parameter e.g. '20'
  tag: text('tag').notNull(),
  priority: text('priority').notNull(), // 'A' | 'B' | 'C'
  points: integer('points').notNull()
})

export const browserProfiles = sqliteTable('browser_profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  userAgent: text('user_agent').notNull(),
  proxyEnabled: integer('proxy_enabled', { mode: 'boolean' }).default(false),
  proxyHost: text('proxy_host'),
  proxyPort: integer('proxy_port'),
  proxyProtocol: text('proxy_protocol').default('http'),
  proxyUser: text('proxy_user'),
  proxyPass: text('proxy_pass'),
  cookiesJson: text('cookies_json'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const browserExtensions = sqliteTable('browser_extensions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  version: text('version').notNull(),
  folderPath: text('folder_path').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).default(true),
  createdAt: integer('created_at').notNull()
})

export const proxyPool = sqliteTable(
  'proxy_pool',
  {
    id: text('id').primaryKey(),
    host: text('host').notNull(),
    port: integer('port').notNull(),
    username: text('username'),
    password: text('password'),
    status: text('status').default('active'),
    failureCount: integer('failure_count').default(0),
    cooldownUntil: integer('cooldown_until'),
    lastCheckedAt: integer('last_checked_at')
  },
  (table) => {
    return {
      hostPortIdx: uniqueIndex('idx_proxy_host_port').on(table.host, table.port)
    }
  }
)

export const dashboardWidgets = sqliteTable('dashboard_widgets', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  chartType: text('chart_type').notNull(),
  targetTable: text('target_table').notNull(),
  groupColumn: text('group_column'),
  aggregateFunction: text('aggregate_function').default('count'),
  layoutX: integer('layout_x').notNull(),
  layoutY: integer('layout_y').notNull(),
  layoutW: integer('layout_w').notNull(),
  layoutH: integer('layout_h').notNull(),
  createdAt: integer('created_at').notNull()
})

export const credentialsVault = sqliteTable('credentials_vault', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  secretType: text('secret_type').notNull(),
  encryptedPayload: text('encrypted_payload').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const directoryWatcher = sqliteTable('directory_watcher', {
  id: text('id').primaryKey(),
  localFolderPath: text('local_folder_path').notNull(),
  autoImportEnabled: integer('auto_import_enabled', { mode: 'boolean' }).default(true),
  targetSchema: text('target_schema').default('leads'),
  createdAt: integer('created_at').notNull()
})

export const executionLogs = sqliteTable('execution_logs', {
  id: text('id').primaryKey(),
  jobId: text('job_id'),
  taskType: text('task_type').notNull(),
  status: text('status').notNull(),
  logMessage: text('log_message').notNull(),
  screenshotPath: text('screenshot_path'),
  createdAt: integer('created_at').notNull()
})

export const cronSchedules = sqliteTable('cron_schedules', {
  id: text('id').primaryKey(),
  scheduleName: text('schedule_name').notNull(),
  cronExpression: text('cron_expression').notNull(),
  taskType: text('task_type').notNull(),
  payloadJson: text('payload_json'),
  enabled: integer('enabled', { mode: 'boolean' }).default(true),
  lastRunAt: integer('last_run_at'),
  nextRunAt: integer('next_run_at')
})

export const attachments = sqliteTable('attachments', {
  id: text('id').primaryKey(),
  messageId: text('message_id').notNull(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  filename: text('filename').notNull(),
  contentType: text('content_type').notNull(),
  size: integer('size'),
  diskPath: text('disk_path').notNull(),
  hash: text('hash').notNull(),
  createdAt: integer('created_at').notNull()
})
