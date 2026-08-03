# Implementation Plan: Features 51-75 (Automation, Integrations & Data)

## Overview

Implement 25 features across Automation, Integrations, and Data/Reporting categories. All work is in source files under `src/main/` and `src/renderer/src/`.

## Feature Breakdown

### Feature 51: Real Workflow Execution Engine

**Files:** `src/main/services/workflow-engine.ts`, `src/main/index.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/automations/AutomationsPanel.tsx`

- Fix `executeChildrenSequentially` bogus DB query (remove placeholder query)
- Fix `queueWorkflowForRetry` to re-queue via JobQueue
- Wire `workflowEngine` startup in `main.ts` after JobQueue init
- Add IPC handlers: `workflows:list`, `workflows:save`, `workflows:delete`, `workflows:activate`, `workflows:run`, `workflows:logs`
- Update AutomationsPanel to use real IPC, show live execution logs from DB

### Feature 52: Webhook Triggers

**Files:** `src/main/services/webhook-server.ts`, `src/main/index.ts`, `src/main/ipc-handlers.ts`

- Fix missing `eq` import in `webhook-server.ts`
- Start `WebhookServer` in `main.ts` with configurable port
- Add IPC: `webhook:start`, `webhook:stop`, `webhook:status`, `webhook:endpoints:list`, `webhook:endpoints:save`, `webhook:endpoints:delete`
- Add endpoint management UI in Settings or Automations panel

### Feature 53: Conditional Branching

**Files:** `src/main/services/workflow-engine.ts`, `src/renderer/src/modules/automations/AutomationsPanel.tsx`

- Verify `if`/`switch` node handlers work correctly in execution graph
- Add UI for configuring condition expressions in node editor
- Support AND/OR grouping in condition expressions

### Feature 54: A/B Test Campaigns

**Files:** `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/campaigns/CampaignsPanel.tsx`

- Add `campaign_variants` table (id, campaign_id, name, subject, body, send_count, open_count, click_count, reply_count, is_winner)
- Add IPC: `campaigns:variants:list`, `campaigns:variants:save`, `campaigns:variants:stats`
- Add variant selector in campaign creation UI
- Add variant performance comparison in Reports panel

### Feature 55: Retry with Backoff UI

**Files:** `src/renderer/src/modules/jobs/JobsPanel.tsx`, `src/main/services/retry.ts`

- Add visual exponential backoff graph component (using recharts)
- Show retry countdown timers in job cards
- Add manual retry with configurable backoff multiplier

### Feature 56: Workflow Templates Gallery

**Files:** `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/automations/AutomationsPanel.tsx`

- Add `workflow_templates` table (id, name, description, category, nodes_json, connections_json, thumbnail)
- Seed 5 default templates: "New Lead Welcome", "Follow-up Sequence", "Bounce Recovery", "High-Value Lead Alert", "Re-engagement"
- Add IPC: `workflows:templates:list`, `workflows:templates:save`, `workflows:templates:load`
- Add template gallery sidebar in Automations panel

### Feature 57: Lead Routing Rules

**Files:** `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/leads/LeadsPanel.tsx`

- Verify `leadRoutingRules` and `leadAssignments` tables exist
- Add IPC: `routing:rules:list`, `routing:rules:save`, `routing:rules:delete`
- Add routing rules UI in Settings or Leads panel
- Auto-apply routing on lead creation/status change

### Feature 58: Event-Driven Triggers

**Files:** `src/main/services/automation.ts`, `src/main/ipc-handlers.ts`

- Add event handlers: `on_reply`, `on_bounce`, `on_enrichment_complete`, `on_status_change`
- Emit events from MailEngine, enrichment service, and lead update handlers
- Auto-trigger workflows via `workflowEngine.triggerWorkflow()`

### Feature 59: SLA Timers

**Files:** `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/settings/SettingsPanel.tsx`

- Verify `slaTimers` and `slaEscalations` tables
- Add IPC: `sla:timers:list`, `sla:timers:save`, `sla:timers:delete`, `sla:escalations:list`
- Add SLA timer management UI in Settings
- Wire escalation actions to Slack notifications and lead reassignment

### Feature 60: Real-Time Email Stats

**Files:** `src/main/db/schema.ts`, `src/main/services/tracking-service.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/reports/ReportsPanel.tsx`

- Fix/create `emailTrackingEvents` table schema
- Add tracking pixel generation in outbound emails
- Add link redirect service for click tracking
- Add IPC: `reports:emailStats` with real data
- Update Reports panel to show live open/click/reply rates

### Feature 61: Cohort Analysis

**Files:** `src/main/ipc-handlers.ts`, `src/renderer/src/modules/reports/ReportsPanel.tsx`

- Add IPC: `reports:cohortAnalysis` (leads grouped by acquisition week/month with retention curves)
- Add cohort chart in Reports panel using recharts
- Calculate retention: week 0, 1, 2, 4, 8, 12

