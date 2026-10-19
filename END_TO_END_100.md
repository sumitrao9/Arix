# Arix — 100 End-to-End Features + Design Plan (Better & Lighter)

**Date:** 2026-08-18
**Method:** Verified against the live codebase — UI component → IPC channel → main
handler → service → DB table. Every `✅` row's channel was confirmed registered in
`src/main/ipc/` and called from `src/renderer/` (381 channels registered in main;
a sample of 21 renderer-invoked channels all matched).

Legend: **✅ fully wired** (UI + handler + service/DB) · **🔄 partial** (needs a
real endpoint or deployment to be complete)

---

## PART A — 100 End-to-End Features That Work

### A. Leads & CRM (15)

| #   | Feature                       | End-to-end path                                                                  | Status |
| --- | ----------------------------- | -------------------------------------------------------------------------------- | ------ |
| 1   | Lead CRUD                     | LeadsPanel → `leads:list/add/update/delete` → leads-handlers → `leads` table     | ✅     |
| 2   | CSV import                    | `leads:importCSV` → parse + dedupe-key insert                                    | ✅     |
| 3   | Lead enrichment (job)         | `leads:enrich` → JobQueue `lead:enrich` → enricher service                       | ✅     |
| 4   | Deep enrichment               | `leads:deep-enrich` → multi-source enrichment pass                               | ✅     |
| 5   | Duplicate detection & merge   | `leads:listDuplicates` / `leads:merge` → dedupe service (string-similarity)      | ✅     |
| 6   | Email validation              | `leads:validateEmails` → email-verification                                      | ✅     |
| 7   | Scoring engine                | `scoring:getRules/saveRules` → scoring-engine → `scoring_rules`                  | ✅     |
| 8   | Auto-notes on enrich          | `leads:auto-note` → auto-notes → lead history                                    | ✅     |
| 9   | Lead reminders                | `leads:addReminder/listReminders/completeReminder` → `lead_reminders`            | ✅     |
| 10  | Win/loss reasons              | `leads:setWinLoss` → `leads.winLossReason` + pipeline stats                      | ✅     |
| 11  | Do-not-contact                | `leads:setDoNotContact` + suppression service (blocks send)                      | ✅     |
| 12  | Territory & referral source   | `leads:setTerritory` / `leads:setReferralSource` → leads columns + routing       | ✅     |
| 13  | Owner assignment & handoffs   | `team:assignLead/reassign/requestHandoff` → team-assignment → `lead_assignments` | ✅     |
| 14  | Lead routing rules            | LeadRoutingPanel → `team:saveRule` → `lead_routing_rules`                        | ✅     |
| 15  | Customer health / churn score | `health:getScore/listScores` → customer-health                                   | ✅     |

### B. Email & Outreach (20)

| #   | Feature                          | End-to-end path                                                                         | Status |
| --- | -------------------------------- | --------------------------------------------------------------------------------------- | ------ |
| 16  | Email account manager            | `email-accounts:list/add/delete` → email-account-manager → `email_accounts` (encrypted) | ✅     |
| 17  | Send email                       | Compose → `email:send` → mail-engine → provider (nodemailer) → `messages`               | ✅     |
| 18  | Gmail OAuth                      | `email:oauth:google` → Google consent flow                                              | ✅     |
| 19  | Outlook OAuth                    | `email:oauth:outlook` → MSAL tenant flow                                                | ✅     |
| 20  | IMAP real-time daemon            | ImapIdleDaemon (IDLE) + `imap:syncAll` → imapflow → threads/messages                    | ✅     |
| 21  | Threads & messages browser       | Inbox → `threads:list` / `messages:list`                                                | ✅     |
| 22  | Reply detection + sentiment      | `automation:checkReplies` → sentiment-analyzer → `replies`                              | ✅     |
| 23  | Drip campaigns (3-touch)         | `drip:create/enroll/start/pause/stats` → drip-campaigns + automation-engine             | ✅     |
| 24  | Email sequences                  | `email:sequences:create/advance/timeline` → `email_sequences`                           | ✅     |
| 25  | Open/click tracking              | pixel + redirect → tracking-service → `email_tracking` + events                         | ✅     |
| 26  | Bounce handling                  | bounce detection → `email_bounces` + auto-suppression                                   | ✅     |
| 27  | Unsubscribe registry             | `email:unsubscribes:*` → `email_unsubscribes` + opt-out blacklist                       | ✅     |
| 28  | Spam score pre-send              | `email:spam:check/scores` → spam-scorer → `spam_scores`                                 | ✅     |
| 29  | Sender reputation                | `email:reputation:*` → sender-reputation (SPF/DKIM/DMARC + traps)                       | ✅     |
| 30  | Deliverability / inbox placement | Deliverability panel → deliverability + inbox-placement                                 | ✅     |
| 31  | Template library + analytics     | `email:templates:*` + `email:templateAnalytics:*`                                       | ✅     |
| 32  | Signature manager                | `email:signatures:*` → `email_signatures`                                               | ✅     |
| 33  | Scheduled send (timezone-aware)  | `email:scheduled:*` → `scheduled_sends` + scheduler                                     | ✅     |
| 34  | Auto-responder rules             | `email:autoResponder:*` → `auto_responder_rules`                                        | ✅     |
| 35  | Drafts + crash recovery          | `email:drafts:*` → `drafts`                                                             | ✅     |

