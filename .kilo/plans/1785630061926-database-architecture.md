# 10. Database Architecture

## Database Overview

ARIX uses **SQLite** via **better-sqlite3** with **Drizzle ORM** for type-safe database access. The database file is stored at `{userData}/arix.db`.

## Database Location

```
Windows:  C:\Users\<user>\AppData\Roaming\arix\arix.db
macOS:    ~/Library/Application Support/arix/arix.db
Linux:    ~/.config/arix/arix.db
```

## Schema File

**File**: `src/main/db/schema.ts` (867 lines)
**Drizzle Config**: `drizzle.config.ts` (dialect: sqlite, schema: ./src/main/db/schema.ts, out: ./drizzle)

## Tables (50+)

### Core Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `history` | Browsing history | id, url, title, visitedAt |
| `workspaces` | Workspace layouts | id, name, layoutJson, tabsJson |
| `leads` | Lead CRM records | id, businessName, email, website, phone, status, priority, tags, customFields, enrichmentScore, territory, etc. |
| `blacklist` | Do-not-contact list | id, matchType, value, reason |
| `emailAccounts` | Email account configs | id, email, provider, authType, credentials (encrypted), dailySendCount, etc. |
| `threads` | Email conversation threads | id, accountId, leadId, subject, lastMessageAt |
| `messages` | Individual email messages | id, threadId, accountId, leadId, direction, fromAddr, toAddr, subject, bodyText, bodyHtml, status, etc. |
| `jobQueue` | Persistent background jobs | id, type, payload, status, attempts, maxAttempts, runAt, etc. |
| `scoringRules` | Lead scoring rules | id, conditionType, value, tag, priority, points |

### Browser Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `browserProfiles` | Browser profile configs | id, name, userAgent, proxyEnabled, proxyHost, proxyPort, cookiesJson |
| `browserExtensions` | Loaded browser extensions | id, name, version, folderPath, enabled |
| `proxyPool` | Proxy server pool | id, host, port, username, password, status, failureCount |

### Dashboard & UI Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `dashboardWidgets` | Custom dashboard widgets | id, title, chartType, targetTable, groupColumn, aggregateFunction, layoutX/Y/W/H |
| `credentialsVault` | Encrypted credential storage | id, label, secretType, encryptedPayload |
| `directoryWatcher` | File system watcher config | id, localFolderPath, autoImportEnabled, targetSchema |
| `executionLogs` | Job execution logs | id, jobId, taskType, status, logMessage, screenshotPath |
| `cronSchedules` | Scheduled task config | id, scheduleName, cronExpression, taskType, payloadJson, enabled |

### Email Feature Tables (Migration 0007)

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `emailTracking` | Open/click tracking | id, messageId, threadId, accountId, leadId, trackingPixelUrl, opened, clicked, clickUrls |
| `emailBounces` | Bounce records | id, messageId, threadId, accountId, leadId, bounceType, bounceCode, bounceReason |
| `emailUnsubscribes` | Unsubscribe records | id, email, leadId, source, reason, unsubscribedAt |
| `imapFolders` | IMAP folder list | id, accountId, name, path, delimiter, type, messageCount, unreadCount |
| `emailSignatures` | Per-account signatures | id, accountId, name, signatureHtml, signatureText, isDefault, variables |
| `scheduledSends` | Scheduled email queue | id, accountId, leadId, to, subject, body, bodyHtml, sendAt, timezone, status |
| `emailTemplates` | Template library | id, name, description, category, subject, body, bodyHtml, variables, rating, usageCount |
| `autoResponderRules` | Auto-reply rules | id, accountId, name, enabled, matchSubject, matchFrom, responseSubject, responseBody |
| `senderReputation` | Domain/IP reputation | id, domain, accountId, ipAddress, spfStatus, dkimStatus, dmarcStatus, reputationScore |
| `emailSequences` | Drip campaign sequences | id, leadId, accountId, name, steps, currentStep, status, startedAt |
| `readReceipts` | Read receipt tracking | id, messageId, threadId, accountId, leadId, recipient, read, readAt |
| `drafts` | Unsaved draft recovery | id, accountId, leadId, to, subject, body, bodyHtml, saveCount, lastSavedAt |
| `templateAnalytics` | Template performance | id, templateId, sentCount, openedCount, clickedCount, repliedCount, bounceRate |
| `spamScores` | Spam scoring results | id, messageId, accountId, score, grade, flags, spamTrapHit |
| `leadReminders` | Follow-up reminders | id, leadId, title, dueAt, status |
| `savedViews` | Persistent filtered views | id, name, filtersJson, columnsJson, sortJson |

### Workflow & Automation Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `workflows` | Workflow definitions | id, name, description, nodesJson, connectionsJson, active |
| `workflowExecutions` | Workflow run history | id, workflowId, status, triggeredBy, triggerData, startTime, endTime |
| `workflowExecutionLogs` | Execution step logs | id, executionId, nodeId, level, message, timestamp |
| `webhookEndpoints` | Inbound webhook config | id, name, eventType, workflowId, secret, active |
| `webhookDeliveries` | Webhook delivery log | id, endpointId, payload, responseStatus, success, deliveredAt |
| `abCampaigns` | A/B test campaigns | id, name, description, status, variantsJson, testMetric, winnerThreshold |
| `abCampaignMetrics` | A/B test metrics | id, campaignId, variant, sent, opened, clicked, replied, bounced, revenue |
| `retryPolicies` | Retry configuration | id, name, strategy, maxAttempts, baseDelayMs, maxDelayMs, jitter |
| `workflowTemplates` | Pre-built workflow templates | id, name, category, description, nodesJson, connectionsJson, isBuiltIn |

