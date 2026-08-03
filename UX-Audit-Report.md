# Arix Project — Comprehensive UX Audit Report

**Date:** 2026-08-03
**Scope:** Full codebase audit of `src/` including `src/renderer/src/`
**Methodology:** Feature inventory mapping, navigation structure analysis, component duplication detection, UX problem categorization, information architecture gap analysis

---

## 1. Current Feature Inventory

### 1.1 Feature → File → UI Location Mapping

| Feature                          | File Path                                                                  | UI Location                                                                               |
| -------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Dashboard / Home                 | `src/renderer/src/modules/dashboard/DashboardPanel.tsx`                    | DockLayout panel `home`, Sidebar `OUTREACH` group                                         |
| Browser                          | `src/renderer/src/modules/browser/BrowserPanel.tsx`                        | DockLayout panel `browser`, Sidebar `WORKSPACE` group                                     |
| Leads & CRM                      | `src/renderer/src/modules/leads/LeadsPanel.tsx`                            | DockLayout panel `leads`, Sidebar `OUTREACH` group                                        |
| Discovery & Crawler              | `src/renderer/src/modules/discovery/DiscoveryPanel.tsx`                    | DockLayout panel `discovery`, Sidebar `UTILITIES` group                                   |
| Enrichment                       | `src/renderer/src/modules/enrichment/EnrichmentPanel.tsx`                  | DockLayout panel `enrichment`, Sidebar `PIPELINE` group                                   |
| Outreach Campaigns               | `src/renderer/src/modules/campaigns/CampaignsPanel.tsx`                    | DockLayout panel `campaigns`, Sidebar `OUTREACH` group                                    |
| AI Deduplication                 | `src/renderer/src/modules/dedupe/DedupePanel.tsx`                          | DockLayout panel `dedupe`, Sidebar `UTILITIES` group                                      |
| Visual Automations               | `src/renderer/src/modules/automations/AutomationsPanel.tsx`                | DockLayout panel `automations`, Sidebar `PIPELINE` group                                  |
| Job Scheduler                    | `src/renderer/src/modules/jobs/JobsPanel.tsx`                              | DockLayout panel `jobs`, Sidebar `PIPELINE` group                                         |
| Analytics (Reports)              | `src/renderer/src/modules/reports/ReportsPanel.tsx`                        | DockLayout panel `reports`, Sidebar `WORKSPACE` group                                     |
| Smart Inbox                      | `src/renderer/src/modules/email-accounts/EmailAccountsPanel.tsx`           | DockLayout panel `email-accounts`, Sidebar `OUTREACH` group                               |
| Settings                         | `src/renderer/src/modules/settings/SettingsPanel.tsx`                      | DockLayout panel `settings`, Sidebar `WORKSPACE` group                                    |
| File Explorer                    | `src/renderer/src/modules/files/FilesPanel.tsx`                            | DockLayout panel `files`, Sidebar `UTILITIES` group                                       |
| Notes                            | `src/renderer/src/modules/notes/NotesPanel.tsx`                            | DockLayout panel `notes`, Sidebar `UTILITIES` group                                       |
| Terminal                         | `src/renderer/src/components/TerminalView.tsx`                             | DockLayout panel `terminal`, Sidebar not listed                                           |
| Code Editor                      | `src/renderer/src/components/EditorView.tsx`                               | DockLayout panel `editor`, Sidebar not listed                                             |
| Whiteboard                       | `src/renderer/src/components/WhiteboardView.tsx`                           | DockLayout panel `whiteboard`, Sidebar not listed                                         |
| Asset Manager                    | `src/renderer/src/modules/assets/AssetManagerPanel.tsx`                    | DockLayout panel `assets`, Sidebar `UTILITIES` group                                      |
| Plugin Marketplace               | `src/renderer/src/modules/plugins/PluginMarketplacePanel.tsx`              | DockLayout panel `plugins`, Sidebar `UTILITIES` group                                     |
| Git                              | `src/renderer/src/modules/git/GitPanel.tsx`                                | DockLayout panel `git`, Sidebar `WORKSPACE` group                                         |
| Campaign Analytics               | `src/renderer/src/modules/campaigns-analytics/CampaignsAnalyticsPanel.tsx` | DockLayout panel `campaigns-analytics`, Sidebar `UTILITIES` group                         |
| Calendar                         | `src/renderer/src/modules/calendar/CalendarPanel.tsx`                      | DockLayout panel `calendar`, Sidebar `UTILITIES` group                                    |
| Knowledge Base                   | `src/renderer/src/modules/knowledge/KnowledgePanel.tsx`                    | DockLayout panel `knowledge`, Sidebar `UTILITIES` group                                   |
| Quotes & Orders                  | `src/renderer/src/modules/quotes/QuotesPanel.tsx`                          | DockLayout panel `quotes`, Sidebar `UTILITIES` group                                      |
| Deliverability                   | `src/renderer/src/modules/deliverability/DeliverabilityPanel.tsx`          | DockLayout panel `deliverability`, Sidebar `UTILITIES` group                              |
| Territories                      | `src/renderer/src/modules/territories/TerritoriesPanel.tsx`                | DockLayout panel `territories`, Sidebar `UTILITIES` group                                 |
| Localization                     | `src/renderer/src/modules/localization/LocalizationPanel.tsx`              | DockLayout panel `localization`, Sidebar `UTILITIES` group                                |
| Social                           | `src/renderer/src/modules/social/SocialPanel.tsx`                          | DockLayout panel `social`, Sidebar `UTILITIES` group                                      |
| Contracts                        | `src/renderer/src/modules/contracts/ContractsPanel.tsx`                    | DockLayout panel `contracts`, Sidebar `UTILITIES` group                                   |
| Calls                            | `src/renderer/src/modules/calls/CallsPanel.tsx`                            | DockLayout panel `calls`, Sidebar `UTILITIES` group                                       |
| Favorites (alias → FilesPanel)   | `src/renderer/src/modules/files/FilesPanel.tsx`                            | DockLayout panel `favorites` reuses `filesPanel`, Sidebar `UTILITIES` group               |
| Projects (alias → FilesPanel)    | `src/renderer/src/modules/files/FilesPanel.tsx`                            | DockLayout panel `projects` reuses `filesPanel`, Sidebar `UTILITIES` group                |
| Explorer (alias → FilesPanel)    | `src/renderer/src/modules/files/FilesPanel.tsx`                            | DockLayout panel `explorer` reuses `filesPanel`, Sidebar `UTILITIES` group                |
| Activity (alias → NotesPanel)    | `src/renderer/src/modules/notes/NotesPanel.tsx`                            | DockLayout panel `activity` reuses `notesPanel`, Sidebar `UTILITIES` group                |
| Clipboard (alias → defaultPanel) | `src/renderer/src/components/layout/DockLayout.tsx` line 73                | DockLayout panel `clipboard` reuses `defaultPanel` (Dashboard), Sidebar `UTILITIES` group |
| Snippets (alias → NotesPanel)    | `src/renderer/src/modules/notes/NotesPanel.tsx`                            | DockLayout panel `snippets` reuses `notesPanel`, Sidebar `UTILITIES` group                |
| Widgets (alias → defaultPanel)   | `src/renderer/src/components/layout/DockLayout.tsx` line 75                | DockLayout panel `widgets` reuses `defaultPanel` (Dashboard), Sidebar `UTILITIES` group   |
| SLA Timers                       | `src/shared/types.ts` line 29                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| CRM Sync                         | `src/shared/types.ts` line 30                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| Slack Notifications              | `src/shared/types.ts` line 31                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| External Webhooks                | `src/shared/types.ts` line 32                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| Email Tracking                   | `src/shared/types.ts` line 33                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| A/B Campaigns                    | `src/shared/types.ts` line 34                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| Retry Policies                   | `src/shared/types.ts` line 35                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |
| Lead Routing                     | `src/shared/types.ts` line 36                                              | Listed in `ModuleName` type but has NO panel, NO sidebar entry, NO UI                     |

