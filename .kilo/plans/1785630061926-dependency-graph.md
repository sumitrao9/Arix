# 5. Dependency Graph

## Module Dependency Map

### Main Process Dependencies

```
src/main/index.ts
  ├── electron (app, BrowserWindow, ipcMain, screen, Menu, Tray, etc.)
  ├── @electron-toolkit/utils
  ├── electron-store
  ├── tab-manager.ts ──────────────────────┐
  ├── workspace-manager.ts ────────────────┤
  ├── session-manager.ts ──────────────────┤
  ├── plugin-registry.ts ──────────────────┤
  ├── terminal-manager.ts ─────────────────┤
  ├── directory-watcher.ts ────────────────┤
  ├── ipc-handlers.ts ─────────────────────┤
  ├── job-queue.ts ────────────────────────┤
  ├── db/client.ts ────────────────────────┤
  ├── db/schema.ts ────────────────────────┤
  ├── services/mail-engine.ts ─────────────┤
  ├── services/email-account-manager.ts ───┤
  ├── services/imap-daemon.ts ─────────────┤
  ├── services/backup.ts ──────────────────┤
  ├── services/workflow-engine.ts ─────────┤
  ├── services/webhook-server.ts ──────────┤
  ├── services/automation.ts ──────────────┤
  ├── services/enricher.ts ────────────────┤
  ├── services/dedupe.ts ──────────────────┤
  ├── services/dedupe.worker.ts ───────────┤
  ├── services/dedupe-pool.ts ─────────────┤
  ├── services/retry.ts ───────────────────┤
  ├── services/encryption.ts ──────────────┤
  ├── services/app-lock.ts ────────────────┤
  ├── services/health.ts ──────────────────┤
  ├── services/adblock.ts ─────────────────┤
  ├── services/cookie-manager.ts ──────────┤
  ├── services/screenshot.ts ──────────────┤
  ├── services/screenshot-diff.ts ─────────┤
  ├── services/blacklist.ts ───────────────┤
  ├── services/git.ts ─────────────────────┤
  ├── services/crm-sync-service.ts ────────┤
  ├── services/slack-notifier.ts ──────────┤
  ├── services/tracking-service.ts ────────┤
  ├── services/external-webhook-service.ts─┤
  ├── services/headless-mode.ts ───────────┤
  ├── services/captcha-solver.ts ──────────┤
  ├── services/proxy-rotation.ts ──────────┤
  ├── services/proxy-health-monitor.ts ────┤
  ├── services/fingerprint-randomizer.ts ──┤
  ├── services/rate-limiter.ts ────────────┤
  ├── services/email-*.ts (15+ files) ────┤
  ├── services/providers/provider-base.ts ─┤
  ├── services/providers/gmail-provider.ts─┤
  ├── services/providers/outlook-provider.ts┤
  ├── services/providers/imap-smtp-provider.ts┤
  ├── services/oauth/google.ts ────────────┤
  ├── services/oauth/outlook.ts ───────────┤
  ├── extension-loader.ts ─────────────────┤
  ├── pageScraper.ts ──────────────────────┤
  └── shared/validation.ts ────────────────┘

src/preload/index.ts
  ├── electron (contextBridge)
  ├── @electron-toolkit/preload
  └── api.ts ──────────────────────────────┐

src/preload/api.ts
  └── electron (ipcRenderer)

src/shared/ipc-channels.ts ─────────────────┘
src/shared/types.ts ────────────────────────┐
src/shared/validation.ts ───────────────────┤
src/shared/plugin-api.ts ──────────────────┘
```

### Renderer Process Dependencies

```
src/renderer/src/main.tsx
  ├── React (StrictMode, createRoot)
  ├── ./App.tsx ────────────────────────────┐
  ├── ./styles/*.css (8 CSS files) ─────────┤
  └── ./components/ui/ui.css ───────────────┘

src/renderer/src/App.tsx
  ├── React (useState, useEffect, useCallback)
  ├── react-hot-toast (Toaster, toast)
  ├── lucide-react (icons)
  ├── ./components/layout/*.tsx (Topbar, Sidebar, DockLayout, etc.)
  ├── ./components/shared/*.tsx (Omnibox, QuickOpen, etc.)
  ├── ./components/ui/*.tsx (Button, Card, Input, etc.)
  ├── ./components/TerminalView.tsx
  ├── ./components/EditorView.tsx
  ├── ./components/WhiteboardView.tsx
  ├── ./components/Versions.tsx
  ├── ./modules/*/*.tsx (feature modules)
  ├── ./stores/*.ts (Zustand stores)
  ├── ./hooks/useKeyboard.ts
  ├── ./lib/ipc.ts ─────────────────────────┐
  └── ./styles/*.css ───────────────────────┘

src/renderer/src/lib/ipc.ts
  └── window.arix (preload bridge)

src/renderer/src/stores/ui.store.ts
  ├── zustand (create)
  └── shared/types.ts (ModuleName, ThemeMode, etc.)

src/renderer/src/stores/workspace.store.ts
  ├── zustand (create)
  └── shared/types.ts (Workspace)
```

## Dependency Analysis

### Circular Dependencies
- **None detected** — The codebase uses a clean layered architecture with no circular imports.

### Duplicate Logic
- `Store` initialization pattern is duplicated in `ipc-handlers.ts`, `app-lock.ts`, `backup.ts`, `workflow-engine.ts`, `webhook-server.ts`, `tracking-service.ts`, etc. Each file creates its own `electron-store` instance.
- `EncryptionService` usage is duplicated across services that need to decrypt credentials.
- `randomUUID` import pattern is duplicated across many files.

### Unused Modules
- Several test files in `src/main/db/test-*.ts` appear to be development-only and not imported by the build.
- `src/main/verify-all.ts` may be a development utility.
- `src/main/extract-classes*.ps1` are PowerShell scripts not used in the build.
- `src/main/services/campaign.ts` was replaced by MailEngine but may still be referenced in old code.

### God Classes
- `ipc-handlers.ts` (~1600 lines) is a God class that registers all IPC handlers. It contains business logic for leads, browser, email, files, settings, and more.
- `App.tsx` (~838 lines) is a large React component that manages the entire application UI state.
- `MailEngine` (~796 lines) is a large class that handles all email operations.

### High Coupling
- `ipc-handlers.ts` directly imports and uses many services, creating tight coupling between the IPC layer and business logic.
- The renderer process directly accesses `window.arix` and `window.electron` globals, bypassing type safety.
- `schema.ts` has 867 lines with many tables that are directly imported by `ipc-handlers.ts`.

### Low Cohesion
- Some service files in `src/main/services/` have low cohesion — they mix unrelated concerns (e.g., `email-tone.ts` alongside email infrastructure).
- The `shared/` directory mixes types, validation, IPC channels, and plugin API definitions.
