# 12. Security Report

## Secrets Management

### API Keys Storage
- **OpenRouter API Key**: Stored in `electron-store` as `arix-openrouter-api-key`, encrypted via `EncryptionService.encrypt()`
- **OpenAI API Key**: Stored in `electron-store` as `arix-openai-api-key`, encrypted via `EncryptionService.encrypt()`
- **Google OAuth Client Secret**: Stored in `electron-store` as `arix-google-oauth-client-secret`, encrypted
- **Outlook OAuth Client Secret**: Stored in `electron-store` as `arix-outlook-oauth-client-secret`, encrypted
- **Google OAuth Client ID**: Stored in plaintext in `electron-store` as `arix-google-oauth-client-id`
- **Outlook OAuth Client ID**: Stored in plaintext in `electron-store` as `arix-outlook-oauth-client-id`

### Encryption Method
- Uses Electron's `safeStorage` API (`electron.safeStorage.encryptString()` / `decryptString()`)
- `safeStorage` uses OS-level credential storage (Keychain on macOS, Credential Vault on Windows)
- **Risk**: If `safeStorage` is unavailable (e.g., in certain Linux environments), encryption throws an error

### Vulnerabilities
1. **API keys stored in electron-store** — the `electron-store` file is a JSON file on disk. While values are encrypted, the encryption key is derived from the OS-level safeStorage, which may be accessible if the user has filesystem access.
2. **No key rotation** — once encrypted, keys are never rotated
3. **No key derivation from user password** — keys are not protected by the app lock PIN
4. **OAuth secrets stored alongside API keys** — same storage mechanism, same risk profile

## IPC Validation

### Input Validation
- **Zod validation** used for `jobSchema` (in `job-queue.ts`)
- **Zod validation** used for `leadSchema` (in `shared/validation.ts`)
- **No input validation** on most IPC handlers — raw data passed directly to DB queries
- **SQL injection risk** in `db:get-aggregates` handler — raw `whereClause` concatenated into SQL string

### Path Traversal Protection
- `isSafePath()` function in `ipc-handlers.ts` (lines 75-87) validates file paths
- Checks for null bytes, path escaping (`..`), and absolute paths
- **Risk**: Symlink attacks not mitigated — `isSafePath()` does not check for symlinks

### IPC Channel Registration
- `setupIpcHandlers()` removes all previously registered handlers before registering new ones (lines 96-321)
- This prevents double-registration on hot reload
- **Risk**: If a handler is removed but not re-registered, it becomes a dead channel

## Context Isolation

### Preload Bridge
- `contextIsolation: true` is set in `webPreferences` (preload/index.ts)
- `contextBridge.exposeInMainWorld('electron', electronAPI)` — exposes Electron API
- `contextBridge.exposeInMainWorld('api', api)` — exposes custom API (empty object)
- `contextBridge.exposeInMainWorld('arix', arixApi)` — exposes IPC methods

### Renderer Sandboxing
- `sandbox: false` in main window `webPreferences` (line 114 of index.ts)
- **Risk**: Disabling sandbox removes the Chromium sandbox, giving the renderer process more OS-level access
- **Risk**: `nodeIntegration: false` is set for tab WebContentsViews (good), but the main renderer window has no explicit `nodeIntegration: false`

### Tab WebContentsView Security
- Tab views are created with `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`
- This is the correct secure configuration for embedded browser content

## Filesystem Access

### Safe Path Validation
- `isSafePath()` restricts file access to `app.getPath('userData')` and its subdirectories
- **Risk**: The `userData` path is user-controlled and could be a symlink
- **Risk**: `fs:readFile` and `fs:writeFile` allow writing to any path within `userData`, including overwriting the database

### File Operations
- `fs:listDirectory` — lists directory contents with path validation
- `fs:readFile` — reads file with path validation
- `fs:writeFile` — writes file with path validation
- `files:findDuplicates` — runs file hashing (CPU-intensive, no cancellation)
- `files:getFolderSize` — recursive directory size calculation (no cancellation)

## Shell Execution

