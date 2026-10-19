import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
  foreignKey
} from 'drizzle-orm/sqlite-core'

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
    firstName: text('first_name'),
    lastName: text('last_name'),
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
    screenshotPath: text('screenshot_path'),
    campaignId: text('campaign_id'),
    templateId: text('template_id'),
    linkedinUrl: text('linkedin_url'),
    territory: text('territory'),
    doNotContact: integer('do_not_contact', { mode: 'boolean' }).default(false),
    nextFollowUpAt: integer('next_follow_up_at'),
    engagementScore: integer('engagement_score'),
    nurturingScore: integer('nurturing_score'),
    forecastValue: integer('forecast_value'),
    winLossReason: text('win_loss_reason'),
    referralSource: text('referral_source')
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

export const threads = sqliteTable(
  'threads',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id')
      .notNull()
      .references(() => emailAccounts.id),
    leadId: text('lead_id').references(() => leads.id),
    subject: text('subject'),
    lastMessageAt: integer('last_message_at').notNull()
  },
  (table) => {
    return {
      accountIdIdx: index('idx_threads_account').on(table.accountId),
      leadIdIdx: index('idx_threads_lead').on(table.leadId)
    }
  }
)

export const messages = sqliteTable(
  'messages',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => threads.id),
    accountId: text('account_id')
      .notNull()
      .references(() => emailAccounts.id),
    leadId: text('lead_id').references(() => leads.id),
    direction: text('direction').notNull(),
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
    status: text('status').default('sent'),
    at: integer('at').notNull()
  },
  (table) => {
    return {
      threadIdIdx: index('idx_messages_thread').on(table.threadId),
      accountIdIdx: index('idx_messages_account').on(table.accountId),
      leadIdIdx: index('idx_messages_lead').on(table.leadId)
    }
  }
)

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

export const executionLogs = sqliteTable(
  'execution_logs',
  {
    id: text('id').primaryKey(),
    jobId: text('job_id').references(() => jobQueue.id),
    taskType: text('task_type').notNull(),
    status: text('status').notNull(),
    logMessage: text('log_message').notNull(),
    screenshotPath: text('screenshot_path'),
    createdAt: integer('created_at').notNull()
  },
  (table) => {
    return {
      jobIdIdx: index('idx_execlogs_job').on(table.jobId)
    }
  }
)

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

export const attachments = sqliteTable(
  'attachments',
  {
    id: text('id').primaryKey(),
    messageId: text('message_id')
      .notNull()
      .references(() => messages.id),
    threadId: text('thread_id')
      .notNull()
      .references(() => threads.id),
    accountId: text('account_id')
      .notNull()
      .references(() => emailAccounts.id),
    filename: text('filename').notNull(),
    contentType: text('content_type').notNull(),
    size: integer('size'),
    diskPath: text('disk_path').notNull(),
    hash: text('hash').notNull(),
    createdAt: integer('created_at').notNull()
  },
  (table) => {
    return {
      messageIdIdx: index('idx_attachments_message').on(table.messageId),
      threadIdIdx: index('idx_attachments_thread').on(table.threadId),
      accountIdIdx: index('idx_attachments_account').on(table.accountId)
    }
  }
)

// Auto-generated tables from drizzle snapshot
export const abCampaignMetrics = sqliteTable('ab_campaign_metrics', {
  id: text().primaryKey().notNull(),
  campaignId: text('campaign_id').notNull(),
  variant: text().notNull(),
  sent: integer().default(0),
  opened: integer().default(0),
  clicked: integer().default(0),
  replied: integer().default(0),
  bounced: integer().default(0),
  revenue: real().default(0),
  updatedAt: integer('updated_at').notNull()
})