### 1.2 Navigation Entries

**Sidebar (Sidebar.tsx lines 48-99):**

- OUTREACH group: Dashboard, Inbox, Leads & CRM, Campaigns (4 items)
- PIPELINE group: Enrichment, Workflow, Job Queue (3 items)
- WORKSPACE group: Browser, Analytics, Git, Settings (4 items)
- UTILITIES group: Deduplicate, Assets, Plugins, Favorites, Projects, Explorer, Activity, Clipboard, Snippets, Widgets, Campaign Analytics, Calendar, Knowledge, Quotes, Deliverability, Territories, Localization, Social, Contracts, Calls (22 items)

**Topbar (Topbar.tsx lines 110-207):**

- Right-side controls: Dev Console toggle, Reload, Pin/Always-on-Top, Spotlight Search, Theme toggle, High Contrast toggle, Focus Mode toggle, Zoom controls, Workspace Switcher

**StatusBar (StatusBar.tsx lines 155-261):**

- Left: Workspace name, Git branch, version, Electron version, DB status, Leads count, Emails sent, Unread threads, Active jobs, Sync indicator, Online indicator, Clock
- Right: Spaces count, UTF-8, TypeScript React, Prettier, Right panel toggle, Bottom panel toggle

**DockLayout (DockLayout.tsx lines 38-76):**