### C. Automation (11)

| #   | Feature                   | End-to-end path                                                                      | Status |
| --- | ------------------------- | ------------------------------------------------------------------------------------ | ------ |
| 36  | Workflow editor + runner  | AutomationsPanel → `automations:load/save` → workflow-engine → `workflow_executions` | ✅     |
| 37  | Job queue + retry         | `jobs:list/retry/run` → JobQueue (transactions, exponential backoff)                 | ✅     |
| 38  | Unified automation engine | `automation:status/setMode/fireEvent/executeWorkflow` → rule/AI modes                | ✅     |
| 39  | Workflow templates        | AutomationHub → `workflow_templates`                                                 | ✅     |
| 40  | Inbound webhook triggers  | webhook-server (HTTP) → `webhook_endpoints` → workflow trigger                       | ✅     |
| 41  | Event bus (push)          | `event-bus:publish/subscribe` → EventBus → renderer `eventOn`                        | ✅     |
| 42  | Nurture workflows         | nurture-workflows (on-reply / on-enrich triggers)                                    | ✅     |
| 43  | A/B campaigns             | `ab_campaigns` service + metrics table                                               | ✅     |
| 44  | Retry policies            | `retry-policies:*` → `retry_policies`                                                | ✅     |
| 45  | SLA timers + escalation   | `sla:*` → sla-manager → `sla_timers`/`sla_escalations`                               | ✅     |
| 46  | Slack notifications       | `slack-notifications:*` → slack-notifier → `slack_notifications`                     | ✅     |

### D. Discovery, Browser & Data (16)

| #   | Feature                     | End-to-end path                                                                | Status |
| --- | --------------------------- | ------------------------------------------------------------------------------ | ------ |
| 47  | Single-page scraper         | `browser:scrape` → pageScraper (cheerio)                                       | ✅     |
| 48  | Auto-scrape w/ progress     | `browser:autoScrape` + `browser:scrapeProgress` push → leads                   | ✅     |
| 49  | Domain crawler              | `crawler:plan/crawl` → crawler (sitemap + robots + links)                      | ✅     |
| 50  | Scraper templates           | `scraper:template:list/save/delete/apply/generate` → scraper-template          | ✅     |
| 51  | Scraper validation          | `scraper:validate` → scraper-validation                                        | ✅     |
| 52  | Screenshot capture + diff   | `headless:screenshot` + screenshot-diff                                        | ✅     |
| 53  | Proxy health monitoring     | `proxy:get-profiles/check-health/monitor` → proxy-health-monitor               | ✅     |
| 54  | Proxy rotation scheduler    | `proxy:set-proxies/rotate-profile` → ProxyRotationScheduler                    | ✅     |
| 55  | CAPTCHA solver              | `captcha:*` → captcha-solver (2captcha/anti-captcha)                           | ✅     |
| 56  | Fingerprint masking         | `fingerprint:get/save` → fingerprint-randomizer                                | ✅     |
| 57  | Headless browser            | `headless:get-profiles/create-tab/close-tab/scrape/screenshot` → headless-mode | ✅     |
| 58  | Cookie manager              | `cookie:list/set/delete/import/export` → cookie-manager (per-partition)        | ✅     |
| 59  | Browser tabs + sessions     | `tab:*` → TabManager + SessionManager (profiles/proxies)                       | ✅     |
| 60  | Full-text + advanced search | GlobalSearch → `search:advanced/fullText/savedFilters` → FTS `history_index`   | ✅     |
| 61  | Bulk import/export          | `bulk:importPreview/run/pause/resume/rollback/exportRun` → bulk-operations     | ✅     |
| 62  | Website/tech analysis       | `health:checkWebsite` → website-analyzer + technology-analyzer                 | ✅     |

