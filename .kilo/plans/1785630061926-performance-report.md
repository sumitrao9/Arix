# 11. Performance Report

## Heavy Renders

### App.tsx (~838 lines)
- The main `App` component is extremely large with many `useState` and `useEffect` hooks
- Multiple `useEffect` hooks run on every render cycle for theme application
- The render tree includes conditional rendering of 6+ overlay panels (SearchHistory, SearchPreviews, RecentFiles, FavoriteFolders, SmartNavigation) each with inline styles
- `useKeyboard()` hook runs on every render
- Panel state persistence via `localStorage` runs `useEffect` on every state change

### DashboardPanel.tsx
- Referenced in session digest as having left-out edits — may have incomplete rendering logic

### LeadsPanel.tsx
- Large lead list with inline editing, status badges, and action buttons
- No virtual scrolling — all leads rendered in DOM

### UniversalOmnibox.tsx
- Search/navigation component with fuzzy matching (fuse.js)
- Renders on every keystroke with no debounce

### CommandPalette.tsx
- Renders command list with keyboard navigation
- No virtualization — all commands rendered

## Blocking Operations

### Synchronous File Operations
- `fs.readdirSync`, `fs.readFileSync`, `fs.writeFileSync` used in IPC handlers (`fs:listDirectory`, `fs:readFile`, `fs:writeFile`)
- These block the main process event loop during file operations

### Synchronous Database Queries
- `db.select().from(leads)` — synchronous Drizzle queries in IPC handlers
- `db.insert(leads).values(...)` — synchronous writes
- `db.update(leads).set(...).where(...)` — synchronous updates
- `db.delete(leads).where(...)` — synchronous deletes
- All better-sqlite3 queries are synchronous and block the event loop

### DNS Resolution
- `dns.promises.resolveMx(domain)` in `leads:validateEmails` — sequential DNS lookups for each lead
- No batching or concurrency control

### Email Send Retry
- `withRetry` in `mail-engine.ts` uses synchronous retry with exponential backoff
- Blocks the event loop during retry delays

### Job Queue Polling
- `JobQueue.start()` polls every 5 seconds with `setInterval`
- Each poll runs synchronous DB queries

## Large Bundles

### Renderer Bundle
- React 19 + React DOM 19 — large base bundle
- dockview-react — large panel layout library
- @monaco-editor/react — Monaco editor (heavy)
- @xyflow/react — workflow canvas (heavy)
- tldraw — drawing canvas (heavy)
- recharts — charting library
- chart.js + react-chartjs-2 — charting
- fuse.js — fuzzy search
- @radix-ui/* — UI component library
- lucide-react — icon library
- motion — animation library
- xterm + @xterm/addon-fit — terminal emulator

### Estimated Bundle Size
- Main renderer bundle likely > 5MB uncompressed
- No code splitting or lazy loading observed

## Repeated API Calls

### Email Sync
- `mailEngine.syncAll()` runs every 5 minutes as a fallback
- Each sync iterates all active email accounts sequentially
- No change detection — always fetches new messages

### Health Checks
- `HealthService.checkMultipleLeadsHealth()` batches requests in groups of 10
- Uses `Promise.all` for concurrency — could overwhelm network with many leads

### Job Queue Polling
- Polls every 5 seconds regardless of activity
- No adaptive polling based on queue state

## Memory Leaks

### Event Listener Accumulation
- `ipcMain.on('window:minimize', ...)` etc. registered in `app.whenReady()` — never cleaned up
- `mainWindow.webContents.on('did-finish-load', ...)` — one-time guard but listener persists
- `session.defaultSession.on('will-download', ...)` registered in `setupIpcHandlers()` — could be registered multiple times on hot reload

### Tab Manager Views
- `TabManager.views` Map grows indefinitely as tabs are created
- No cleanup mechanism for destroyed tabs (views are removed from Map but WebContentsView may not be fully GC'd)

### Active Downloads Map
- `activeDownloads` Map in `ipc-handlers.ts` grows indefinitely
- No cleanup for completed/cancelled downloads

### Circuit Breaker Instances
- `MailEngine.breakers` Map grows indefinitely — one CircuitBreaker per account
- No eviction or expiration

## Large State Objects

### electron-store
- `electron-store` instance holds all app configuration in a single JSON file
- No schema validation or size limits

### Zustand Stores
- `ui.store.ts` — UI state with many persisted fields
- `workspace.store.ts` — workspace layouts stored in localStorage as JSON
- No state normalization or selectors for derived data

### Leads Table
- `leads` table has 30+ columns with JSON stringified fields (`tags`, `history`, `customFields`, `decisionMaker`)
- No pagination in `leads:list` handler — returns ALL leads at once

## Unnecessary Rerenders

### App.tsx
- Multiple `useEffect` hooks with no dependency arrays run on every render
- Theme application effects run on every render even when theme hasn't changed
- Panel state effects trigger on every state change

### Zustand Stores
- No selectors used in components — entire store subscribed
- `useUIStore` hook in `App.tsx` subscribes to all state fields

## Slow Startup

### Main Process
- Dynamic imports (`import('./services/enricher')`, etc.) add latency
- JobQueue, workflow engine, webhook server, mail engine all start in parallel but each has async initialization
- IMAP IDLE daemon starts immediately — may fail if no accounts configured
- Auto-update check runs on startup in production

### Renderer Process
- All CSS files loaded synchronously (8 CSS files)
- All components imported eagerly — no lazy loading
- Large component tree rendered on initial mount

## CPU Bottlenecks

### Deduplication
- `DedupeWorkerPool` uses worker threads — good for CPU-bound work
- But `leads:listDuplicates` handler runs on main process thread (synchronous)

### Scraping
- `browser:autoScrape` runs in a while loop with `await` — blocks the main process
- CAPTCHA detection, hover, scroll, and extract scripts run sequentially

### Email Sending
- `withRetry` uses exponential backoff with `setTimeout` — non-blocking but holds event loop

## Disk Bottlenecks

### Database Writes
- Every email send writes to 3+ tables (threads, messages, emailTracking)
- Every lead enrichment writes to leads table
- Job queue writes on every enqueue

### File System
- `fs.writeFileSync` for screenshots — synchronous blocking write
- `fs.copyFileSync` for backups — synchronous blocking copy
- `electron-store` writes on every `set()` call — synchronous

## Recommendations

1. Add virtual scrolling to lead lists and command palette
2. Convert synchronous DB queries to async where possible
3. Implement code splitting and lazy loading for renderer bundles
4. Add debounce to search/omnibox input
5. Implement state selectors in Zustand stores
6. Add pagination to `leads:list` and other list handlers
7. Clean up event listeners on component unmount
8. Add adaptive polling for job queue
9. Implement streaming for AI responses
10. Add bundle size analysis and optimization