export const abCampaigns = sqliteTable('ab_campaigns', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  description: text(),
  status: text().default('draft'),
  variantsJson: text('variants_json').notNull(),
  testMetric: text('test_metric').default('open_rate'),
  winnerThreshold: real('winner_threshold').default(95),
  winningVariant: text('winning_variant'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const autoResponderRules = sqliteTable('auto_responder_rules', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  name: text().notNull(),
  enabled: integer().notNull().default(1),
  matchSubject: text('match_subject'),
  matchFrom: text('match_from'),
  responseSubject: text('response_subject').notNull(),
  responseBody: text('response_body').notNull(),
  responseBodyHtml: text('response_body_html'),
  cooldownHours: integer('cooldown_hours').default(168),
  lastRespondedAt: integer('last_responded_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const crmSyncConfigs = sqliteTable('crm_sync_configs', {
  id: text().primaryKey().notNull(),
  provider: text().notNull(),
  name: text().notNull(),
  credentials: text().notNull(),
  syncDirection: text('sync_direction').default('two-way'),
  fieldMapping: text('field_mapping'),
  autoSync: integer('auto_sync').default(1),
  syncIntervalMinutes: integer('sync_interval_minutes').default(30),
  lastSyncAt: integer('last_sync_at'),
  lastSyncStatus: text('last_sync_status').default('idle'),
  lastSyncError: text('last_sync_error'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const crmSyncLogs = sqliteTable('crm_sync_logs', {
  id: text().primaryKey().notNull(),
  configId: text('config_id').notNull(),
  operation: text().notNull(),
  entityType: text('entity_type'),
  entityId: text('entity_id'),
  status: text().notNull(),
  error: text(),
  startedAt: integer('started_at').notNull(),
  completedAt: integer('completed_at'),
  itemCount: integer('item_count')
})

export const drafts = sqliteTable('drafts', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  to: text(),
  subject: text(),
  body: text().notNull(),
  bodyHtml: text('body_html'),
  saveCount: integer('save_count').notNull().default(0),
  lastSavedAt: integer('last_saved_at').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const emailBounces = sqliteTable('email_bounces', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  bounceType: text('bounce_type').notNull(),
  bounceCode: text('bounce_code'),
  bounceReason: text('bounce_reason'),
  recipient: text().notNull(),
  diagnostic: text(),
  suppressed: integer().notNull().default(0),
  createdAt: integer('created_at').notNull()
})

export const emailSequences = sqliteTable('email_sequences', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  accountId: text('account_id').notNull(),
  name: text().notNull(),
  steps: text().notNull(),
  currentStep: integer('current_step').default(0),
  status: text().default('active'),
  startedAt: integer('started_at').notNull(),
  lastTouchAt: integer('last_touch_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const emailSignatures = sqliteTable('email_signatures', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  name: text().notNull(),
  signatureHtml: text('signature_html').notNull(),
  signatureText: text('signature_text').notNull(),
  isDefault: integer('is_default').notNull().default(0),
  variables: text(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const emailTemplates = sqliteTable('email_templates', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  description: text(),
  category: text().default('general'),
  subject: text().notNull(),
  body: text().notNull(),
  bodyHtml: text('body_html'),
  variables: text(),
  rating: real().default(0),
  usageCount: integer('usage_count').default(0),
  isPublic: integer('is_public').notNull().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const emailTracking = sqliteTable('email_tracking', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  trackingPixelUrl: text('tracking_pixel_url').notNull(),
  clickRedirectBase: text('click_redirect_base').notNull(),
  opened: integer().notNull().default(0),
  openedAt: integer('opened_at'),
  clicked: integer().notNull().default(0),
  clickedAt: integer('clicked_at'),
  clickUrls: text('click_urls'),
  replyDetected: integer('reply_detected', { mode: 'boolean' }).default(false),
  replyAt: integer('reply_at'),
  bounceDetected: integer('bounce_detected', { mode: 'boolean' }).default(false),
  bounceType: text('bounce_type'),
  unsubscribed: integer('unsubscribed', { mode: 'boolean' }).default(false),
  forwarded: integer('forwarded', { mode: 'boolean' }).default(false),
  deviceInfo: text('device_info'),
  locationInfo: text('location_info'),
  subject: text('subject'),
  body: text('body'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const emailTrackingEvents = sqliteTable('email_tracking_events', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  leadId: text('lead_id'),
  eventType: text('event_type').notNull(),
  trackingUrl: text('tracking_url'),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: integer('created_at').notNull()
})

export const emailUnsubscribes = sqliteTable('email_unsubscribes', {
  id: text().primaryKey().notNull(),
  email: text().notNull(),
  leadId: text('lead_id'),
  source: text(),
  reason: text(),
  unsubscribedAt: integer('unsubscribed_at').notNull(),
  createdAt: integer('created_at').notNull()
})

export const externalWebhooks = sqliteTable('external_webhooks', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  targetUrl: text('target_url').notNull(),
  eventTypes: text('event_types').notNull(),
  authType: text('auth_type').default('none'),
  authValue: text('auth_value'),
  active: integer().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const imapFolders = sqliteTable('imap_folders', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  name: text().notNull(),
  path: text().notNull(),
  delimiter: text(),
  type: text(),
  messageCount: integer('message_count').default(0),
  unreadCount: integer('unread_count').default(0),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const leadAssignments = sqliteTable('lead_assignments', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  assignee: text().notNull(),
  assignedAt: integer('assigned_at').notNull(),
  assignedBy: text('assigned_by').notNull(),
  ruleId: text('rule_id')
})

export const leadReminders = sqliteTable('lead_reminders', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  title: text().notNull(),
  dueAt: integer('due_at').notNull(),
  status: text().notNull().default('pending'),
  createdAt: integer('created_at').notNull()
})

export const leadRoutingRules = sqliteTable('lead_routing_rules', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  field: text().notNull(),
  operator: text().notNull(),
  value: text().notNull(),
  assignTo: text('assign_to').notNull(),
  priority: integer().default(0),
  active: integer('active', { mode: 'boolean' }).default(true),
  createdAt: integer('created_at').notNull()
})

export const readReceipts = sqliteTable('read_receipts', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  recipient: text().notNull(),
  read: integer().notNull().default(0),
  readAt: integer('read_at'),
  userAgent: text('user_agent'),
  createdAt: integer('created_at').notNull()
})

export const retryPolicies = sqliteTable('retry_policies', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  strategy: text().default('exponential'),
  maxAttempts: integer('max_attempts').default(5),
  baseDelayMs: integer('base_delay_ms').default(5000),
  maxDelayMs: integer('max_delay_ms').default(3600000),
  jitter: integer().default(1),
  retryableErrors: text('retryable_errors'),
  createdAt: integer('created_at').notNull()
})

export const revenueAttribution = sqliteTable('revenue_attribution', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id'),
  campaignId: text('campaign_id'),
  source: text(),
  rep: text(),
  dealValue: real('deal_value').default(0),
  status: text().default('open'),
  createdAt: integer('created_at').notNull()
})

export const savedViews = sqliteTable('saved_views', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  filtersJson: text('filters_json').notNull(),
  columnsJson: text('columns_json').notNull(),
  sortJson: text('sort_json'),
  createdAt: integer('created_at').notNull()
})

export const scheduledSends = sqliteTable('scheduled_sends', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  to: text().notNull(),
  subject: text().notNull(),
  body: text().notNull(),
  bodyHtml: text('body_html'),
  sendAt: integer('send_at').notNull(),
  timezone: text().default('UTC'),
  status: text().default('scheduled'),
  sentAt: integer('sent_at'),
  error: text(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const senderReputation = sqliteTable('sender_reputation', {
  id: text().primaryKey().notNull(),
  domain: text().notNull(),
  accountId: text('account_id').notNull(),
  ipAddress: text('ip_address'),
  spfStatus: text('spf_status'),
  dkimStatus: text('dkim_status'),
  dmarcStatus: text('dmarc_status'),
  spamTrapHits: integer('spam_trap_hits').default(0),
  complaintRate: real('complaint_rate').default(0),
  bounceRate: real('bounce_rate').default(0),
  reputationScore: real('reputation_score').default(100),
  lastCheckedAt: integer('last_checked_at').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const sentimentAnalyses = sqliteTable('sentiment_analyses', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id'),
  leadId: text('lead_id'),
  sentiment: text().notNull(),
  confidence: real(),
  rawText: text('raw_text'),
  analyzedAt: integer('analyzed_at').notNull(),
  modelUsed: text('model_used')
})

export const slaEscalations = sqliteTable('sla_escalations', {
  id: text().primaryKey().notNull(),
  slaTimerId: text('sla_timer_id').notNull(),
  leadId: text('lead_id').notNull(),
  triggeredAt: integer('triggered_at').notNull(),
  dueAt: integer('due_at').notNull(),
  escalated: integer('escalated', { mode: 'boolean' }).default(false),
  escalatedAt: integer('escalated_at'),
  status: text().default('pending')
})

export const slaTimers = sqliteTable('sla_timers', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  leadStatus: text('lead_status').notNull(),
  triggerEvent: text('trigger_event').notNull(),
  responseHours: integer('response_hours').default(24),
  escalationAction: text('escalation_action').notNull(),
  escalationTarget: text('escalation_target'),
  active: integer('active', { mode: 'boolean' }).default(true),
  breachedAt: integer('breached_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const slackNotifications = sqliteTable('slack_notifications', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  webhookUrl: text('webhook_url').notNull(),
  channel: text(),
  eventTypes: text('event_types').notNull(),
  active: integer().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const spamScores = sqliteTable('spam_scores', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  accountId: text('account_id').notNull(),
  score: integer().notNull(),
  grade: text().notNull(),
  flags: text(),
  suggestions: text(),
  spamTrapHit: integer('spam_trap_hit').notNull().default(0),
  deliverabilityRisk: text('deliverability_risk').default('low'),
  createdAt: integer('created_at').notNull()
})

export const templateAnalytics = sqliteTable('template_analytics', {
  id: text().primaryKey().notNull(),
  templateId: text('template_id').notNull(),
  sentCount: integer('sent_count').notNull().default(0),
  openedCount: integer('opened_count').notNull().default(0),
  clickedCount: integer('clicked_count').notNull().default(0),
  repliedCount: integer('replied_count').notNull().default(0),
  bouncedCount: integer('bounced_count').notNull().default(0),
  unsubscribedCount: integer('unsubscribed_count').notNull().default(0),
  openRate: real('open_rate').default(0),
  clickRate: real('click_rate').default(0),
  replyRate: real('reply_rate').default(0),
  bounceRate: real('bounce_rate').default(0),
  periodStart: integer('period_start').notNull(),
  periodEnd: integer('period_end').notNull(),
  createdAt: integer('created_at').notNull()
})

export const webhookDeliveries = sqliteTable('webhook_deliveries', {
  id: text().primaryKey().notNull(),
  endpointId: text('endpoint_id').notNull(),
  payload: text(),
  responseStatus: integer('response_status'),
  responseBody: text('response_body'),
  success: integer('success', { mode: 'boolean' }).default(false),
  deliveredAt: integer('delivered_at').notNull(),
  error: text()
})

export const webhookEndpoints = sqliteTable('webhook_endpoints', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  eventType: text('event_type').notNull(),
  workflowId: text('workflow_id'),
  secret: text(),
  active: integer().default(1),
  createdAt: integer('created_at').notNull()
})

export const workflowExecutionLogs = sqliteTable('workflow_execution_logs', {
  id: text().primaryKey().notNull(),
  executionId: text('execution_id').notNull(),
  nodeId: text('node_id'),
  level: text().notNull(),
  message: text().notNull(),
  timestamp: integer().notNull()
})

export const workflowExecutions = sqliteTable('workflow_executions', {
  id: text().primaryKey().notNull(),
  workflowId: text('workflow_id').notNull(),
  status: text().notNull(),
  triggeredBy: text('triggered_by').notNull(),
  triggerData: text('trigger_data'),
  startTime: integer('start_time').notNull(),
  endTime: integer('end_time'),
  contextJson: text('context_json'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const workflowTemplates = sqliteTable('workflow_templates', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  category: text().notNull(),
  description: text(),
  nodesJson: text('nodes_json').notNull(),
  connectionsJson: text('connections_json').notNull(),
  isBuiltIn: integer('is_built_in', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at').notNull()
})

export const workflows = sqliteTable('workflows', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  description: text(),
  nodesJson: text('nodes_json').notNull(),
  connectionsJson: text('connections_json').notNull(),
  active: integer('active', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const replies = sqliteTable('replies', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  accountId: text('account_id'),
  emailMessageId: text('email_message_id'),
  body: text().notNull(),
  subject: text(),
  from: text(),
  sentiment: text().default('neutral'),
  processed: integer('processed', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const crmSyncQueue = sqliteTable('crm_sync_queue', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  crmType: text('crm_type').notNull(),
  status: text().default('queued'),
  attempts: integer('attempts').default(0),
  lastError: text('last_error'),
  result: text(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const suppressionList = sqliteTable('suppression_list', {
  id: text('id').primaryKey().notNull(),
  email: text('email'),
  phone: text('phone'),
  domain: text('domain'),
  reason: text('reason').notNull(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at'),
  notes: text('notes'),
  addedBy: text('added_by')
})

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('open'),
  priority: text('priority').notNull().default('medium'),
  assignee: text('assignee'),
  leadId: text('lead_id'),
  projectId: text('project_id'),
  dueDate: integer('due_date'),
  completedAt: integer('completed_at'),
  tags: text('tags'), // JSON stringified array
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const milestones = sqliteTable('milestones', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description'),
  projectId: text('project_id'),
  status: text('status').notNull().default('planned'),
  startDate: integer('start_date'),
  dueDate: integer('due_date'),
  completedAt: integer('completed_at'),
  tags: text('tags'), // JSON stringified array
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const timeEntries = sqliteTable('time_entries', {
  id: text('id').primaryKey().notNull(),
  taskId: text('task_id'),
  milestoneId: text('milestone_id'),
  leadId: text('lead_id'),
  projectId: text('project_id'),
  assignee: text('assignee'),
  description: text('description'),
  startTime: integer('start_time').notNull(),
  endTime: integer('end_time'),
  durationMinutes: integer('duration_minutes'),
  billable: integer('billable', { mode: 'boolean' }).default(true),
  tags: text('tags'), // JSON stringified array
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const projectTemplates = sqliteTable('project_templates', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  description: text('description'),
  category: text('category'),
  checklist: text('checklist'), // JSON stringified array of {id, label, required}
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const kickoffChecklists = sqliteTable('kickoff_checklists', {
  id: text('id').primaryKey().notNull(),
  templateId: text('template_id'),
  projectId: text('project_id'),
  items: text('items'), // JSON stringified array of {id, label, checked, required}
  completedAt: integer('completed_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const clientPortals = sqliteTable('client_portals', {
  id: text('id').primaryKey().notNull(),
  leadId: text('lead_id'),
  clientName: text('client_name').notNull(),
  projectId: text('project_id'),
  status: text('status').notNull().default('active'),
  milestones: text('milestones'), // JSON stringified array
  deliverables: text('deliverables'), // JSON stringified array of {id, name, status, url}
  sharedToken: text('shared_token'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const testCases = sqliteTable('test_cases', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description'),
  module: text('module'),
  priority: text('priority').notNull().default('medium'),
  status: text('status').notNull().default('draft'), // draft|active|deprecated
  steps: text('steps'), // JSON stringified array of strings
  expectedResult: text('expected_result'),
  qualityGate: text('quality_gate'), // JSON stringified {blockDeploy, minPassRate}
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const cicdPipelines = sqliteTable('cicd_pipelines', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  repo: text('repo'),
  branch: text('branch').notNull().default('main'),
  stages: text('stages'), // JSON stringified array of {id, name, status}
  lastRun: integer('last_run'),
  lastStatus: text('last_status'),
  environment: text('environment').notNull().default('staging'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const riskRegisters = sqliteTable('risk_registers', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description'),
  category: text('category'),
  likelihood: text('likelihood').notNull().default('medium'), // low|medium|high
  impact: text('impact').notNull().default('medium'), // low|medium|high
  score: integer('score').notNull().default(0),
  mitigation: text('mitigation'),
  owner: text('owner'),
  status: text('status').notNull().default('open'), // open|mitigated|closed
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const dependencyMappers = sqliteTable('dependency_mappers', {
  id: text('id').primaryKey().notNull(),
  fromNode: text('from_node').notNull(),
  toNode: text('to_node').notNull(),
  type: text('type').notNull().default('depends_on'),
  label: text('label'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const roles = sqliteTable('roles', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  description: text('description'),
  permissions: text('permissions'), // JSON stringified array of permission keys
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const permissions = sqliteTable('permissions', {
  id: text('id').primaryKey().notNull(),
  key: text('key').notNull().unique(),
  label: text('label').notNull(),
  module: text('module'),
  description: text('description'),
  createdAt: integer('created_at').notNull()
})

export const userRoles = sqliteTable('user_roles', {
  id: text('id').primaryKey().notNull(),
  userId: text('user_id').notNull(),
  roleId: text('role_id').notNull(),
  createdAt: integer('created_at').notNull()
})

export const vendors = sqliteTable('vendors', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  website: text('website'),
  status: text('status').notNull().default('active'),
  slaHours: integer('sla_hours'),
  notes: text('notes'),
  tags: text('tags'), // JSON stringified array
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const tickets = sqliteTable('tickets', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('open'), // open|in_progress|resolved|closed
  priority: text('priority').notNull().default('medium'), // low|medium|high|urgent
  assignee: text('assignee'),
  leadId: text('lead_id'),
  tags: text('tags'), // JSON stringified array
  resolvedAt: integer('resolved_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const changeRequests = sqliteTable('change_requests', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('pending'), // pending|approved|rejected|implemented
  priority: text('priority').notNull().default('medium'),
  requester: text('requester'),
  approver: text('approver'),
  projectId: text('project_id'),
  impact: text('impact'),
  approvedAt: integer('approved_at'),
  implementedAt: integer('implemented_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const renewalPipelines = sqliteTable('renewal_pipelines', {
  id: text('id').primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  contractEndDate: integer('contract_end_date'),
  renewalProbability: integer('renewal_probability'),
  expansionOpportunity: text('expansion_opportunity'),
  notes: text('notes'),
  status: text('status').notNull().default('upcoming'), // upcoming|at_risk|renewed|churned
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})
