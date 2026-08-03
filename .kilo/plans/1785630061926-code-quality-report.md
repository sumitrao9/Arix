# 13. Code Quality Report

## Dead Code

### Unused Files
- `src/main/verify-all.ts` — appears to be a development/verification utility, not imported anywhere
- `src/main/extract-classes*.ps1` — PowerShell scripts for class extraction, not used in build
- `src/main/services/campaign.ts` — replaced by MailEngine, may still be imported by `automation.ts` (line 4 imports `CampaignService` but it's not used in the visible code)
- `src/main/services/plugin-registry.ts` — duplicate of `src/main/plugin-registry.ts`
- `src/main/db/test-*.ts` — test files not imported by the build (9 test files)
- `src/renderer/src/components/shared/PerWorkspaceThemes.tsx` — exists but may not be wired to any UI
- `src/renderer/src/components/shared/DashboardTemplates.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/CustomWallpapers.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/CustomFonts.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/CustomCSS.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/BlurIntensity.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/AnimatedBackgrounds.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/TransparencySlider.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/RoundedCorners.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/SavedUILayouts.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/DensityControls.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/ShortcutCustomizer.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/SidebarCustomizer.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/StartupLayout.tsx` — exists but may not be wired
- `src/renderer/src/components/shared/OnboardingTour.tsx` — exists but may not be wired

### Unused IPC Channels
- `IPC_FILES` group defines many channels (e.g., `files:open`) that are called from the renderer but have no corresponding `ipcMain.handle()` registration
- `files:open` is called from `App.tsx` line 651 but no handler exists in `ipc-handlers.ts`

### Unused Variables and Functions
- `electronDl` import is commented out in `index.ts` (lines 34-36)
- `output.txt` and `output2.txt` in project root — build artifacts, not source
- `download.js` in project root — utility script, not part of the build

## Duplicate Code

### Pattern Duplication
1. **Store initialization** — `new StoreClass()` pattern duplicated in:
   - `src/main/index.ts` (line 39)
   - `src/main/ipc-handlers.ts` (line 65)
   - `src/main/services/app-lock.ts` (line 6)
   - `src/main/services/backup.ts` (line 7)
   - `src/main/services/workflow-engine.ts` (line 32)
   - `src/main/services/webhook-server.ts` (line 8)
   - `src/main/services/tracking-service.ts` (likely)
   - `src/main/services/email-account-manager.ts` (likely)

2. **EncryptionService usage** — `EncryptionService.encrypt()` / `EncryptionService.decrypt()` pattern duplicated across:
   - `ipc-handlers.ts` (settings handlers)
   - `email-account-manager.ts` (credential decryption)
   - `imap-daemon.ts` (credential decryption)

3. **`randomUUID` import** — `import { randomUUID } from 'crypto'` duplicated across many files

4. **Error handling pattern** — try/catch with `console.error` duplicated across all IPC handlers

5. **Zustand store pattern** — `create()` with localStorage persistence duplicated across all stores

### Logic Duplication
- `isSafePath()` logic could be extracted to a shared utility
- `EncryptionService.encrypt/decrypt` is already centralized but usage pattern is duplicated
- Lead validation in `leads:add` handler duplicates logic from `leadSchema` Zod validation

## Long Functions

### `ipc-handlers.ts` (~1600 lines)
- Single file containing all IPC handler registrations
- `setupIpcHandlers()` function is extremely long
- Individual handlers like `browser:autoScrape` (~100 lines), `leads:importCSV` (~80 lines), `leads:add` (~70 lines) are long

### `App.tsx` (~838 lines)
- Main React component with all layout, state, and event handling
- `useEffect` blocks for theme initialization (~30 lines each)
- Panel state management with localStorage persistence

### `mail-engine.ts` (~796 lines)
- `MailEngine` class with `send()`, `syncAccount()`, `syncAll()` methods
- `syncAccount()` is ~130 lines with complex IMAP message processing

### `schema.ts` (~867 lines)
- Single file with all 50+ table definitions
- No separation by domain/feature

### `App.tsx` render method (~400 lines)
- Massive JSX with inline styles for overlay panels
- No component extraction for the overlay panels

## Magic Values

### Hardcoded Numbers
- `SEND_WARN_AT = 400` — email send warning threshold
- `SEND_HARD_STOP_AT = 500` — email send hard stop threshold
- `RAMP_START_LIMIT = 20` — initial daily send limit
- `RAMP_DAYS = 14` — ramp-up period in days
- `MAX_ATTEMPTS = 3` — app lock max attempts
- `LOCKOUT_DURATION_MS = 5 * 60 * 1000` — 5-minute lockout
- `PBKDF2_ITERATIONS = 100000` — key derivation iterations
- `KEY_LENGTH = 32` — encryption key length
- `BATCH_SIZE = 10` — health check batch size
- `CACHE_TTL = 3600000` — 1-hour health check cache TTL
- `CONNECT_TIMEOUT_MS = 15000` — IMAP/SMTP connection timeout
- `BACKFILL_MESSAGE_COUNT = 200` — IMAP backfill count
- `DEFAULT_IMAP_PORT = 993` — default IMAP port
- `DEFAULT_SMTP_PORT = 465` — default SMTP port
- `RETRYABLE_CODES` set — network error codes for retry
- `RETRYABLE_STATUS` set — HTTP status codes for retry
- `DRIP_DELAYS_MS` array — drip sequence delays

### Magic Strings
- `'arix-openrouter-api-key'` — settings key
- `'arix-openai-api-key'` — settings key
- `'arix-openrouter-model'` — settings key
- `'arix-temperature'` — settings key
- `'arix-max-tokens'` — settings key
- `'arix-system-prompt'` — settings key
- `'arix-google-oauth-client-id'` — settings key
- `'arix-google-oauth-client-secret'` — settings key
- `'arix-outlook-oauth-client-id'` — settings key
- `'arix-outlook-oauth-client-secret'` — settings key
- `'arix-*-localStorage keys` — many localStorage keys hardcoded in `App.tsx` and stores

### Magic Colors
- `'#0a0a0f'` — background color
- `'#0d0a1b'` — title bar overlay color
- `'#8888a0'` — title bar symbol color
- `'#ff003c'` — default accent color
- `'#0a84ff'` — blue accent preset

## Poor Naming

### Inconsistent Naming
- `ipcMain.handle` vs `ipcMain.on` — mixed usage for different channel types
- `tabManager['win']` — accessing private member via bracket notation (line 766 of ipc-handlers.ts)
- `@ts-ignore` used extensively throughout the codebase — indicates type issues
- `any` type used in many places (IPC handlers, React props, etc.)

### Unclear Names
- `isSafePath()` — name suggests path safety but only checks for traversal, not symlinks
- `_checkThrottle()` — private method with underscore prefix but is called from public `syncAccount()`
- `activeDownloads` — Map but named as if it's a single download
- `blankGuardFired` — unclear what "blank" refers to
- `Drizzleuest` — typo in webhook-server.ts line 41 (`ReqDrizzleuest`)

### Missing Namespaces
- `IPC_FILES` and `IPC_WINDOW` groups in `ipc-channels.ts` but many channels are not in any group
- `shared/` directory mixes types, validation, IPC channels, and plugin API

## Code Smells

### God Classes
1. `ipc-handlers.ts` (~1600 lines) — all IPC handlers in one file
2. `App.tsx` (~838 lines) — entire application UI in one component
3. `schema.ts` (~867 lines) — all database tables in one file
4. `MailEngine` (~796 lines) — all email operations in one class
5. `workflow-engine.ts` (~1029 lines) — all workflow logic in one class

### Feature Envy
- `ipc-handlers.ts` uses `db` directly instead of delegating to repository methods
- `App.tsx` directly accesses `localStorage` instead of using a dedicated persistence layer
- `MailEngine` directly accesses `db` instead of using a repository pattern

### Primitive Obsession
- Many handlers use raw strings for IDs instead of UUID types
- `any` type used extensively for IPC handler parameters
- JSON strings stored in DB columns instead of structured types

### Shotgun Surgery
- Adding a new IPC channel requires changes in 3+ places: `ipc-channels.ts`, `ipc-handlers.ts`, `preload/api.ts`, `renderer/lib/ipc.ts`
- Adding a new DB table requires changes in `schema.ts`, migration file, and all affected handlers

### Data Clumps
- Lead data (businessName, email, website, phone, address) appears as separate parameters and DB columns
- Email account credentials (email, provider, authType, credentials) are always passed together

### Divergent Change
- `ipc-handlers.ts` changes whenever any feature is added or modified
- `schema.ts` changes whenever any data model is updated
- `App.tsx` changes whenever any UI feature is added

### Speculative Generality
- Many IPC channels defined in `ipc-channels.ts` have no corresponding handler implementation
- Many services exist with minimal or no integration into the UI
- Many DB tables have no corresponding UI or service

### Temporary Queries
- Raw SQL in `db:get-aggregates` handler (line 668-677 of ipc-handlers.ts)
- Raw SQL in `history:search` handler (line 634-638 of ipc-handlers.ts)
- Raw SQL in `history:add` handler (line 619-623 of ipc-handlers.ts)

## Incomplete TODOs

- No TODO comments found in the codebase (checked via grep)
- No FIXME comments found
- No HACK comments found
- The `docs/100-missing-features.md` file serves as the TODO list for future features

## Broken Comments

- `// @ts-ignore` comments used extensively — indicate type system gaps, not broken comments
- `// IPC test` comment on line 220 of `index.ts` — unclear what this is testing
- `// SQLite DB client will load dynamically without auto-migration` — comment on line 218 of `index.ts` is misleading (migrations DO run automatically)
- `// @ts-ignore` in `webhook-server.ts` line 41 — `ReqDrizzleuest` is a typo in the error message, not a comment issue

## Legacy Code

### Removed/Replaced Code
- `src/main/services/campaign.ts` — replaced by MailEngine
- `src/main/services/imap-sync.ts` — replaced by MailEngine
- `src/main/agency/` directory — 50+ raw JS files deleted
- `src/main/terminal-manager.ts` (original) — replaced by node-pty implementation

### Old Patterns
- `require('dns')` used dynamically in `leads:validateEmails` instead of static import
- `require('path')` used dynamically in `cookie:export` handler instead of static import
- `require('electron')` used dynamically in `mail-engine.ts` (line 484) instead of static import
- `require('http')` used dynamically in `webhook-server.ts` instead of static import
- `@ts-ignore` used throughout to suppress type errors instead of fixing types

## Unused Packages

### From package.json
- `nakkas` — no usage found in the codebase
- `robots-parser` — no usage found in the codebase
- `sitemapper` — listed as external in rollup config but no import found
- `electron-dl` — import is commented out in `index.ts` (lines 34-36)

### Potentially Unused
- `@xterm/addon-fit` — terminal addon, may not be used if terminal is not a feature
- `@xyflow/react` — workflow canvas, used by workflow engine UI
- `tldraw` — drawing canvas, used by whiteboard feature
- `chart.js` + `react-chartjs-2` — charting, used by dashboard widgets
- `fuse.js` — fuzzy search, used by search functionality
- `string-similarity` — used by deduplication logic

## Unused Assets
- `src/renderer/src/assets/electron.svg` — may be unused
- `src/renderer/src/assets/wavy-lines.svg` — may be unused
- `build/` directory contains icon files for packaging
- `dist/` directory contains build output (not source)

## Unused Components
- Many `shared/` components exist but may not be wired to any UI (see Dead Code section)
- `PerWorkspaceThemes.tsx` — exists but no workspace theme switching UI
- `DashboardTemplates.tsx` — exists but no dashboard template UI
- `CustomWallpapers.tsx` — exists but no wallpaper selection UI
- `CustomFonts.tsx` — exists but no font selection UI
- `CustomCSS.tsx` — exists but no custom CSS editor UI
- `BlurIntensity.tsx` — exists but no blur control UI
- `AnimatedBackgrounds.tsx` — exists but no animated background UI
- `TransparencySlider.tsx` — exists but no transparency control UI
- `RoundedCorners.tsx` — exists but no corner radius control UI
- `DensityControls.tsx` — exists but no density control UI
- `ShortcutCustomizer.tsx` — exists but no shortcut customization UI
- `SidebarCustomizer.tsx` — exists but no sidebar customization UI
- `SavedUILayouts.tsx` — exists but no layout save/load UI
- `OnboardingTour.tsx` — exists but no onboarding tour UI
- `StartupLayout.tsx` — exists but no startup layout UI

## Unused Hooks
- `useKeyboard.ts` — used by `App.tsx` but may not have all expected keyboard shortcuts wired

## Unused Utilities
- `shared/plugin-api.ts` — defines plugin API types but plugin system is not fully implemented
- `shared/ipc-channels.ts` — many channels defined but no corresponding handlers

## Summary

| Category | Count | Severity |
|----------|-------|----------|
| Dead code (unused files) | ~25 files | Medium |
| Duplicate code patterns | ~5 patterns | Medium |
| Long functions (>200 lines) | 5 functions | High |
| Magic values | ~50+ values | Medium |
| God classes | 5 classes | High |
| `any` type usage | Extensive | Medium |
| `@ts-ignore` usage | Extensive | Medium |
| SQL injection risk | 1 instance | Critical |
| Missing input validation | ~300 handlers | High |
| Unused components | ~20 components | Low |
| Unused packages | 3 packages | Low |
| Legacy code patterns | ~5 patterns | Medium |