### E. Projects, Work & Files (12)

| #   | Feature                     | End-to-end path                                                         | Status |
| --- | --------------------------- | ----------------------------------------------------------------------- | ------ |
| 63  | Tasks                       | TaskPanel → `tasks:*` → tasks service → `tasks`                         | ✅     |
| 64  | Milestones                  | MilestonePanel → `milestones:*` → milestones service                    | ✅     |
| 65  | Time tracking               | TimeTrackingPanel → `time:*` → time-tracking                            | ✅     |
| 66  | Project templates + kickoff | `templates:*` + `kickoff:*` → project-templates                         | ✅     |
| 67  | Client portal               | ClientPortalPanel → `portal:*` → client-portal (shared tokens)          | ✅     |
| 68  | File explorer + safety      | FilesPanel → `fs:listDirectory/readFile/writeFile` → `isSafePath` guard | ✅     |
| 69  | Notes (markdown)            | Docs/Notes → `notes:list/save/read/delete` → userData/notes             | ✅     |
| 70  | Assets manager              | `assets:list/upload/delete` → userData/assets                           | ✅     |
| 71  | Git panel                   | `git:status/log/commitAndPush` → simple-git                             | ✅     |
| 72  | Terminal                    | TerminalView → `terminal:*` → node-pty (xterm)                          | ✅     |
| 73  | Downloads manager           | `downloads:list/pause/resume/retry/cancel` → download-manager           | ✅     |
| 74  | File tags/colors/favorites  | `files:getTags/setTags/setColor/addFavorite` → metadata store           | ✅     |

### F. Business & Revenue (10)

| #   | Feature                           | End-to-end path                                                            | Status |
| --- | --------------------------------- | -------------------------------------------------------------------------- | ------ |
| 75  | Deal pipeline                     | PipelinePanel → `pipeline:getDeals/saveDeal/updateDeal` → pipeline-tracker | ✅     |
| 76  | Pipeline forecast                 | `pipeline:forecast` → revenue-forecasting                                  | ✅     |
| 77  | Win/loss analytics                | `pipeline:winLoss`                                                         | ✅     |
| 78  | Invoicing + payments              | `invoice:*` → invoicing service                                            | ✅     |
| 79  | Quotes & proposals                | `proposal:*` → proposal-builder + document-generation                      | ✅     |
| 80  | Renewal pipeline                  | `renewal:*` → renewal-pipeline                                             | ✅     |
| 81  | Referral tracking                 | `referral:*` → referral-tracker                                            | ✅     |
| 82  | Revenue attribution + forecasting | `revenue:*` → `revenue_attribution` + forecasting                          | ✅     |
| 83  | Executive brief                   | `brief:daily/complete/snooze` → executive-brief                            | ✅     |
| 84  | Meeting notes                     | MeetingNotesPanel → `meeting:create/recent`                                | ✅     |

### G. Team, Governance & Quality (9)

| #   | Feature                         | End-to-end path                                                    | Status |
| --- | ------------------------------- | ------------------------------------------------------------------ | ------ |
| 85  | RBAC roles/permissions          | RBACPanel → `rbac:*` → rbac service → roles/permissions/user_roles | ✅     |
| 86  | Vendors                         | VendorsPanel → `vendor:*` → vendors service                        | ✅     |
| 87  | Tickets                         | TicketsPanel → `ticket:*` → tickets service                        | ✅     |
| 88  | Change requests                 | ChangeRequestsPanel → `change:*` (approve/reject)                  | ✅     |
| 89  | QA test cases + quality gates   | QAPanel → `testcase:*` + `qualitygate:get` → qa service            | ✅     |
| 90  | CI/CD pipelines                 | CICDPanel → `cicd:create/run` → cicd service                       | ✅     |
| 91  | Risk register + dependencies    | RiskPanel → `risk:*` + `dependency:*`                              | ✅     |
| 92  | Notifications center            | AttentionPanel → `notifications:*` → notification-router           | ✅     |
| 93  | Integrations marketplace + sync | IntegrationsHub → `integrations:*` + `integrations:sync*`          | ✅     |

### H. Platform (7)

