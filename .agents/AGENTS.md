# Arix Project Context & Guidelines

This document provides context on the Arix architecture, technology stack, coding style, and roadmap to help future AI assistants understand the codebase and implement features correctly.

---

## 🛠️ Technology Stack

1. **Framework**: Electron (Main & Preload) + React + TypeScript + Vite.
2. **Database**: Drizzle ORM + Better-SQLite3 (`src/main/db/`).
3. **Styling**: Vanilla CSS for components and tokens (`src/renderer/src/styles/`), structured layouts, responsive resizing, and Glassmorphism aesthetics.
4. **Docking System**: `dockview-react` manages multi-panel dock layout inside `DockLayout.tsx`.

> [!IMPORTANT]
> **Arix is a standalone desktop application (Electron)**. It is NOT a browser extension, web page, or Chrome-only web app.
>
> - Always remember that it has full native desktop capabilities (file system, child processes, OS-level encryption).
> - Since it uses a local SQLite database (`better-sqlite3`), running multiple instances will lock the database file and cause startup crash loops. Always kill stray `electron` processes before launching a dev environment.

---

## 📁 Key Directories & Modules

- **`src/main/`**: Main process code.
  - **`agency/`**: Backend agency logic (automation, database, scraping, email engine).
  - **`services/`**: Core logic services (IMAP sync, enrichment, crawler, blacklist, encryption).
- **`src/renderer/src/`**: React application code.
  - **`components/`**: Layout blocks (Topbar, Sidebar, DockLayout, StatusBar, BottomActivityPanel, RightPanel) and shared tools.
  - **`modules/`**: Panel modules corresponding to workspace options (leads, campaigns, email-accounts, discovery, enrichment, automations, settings, jobs, reports).
- **`src/shared/`**: Common types, validation schemas, and IPC channels.

---

## ⚙️ Style & ESLint Conventions

- **Relaxed Styling Checks**: To speed up development, ESLint checks for explicit return types, strict `any` typing, unused imports/variables, and comment syntax are globally relaxed (`off` in `eslint.config.mjs`). Do not re-enable these rules as they cause noise.
- **Syntax/Hooks Checking**: Keep core React Hook dependency rules active. Do not write `setState` directly inside a `useEffect` execution path without checks, to prevent cascading renders.

---

## 🚀 Roadmap for Powerhouse Improvements

When implementing new features, prioritize:

1. **Isolated Browser Sessions**: Utilize the Tab Manager and custom electron session configurations to isolate cookies/proxies per tab.
2. **Unified Email Inbox**: Connect the IMAP syncing backend service with the React UI.
3. **Fuzzy Deduplication**: Utilize SQLite fuzzy queries/Zod validation helper routines to merge duplicate leads.
4. **Flow Automations**: Connect the whiteboard/editor visual tools directly to the job queue database structures.

---

## 🤖 Application Automation Engine

Arix runs a fully automated lead generation and outreach pipeline:

### Scrape → Enrich → Email → Follow-up

1. **Crawler** (`src/main/services/crawler.ts`): Scrapes websites and sitemaps, respects robots.txt, extracts lead data (emails, phones, business info) using rule-based parsing.

2. **Scraper** (`src/main/services/scraper.ts`): Apollo-like enrichment service. Extracts contacts, company info, tech stack, and industry categorization. Pure rule-based (no AI).

3. **Enricher** (`src/main/services/enricher.ts`): Deterministic rule-based enrichment pipeline. No AI/LLM used.

4. **Email Sequences** (`src/main/services/email-sequences.ts`): Manages follow-up sequences with step-based execution.

5. **Automation Service** (`src/main/services/automation.ts`): Orchestrates the full pipeline. Uses niche-based template library for email content (3-touch drip sequences). AI is **backup only** — templates work without API keys.

6. **Workflow Engine** (`src/main/services/workflow-engine.ts`): Visual workflow builder with node-based automation.

7. **Job Queue** (`src/main/job-queue.ts`): Background worker with transaction-safe job claiming, exponential backoff retry.

### Automation Flow

```
New Lead → Job Queue → lead:enrich → Automation.handleLeadEnriched
  → Score Check (≥40) → getAvailableSenderAccount
  → enqueueDripSequence (3-touch) → lead:outreach:drip jobs in queue
  → Job Queue executes → CampaignService.sendOutreachEmail
  → Update lead status → Schedule follow-up touches
```

### Automation Templates (No AI Required)

Emails use a niche-based template library matching keywords like `tech`, `web`, `design`, `legal`, `finance`, etc. Each niche has 3 touch templates. Templates are filled with lead data — no API keys or AI needed.

### Extended Automation Capabilities

Arix includes 10 advanced automation features:

1. **LinkedIn Scraping** — Enrich leads with LinkedIn profile data via SerpApi integration
2. **Email Account Rotation** — Auto-rotates sender accounts based on daily send limits and health scores
3. **Reply Detection & Sentiment Analysis** — Detects prospect replies and classifies sentiment (positive, negative, interested, neutral)
4. **Calendar Integration** — Auto-schedules meetings via Google Calendar API when prospects show interest
5. **CRM Sync** — Sync leads to HubSpot, Salesforce, or Pipedrive with configurable integrations
6. **Email Warm-Up** — Gradually increases email sending volume over 14 days to build sender reputation
7. **Domain Reputation Monitoring** — Checks MX records, SPF, DKIM, DMARC, and blacklist status
8. **Automated Reply Handling** — Triggers actions (follow-up, schedule, archive, escalate) based on reply sentiment
9. **Multi-Language Templates** — Auto-detects prospect language (en, es, fr, de, pt, nl, it) and uses localized templates
10. **Campaign Analytics** — Tracks send volume, reply rates, conversion rates, revenue, best sending times, and weekly trends

All 10 features have background job queue handlers and IPC endpoints for UI integration.

### Running the Pipeline

From the UI:

- **AutomationsPanel**: Visual workflow builder with real IPC calls to start/stop workflows
- **DashboardPanel**: Real-time stats, job queue monitoring, activity timeline
- Quick actions: "Start Workflow", "New Lead", "Import CSV", "Open Browser"

From code:

- IPC: `automation:runPipeline`, `automation:startDrip`, `automation:sendEmail`
- Job queue: `automation:pipeline`, `lead:scrape`, `lead:enrich`

### Pre-commit Hooks

Husky runs lint, typecheck, and unit tests before each commit.
