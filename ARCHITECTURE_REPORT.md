# Arix Architecture Report & Improvement Plan

**Date:** 2026-08-02  
**Version:** 2.0.0  
**Architect:** Senior Software Architect

---

## 1. EXECUTIVE SUMMARY

Arix is an Electron + TypeScript + React desktop application with 58 main-process services, 22 renderer modules, ~50 database tables, and 155+ IPC handlers. The codebase has significant technical debt that must be addressed before further feature development.

**Overall Health: C+**

- Security: C (critical issues exist)
- Architecture: C (monolithic files, tight coupling)
- Code Quality: C+ (duplicate code, missing linting)
- Performance: B- (no code splitting, heavy deps)
- Maintainability: C (massive single-file components)

---

## 2. CURRENT ARCHITECTURE

### 2.1 Technology Stack

| Layer         | Technology                                      |
| ------------- | ----------------------------------------------- |
| Desktop       | Electron 43.2.0                                 |
| Language      | TypeScript 7.0.2                                |
| UI Framework  | React 19.2.8                                    |
| Build         | electron-vite 5.0.0 + Vite 8.2.0                |
| State         | Zustand 5.0.14                                  |
| Database      | better-sqlite3 13.0.2 + Drizzle ORM 0.45.2      |
| Styling       | Global CSS + CSS Custom Properties              |
| Charts        | recharts + chart.js + react-chartjs-2 (3 libs!) |
| Icons         | lucide-react + @heroicons/react (2 libs!)       |
| Terminal      | xterm + node-pty                                |
| Whiteboard    | tldraw                                          |
| IDE Layout    | dockview-react                                  |
| Monaco Editor | @monaco-editor/react                            |
| Graph         | @xyflow/react                                   |

### 2.2 Process Architecture