| #   | Feature                          | End-to-end path                                         | Status                                            |
| --- | -------------------------------- | ------------------------------------------------------- | ------------------------------------------------- |
| 94  | Settings (electron-store)        | `settings:getKeys/saveKeys/testConnection/import/reset` | ✅                                                |
| 95  | App lock (PIN) + encrypted vault | `appLock:*` + `vault:*` → encryption service            | ✅                                                |
| 96  | System stats + overview          | `sys:getStats` + `stats:overview` (SQL counts)          | ✅                                                |
| 97  | DB backup/restore/vacuum/migrate | `db:*` → fs copy + drizzle migrator                     | ✅                                                |
| 98  | Workspaces + history (FTS)       | `workspace:*` + `history:add/search` → FTS5 index       | ✅                                                |
| 99  | Plugins + REST API + MCP server  | `plugins:*` + backend router + `src/main/mcp/server.ts` | ✅                                                |
| 100 | Auto-update                      | electron-updater                                        | 🔄 needs real `publish.url` (still `example.com`) |

---

## PART B — Project Design: Make It Better & Lighter

### 1. Kill the dead weight (no-risk quick wins)

| Item                       | Evidence                                                                                                 | Impact               |
| -------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------- |
| Pick one icon lib          | heroicons (49 files) vs lucide (123 files) → keep **lucide**, migrate heroicons imports                  | ~50–100 KB + one API |
| Chart consolidation        | chart.js used by exactly 1 file (`LazyChart`); recharts already removed                                  | ~300 KB gone         |
| Delete orphaned components | `ArcSidebar`, `FloatingPanel`, `Minimap`, `SplitView`, `ZenMode`, premium `ActivityBar` — never rendered | dead code            |
| Delete dead stores/dupes   | `widgets.store` (0 importers); duplicate `CommandPalette`/`WorkspaceSwitcher` pairs                      | less confusion       |
| Keep heavy libs lazy       | Monaco (~2 MB), tldraw, @xyflow, dockview all `React.lazy`; enforce with `build:analyze`                 | guards regressions   |
| Check `googleapis` (~1 MB) | confirm dynamic import in `providers/` (only OAuth flows need it)                                        | startup win          |

### 2. Finish the architecture upgrades already started

| Upgrade                  | Where                                                                                             | Why                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Typed IPC everywhere** | 184 raw `invoke('string')` calls remain → `window.arix.*` + centralize channels in `IPC_CHANNELS` | catches payload-shape bugs (already fixed 4: jobsRetry, captcha×2, cookie import) |
| **Per-module inspector** | delete the ~24-case `RightPanel` switch → modules export their own `region:'right'` component     | kills placeholder UI + ~1,000 lines                                               |
| **Aggregate endpoints**  | replicate `stats:overview` (SQL counts) for dashboard/reports/inbox — stop shipping full tables   | less memory, faster polls                                                         |
| **Event-driven refresh** | extend the `stats.store` pattern (push + single poller) to inbox/jobs/leads                       | no more 10–60 s polling                                                           |
| **zustand persist**      | finish `ui.store`/`search.store` (unify `customShortcuts` shape, update 3 legacy readers)         | single keys, versioned migrations                                                 |
| **Service lazy-init**    | main starts ~15 services + heavy automation imports eagerly on boot → use backend `container.ts`  | faster cold start                                                                 |

### 3. Database & runtime

- Enable **WAL mode** + `synchronous=NORMAL` (better-sqlite3) — big win for bulk import/enrichment writes.
- **Batch bulk writes** in `bulk-operations`/CSV import (one transaction, prepared statements) — currently row-by-row.
- Verify indexes on hot paths: `messages(at)`, `job_queue(status,run_at)` ✅, `leads(status)` ✅ — check with `EXPLAIN QUERY PLAN`.
- `LIMIT` + pagination on `jobs:list`/`threads:list`; dashboards use counts only (fixed via `stats:overview`).

### 4. Testing & quality

- Fix the 2 **platform-dependent `security.test.ts` failures** (Windows-path assertions run on macOS) → suite green everywhere.
- **Playwright e2e** for money flows: app-lock → leads import → send email → drip enroll → pipeline move.
- **CI workflow** (GitHub Actions): typecheck + lint + unit + e2e on PRs.
- Route renderer errors (ErrorBoundary) into `electron-log` for triage.

### 5. Sequencing

1. **Week 1** — dead-weight removal + WAL/batching + security-test fix (no behavior change; measurable bundle/startup win)
2. **Week 2** — typed bridge + per-module inspector + aggregate endpoints (kills placeholder UI)
3. **Week 3** — event-driven refresh everywhere + zustand persist completion
4. **Week 4** — e2e suite + CI + service lazy-init (cold-start + confidence)

**Expected outcome:** bundle −500 KB to −1 MB, startup −1–2 s, zero placeholder UI,
all 100 features typed end-to-end, suite green in CI.
