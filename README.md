# Arix

**A local-first desktop CRM for small agencies: leads, pipeline, outreach, email accounts,
browser automation and revenue reporting in one Electron app, backed by SQLite on your own
machine.**

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![Electron](https://img.shields.io/badge/Electron-desktop-47848f)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

> **Status:** actively developed private build. ~131,000 lines of hand-written TypeScript
> across 91 feature modules. Some modules are production-complete, others are scaffolds —
> `docs/100-missing-features.md` tracks the honest gap list.

## Why it exists

Agency CRMs are priced per seat and want your client data in their cloud. Arix is the
opposite: one desktop app, one SQLite file, no account required, and the automation layer
(browser, email, workflows) runs locally so client data never leaves the machine.

## What's inside

**Pipeline & revenue** — leads, deals, pipeline stages, lead routing and assignment,
territories, segments, revenue forecasting, renewals, quotes, proposals, contracts, invoicing.

**Outreach** — campaigns, sequences, deliverability checks, email accounts (SMTP/IMAP with
credentials encrypted via Electron `safeStorage`), email tracking, calls, meetings, calendar,
follow-up SLA timers.

**Automation** — an automation engine with triggers/actions, browser automation (Playwright,
ad-blocking, captcha handling, selector healing), an n8n integration for external workflows, and
a local **MCP server** so external AI agents can drive the app through tools.

**Client work** — projects, milestones, tasks, time tracking, tickets, client portal, files,
proposals, knowledge base, QA checklists.

**Operations** — RBAC, compliance, change requests, audit/activity log, backups, data-ops
(dedupe, enrichment, bulk operations), CI/CD hooks, plugin marketplace, integration hub,
webhooks, i18n, theming.

## Architecture

```
┌───────────────────────────────────────────────────────────────┐
│ Renderer (React + TypeScript)                                 │
│  91 modules behind a module registry, shared shell, stores     │
└───────────────────────────┬───────────────────────────────────┘
                            │ typed IPC (preload bridge, no node in renderer)
┌───────────────────────────▼───────────────────────────────────┐
│ Main process (Electron)                                       │
│  services/: automation engine · mail engine · crawler ·       │
│             scoring · encryption · backup · scheduler         │
│  mcp/: local MCP server exposing tools to AI agents           │
└───────────────────────────┬───────────────────────────────────┘
                            │ Drizzle ORM
┌───────────────────────────▼───────────────────────────────────┐
│ SQLite (better-sqlite3) — migrations in src/main/db           │
└───────────────────────────────────────────────────────────────┘
```

Security posture: `contextIsolation` on, no `nodeIntegration` in the renderer, all privileged
work behind IPC handlers, credentials encrypted with the OS keychain where available, and an
app-lock layer.

## Run it

```bash
npm install            # postinstall rebuilds better-sqlite3 / node-pty
npm run db:migrate     # apply SQLite migrations
npm run dev            # electron-vite dev, hot reload
```

Build:

```bash
npm run build          # typecheck + bundle
npm run build:mac      # or build:win / build:linux
```

## Quality gates

```bash
npm run typecheck      # tsc, node + web configs
npm run lint           # eslint
npm test               # vitest unit suite + playwright e2e
```

Unit tests cover the job queue, security/encryption, crawler, mail engine, scoring, stores,
i18n and module-usage invariants; Playwright covers the end-to-end shell. Pre-commit hooks run
lint-staged and typecheck.

## Design decisions

- **Local-first, no server.** SQLite + IPC means the app works offline and the data is a file
  you own.
- **Module registry over routing.** 91 modules register themselves; the shell renders them
  without a monolithic router, so features stay independently testable.
- **Automation is opt-in and auditable.** Every automated action is logged; email credentials
  never sit in plaintext when the OS offers encryption.

## Roadmap

Tracked in `docs/100-missing-features.md` — the short version: deeper test coverage for the
larger renderer panels, offline sync conflict resolution, and a signed installer pipeline.

## License

MIT

## Support / Hosted / Hire
- **License/Support** (private): managed builds, support, or custom CRM workflows (authorized use). Contact: https://github.com/sumitrao9
- **Sponsor**: GitHub Sponsors supports maintenance.

*Built by [Sumit Yadav](https://github.com/sumitrao9).*

---

## Product Integration: Business Operations Suite

**Arix** is the **desktop workbench shell** in the Business Operations Suite (4 repos):

| Repo | Role |
|---|---|
| `clientflow` | Core: Django 5 + DRF, invoices, payments, tenant isolation |
| `agency-os` | Front office: Electron, leads, escalation, follow-up automation |
| **Arix** (this) | Workbench shell: 58 services, typed IPC, automation console |
| `job-hunter-os` | Applied workflow: discovery, matching, approval gate before submit |

**Integration surface:**
- ClientFlow's `/api/clients/` as single client record; Agency OS creates client on lead conversion
- Arix's IPC/automation console reused as desktop shell for Job Hunter OS
- Shared local-first data policy (nothing leaves machine without approval)
- Unified Electron update channel and installer

**Compatible versions:** `Arix@main` (unit tests: 102 passed; e2e needs Electron rebuild)