- 30 panel mappings including aliases that reuse other panels

**BreadcrumbBar (BreadcrumbBar.tsx lines 70-240):**

- Workspace root + dynamic items based on active module
- Jump-to-section dropdown, global search trigger

---

## 2. Misplaced Features

### 2.1 Features Without a Logical Home

| Feature             | Current Location                                 | Problem                                                                        |
| ------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ |
| SLA Timers          | `src/shared/types.ts` line 29 — type-only, no UI | Exists in ModuleName enum but has no panel, sidebar entry, or any UI component |
| CRM Sync            | `src/shared/types.ts` line 30 — type-only        | Same issue — phantom feature                                                   |
| Slack Notifications | `src/shared/types.ts` line 31 — type-only        | Same issue                                                                     |
| External Webhooks   | `src/shared/types.ts` line 32 — type-only        | Same issue                                                                     |
| Email Tracking      | `src/shared/types.ts` line 33 — type-only        | Same issue                                                                     |
| A/B Campaigns       | `src/shared/types.ts` line 34 — type-only        | Same issue                                                                     |
| Retry Policies      | `src/shared/types.ts` line 35 — type-only        | Same issue                                                                     |
| Lead Routing        | `src/shared/types.ts` line 36 — type-only        | Same issue                                                                     |
| Clipboard           | `DockLayout.tsx` line 73 — reuses `defaultPanel` | A clipboard manager should have its own panel, not masquerade as the Dashboard |
| Snippets            | `DockLayout.tsx` line 74 — reuses `notesPanel`   | Snippets are not notes — they need dedicated UI                                |
| Widgets             | `DockLayout.tsx` line 75 — reuses `defaultPanel` | Widgets should have their own panel, not be the Dashboard                      |
| Favorites           | `DockLayout.tsx` line 69 — reuses `filesPanel`   | Favorites should have its own panel or at minimum a dedicated icon/section     |
| Projects            | `DockLayout.tsx` line 70 — reuses `filesPanel`   | Projects are not the same as File Explorer                                     |
| Explorer            | `DockLayout.tsx` line 71 — reuses `filesPanel`   | Explorer is redundant with Files panel                                         |
| Activity            | `DockLayout.tsx` line 72 — reuses `notesPanel`   | Activity Center is not Notes                                                   |

### 2.2 Duplicated Components Across Directories