### No direct shell execution
- The codebase does not use `child_process.exec()`, `child_process.spawn()`, or `shell` module directly
- **Exception**: `require('child_process')` is not used anywhere in the main source
- **Risk**: `node-pty` creates pseudo-terminal processes — these are sandboxed within the Electron app

### Webhook Server
- `WebhookServer` creates an HTTP server using Node.js `http` module
- **Risk**: The server listens on `0.0.0.0` — accessible from all network interfaces
- **Risk**: No authentication on webhook endpoints
- **Risk**: No rate limiting on incoming webhook requests

### Email Sending
- `nodemailer` creates SMTP connections to external servers
- **Risk**: SMTP credentials are stored in the database (encrypted)
- **Risk**: No TLS certificate validation is explicitly configured for SMTP

## Permissions

### Electron Permissions
- `app.commandLine.appendSwitch('disable-gpu-shader-disk-cache')` — GPU workaround
- `app.commandLine.appendSwitch('disable-software-rasterizer')` — GPU workaround
- `globalShortcut.register('Alt+Space', ...)` — global keyboard shortcut
- `app.setLoginItemSettings({ openAtLogin: true })` — autostart on boot
- `app.requestSingleInstanceLock()` — single instance lock

### Browser Permissions
- Tab views use `session.fromPartition()` for isolated browsing sessions
- Ad blocking via `webRequest.onBeforeRequest` — blocks known ad/tracker domains
- Cookie management via Electron session API

### Missing Permissions
- No permission prompt for microphone/camera access
- No permission prompt for location access
- No permission prompt for notification access
- No permission management UI

## Input Validation

### Zod Schemas
- `leadSchema` in `shared/validation.ts` — validates lead data
- `jobSchema` in `shared/validation.ts` — validates job queue data
- **No Zod validation** on most IPC handler inputs — raw data passed through

### SQL Injection
- **CRITICAL**: `db:get-aggregates` handler concatenates raw `whereClause` into SQL string (line 670 of ipc-handlers.ts)
- This is a SQL injection vulnerability — any renderer process can execute arbitrary SQL
- Other handlers use Drizzle's parameterized queries (`eq()`, `and()`, etc.) — safe

### XSS Prevention
- Renderer uses React 19 with JSX — automatic XSS escaping
- `dangerouslySetInnerHTML` not used anywhere in the codebase
- External URLs loaded in WebContentsView — Chromium handles XSS protection

## Injection Risks

### Script Injection
- `tabManager.executeScriptInActiveTab()` injects JavaScript into browser tabs
- The injected scripts (`SCRAPE_PAGE_JS`, `UNIVERSAL_SCRAPE_JS`, etc.) are static strings defined in `pageScraper.ts`
- **Risk**: If the script content were user-controlled, it would be an XSS vector
- **Current state**: Scripts are hardcoded — low risk

### Template Injection
- Email templates use `{{variable}}` syntax for interpolation
- `interpolateTemplate()` in `email-templates.ts` replaces variables with user data
- **Risk**: If template content is user-controlled, it could inject malicious content into emails
- **Current state**: Templates are user-created but the interpolation is straightforward string replacement — low risk

### HTML Injection in Emails
- `mail-engine.ts` stores `bodyHtml` in the database and sends it via SMTP
- **Risk**: If `bodyHtml` contains malicious scripts, they could execute in the recipient's email client
- **Mitigation**: This is a standard email HTML risk, not specific to ARIX

## Summary of Security Issues

| Issue | Severity | Location |
|-------|----------|----------|
| SQL injection in `db:get-aggregates` | HIGH | `ipc-handlers.ts` line 670 |
| `sandbox: false` on main window | MEDIUM | `index.ts` line 114 |
| Webhook server on `0.0.0.0` with no auth | MEDIUM | `webhook-server.ts` |
| No symlink protection in `isSafePath()` | LOW | `ipc-handlers.ts` line 75 |
| API keys stored in electron-store (encrypted but on disk) | LOW | `ipc-handlers.ts` line 1477 |
| No rate limiting on webhook server | LOW | `webhook-server.ts` |
| No input validation on most IPC handlers | MEDIUM | `ipc-handlers.ts` |
| `nodeIntegration: false` not explicitly set on main renderer | LOW | `index.ts` line 114 |
