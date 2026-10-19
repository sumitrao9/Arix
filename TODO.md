# Arix UI Implementation Plan

## Phase 1 - UI Foundations — Done ✅

- [x] 1. Install dependencies (@heroicons/react, chart.js@^4)
- [x] 2. Sidebar.tsx - Replace lucide-react with @heroicons/react/solid, update icons, add tooltips, aria-labels
- [x] 3. Add `<h1>` page titles to all workspace panels
- [x] 4. tokens.css - Add soft shadows and hover states CSS
- [x] 5. Test and commit Phase 1

## Phase 2 - Full Workspace Functionality — Done ✅

- [x] 1. BrowserPanel.tsx - Add loading/error states
- [x] 2. Create Bookmarks.tsx component
- [x] 3. CommandPalette.tsx - Add missing shortcuts
- [x] 4. AutomationsPanel.tsx - Enhance enrichment UI, merge preview modal, retry button
- [x] 5. SettingsPanel.tsx - Mask password field
- [x] 6. Create ReportsPage.tsx with Chart.js
- [x] 7. Create verify-all.ts verification script
- [x] 8. Test and commit Phase 2

## Design System / Visual Polish — Done ✅

**Goal:** Unified flat VS Code-style design language (solid graphite surfaces,
hairline borders, one OS-accent-driven color) with ARIA and motion, replacing
the earlier soft-blue/slate glass direction.

| #   | Task                                                                                                  | Status                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | Rewrite tokens.css with flat VS Code palette + OS-accent-driven tokens + design-language utilities    | Done                                                                                              |
| 2   | Wire Tailwind v4 (@theme + import) so utilities compile, synced to tokens.css via var()               | Done                                                                                              |
| 3   | Restyle Sidebar: tokens, active gradient bar, ARIA, workspace bar, dev-tools disclosure               | Done                                                                                              |
| 4   | Restyle Topbar: glass command bar, workspace gradient, token buttons, glass dropdown                  | Done                                                                                              |
| 5   | Add ARIA roles to RightPanel + BottomActivityPanel                                                    | Done                                                                                              |
| 6   | Validate tsc + eslint (0 errors, formatted)                                                           | Done — 0 errors; remaining warnings are raw-hex-color findings confined to module panels (task 8) |
| 7   | Phase 2 shell polish: RightPanel, BottomActivityPanel, DockLayout, StatusBar                          | Done                                                                                              |
| 8   | Apply design language to module panels / components/ui (replace remaining raw hex colors with tokens) | Pending — later phase                                                                             |
| 9   | Onboarding tour with role-based walkthroughs                                                          | Pending                                                                                           |

## Platform / Reliability Work — Done ✅

| #   | Task                                                                                | Status                                                                                                |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Push-based UI updates: single `stats.store` poller + EventBus push on `job:*`/email | Done — StatusBar, DashboardPanel, SystemMonitor migrated; cheap SQL `stats:overview` endpoint         |
| 2   | Typed preload bridge for the browser cluster + App shell                            | Done — ~40 typed `window.arix.*` methods; fixed 4 latent IPC bugs (jobsRetry, captcha, cookie, proxy) |
| 3   | Migrate `workspace.store` to zustand persist with legacy-key migration              | Done — `ui.store`/`search.store` deferred (coupled to legacy readers)                                 |
| 4   | Dependency consolidation: drop recharts (0 usages)                                  | Done                                                                                                  |
| 5   | Test expansion: `stats.store` + `i18n` unit tests; platform-neutral security tests  | Done — suite went from 98 → 102 passing; security tests now pass on all platforms                     |
| 6   | Virtualize LeadsPanel table with react-window                                       | Done — fixed column sizes + windowed rows (10k+ leads stay smooth)                                    |
| 7   | Live home inspector: pinned modules, unread notifications, background jobs          | Done — RightPanel Operations Control reads real data with push refresh                                |
| 8   | i18n engine (`src/renderer/src/i18n/`) + Localization panel UI wiring               | Done — `t()`/`useTranslation`, App UI language selector, Apply-to-UI shell strings, 4 unit tests      |
| 9   | Dead-code removal (FloatingPanel, Minimap, SplitView, ZenMode, widgets.store)       | Done — verified zero references before deletion                                                       |

## Still Open 🔄

- [ ] E2E Playwright flows (app-lock, leads CRUD, email send, campaign run, workspace persistence)
- [ ] Auto-update end-to-end (real `publish.url` + update-ready UI)
- [ ] Finish typed IPC across remaining ~350 raw `invoke` calls in module panels
- [ ] Migrate `ui.store` + `search.store` to zustand persist
- [ ] Icon-lib consolidation (heroicons ×49 files → lucide)
- [ ] Split the giant panels (LeadsPanel, SettingsPanel) into sub-components
- [ ] Onboarding tour with role-based walkthroughs (design task 9)
- [ ] Token migration for remaining raw hex colors (design task 8)
- [ ] Undo/redo history viewer, smart folders + batch rename, session snapshots, backup-center UI

Full 20-feature backlog tracked in `FEATURE_PLAN.md`; 100-feature e2e inventory in `END_TO_END_100.md`.