| Component         | Location 1                                | Location 2                                     | Problem                                                       |
| ----------------- | ----------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| CommandPalette    | `components/shared/CommandPalette.tsx`    | `modules/premium/CommandPalette.tsx`           | Two separate implementations — the premium one is a duplicate |
| WorkspaceSwitcher | `components/layout/WorkspaceSwitcher.tsx` | `modules/premium/WorkspaceSwitcher.tsx`        | Two separate implementations                                  |
| SpotlightSearch   | `modules/premium/SpotlightSearch.tsx`     | Referenced in App.tsx line 19                  | Only one implementation but imported from premium module      |
| FloatingDock      | `modules/premium/FloatingDock.tsx`        | Referenced in BottomActivityPanel.tsx line 12  | Premium component used in bottom panel                        |
| QuickActions      | `modules/premium/QuickActions.tsx`        | Referenced in BottomActivityPanel.tsx line 268 | Premium component used in bottom panel                        |
| ActivityCenter    | `modules/premium/ActivityCenter.tsx`      | Referenced in RightPanel.tsx line 817          | Premium component used in right panel                         |
| Recommendations   | `modules/premium/Recommendations.tsx`     | Referenced in RightPanel.tsx line 868          | Premium component used in right panel                         |
| RecentItems       | `modules/premium/RecentItems.tsx`         | Referenced in RightPanel.tsx line 834          | Premium component used in right panel                         |
| AIReadyHooks      | `modules/premium/AIReadyHooks.tsx`        | Referenced in RightPanel.tsx line 8            | Premium component used in right panel                         |
| SidePanels        | `modules/premium/SidePanels.tsx`          | Referenced in SettingsPanel.tsx line 58        | Premium component used in settings                            |
| DashboardBuilder  | `modules/premium/DashboardBuilder.tsx`    | Referenced in SettingsPanel.tsx line 60        | Premium component used in settings                            |
| CustomWorkspace   | `modules/premium/CustomWorkspace.tsx`     | Referenced in SettingsPanel.tsx line 59        | Premium component used in settings                            |
| WindowSync        | `modules/premium/WindowSync.tsx`          | Referenced in SettingsPanel.tsx line 61        | Premium component used in settings                            |
| SnapLayouts       | `modules/premium/SnapLayouts.tsx`         | Referenced in SettingsPanel.tsx line 57        | Premium component used in settings                            |
| ArcSidebar        | `modules/premium/ArcSidebar.tsx`          | Exists but NOT wired into any layout           | Orphaned — alternative sidebar that is never rendered         |
| ActivityBar       | `modules/premium/ActivityBar.tsx`         | Exists but NOT wired into any layout           | Orphaned — alternative activity bar never rendered            |
| KeyboardFirstUI   | `modules/premium/KeyboardFirstUI.tsx`     | Referenced in SettingsPanel.tsx line 67        | Premium component used in settings                            |
| StartupWorkflows  | `modules/premium/StartupWorkflows.tsx`    | Referenced in SettingsPanel.tsx line 68        | Premium component used in settings                            |
| SlashCommands     | `modules/premium/SlashCommands.tsx`       | Referenced in SettingsPanel.tsx line 71        | Premium component used in settings                            |
| QuickLook         | `modules/premium/QuickLook.tsx`           | Referenced in SettingsPanel.tsx line 70        | Premium component used in settings                            |

### 2.3 Conflicting or Redundant UI Patterns

- **Two command palettes**: `components/shared/CommandPalette.tsx` (used in App.tsx) and `modules/premium/CommandPalette.tsx` (imported in SettingsPanel.tsx but never rendered as a standalone component)
- **Two workspace switchers**: `components/layout/WorkspaceSwitcher.tsx` (used in Topbar.tsx) and `modules/premium/WorkspaceSwitcher.tsx` (imported in SettingsPanel.tsx but never rendered)
- **Two zoom/control sets**: `ZoomControls` is imported from `components/shared/ZoomControls.tsx` in Topbar.tsx, but `modules/premium/KeyboardFirstUI.tsx` provides alternative keyboard-first navigation
- **Two sidebar customizers**: `SidebarCustomizer` in `components/shared/` is used in SettingsPanel, but the actual Sidebar component has hardcoded groups that don't sync with the customizer's stored preferences

---

## 3. Duplicated or Redundant UI Elements

### 3.1 Duplicate Icons

- `GitMergeIcon` is defined as a custom component in `Sidebar.tsx` lines 38-46 and used for both Git (line 71) and Deduplicate (line 78) — two completely unrelated features share the same icon
- `PuzzlePieceIcon` is used for both Plugins (line 80) and Knowledge (line 90) — different features
- `ChartBarIcon` is used for both Analytics/Reports (line 70) and Campaign Analytics (line 88) — different features
- `Search` icon (`MagnifyingGlassIcon`) is used for both Discovery (line 83) and Explorer (line 83) — different features
- `FolderOpenIcon` is used for Assets (line 79), Favorites (line 81), Projects (line 82), and Explorer (line 83) — four different features
- `Search` icon is used for Browser (line 24), Discovery (line 26), Enrichment (line 27), Campaigns (line 28), Dedupe (line 29), Automations (line 30), Jobs (line 31), Reports (line 32), Email Accounts (line 33), Plugins (line 41), Git (line 42), Widgets (line 49), Calendar (line 59), Knowledge (line 60), Quotes (line 61), Deliverability (line 62), Territories (line 63), Localization (line 64), Social (line 65), Contracts (line 66), Calls (line 67) — 20 different features all use the same Search icon in breadcrumbs