### CRM & Integration Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `leadRoutingRules` | Lead assignment rules | id, name, field, operator, value, assignTo, priority, active |
| `slaTimers` | SLA timer config | id, name, leadStatus, triggerEvent, responseHours, escalationAction |
| `slaEscalations` | SLA escalation records | id, slaTimerId, leadId, triggeredAt, dueAt, escalated |
| `sentimentAnalyses` | AI sentiment results | id, messageId, leadId, sentiment, confidence, rawText, modelUsed |
| `crmSyncConfigs` | CRM sync settings | id, provider, name, credentials, syncDirection, autoSync, syncIntervalMinutes |
| `crmSyncLogs` | CRM sync history | id, configId, operation, entityType, entityId, status, error |
| `externalWebhooks` | Outbound webhook config | id, name, targetUrl, eventTypes, authType, authValue, active |
| `slackNotifications` | Slack notification config | id, name, webhookUrl, channel, eventTypes, active |
| `emailTrackingEvents` | Tracking event log | id, messageId, leadId, eventType, trackingUrl, ipAddress, userAgent |
| `leadAssignments` | Lead ownership assignments | id, leadId, assignee, assignedAt, assignedBy, ruleId |
| `revenueAttribution` | Revenue tracking | id, leadId, campaignId, source, rep, dealValue, status |

### Indexes

The schema defines the following indexes:
- `idx_leads_dedupe` — unique index on `dedupeKey`
- `idx_leads_status` — index on `status`
- `idx_leads_created` — index on `createdAt`
- `idx_leads_territory` — index on `territory`
- `idx_leads_owner` — index on `owner`
- `idx_leads_next_follow_up` — index on `nextFollowUpAt`
- `idx_blacklist_match` — unique index on `(matchType, value)`
- `idx_job_status_run` — composite index on `(status, runAt)`
- `idx_wf_exec_workflow` — index on `workflowId`
- `idx_wf_exec_status` — index on `status`
- `idx_wf_exec_created` — index on `createdAt`
- `idx_wf_logs_execution` — index on `executionId`
- `idx_wf_logs_time` — index on `timestamp`
- `idx_webhook_event` — index on `eventType`
- `idx_webhook_name` — unique index on `name`
- `idx_ab_metrics_cv` — unique index on `(campaignId, variant)`
- `idx_routing_field` — index on `field`
- `idx_routing_active` — index on `active`
- `idx_sla_status` — index on `leadStatus`
- `idx_sla_active` — index on `active`
- `idx_sla_esc_sla` — index on `slaTimerId`
- `idx_sla_esc_due` — index on `dueAt`
- `idx_sla_esc_status` — index on `status`
- `idx_sla_esc_lead` — index on `leadId`
- `idx_sentiment_message` — index on `messageId`
- `idx_sentiment_lead` — index on `leadId`
- `idx_sentiment_time` — index on `analyzedAt`
- `idx_crm_provider` — index on `provider`
- `idx_crm_sync_config` — index on `configId`
- `idx_crm_sync_time` — index on `startedAt`
- `idx_crm_sync_status` — index on `status`
- `idx_ext_webhook_active` — index on `active`
- `idx_slack_active` — index on `active`
- `idx_tracking_message` — index on `messageId`
- `idx_tracking_type` — index on `eventType`
- `idx_tracking_time` — index on `createdAt`
- `idx_tracking_lead` — index on `leadId`
- `idx_assign_lead` — index on `leadId`
- `idx_assign_assignee` — index on `assignee`
- `idx_revenue_source` — index on `source`
- `idx_revenue_campaign` — index on `campaignId`
- `idx_revenue_rep` — index on `rep`
- `idx_revenue_lead` — index on `leadId`
- `idx_proxy_host_port` — unique index on `(host, port)`
- `idx_wf_template_category` — index on `category`

### Full-Text Search

The `history` table has a virtual FTS5 index:
```sql
CREATE VIRTUAL TABLE history_index USING fts5(url, title, visited_at);
```
This enables fast full-text search on browsing history.

## Migration System

**Migration files**: `drizzle/0000_*.sql` through `drizzle/0007_*.sql` (7+ files)
**Migration runner**: `src/main/db/migrate.ts` (standalone) and auto-run on startup via `client.ts`
**Migration tool**: `drizzle-kit` (v0.31.10)

Migration order is determined by the numeric prefix (0000, 0001, ..., 0007).

## Caching

- **No database-level caching** — all queries go directly to SQLite
- **Health check caching**: `HealthService` caches results with 1-hour TTL in memory
- **electron-store caching**: App configuration is cached in memory by `electron-store`

## Backups

- **Automated daily backup** via `BackupService`
- **Backup location**: `{userData}/backups/arix-backup-YYYY-MM-DD.db`
- **Retention**: Last 5 backups kept, older ones deleted
- **Backup trigger**: On startup + every 6 hours via `setInterval`
