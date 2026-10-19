# Arix — Improvement Research & 20-Feature Plan

**Date:** 2026-08-18
**Status:** Plan saved; Tier 1 implementation in progress
**Method:** Cross-referenced the four audit reports (ARCHITECTURE_REPORT, AUDIT_REPORT,
UX-Audit-Report, DESIGN_AUDIT_REPORT — all Aug 2–4, 2026) against the current codebase
so the backlog only contains _verified, still-open_ gaps.

---

## Research summary

### Already fixed since the audits (verified in code)

- ESLint config present (`eslint.config.mjs`), TS `strict: true` in both tsconfigs
- Tailwind v4 wired (`tailwind.css` imported in `main.tsx`), tokens rewritten, accent unified
- Sidebar fuzzy-search + developer-layer toggle (`Sidebar.tsx`)
- All 8 "phantom" modules now have real panels (sla-timers, crm-sync, slack-notifications,
  external-webhooks, email-tracking, ab-campaigns, retry-policies, lead-routing)
- Error boundaries, bundle analyzer (`build:analyze`), MCP server, husky + lint-staged

### Still open (verified gaps)

- **Performance**: StatusBar polls every 60s; DashboardPanel has two 10s intervals;
  panels poll instead of using the existing EventBus
- **Quality gates**: ~9 unit tests + 1 e2e test for ~100 modules
- **State**: stores bolt `localStorage` into actions; `zustand/middleware persist` unused
- **Shell**: RightPanel remains a ~24-case switch; LeadsPanel has no row virtualization
  (react-window used in exactly one module)
- **Deps**: 2 icon libraries in active use (heroicons ×49 files, lucide ×123); recharts
  installed but unused in the renderer; `@types/react-color` is a dead dep