### 3.2 Duplicate Styles and Patterns

- **RightPanel contextual content**: 20+ cases in the switch statement (RightPanel.tsx lines 241-946) share identical wrapper divs with the same padding, gap, and background styles (lines 244-249, 433-438, 500-505, etc.) — copy-pasted layout boilerplate
- **BottomActivityPanel tabs**: 21 tab buttons (lines 196-219) share identical styling patterns — each tab is a copy-paste of the same button structure
- **Status Bar items**: 15+ status items (StatusBar.tsx lines 169-222) share identical `itemStyle` with the same padding, font size, and flex properties
- **Topbar buttons**: 8+ control buttons (Topbar.tsx lines 122-206) share the same `btnStyle` pattern

### 3.3 Redundant Data Display

- **RightPanel "Pinned Items"** (RightPanel.tsx line 258-282): Static placeholder content with hardcoded "Outreach Campaign Template" — not dynamic
- **RightPanel "Notifications"** (line 284-308): Static "No unread alerts" — not connected to any notification system
- **RightPanel "Background Jobs"** (line 310-334): Static "Syncing outreach@test.local (Idle)" — not connected to actual job data
- **RightPanel "Clipboard History"** (line 336-360): Static "Clipboard is empty" — not connected to clipboard API
- **RightPanel "Downloads"** (line 362-427): Polls `downloads:list` every 2 seconds (line 204) — aggressive polling with no debounce
- **StatusBar** polls `jobs:list` every 10 seconds (line 51) AND `leads:list`, `jobs:list`, `threads:list` every 30 seconds (line 82) — redundant data fetching

---

## 4. UX Problems Categorized

### 4.1 Clutter

1. **BottomActivityPanel has 21 tabs** (`BottomActivityPanel.tsx` lines 196-219) — the tab bar overflows horizontally and is visually overwhelming. Tabs include: Activity, Terminal, Notes, Whiteboard, Editor, Performance, Action History, Macro Recorder, System Monitors, Quick Actions, Floating Dock, Scratchpad, Email Templates, Timezone Scheduler, Duplicate Merge, Macro Playground, Usage Stats, Alert Rules, Import Progress, Timeline, Bulk Tags, Lead Sources.

2. **StatusBar displays 15+ simultaneous data points** (`StatusBar.tsx` lines 169-222) including workspace name, git branch, version, Electron version, DB status, lead count, email count, unread count, job count, sync status, online indicator, clock, spaces count, encoding, language, formatter, and panel toggles — far too much information for a status bar.

3. **Topbar has 10+ controls in a compressed space** (`Topbar.tsx` lines 110-207) including Dev Console, Reload, Pin, Spotlight, Theme, High Contrast, Focus Mode, Zoom, Workspace Switcher — all in a single row at 144px from the right edge.

4. **RightPanel has 20+ switch cases** (`RightPanel.tsx` lines 241-946) each with identical wrapper markup, creating a 1067-line file that is primarily copy-pasted structure with minor content variations.

5. **SettingsPanel has 10 top-level tabs** (`SettingsPanel.tsx` lines 661-722) including Appearance, Rules, Database, Extensions, Integrations, Security, Email Accounts, Widgets, System, Workspace — each tab contains deeply nested sub-sections.

6. **Sidebar UTILITIES group has 22 items** (`Sidebar.tsx` lines 77-98) in a single flat list with no sub-grouping, making it the most cluttered section.

### 4.2 Inconsistency

1. **Sidebar group labels are inconsistent** (`Sidebar.tsx` lines 48-99): OUTREACH, PIPELINE, WORKSPACE, UTILITIES — these don't align with the feature categories. "UTILITIES" contains 22 items spanning file management, search, clipboard, snippets, widgets, calendar, knowledge, quotes, deliverability, territories, localization, social, contracts, and calls — none of which are "utilities."

2. **Icon usage is inconsistent**: The same icon (`Search`) is used for 20+ different features in breadcrumbs (`BreadcrumbBar.tsx` lines 22-68), while different icons are used for features that are semantically similar (e.g., `FolderOpenIcon` for Assets, Favorites, Projects, and Explorer).

