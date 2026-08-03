# 8. Data Flow Diagram

## End-to-End Data Flow

### User Input → UI → State → Service → IPC → Backend → Database → AI → Response → UI

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ USER INPUT                                                                   │
│ (Click, type, keyboard shortcut, file drop, etc.)                            │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ RENDERER (React)                                                             │
│                                                                              │
│  Component Event Handler                                                    │
│    │                                                                         │
│    ├─ Updates local component state (useState)                              │
│    ├─ Calls Zustand store action (useUIStore, useWorkspaceStore, etc.)     │
│    └─ Calls ipc.ts method (e.g., ipc.createTab, ipc.saveWorkspace)         │
│                                                                              │
│  Zustand Store                                                              │
│    │                                                                         │
│    ├─ Persists to localStorage (for UI preferences)                         │
│    ├─ Triggers React re-render                                              │
│    └─ May call ipc.ts method for backend operations                         │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ PRELOAD (contextBridge)                                                      │
│                                                                              │
│  window.arix.createTab(url, profileId, isIncognito)                        │
│    │                                                                         │
│    └─ ipcRenderer.invoke('tab:create', { url, profileId, isIncognito })    │
│                                                                              │
│  window.arix.saveWorkspace(...)                                              │
│    │                                                                         │
│    └─ ipcRenderer.invoke('workspace:save', { ... })                         │
│                                                                              │
│  window.electron.ipcRenderer.invoke('appLock:validate', { pin })          │
│    │                                                                         │
│    └─ Direct Electron API access (via @electron-toolkit/preload)            │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ MAIN PROCESS (ipcMain)                                                       │
│                                                                              │
│  ipcMain.handle('tab:create', ...)                                          │
│    │                                                                         │
│    ├─ Validates input                                                       │
│    ├─ Calls TabManager.createTab(url, profileId)                            │
│    └─ Returns result to renderer via ipcRenderer.invoke response           │
│                                                                              │
│  ipcMain.on('workspace:launch-browser', ...)                                │
│    │                                                                         │
│    └─ Fires event to renderer via webContents.send()                        │
│                                                                              │
│  ipcMain.handle('leads:list', ...)                                          │
│    │                                                                         │
│    ├─ Queries database via Drizzle ORM                                      │
│    └─ Returns leads array to renderer                                       │
│                                                                              │
│  ipcMain.handle('settings:saveKeys', ...)                                   │
│    │                                                                         │
│    ├─ Encrypts API keys via EncryptionService                               │
│    ├─ Stores in electron-store                                              │
│    └─ Returns { success: true }                                             │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ SERVICE LAYER                                                                │
│                                                                              │
│  TabManager.createTab()                                                     │
│    ├─ Creates WebContentsView with sandboxed session                        │
│    ├─ Sets up ad blocker (webRequest.onBeforeRequest)                       │
│    ├─ Registers navigation/title/load event listeners                       │
│    └─ Returns tab ID                                                        │
│                                                                              │
│  MailEngine.send()                                                          │
│    ├─ Checks blacklist (DB query)                                           │
│    ├─ Checks daily send limit (rampLimitFor)                                │
│    ├─ Gets provider (GmailProvider/OutlookProvider/ImapSmtpProvider)       │
│    ├─ Runs through CircuitBreaker + withRetry                               │
│    ├─ Calls provider.sendMail()                                             │
│    ├─ On success: inserts thread + message + tracking records into DB      │
│    ├─ On failure: emits 'send:failed' event → JobQueue retry               │
│    └─ Returns SendResult                                                    │
│                                                                              │
│  Enricher.enrichLeadData()                                                  │
│    ├─ Runs deepScan on website                                             │
│    ├─ Analyzes website (website-analyzer.ts)                                │
│    ├─ Detects technology stack (technology-analyzer.ts)                     │
│    ├─ Analyzes business profile (business-analyzer.ts)                      │
│    ├─ Finds opportunities (opportunity-analyzer.ts)                         │
│    ├─ Builds proposal (recommendation-engine.ts)                            │
│    ├─ Scores lead (scoring-engine.ts)                                       │
│    ├─ Decides action (decision-engine.ts)                                   │
│    ├─ Generates auto-note (auto-notes.ts)                                   │
│    └─ Updates lead record in DB with enrichment results                     │
│                                                                              │
│  WorkflowEngine.execute()                                                   │
│    ├─ Loads workflow definition from DB                                     │
│    ├─ Executes nodes in order (trigger → condition → action → delay)       │
│    ├─ Handles conditional branching (if/else/switch)                        │
│    ├─ Calls external services (email, webhook, CRM)                        │
│    ├─ Logs execution steps to workflow_execution_logs                       │
│    └─ Emits execution status events                                         │
│                                                                              │
│  JobQueue.processNextJob()                                                  │
│    ├─ Polls DB for queued jobs (status='queued', runAt <= now)             │
│    ├─ Acquires lock on job                                                  │
│    ├─ Calls registered handler                                             │
│    ├─ On success: updates job status to 'completed'                         │
│    ├─ On failure: increments attempts, reschedules if under maxAttempts    │
│    └─ On max attempts: updates job status to 'failed'                       │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ DATABASE (SQLite via better-sqlite3 + Drizzle ORM)                          │
│                                                                              │
│  Schema: src/main/db/schema.ts (867 lines, 50+ tables)                     │
│                                                                              │
│  Key Tables:                                                                │
│    ├── leads (lead CRM data)                                               │
│    ├── messages (email messages)                                           │
│    ├── threads (email conversation threads)                                │
│    ├── emailAccounts (email account config)                                │
│    ├── workflows (workflow definitions)                                     │
│    ├── workflowExecutions (workflow run history)                           │
│    ├── webhookEndpoints (inbound webhook config)                           │
│    ├── abCampaigns (A/B test campaigns)                                     │
│    ├── retryPolicies (retry configuration)                                  │
│    ├── leadRoutingRules (lead assignment rules)                             │
│    ├── slaTimers (SLA timer config)                                        │
│    ├── sentimentAnalyses (AI sentiment results)                            │
│    ├── crmSyncConfigs (CRM sync settings)                                  │
│    ├── externalWebhooks (outbound webhook config)                          │
│    ├── slackNotifications (Slack config)                                   │
│    ├── emailTracking (open/click tracking)                                 │
│    ├── emailBounces (bounce records)                                       │
│    ├── emailUnsubscribes (unsubscribe records)                             │
│    ├── emailSignatures (per-account signatures)                            │
│    ├── scheduledSends (scheduled email queue)                              │
│    ├── emailTemplates (template library)                                   │
│    ├── autoResponderRules (auto-reply rules)                               │
│    ├── senderReputation (domain/IP reputation)                             │
│    ├── emailSequences (drip campaign sequences)                            │
│    ├── readReceipts (read receipt tracking)                                │
│    ├── drafts (unsent draft recovery)                                      │
│    ├── templateAnalytics (template performance)                             │
│    ├── spamScores (spam scoring results)                                   │
│    ├── leadReminders (follow-up reminders)                                 │
│    ├── savedViews (persistent filtered views)                              │
│    ├── browserProfiles (browser profile config)                            │
│    ├── browserExtensions (loaded extensions)                               │
│    ├── proxyPool (proxy server pool)                                       │
│    ├── dashboardWidgets (custom dashboard widgets)                         │
│    ├── credentialsVault (encrypted credential storage)                     │
│    ├── directoryWatcher (file system watcher config)                       │
│    ├── executionLogs (job execution logs)                                  │
│    ├── cronSchedules (scheduled task config)                               │
│    ├── attachments (email attachments)                                      │
│    ├── history (browsing history)                                          │
│    ├── workspaces (workspace layouts)                                      │
│    ├── blacklist (do-not-contact list)                                     │
│    ├── jobQueue (persistent job queue)                                     │
│    ├── scoringRules (lead scoring rules)                                   │
│    └── revenueAttribution (revenue tracking)                               │
│                                                                              │
│  Migrations: drizzle/0000-0007*.sql (7+ migration files)                  │
│  Auto-migration on startup via drizzle-orm migrator                        │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ AI / EXTERNAL SERVICES                                                       │
│                                                                              │
│  OpenRouter API (https://openrouter.ai/api/v1)                             │
│    ├── Email tone analysis                                                  │
│    ├── Proposal generation                                                  │
│    ├── Auto-note generation                                                 │
│    └── Sentiment analysis                                                   │
│                                                                              │
│  OpenAI API (https://api.openai.com/v1)                                    │
│    └── Alternative AI provider (fallback)                                   │
│                                                                              │
│  Google OAuth (https://accounts.google.com)                                 │
│    └── Gmail account authentication                                         │
│                                                                              │
│  Microsoft Graph API (https://graph.microsoft.com)                          │
│    └── Outlook account authentication                                       │
│                                                                              │
│  IMAP/SMTP Servers                                                          │
│    ├── Gmail IMAP/SMTP                                                      │
│    ├── Outlook IMAP/SMTP                                                    │
│    └── Custom IMAP/SMTP (provider-specific)                                 │
│                                                                              │
│  Webhook Server (HTTP, port 4090)                                           │
│    └── Inbound webhook triggers for workflow execution                      │
│                                                                              │
│  External Webhooks (outbound)                                               │
│    └── Zapier, Make, custom webhook endpoints                               │
│                                                                              │
│  CRM APIs (HubSpot, Salesforce)                                             │
│    └── Two-way sync with lead data                                          │
│                                                                              │
│  Slack API                                                                  │
│    └── Notification delivery                                                │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ RESPONSE → UI                                                                │
│                                                                              │
│  Main Process → ipcRenderer.invoke response → Preload → Renderer           │
│                                                                              │
│  Main Process → webContents.send('event') → Renderer event listener        │
│                                                                              │
│  Examples:                                                                  │
│    - tab:created-by-main → TabManager creates new tab in UI                │
│    - email:new-messages → Shows toast notification for new email            │
│    - lead:replied → Shows toast for lead reply with opt-out handling       │
│    - download:progress → Updates download progress bar                      │
│    - browser:scrapeProgress → Updates scraper progress counter              │
│    - workspace:restore-layout → Restores dockview layout from event        │
│                                                                              │
│  Zustand Store Update → React Re-render → UI Update                        │
└─────────────────────────────────────────────────────────────────────────────┘