```
┌─────────────────────────────────────────────┐
│                 MAIN PROCESS                 │
│  ┌───────────────────────────────────────┐  │
│  │          index.ts (entry)             │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │   Service Layer (58 services)   │  │  │
│  │  │  - mail-engine (796 lines)      │  │  │
│  │  │  - workflow-engine (1029 lines) │  │  │
│  │  │  - automation (436 lines)       │  │  │
│  │  │  - enricher (346 lines)         │  │  │
│  │  │  - ...                          │  │  │
│  │  └─────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │   IPC Handlers (155 handlers)   │  │  │
│  │  │   ipc-handlers.ts (2871 lines)  │  │  │
│  │  └─────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │   Database (better-sqlite3)     │  │  │
│  │  │   ~50 tables, drizzle-orm       │  │  │
│  │  └─────────────────────────────────┘  │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
                   │ IPC │
┌─────────────────────────────────────────────┐
│               RENDERER PROCESS               │
│  ┌───────────────────────────────────────┐  │
│  │            App.tsx (838 lines)        │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │   Layout Components             │  │  │
│  │  │   Topbar, Sidebar, DockLayout   │  │  │
│  │  │   RightPanel, BottomPanel        │  │  │
│  │  └─────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │   22 Feature Modules            │  │  │
│  │  │   leads (4103 lines!)           │  │  │
│  │  │   settings (2346 lines)         │  │  │
│  │  │   automations (2624 lines)      │  │  │
│  │  │   browser (1726 lines)          │  │  │
│  │  │   dashboard, campaigns, files   │  │  │
│  │  │   ...                           │  │  │
│  │  └─────────────────────────────────┘  │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │   State (8 zustand stores)      │  │  │
│  │  │   + local state in App.tsx      │  │  │
│  │  └─────────────────────────────────┘  │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

### 2.3 Data Flow

1. Renderer calls `window.arix.xxx()` (preload API)
2. IPC message sent to main process
3. `ipc-handlers.ts` receives request (no validation)
4. Handler calls service or DB directly
5. Response returned via `event.sender.send()` or promise resolve

### 2.4 Plugin Architecture

- **Discovery-only registry** wired up (24 lines)
- **Full lifecycle registry** exists but is dead code (341 lines)
- No plugin loading, validation, or execution

---

## 3. PROBLEMS FOUND

### 3.1 CRITICAL RISK

| #   | Problem                                    | Location                     | Impact                           |
| --- | ------------------------------------------ | ---------------------------- | -------------------------------- |
| 1   | **Four `0007_*` migration files conflict** | `drizzle/`                   | Fresh install DB migration fails |
| 2   | **`sandbox: false` on BrowserWindow**      | `index.ts:75`                | Renderer has Node.js privileges  |
| 3   | **SQL injection in `db:get-aggregates`**   | `ipc-handlers.ts:658-684`    | Arbitrary SQL execution          |
| 4   | **Plaintext API keys over IPC**            | `ipc-handlers.ts:1512-1536`  | Credential exposure              |
| 5   | **`Function()` eval in workflow-engine**   | `workflow-engine.ts:160,508` | Remote code execution            |
| 6   | **`innerHTML` in reader mode**             | `ipc-handlers.ts:891-892`    | XSS in main process              |
| 7   | **`arix` preload API untyped**             | `preload/index.d.ts`         | Zero type safety                 |
| 8   | **9 test files in production**             | `src/main/db/test-*.ts`      | Bloat, security risk             |

### 3.2 HIGH RISK

| #   | Problem                                          | Location                                                                              | Impact                             |
| --- | ------------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------- |
| 9   | **Monolithic `ipc-handlers.ts`**                 | 2,871 lines                                                                           | Unmaintainable                     |
| 10  | **No service container / DI**                    | `index.ts`                                                                            | Tight coupling, orphaned instances |
| 11  | **Duplicate PluginRegistry**                     | `plugin-registry.ts` x2                                                               | Confusion, dead code               |
| 12  | **App.tsx monolith**                             | 838 lines                                                                             | Unmaintainable                     |
| 13  | **Massive single-file components**               | LeadsPanel (4103), SettingsPanel (2346), AutomationsPanel (2624), BrowserPanel (1726) | Unmaintainable                     |
| 14  | **No code splitting / lazy loading**             | All modules                                                                           | Slow startup, large bundle         |
| 15  | **No input validation on IPC**                   | 155 handlers                                                                          | Data corruption, injection         |
| 16  | **`isSafePath` logic flawed**                    | `ipc-handlers.ts:75-87`                                                               | Path traversal risk                |
| 17  | **`browser:autoScrape` encapsulation violation** | `ipc-handlers.ts:762-885`                                                             | Maintenance risk                   |
| 18  | **Schema-migrations drift**                      | `schema.ts` vs `0006_security_hardening.sql`                                          | Type-unsafe joins                  |
| 19  | **Multiple Store() instances per handler**       | `ipc-handlers.ts`                                                                     | Write conflicts                    |
| 20  | **Module-level listeners without cleanup**       | `sync.store.ts:48-50`                                                                 | Memory leaks                       |
| 21  | **100+ console.log in production**               | Multiple files                                                                        | Noise, performance                 |
| 22  | **Empty catch blocks**                           | `pageScraper.ts`, `imap-daemon.ts`                                                    | Silent failures                    |
| 23  | **No error boundaries**                          | Renderer                                                                              | Unhandled render crashes           |
| 24  | **ESLint config missing**                        | Project root                                                                          | Lint script broken                 |

### 3.3 MEDIUM RISK

| #   | Problem                                   | Location                                    | Impact                  |
| --- | ----------------------------------------- | ------------------------------------------- | ----------------------- |
| 25  | **3 charting libraries**                  | package.json                                | ~600KB bloat            |
| 26  | **2 icon libraries**                      | package.json                                | Duplicate functionality |
| 27  | **Dead dependency `@types/react-color`**  | package.json                                | Unused                  |
| 28  | **`desktop-integration.ts` violates SRP** | 530 lines                                   | Maintenance             |
| 29  | **`diagnostics.ts` duplicates stats**     | 723 lines                                   | Bloat                   |
| 30  | **`campaign.ts` dead code**               | 168 lines                                   | Confusion               |
| 31  | **Inline styles everywhere**              | App.tsx, modules                            | Styling inconsistency   |
| 32  | **Duplicate components**                  | EmptyState, FavoriteFolders, CommandPalette | Maintenance             |
| 33  | **No consistent UI primitives**           | components/ui/ vs raw HTML                  | Inconsistency           |
| 34  | **localStorage sprawl**                   | 5+ stores                                   | No migration strategy   |
| 35  | **`useUIStore.getState()` bypass**        | App.tsx                                     | Broken reactivity       |
| 36  | **No custom hooks**                       | renderer                                    | Repeated logic          |
| 37  | **`dockview-theme.css` empty**            | 0 bytes                                     | Dead file               |
| 38  | **Magic numbers**                         | Multiple files                              | Maintainability         |
| 39  | **No module registration system**         | DockLayout.tsx                              | Scaling                 |
| 40  | **No API abstraction layer**              | Renderer                                    | Tight coupling          |
| 41  | **`node-pty` not in rebuild script**      | package.json                                | Runtime crashes         |

---

## 4. IMPROVEMENT PLAN (Prioritized)

### Phase 1: Security & Stability (Week 1)

**Goal: Eliminate critical security risks and fix breaking issues**

1. Fix migration conflicts (`0007_*` files)
2. Enable BrowserWindow sandbox
3. Fix SQL injection in `db:get-aggregates`
4. Stop exposing plaintext API keys via IPC
5. Replace `Function()` eval with safe parser
6. Sanitize `innerHTML` or remove reader mode
7. Add `arix` type declaration to preload
8. Remove 9 test files from production
9. Add ESLint configuration
10. Add error boundaries to renderer

### Phase 2: Architecture Refactoring (Week 2-3)

**Goal: Improve maintainability and prepare for scaling**

11. Split `ipc-handlers.ts` into per-domain modules
12. Introduce ServiceContainer (replace globals)
13. Resolve PluginRegistry duplication
14. Split App.tsx into sub-components
15. Split massive panel components (LeadsPanel, SettingsPanel, etc.)
16. Add input validation to all IPC handlers
17. Fix `isSafePath` logic
18. Add Drizzle relations to schema
19. Consolidate charting libraries (keep recharts)
20. Remove `@heroicons/react` and `@types/react-color`

### Phase 3: Performance (Week 4)

**Goal: Reduce bundle size and improve startup time**

21. Implement code splitting / lazy loading for modules
22. Lazy load heavy dependencies (Monaco, React Flow, tldraw)
23. Add Rollup manual chunks
24. Optimize `electron.vite.config.ts`
25. Remove console.log from production
26. Fix memory leaks (event listeners)
27. Add bundle analyzer

### Phase 4: Developer Experience (Week 5)

**Goal: Make future development safe and fast**

28. Enable TypeScript strict mode
29. Add Husky + lint-staged
30. Add vitest config + coverage
31. Add `.editorconfig`
32. Add `.env.example`
33. Add custom hooks (useDebounce, useLocalStorage, etc.)
34. Create shared component library
35. Document architecture and patterns

---

## 5. EXPECTED IMPACT

| Metric                   | Before                     | After          | Improvement |
| ------------------------ | -------------------------- | -------------- | ----------- |
| Security Vulnerabilities | 4 critical + multiple high | 0              | 100%        |
| Bundle Size (initial)    | ~8MB+                      | ~4MB           | 50%         |
| Startup Time             | ~3-5s                      | ~1-2s          | 60%         |
| Largest Component        | 4,103 lines                | <500 lines     | 88%         |
| IPC Handlers per file    | 2,871 lines                | ~200-300 lines | 90%         |
| Type Safety              | Partial                    | Full           | 100%        |
| Linting                  | Broken                     | Functional     | 100%        |
| Test Files in Prod       | 9 files                    | 0              | 100%        |
| Duplicate Dependencies   | 3 chart, 2 icon            | 1 each         | 67%         |

---

## 6. RISK ASSESSMENT

| Phase                  | Risk Level | Mitigation                                     |
| ---------------------- | ---------- | ---------------------------------------------- |
| Phase 1 (Security)     | **High**   | Changes to IPC and DB require thorough testing |
| Phase 2 (Architecture) | **Medium** | Incremental refactoring, keep tests passing    |
| Phase 3 (Performance)  | **Low**    | Mostly config changes, lazy loading            |
| Phase 4 (DX)           | **Low**    | Config additions, no runtime changes           |

---

## 7. IMPLEMENTATION ORDER

1. **Remove test files** — zero risk, immediate win
2. **Add ESLint config** — zero risk, enables quality gates
3. **Fix migrations** — critical for fresh installs
4. **Fix SQL injection** — security critical
5. **Add error boundaries** — prevents render crashes
6. **Split ipc-handlers.ts** — high value, medium effort
7. **Remove console.log** — low risk, clean output
8. **Fix sandbox** — security, needs testing
9. **Replace eval** — security, needs careful implementation
10. **Fix API key exposure** — security, changes API contract

Continue with remaining phases...