3. **Panel title formatting is inconsistent** (`DockLayout.tsx` lines 38-76): Some titles use emoji (🌐 Browser, 👥 Leads / CRM), some use plain text (Workspace, Settings), and some use symbols ({ } Editor, > Terminal).

4. **RightPanel header says "Inspector"** (`RightPanel.tsx` line 1014) but the content varies wildly — sometimes showing "Operations Control," "Browser Tools," "Lead Details," etc. The header label doesn't match the contextual content.

5. **Spacing and padding are inconsistent** across panels: RightPanel uses `padding: 16px 16px 24px 16px` in some cases and `padding: 16px` in others; BottomActivityPanel uses `padding: '12px 16px'` while other panels use different values.

6. **Font sizes are inconsistent**: The project uses 10px, 11px, 12px, 13px, 14px, 16px, 18px, 20px, 22px, 24px, 30px across different components with no systematic scale.

### 4.3 Navigation

1. **No Navigation.tsx file exists** — the task requested analysis of `Navigation.tsx` but this file does not exist in the codebase. Navigation is handled entirely by Sidebar.tsx and DockLayout.tsx.

2. **BreadcrumbBar is disconnected from sidebar navigation** (`BreadcrumbBar.tsx`): The breadcrumb items are passed as props but are not generated from the sidebar's group/item structure. There is no automatic breadcrumb generation based on the active module.

3. **Sidebar items lack hierarchical depth**: All 30 sidebar items are flat — there are no sub-menus, no nested navigation, no way to browse related features. The UTILITIES group with 22 items is a flat list.

4. **DockLayout presets are incomplete** (`DockLayout.tsx` lines 167-214): Only 4 presets exist (Default, Sales, Automation, Research) and they don't cover all 30+ modules. Many modules (e.g., Calendar, Knowledge, Contracts, Calls, Localization, Territories) are not included in any preset.

5. **CommandPalette and QuickOpen have overlapping functionality** (`CommandPalette.tsx` and `QuickOpen.tsx`): Both provide keyboard-driven navigation to modules, but with different keybindings (Ctrl+K vs Ctrl+P) and different search capabilities.

6. **No keyboard shortcut for most sidebar items**: Only the CommandPalette and QuickOpen provide keyboard shortcuts; clicking sidebar items requires mouse interaction.

### 4.4 Progressive Disclosure

1. **No progressive disclosure in Sidebar**: All 30 items are visible at all times, even in collapsed mode (which only hides labels). The UTILITIES group with 22 items should be collapsed by default or organized into sub-groups.

2. **RightPanel shows generic placeholders for most modules** (`RightPanel.tsx` lines 882-907): The default case for campaigns-analytics, calendar, knowledge, quotes, deliverability, territories, localization, social, contracts, and calls all render the same generic "Open the X module to access full tools and dashboards" message — no progressive disclosure into module-specific content.

3. **BottomActivityPanel exposes all 21 tabs at once** with no default collapsed state and no ability to pin/collapse individual tabs.

4. **SettingsPanel tabs reveal all content at once** with no accordion or collapsible sections within tabs.

5. **No onboarding or empty states for most modules**: Many panels (e.g., DiscoveryPanel, EnrichmentPanel, DedupePanel) show empty or minimal content without guiding the user on how to start.

### 4.5 Typography

1. **Font size scale is arbitrary**: The project uses font sizes from 9px to 30px with no consistent scale. The `fontSize` setting in `ui.store.ts` (line 41) defaults to 14px but only applies to the root `--arix-font-size` custom property — many components use hardcoded pixel values instead of respecting this setting.

2. **`fontSize: 9` is used extensively** for labels, section headers, and metadata text (`Sidebar.tsx` line 141, `RightPanel.tsx` line 83, `StatusBar.tsx` line 183) — this is below the recommended minimum of 12px for readable text.

3. **`fontWeight` is inconsistent**: Some elements use `fontWeight: 700` for headers, others use `fontWeight: 600`, and some use `fontWeight: 500` — no systematic hierarchy.

4. **Letter spacing is inconsistent**: `Sidebar.tsx` uses `letterSpacing: '0.08em'` for group labels while other components don't use letter spacing at all.

