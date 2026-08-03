import {
  sqliteTable,
  AnySQLiteColumn,
  text,
  integer,
  uniqueIndex,
  index,
  real
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const history = sqliteTable('history', {
  id: text().primaryKey().notNull(),
  url: text().notNull(),
  title: text().notNull(),
  visitedAt: integer('visited_at').notNull()
})

export const workspaces = sqliteTable('workspaces', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  layoutJson: text('layout_json').notNull(),
  tabsJson: text('tabs_json').notNull()
})

export const blacklist = sqliteTable(
  'blacklist',
  {
    id: text().primaryKey().notNull(),
    matchType: text('match_type').notNull(),
    value: text().notNull(),
    reason: text(),
    createdAt: integer('created_at').notNull()
  },
  (table) => [uniqueIndex('idx_blacklist_match').on(table.matchType, table.value)]
)

export const emailAccounts = sqliteTable('email_accounts', {
  id: text().primaryKey().notNull(),
  email: text().notNull(),
  provider: text().notNull(),
  authType: text('auth_type').notNull(),
  credentials: text().notNull(),
  status: text().default('active'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const jobQueue = sqliteTable(
  'job_queue',
  {
    id: text().primaryKey().notNull(),
    type: text().notNull(),
    payload: text().notNull(),
    status: text().default('queued').notNull(),
    attempts: integer().default(0).notNull(),
    maxAttempts: integer('max_attempts').default(3).notNull(),
    runAt: integer('run_at').notNull(),
    lockedAt: integer('locked_at'),
    lockedBy: text('locked_by'),
    lastError: text('last_error'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => [index('idx_job_status_run').on(table.status, table.runAt)]
)

export const leads = sqliteTable(
  'leads',
  {
    id: text().primaryKey().notNull(),
    businessName: text('business_name').notNull(),
    category: text(),
    website: text(),
    phone: text(),
    email: text(),
    address: text(),
    googleMapsUrl: text('google_maps_url'),
    rating: text(),
    reviewCount: integer('review_count'),
    tags: text(),
    priority: text().default('B'),
    leadSource: text('lead_source').default('chrome-extension'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    status: text().default('New'),
    owner: text(),
    notes: text(),
    history: text(),
    customFields: text('custom_fields'),
    dedupeKey: text('dedupe_key').notNull(),
    decisionMaker: text('decision_maker'),
    companySize: text('company_size'),
    enrichmentScore: integer('enrichment_score')
  },
  (table) => [
    index('idx_leads_owner').on(table.owner),
    index('idx_leads_created').on(table.createdAt),
    index('idx_leads_status').on(table.status),
    uniqueIndex('idx_leads_dedupe').on(table.dedupeKey)
  ]
)

export const messages = sqliteTable('messages', {
  id: text().primaryKey().notNull(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  direction: text().notNull(),
  fromAddr: text('from_addr').notNull(),
  toAddr: text('to_addr').notNull(),
  subject: text(),
  bodyText: text('body_text'),
  snippet: text(),
  status: text().default('sent'),
  at: integer().notNull()
})

export const threads = sqliteTable('threads', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  subject: text(),
  lastMessageAt: integer('last_message_at').notNull()
})

export const scoringRules = sqliteTable('scoring_rules', {
  id: text().primaryKey().notNull(),
  conditionType: text('condition_type').notNull(),
  value: text(),
  tag: text().notNull(),
  priority: text().notNull(),
  points: integer().notNull()
})

export const browserProfiles = sqliteTable('browser_profiles', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  userAgent: text('user_agent').notNull(),
  proxyEnabled: integer('proxy_enabled').default(0).notNull(),
  proxyHost: text('proxy_host'),
  proxyPort: integer('proxy_port'),
  proxyProtocol: text('proxy_protocol').default('http').notNull(),
  proxyUser: text('proxy_user'),
  proxyPass: text('proxy_pass'),
  cookiesJson: text('cookies_json'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const browserExtensions = sqliteTable('browser_extensions', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  version: text().notNull(),
  folderPath: text('folder_path').notNull(),
  enabled: integer().default(1).notNull(),
  createdAt: integer('created_at').notNull()
})

export const proxyPool = sqliteTable(
  'proxy_pool',
  {
    id: text().primaryKey().notNull(),
    host: text().notNull(),
    port: integer().notNull(),
    username: text(),
    password: text(),
    status: text().default('active').notNull(),
    failureCount: integer('failure_count').default(0).notNull(),
    cooldownUntil: integer('cooldown_until'),
    lastCheckedAt: integer('last_checked_at')
  },
  (table) => [uniqueIndex('idx_proxy_host_port').on(table.host, table.port)]
)

export const dashboardWidgets = sqliteTable('dashboard_widgets', {
  id: text().primaryKey().notNull(),
  title: text().notNull(),
  chartType: text('chart_type').notNull(),
  targetTable: text('target_table').notNull(),
  groupColumn: text('group_column'),
  aggregateFunction: text('aggregate_function').default('count').notNull(),
  layoutX: integer('layout_x').notNull(),
  layoutY: integer('layout_y').notNull(),
  layoutW: integer('layout_w').notNull(),
  layoutH: integer('layout_h').notNull(),
  createdAt: integer('created_at').notNull()
})

export const credentialsVault = sqliteTable('credentials_vault', {
  id: text().primaryKey().notNull(),
  label: text().notNull(),
  secretType: text('secret_type').notNull(),
  encryptedPayload: text('encrypted_payload').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const directoryWatcher = sqliteTable('directory_watcher', {
  id: text().primaryKey().notNull(),
  localFolderPath: text('local_folder_path').notNull(),
  autoImportEnabled: integer('auto_import_enabled').default(1).notNull(),
  targetSchema: text('target_schema').default('leads').notNull(),
  createdAt: integer('created_at').notNull()
})

export const executionLogs = sqliteTable(
  'execution_logs',
  {
    id: text().primaryKey().notNull(),
    jobId: text('job_id'),
    taskType: text('task_type').notNull(),
    status: text().notNull(),
    logMessage: text('log_message').notNull(),
    screenshotPath: text('screenshot_path'),
    createdAt: integer('created_at').notNull()
  },
  (table) => [
    index('idx_execution_logs_created_at').on(table.createdAt),
    index('idx_execution_logs_status').on(table.status),
    index('idx_execution_logs_task_type').on(table.taskType),
    index('idx_execution_logs_job_id').on(table.jobId)
  ]
)

export const cronSchedules = sqliteTable(
  'cron_schedules',
  {
    id: text().primaryKey().notNull(),
    scheduleName: text('schedule_name').notNull(),
    cronExpression: text('cron_expression').notNull(),
    taskType: text('task_type').notNull(),
    payloadJson: text('payload_json'),
    enabled: integer().default(1).notNull(),
    lastRunAt: integer('last_run_at'),
    nextRunAt: integer('next_run_at')
  },
  (table) => [
    index('idx_cron_schedules_next_run').on(table.nextRunAt),
    index('idx_cron_schedules_enabled').on(table.enabled)
  ]
)

export const attachments = sqliteTable(
  'attachments',
  {
    id: text().primaryKey().notNull(),
    messageId: text('message_id').notNull(),
    threadId: text('thread_id').notNull(),
    accountId: text('account_id').notNull(),
    filename: text().notNull(),
    contentType: text('content_type').notNull(),
    size: integer(),
    diskPath: text('disk_path').notNull(),
    hash: text().notNull(),
    createdAt: integer('created_at').notNull()
  },
  (table) => [
    index('idx_attachments_account_id').on(table.accountId),
    index('idx_attachments_thread_id').on(table.threadId),
    index('idx_attachments_message_id').on(table.messageId)
  ]
)

export const abCampaignMetrics = sqliteTable(
  'ab_campaign_metrics',
  {
    id: text().primaryKey().notNull(),
    campaignId: text('campaign_id').notNull(),
    variant: text().notNull(),
    sent: integer().default(0),
    opened: integer().default(0),
    clicked: integer().default(0),
    replied: integer().default(0),
    bounced: integer().default(0),
    revenue: real(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => [uniqueIndex('idx_ab_metrics_cv').on(table.campaignId, table.variant)]
)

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
  enabled: integer().default(1).notNull(),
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

export const crmSyncConfigs = sqliteTable(
  'crm_sync_configs',
  {
    id: text().primaryKey().notNull(),
    provider: text().notNull(),
    name: text().notNull(),
    credentials: text().notNull(),
    syncDirection: text('sync_direction').default('two-way'),
    fieldMapping: text('field_mapping'),
    autoSync: integer('auto_sync').default(true),
    syncIntervalMinutes: integer('sync_interval_minutes').default(30),
    lastSyncAt: integer('last_sync_at'),
    lastSyncStatus: text('last_sync_status').default('idle'),
    lastSyncError: text('last_sync_error'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => [index('idx_crm_provider').on(table.provider)]
)

export const crmSyncLogs = sqliteTable(
  'crm_sync_logs',
  {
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
  },
  (table) => [
    index('idx_crm_sync_status').on(table.status),
    index('idx_crm_sync_time').on(table.startedAt),
    index('idx_crm_sync_config').on(table.configId)
  ]
)

export const drafts = sqliteTable('drafts', {
  id: text().primaryKey().notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  to: text(),
  subject: text(),
  body: text().notNull(),
  bodyHtml: text('body_html'),
  saveCount: integer('save_count').default(0).notNull(),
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
  suppressed: integer().default(0).notNull(),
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
  isDefault: integer('is_default').default(0).notNull(),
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
  rating: real(),
  usageCount: integer('usage_count').default(0),
  isPublic: integer('is_public').default(1).notNull(),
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
  opened: integer().default(0).notNull(),
  openedAt: integer('opened_at'),
  clicked: integer().default(0).notNull(),
  clickedAt: integer('clicked_at'),
  clickUrls: text('click_urls'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const emailTrackingEvents = sqliteTable(
  'email_tracking_events',
  {
    id: text().primaryKey().notNull(),
    messageId: text('message_id').notNull(),
    leadId: text('lead_id'),
    eventType: text('event_type').notNull(),
    trackingUrl: text('tracking_url'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at').notNull()
  },
  (table) => [
    index('idx_tracking_lead').on(table.leadId),
    index('idx_tracking_time').on(table.createdAt),
    index('idx_tracking_type').on(table.eventType),
    index('idx_tracking_message').on(table.messageId)
  ]
)

export const emailUnsubscribes = sqliteTable('email_unsubscribes', {
  id: text().primaryKey().notNull(),
  email: text().notNull(),
  leadId: text('lead_id'),
  source: text(),
  reason: text(),
  unsubscribedAt: integer('unsubscribed_at').notNull(),
  createdAt: integer('created_at').notNull()
})

export const externalWebhooks = sqliteTable(
  'external_webhooks',
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    targetUrl: text('target_url').notNull(),
    eventTypes: text('event_types').notNull(),
    authType: text('auth_type').default('none'),
    authValue: text('auth_value'),
    active: integer().default(true),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => [index('idx_ext_webhook_active').on(table.active)]
)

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

export const leadAssignments = sqliteTable(
  'lead_assignments',
  {
    id: text().primaryKey().notNull(),
    leadId: text('lead_id').notNull(),
    assignee: text().notNull(),
    assignedAt: integer('assigned_at').notNull(),
    assignedBy: text('assigned_by').notNull(),
    ruleId: text('rule_id')
  },
  (table) => [
    index('idx_assign_assignee').on(table.assignee),
    index('idx_assign_lead').on(table.leadId)
  ]
)

export const leadReminders = sqliteTable('lead_reminders', {
  id: text().primaryKey().notNull(),
  leadId: text('lead_id').notNull(),
  title: text().notNull(),
  dueAt: integer('due_at').notNull(),
  status: text().default('pending').notNull(),
  createdAt: integer('created_at').notNull()
})

export const leadRoutingRules = sqliteTable(
  'lead_routing_rules',
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    field: text().notNull(),
    operator: text().notNull(),
    value: text().notNull(),
    assignTo: text('assign_to').notNull(),
    priority: integer().default(0),
    active: integer().default(true),
    createdAt: integer('created_at').notNull()
  },
  (table) => [
    index('idx_routing_active').on(table.active),
    index('idx_routing_field').on(table.field)
  ]
)

export const readReceipts = sqliteTable('read_receipts', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  threadId: text('thread_id').notNull(),
  accountId: text('account_id').notNull(),
  leadId: text('lead_id'),
  recipient: text().notNull(),
  read: integer().default(0).notNull(),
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
  jitter: integer().default(true),
  retryableErrors: text('retryable_errors'),
  createdAt: integer('created_at').notNull()
})

export const revenueAttribution = sqliteTable(
  'revenue_attribution',
  {
    id: text().primaryKey().notNull(),
    leadId: text('lead_id'),
    campaignId: text('campaign_id'),
    source: text(),
    rep: text(),
    dealValue: real('deal_value'),
    status: text().default('open'),
    createdAt: integer('created_at').notNull()
  },
  (table) => [
    index('idx_revenue_lead').on(table.leadId),
    index('idx_revenue_rep').on(table.rep),
    index('idx_revenue_campaign').on(table.campaignId),
    index('idx_revenue_source').on(table.source)
  ]
)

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
  complaintRate: real('complaint_rate'),
  bounceRate: real('bounce_rate'),
  reputationScore: real('reputation_score').default(100),
  lastCheckedAt: integer('last_checked_at').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export const sentimentAnalyses = sqliteTable(
  'sentiment_analyses',
  {
    id: text().primaryKey().notNull(),
    messageId: text('message_id'),
    leadId: text('lead_id'),
    sentiment: text().notNull(),
    confidence: real(),
    rawText: text('raw_text'),
    analyzedAt: integer('analyzed_at').notNull(),
    modelUsed: text('model_used')
  },
  (table) => [
    index('idx_sentiment_time').on(table.analyzedAt),
    index('idx_sentiment_lead').on(table.leadId),
    index('idx_sentiment_message').on(table.messageId)
  ]
)

export const slaEscalations = sqliteTable(
  'sla_escalations',
  {
    id: text().primaryKey().notNull(),
    slaTimerId: text('sla_timer_id').notNull(),
    leadId: text('lead_id').notNull(),
    triggeredAt: integer('triggered_at').notNull(),
    dueAt: integer('due_at').notNull(),
    escalated: integer().default(false),
    escalatedAt: integer('escalated_at'),
    status: text().default('pending')
  },
  (table) => [
    index('idx_sla_esc_lead').on(table.leadId),
    index('idx_sla_esc_status').on(table.status),
    index('idx_sla_esc_due').on(table.dueAt),
    index('idx_sla_esc_sla').on(table.slaTimerId)
  ]
)

export const slaTimers = sqliteTable(
  'sla_timers',
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    leadStatus: text('lead_status').notNull(),
    triggerEvent: text('trigger_event').notNull(),
    responseHours: integer('response_hours').default(24),
    escalationAction: text('escalation_action').notNull(),
    escalationTarget: text('escalation_target'),
    active: integer().default(true),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => [
    index('idx_sla_active').on(table.active),
    index('idx_sla_status').on(table.leadStatus)
  ]
)

export const slackNotifications = sqliteTable(
  'slack_notifications',
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    webhookUrl: text('webhook_url').notNull(),
    channel: text(),
    eventTypes: text('event_types').notNull(),
    active: integer().default(true),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  (table) => [index('idx_slack_active').on(table.active)]
)

export const spamScores = sqliteTable('spam_scores', {
  id: text().primaryKey().notNull(),
  messageId: text('message_id').notNull(),
  accountId: text('account_id').notNull(),
  score: integer().notNull(),
  grade: text().notNull(),
  flags: text(),
  suggestions: text(),
  spamTrapHit: integer('spam_trap_hit').default(0).notNull(),
  deliverabilityRisk: text('deliverability_risk').default('low'),
  createdAt: integer('created_at').notNull()
})

export const templateAnalytics = sqliteTable('template_analytics', {
  id: text().primaryKey().notNull(),
  templateId: text('template_id').notNull(),
  sentCount: integer('sent_count').default(0).notNull(),
  openedCount: integer('opened_count').default(0).notNull(),
  clickedCount: integer('clicked_count').default(0).notNull(),
  repliedCount: integer('replied_count').default(0).notNull(),
  bouncedCount: integer('bounced_count').default(0).notNull(),
  unsubscribedCount: integer('unsubscribed_count').default(0).notNull(),
  openRate: real('open_rate'),
  clickRate: real('click_rate'),
  replyRate: real('reply_rate'),
  bounceRate: real('bounce_rate'),
  periodStart: integer('period_start').notNull(),
  periodEnd: integer('period_end').notNull(),
  createdAt: integer('created_at').notNull()
})

export const webhookDeliveries = sqliteTable(
  'webhook_deliveries',
  {
    id: text().primaryKey().notNull(),
    endpointId: text('endpoint_id').notNull(),
    payload: text(),
    responseStatus: integer('response_status'),
    responseBody: text('response_body'),
    success: integer().default(false),
    deliveredAt: integer('delivered_at').notNull(),
    error: text()
  },
  (table) => [
    index('idx_webhook_deliv_time').on(table.deliveredAt),
    index('idx_webhook_deliv_endpoint').on(table.endpointId)
  ]
)

export const webhookEndpoints = sqliteTable(
  'webhook_endpoints',
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    eventType: text('event_type').notNull(),
    workflowId: text('workflow_id'),
    secret: text(),
    active: integer().default(true),
    createdAt: integer('created_at').notNull()
  },
  (table) => [
    uniqueIndex('idx_webhook_name').on(table.name),
    index('idx_webhook_event').on(table.eventType)
  ]
)

export const workflowExecutionLogs = sqliteTable(
  'workflow_execution_logs',
  {
    id: text().primaryKey().notNull(),
    executionId: text('execution_id').notNull(),
    nodeId: text('node_id'),
    level: text().notNull(),
    message: text().notNull(),
    timestamp: integer().notNull()
  },
  (table) => [
    index('idx_wf_logs_time').on(table.timestamp),
    index('idx_wf_logs_execution').on(table.executionId)
  ]
)

export const workflowExecutions = sqliteTable(
  'workflow_executions',
  {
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
  },
  (table) => [
    index('idx_wf_exec_created').on(table.createdAt),
    index('idx_wf_exec_status').on(table.status),
    index('idx_wf_exec_workflow').on(table.workflowId)
  ]
)

export const workflowTemplates = sqliteTable(
  'workflow_templates',
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    category: text().notNull(),
    description: text(),
    nodesJson: text('nodes_json').notNull(),
    connectionsJson: text('connections_json').notNull(),
    isBuiltIn: integer('is_built_in').default(false),
    createdAt: integer('created_at').notNull()
  },
  (table) => [index('idx_wf_template_category').on(table.category)]
)

export const workflows = sqliteTable('workflows', {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  description: text(),
  nodesJson: text('nodes_json').notNull(),
  connectionsJson: text('connections_json').notNull(),
  active: integer().default(false),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})