### Feature 62: Revenue Attribution

**Files:** `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/reports/ReportsPanel.tsx`

- Verify `revenueAttribution` table exists
- Add deal value field to leads (`dealValue`)
- Add IPC: `reports:revenueAttribution` (pipeline value by source/campaign/rep)
- Add revenue attribution chart in Reports panel

### Feature 63: Export to CSV/PDF

**Files:** `src/main/ipc-handlers.ts`, `src/renderer/src/modules/reports/ReportsPanel.tsx`

- Add IPC: `reports:exportCSV`, `reports:exportPDF`
- Use existing CSV export logic, extend to all report types
- For PDF: generate HTML report and print to PDF via Electron `webContents.printToPDF()`

### Feature 64: Custom Dashboard Widgets

**Files:** `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/dashboard/DashboardPanel.tsx`

- Verify `dashboardWidgets` table exists with query builder fields
- Add IPC: `dashboard:widgets:list`, `dashboard:widgets:save`, `dashboard:widgets:delete`
- Add widget builder modal in Dashboard: select table, group by, aggregate function, chart type
- Render custom widgets in dashboard grid

### Feature 65: Heatmap Calendar

**Files:** `src/renderer/src/modules/dashboard/DashboardPanel.tsx`, `src/main/ipc-handlers.ts`

- Add IPC: `dashboard:activityHeatmap` (activity count by day/hour)
- Add heatmap calendar component in Dashboard using CSS grid
- Color intensity based on activity volume

### Feature 66: Campaign Comparison View

**Files:** `src/main/ipc-handlers.ts`, `src/renderer/src/modules/campaigns/CampaignsPanel.tsx`

- Add IPC: `campaigns:compare` (side-by-side metrics for 2 campaigns)
- Add campaign selector dropdown in Campaigns panel
- Show comparison table: sent, opens, clicks, replies, conversion rate

### Feature 67: Reply Sentiment Analysis

**Files:** `src/main/services/sentiment-analyzer.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/leads/LeadsPanel.tsx`

- Fix/create `SentimentAnalyzer` service (basic keyword-based or LLM-assisted)
- Store results in `sentimentAnalyses` table
- Add IPC: `sentiment:analyze`, `sentiment:listByLead`
- Show sentiment badge in lead detail panel and timeline

### Feature 68: Conversion Funnel Animation

**Files:** `src/renderer/src/modules/reports/ReportsPanel.tsx`

- Replace static funnel chart with animated version
- Use CSS transitions or recharts animation
- Animate stage transitions on data update

### Feature 69: Leaderboard

**Files:** `src/main/ipc-handlers.ts`, `src/renderer/src/modules/reports/ReportsPanel.tsx`

- Add IPC: `reports:leaderboard` (top performers by emails sent, replies, deals won)
- Add leaderboard widget in Reports panel
- Support filtering by date range

### Feature 70-74: CRM Integrations

**Files:** `src/main/services/crm-sync-service.ts`, `src/main/db/schema.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/settings/SettingsPanel.tsx`

- Fix existing `CrmSyncService` type errors
- Add `crm_sync_logs` table for sync history
- Add UI in Settings for CRM connection config (HubSpot, Salesforce, Pipedrive, Zoho)
- Add sync triggers: manual sync button in lead detail, auto-sync on status change
- Implement basic field mapping per provider

### Feature 75: Slack Notifications

**Files:** `src/main/services/slack-notifier.ts`, `src/main/ipc-handlers.ts`, `src/renderer/src/modules/settings/SettingsPanel.tsx`

- Fix/create `SlackNotifier` service with webhook URL config
- Add `slackNotifications` table (id, channel, webhook_url, events_json, enabled)
- Add IPC: `slack:configs:list`, `slack:configs:save`, `slack:configs:delete`, `slack:test`
- Add Slack integration UI in Settings
- Trigger notifications on: campaign milestones, SLA escalations, new replies, job failures

## Implementation Order

1. Feature 51 (workflow engine) — unblocks 52, 53, 56, 58, 59
2. Feature 52 (webhooks) — depends on 51
3. Feature 60 (email tracking) — independent, high value
4. Features 70-74 (CRM integrations) — share crm-sync-service fixes
5. Feature 75 (Slack) — depends on notification patterns
6. Remaining reporting features (61-69) — mostly UI additions on top of existing data
7. Feature 54 (A/B testing) — depends on campaign schema
8. Feature 57 (routing rules) — mostly UI, engine logic exists
9. Feature 55, 56, 58, 59, 62-69 — finish remaining

## Verification

- Run `npm run typecheck` after each feature
- Run `npm run lint` on modified files
- Run `npm run db:migrate` when schema changes are made
- Manual test: start Electron app, verify each feature in UI