5. **The `--arix-font-size` CSS custom property** (`App.tsx` line 152) is set but many components don't reference it — they use hardcoded pixel values instead.

### 4.6 Spacing

1. **Sidebar item height is hardcoded to 34px** (`Sidebar.tsx` line 166) but the padding is `0 10px` for both expanded and collapsed states — the collapsed state has no visual padding.

2. **RightPanel content padding varies**: Some cases use `padding: '16px 16px 24px 16px'` while others use `padding: 16px` — inconsistent internal spacing.

3. **BottomActivityPanel tab padding** is `padding: '10px 4px'` (`BottomActivityPanel.tsx` line 224) which is tight for 21 tabs.

4. **Status bar items** use `padding: '0 8px'` (`StatusBar.tsx` line 99) which creates tight spacing between 15+ items.

5. **Topbar command bar** uses `gap: 12` internally but is positioned at `right: 144px` (`Topbar.tsx` line 114) to clear native Windows controls — a fragile layout decision.

### 4.7 Responsiveness

1. **RightPanel auto-collapses below 1000px** (`App.tsx` lines 120-136) but the BottomActivityPanel has no responsive behavior.

2. **BottomActivityPanel has no responsive behavior**: The 21-tab tab bar will overflow on narrow viewports with no horizontal scroll or collapse mechanism.

3. **Sidebar collapse is binary** (`Sidebar.tsx` lines 104-112): Either fully expanded (200px) or fully collapsed (56px) — no intermediate states or responsive breakpoints.

4. **No mobile or tablet breakpoints**: The entire layout is designed for desktop only (100vh, fixed panel sizes, no touch targets).

5. **DockLayout panel sizes are not configurable** by the user beyond the 4 presets.

### 4.8 Performance

1. **RightPanel polls downloads every 2 seconds** (`RightPanel.tsx` line 204) — `setInterval(fetchDownloads, 2000)` creates a persistent polling loop.

2. **StatusBar polls jobs every 10 seconds** (`StatusBar.tsx` line 51) AND leads/jobs/threads every 30 seconds (line 82) — multiple overlapping polling intervals.

3. **StatusBar sync simulation runs every 30 seconds** (`StatusBar.tsx` line 88) — `setInterval(() => { if (isOnline && pendingChanges > 0) triggerSync() }, 30000)`.

4. **DashboardPanel loads stats every 10 seconds** (`DashboardPanel.tsx` line 411) — `setInterval(loadStats, 10000)`.

5. **CommandPalette loads leads list every time it opens** (`CommandPalette.tsx` lines 31-44) — `useEffect` triggers an IPC call on every open.

6. **Multiple `localStorage` reads on every render**: `Sidebar.tsx`, `RightPanel.tsx`, `StatusBar.tsx`, `DockLayout.tsx`, and others all read `localStorage` during render rather than memoizing.

### 4.9 Orphaned and Unreachable Features

1. **ArcSidebar** (`modules/premium/ArcSidebar.tsx`): An alternative sidebar component that is never rendered in any layout.
2. **ActivityBar** (`modules/premium/ActivityBar.tsx`): An alternative activity bar that is never rendered.
3. **KeyboardFirstUI** (`modules/premium/KeyboardFirstUI.tsx`): Referenced in SettingsPanel but not wired into the main keyboard handling (`useKeyboard.ts`).
4. **StartupWorkflows** (`modules/premium/StartupWorkflows.tsx`): Referenced in SettingsPanel but has no trigger mechanism.
5. **All 8 phantom ModuleName entries** (SLA timers, CRM sync, Slack notifications, etc.): Listed in the type but have zero UI implementation.
6. **FloatingPanel** (`components/layout/FloatingPanel.tsx`): A generic floating panel component that is not used by any current module.
7. **PictureInPicture** (`components/layout/PictureInPicture.tsx`): A PiP component that is not used by any current module.
8. **Minimap** (`components/layout/Minimap.tsx`): A minimap component that is not used by any current module.
9. **SplitView** (`components/layout/SplitView.tsx`): A split-view component that is not used by any current module.
10. **ZenMode** (`components/layout/ZenMode.tsx`): A zen mode component that is not imported or rendered in App.tsx.
11. **BottomActivityPanel** (`components/layout/BottomActivityPanel.tsx`): Referenced in App.tsx but only shown when `bottomPanelOpen` is true — the default state is closed, and there is no persistent trigger to open it.