- **Product**: auto-update broken (publish URL = `example.com`), no undo/redo, no i18n
  engine, no task switcher, onboarding tour has no role-based walkthroughs, raw hex
  colors still in module panels (TODO #8)

---

## The 20 features

### Tier 1 — Platform reliability (do first)

| #   | Feature                                                                                                                                                       | Rationale                                          | Status                                                                                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Push-based UI updates via event bus** — replace StatusBar/Dashboard/RightPanel `setInterval` polling with EventBus subscriptions                            | Instant updates, zero wasted IPC/CPU               | ✅ Done — new `stats.store` (single 30s poller, `job:*`/`email:new-messages` push), SQL `stats:overview` endpoint in main, StatusBar + DashboardPanel + SystemMonitor migrated                                                               |
| 2   | **E2E + unit test expansion** — Playwright flows (app-lock, leads CRUD, email send, campaign run, workspace persistence) + unit tests for new services/stores | 9 tests is not enough for 100 modules              | 🔄 Partial — `stats.store.test.ts` (4) + `i18n` engine tests (4) added; security suite now passes on all platforms; Playwright flows + service tests still open                                                                              |
| 3   | **Migrate stores to `zustand/middleware persist`** — one `partialize` map per store, versioned, testable                                                      | Removes ~40 inline localStorage read/writes        | 🔄 Partial — `workspace.store` migrated with legacy-key migration; `ui.store` (coupled to App/Settings/ShortcutCustomizer legacy readers + customShortcuts shape mismatch) and `search.store` (~15 touchpoints) deferred                     |
| 4   | **Typed renderer↔main bridge** — finish typing `window.arix`/preload, eliminate `@ts-ignore`/`as any` IPC calls                                               | Compile-checked IPC, fewer runtime no-ops          | 🔄 Partial — App.tsx + whole browser cluster migrated (~40 methods added to preload); **4 latent bugs fixed** (jobsRetry arg, captcha save/balance payload, cookie import payload, proxy list shape); ~350 raw calls in other modules remain |
| 5   | **Auto-update end-to-end** — real `publish.url` + update-ready UI + rollback on failed launch                                                                 | Currently points at `example.com` — broken in prod | ⬜ Needs a real update URL/deployment                                                                                                                                                                                                        |

### Tier 2 — Performance & scale

| #   | Feature                                                                                  | Rationale                           | Status                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6   | **Virtualize LeadsPanel table** (react-window)                                           | 10k+ leads must stay smooth         | ✅ Done — columns got explicit sizes; header row + react-window `List` of fixed-height rows replace the full-table render (only visible window mounted)                                      |
| 7   | **Dependency consolidation** — drop recharts + `@types/react-color`; pick one icon lib   | ~350KB+ and less confusion          | 🔄 Partial — recharts removed (0 usages); `@types/react-color` already gone; icon consolidation (heroicons ×49 files vs lucide ×123) still open                                              |
| 8   | **Split the huge panels** — LeadsPanel (4k+), SettingsPanel (~2k) into sub-components    | Unblocks everything else            | ⬜                                                                                                                                                                                           |
| 9   | **Background-job streaming in the shell** — live queue/progress via EventBus             | Replaces static "Idle" placeholder  | 🔄 Partial — home inspector (RightPanel) now shows live running/queued/failed counts + recent jobs from `stats:overview` refreshed by `job:*` push events; StatusBar still shows static text |
| 10  | **DB write batching + WAL tuning** — batch bulk transactions, measure with backup/vacuum | Bulk imports today write row-by-row | ⬜                                                                                                                                                                                           |

### Tier 3 — Product features

| #   | Feature                                                                                         | Rationale                                   | Status                                                                                                                                                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 11  | **Per-module inspector content** — delete RightPanel switch; modules export their own inspector | Registry already supports `region: 'right'` | 🔄 Partial — home inspector wired to live pinned modules / unread notifications / background jobs; ~10 alias cases remain as static cards                                                                                                                                                               |
| 12  | **Undo/redo history viewer** — visual undo stack over the existing event log                    | Missing-features #178                       | ⬜                                                                                                                                                                                                                                                                                                      |
| 13  | **Role-based onboarding tours** — persona picker → guided walkthroughs (SDR/Ops/Eng)            | TODO.md #9                                  | ⬜                                                                                                                                                                                                                                                                                                      |
| 14  | **i18n engine for Localization module** — catalogs + `useTranslation`                           | Localization panel currently inert          | ✅ Done — new `src/renderer/src/i18n/` engine (no deps): `t()`/`useTranslation`/`setLocale`/`loadUserCatalog`, persisted; Localization panel gained an App UI language selector + “Apply to UI” for shell-string translations; StatusBar sync/online/workspace strings now translate live; 4 unit tests |
| 15  | **Task switcher** — Alt+Tab-style module/workspace switcher with previews                       | Keyboard-first mandate                      | ⬜                                                                                                                                                                                                                                                                                                      |
| 16  | **Clipboard manager + global quick-note** — real UI for clipboard/snippets aliases              | Currently alias other panels                | ⬜                                                                                                                                                                                                                                                                                                      |

### Tier 4 — Power-user / polish

| #   | Feature                                                                                                | Rationale                    | Status |
| --- | ------------------------------------------------------------------------------------------------------ | ---------------------------- | ------ |
| 17  | **Finish token migration** — clear ~90 files with raw hex (TODO #8), ship WCAG AAA high-contrast theme | ESLint rule already in place | ⬜     |
| 18  | **Smart folders + batch rename in Files**                                                              | Missing-features #170–172    | ⬜     |
| 19  | **Session snapshots & crash recovery** — named snapshots + draft auto-save restore                     | Schema already exists        | ⬜     |
| 20  | **Backup center UI** — surface BackupService + db:backup/restore: schedule, retention, restore dry-run | Backend exists, UI minimal   | ⬜     |

---

## Implementation notes

- Each item must leave `npm run typecheck` and `npm run lint` green.
- Prefer the existing EventBus, zustand, react-window, and design tokens over new deps.
- The uncommitted working tree (design-system overhaul + new backend) is the base for all of this.