---

## 5. Information Architecture Gaps

### 5.1 Features Without a Logical Home

| Feature                      | Problem                                                                 |
| ---------------------------- | ----------------------------------------------------------------------- |
| 8 phantom ModuleName entries | Exist in the type system but have no UI, no panel, no sidebar entry     |
| FloatingPanel                | Generic container with no module using it                               |
| PictureInPicture             | Browser PiP component with no integration                               |
| Minimap                      | Scroll minimap with no integration                                      |
| SplitView                    | Resizable split container with no integration                           |
| ZenMode                      | Full-screen zen mode not wired into App.tsx                             |
| BottomActivityPanel          | 21-tab panel that is hidden by default with no clear way to discover it |
| ArcSidebar                   | Alternative sidebar never rendered                                      |
| ActivityBar                  | Alternative activity bar never rendered                                 |

### 5.2 Orphaned Screens

1. **SettingsPanel** is the only module that imports and references premium components (ArcSidebar, ActivityBar, KeyboardFirstUI, StartupWorkflows, SlashCommands, QuickLook, etc.) but none of these are rendered — they are dead imports.

2. **ReportsPanel** is imported in DockLayout.tsx but is not listed in the sidebar navigation — users can only access it via the dock layout preset or command palette.

3. **The 8 phantom features** (SLA timers, CRM sync, Slack notifications, external webhooks, email tracking, A/B campaigns, retry policies, lead routing) exist in the type system and breadcrumb icon map but have no implementation.

### 5.3 Navigation Hierarchy Problems

1. **No top-level navigation hierarchy**: The sidebar groups (OUTREACH, PIPELINE, WORKSPACE, UTILITIES) are arbitrary labels that don't reflect a coherent information architecture.

2. **UTILITIES group is a dumping ground**: 22 items with no logical sub-grouping — this is the primary IA problem. Items like Calendar, Knowledge, Quotes, Contracts, and Calls are mixed with file management, search, and clipboard tools.

3. **No "Explore" or "Discover" section**: The Discovery module is buried in UTILITIES despite being a core feature.

4. **No settings navigation path**: Settings is in the WORKSPACE group alongside Browser, Analytics, and Git — it should be in its own section or at the bottom of the sidebar.

5. **BreadcrumbBar is decorative**: The breadcrumb items are passed as props but are not auto-generated from the navigation state. The breadcrumb doesn't reflect the user's actual location in the app.

### 5.4 Module Naming Inconsistencies

- `email-accounts` (sidebar: "Inbox") vs `email-tracking` (phantom) vs `email-verification` (main process) — three different email-related features with different naming
- `campaigns` (sidebar: "Campaigns") vs `campaigns-analytics` (sidebar: "Analytics") vs `ab-campaigns` (phantom) — three different campaign features
- `dedupe` (sidebar: "Deduplicate") vs `dedupe-pool.ts` (main process) — naming mismatch
- `leads` (sidebar: "Leads & CRM") vs `lead-scorer.ts` vs `lead-routing` (phantom) vs `lead-assignment.ts` — four different lead features
- `widgets` (sidebar: "Widgets") vs `widgets.store.ts` vs `DashboardTemplates` — naming overlap between navigation and data

---

## 6. Summary of Critical Findings

| Category                                 | Count | Severity |
| ---------------------------------------- | ----- | -------- |
| Features without UI implementation       | 8     | High     |
| Orphaned components (never rendered)     | 11    | Medium   |
| Duplicated components across directories | 6     | Medium   |
| Misplaced features (wrong panel reuse)   | 10    | High     |
| Clutter issues (excessive tabs/items)    | 5     | High     |
| Inconsistent navigation patterns         | 6     | High     |
| Missing progressive disclosure           | 5     | Medium   |
| Typography inconsistencies               | 5     | Medium   |
| Spacing inconsistencies                  | 5     | Medium   |
| Responsive design gaps                   | 5     | Medium   |
| Performance concerns (polling)           | 6     | Medium   |
| Information architecture gaps            | 7     | High     |
| Redundant data fetching                  | 4     | Medium   |
| Dead imports / unreachable features      | 15+   | Medium   |

---

_End of UX Audit Report_
