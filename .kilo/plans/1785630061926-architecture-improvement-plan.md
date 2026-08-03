# 15. Architecture Improvement Plan

## Critical Issues

### 1. SQL Injection Vulnerability (Critical)
- **Location**: `src/main/ipc-handlers.ts`, `db:get-aggregates` handler (line 670)
- **Issue**: Raw `whereClause` parameter concatenated into SQL string
- **Fix**: Use parameterized queries or restrict allowed SQL fragments to a whitelist
- **Effort**: 2-4 hours
- **Impact**: Any renderer process can execute arbitrary SQL against the database

### 2. Sandbox Disabled on Main Window (High)
- **Location**: `src/main/index.ts`, line 114 (`sandbox: false`)
- **Issue**: Main renderer window runs without Chromium sandbox
- **Fix**: Enable `sandbox: true` and use preload bridge for all Node.js access
- **Effort**: 1-2 days (requires auditing all renderer → main process communication)
- **Impact**: Renderer process has elevated OS-level access

### 3. No Input Validation on IPC Handlers (High)
- **Location**: `src/main/ipc-handlers.ts` — ~300 handlers
- **Issue**: Most handlers accept `any` type parameters with no validation
- **Fix**: Add Zod validation schemas for all IPC handler inputs
- **Effort**: 3-5 days
- **Impact**: Invalid or malicious data can corrupt the database or crash services

### 4. Webhook Server Security (High)
- **Location**: `src/main/services/webhook-server.ts`
- **Issue**: Listens on `0.0.0.0` with no authentication or rate limiting
- **Fix**: Add HMAC signature verification, rate limiting, and optional TLS
- **Effort**: 1-2 days
- **Impact**: Unauthorized parties can trigger workflows

## High Priority

### 5. Extract God Classes
- **Target**: `ipc-handlers.ts` (~1600 lines), `App.tsx` (~838 lines), `MailEngine` (~796 lines)
- **Action**: Split into domain-specific modules (e.g., `ipc-leads.ts`, `ipc-email.ts`, `ipc-files.ts`)
- **Effort**: 5-10 days
- **Impact**: Improved maintainability, testability, and parallel development

### 6. Add Pagination to List Handlers
- **Target**: `leads:list`, `history:list`, `jobs:list`, `blacklist:list`, etc.
- **Action**: Add `limit` and `offset` parameters to all list handlers
- **Effort**: 2-3 days
- **Impact**: Prevents memory issues with large datasets

### 7. Implement Lazy Loading for Renderer
- **Target**: `src/renderer/src/App.tsx` and all feature modules
- **Action**: Use `React.lazy()` and `Suspense` for feature module imports
- **Effort**: 3-5 days
- **Impact**: Reduced initial bundle size, faster startup

### 8. Fix Dead IPC Channels
- **Target**: Channels defined in `api.ts` but not in `ipc-handlers.ts` (proxy:pool, browser:profiles, dashboard:widgets, vault, directory:watcher, execution:logs, cron:schedules, attachments)
- **Action**: Either implement handlers or remove dead channels from `api.ts`
- **Effort**: 2-3 days
- **Impact**: Clean IPC surface, prevents confusion

### 9. Add Error Boundary to React App
- **Target**: `src/renderer/src/App.tsx`
- **Action**: Wrap the app in an Error Boundary component
- **Effort**: 4-8 hours
- **Impact**: Prevents full app crash from component errors

### 10. Centralize Store Initialization
- **Target**: All files that create `new StoreClass()` instances
- **Action**: Create a singleton `StoreService` that provides a single `electron-store` instance
- **Effort**: 1-2 days
- **Impact**: Consistent configuration access, easier testing

## Medium Priority

### 11. Create AI Service Layer
- **Target**: Scattered AI calls in `email-tone.ts`, `recommendation-engine.ts`, `opportunity-analyzer.ts`, `auto-notes.ts`, `sentiment-analyzer.ts`, `spam-scorer.ts`
- **Action**: Extract AI calls into a dedicated `AIService` with unified provider management, caching, retry logic, and usage tracking
- **Effort**: 3-5 days
- **Impact**: Centralized AI management, easier to add new providers, consistent error handling

### 12. Add Type Safety to IPC Bridge
- **Target**: `src/shared/ipc-channels.ts`, `src/preload/api.ts`, `src/renderer/src/lib/ipc.ts`
- **Action**: Create typed IPC channel definitions with request/response payload types
- **Effort**: 3-5 days
- **Impact**: Compile-time safety for IPC communication, better IDE support

### 13. Implement Repository Pattern
- **Target**: All direct `db.select().from(...)` calls in IPC handlers and services
- **Action**: Create repository classes for each domain (LeadRepository, EmailRepository, etc.)
- **Effort**: 5-10 days
- **Impact**: Separation of concerns, testability, consistent data access patterns

### 14. Add Comprehensive Logging
- **Target**: All services and IPC handlers
- **Action**: Replace `console.error/console.log` with a structured logging service (e.g., `electron-log` is already a dependency)
- **Effort**: 2-3 days
- **Impact**: Better debugging, production monitoring, error tracking

### 15. Remove Unused Code
- **Target**: ~25 dead files, ~20 unused components, ~3 unused packages
- **Action**: Audit and remove dead code (verify with grep and git blame)
- **Effort**: 2-3 days
- **Impact**: Reduced codebase size, improved maintainability

### 16. Fix Magic Values
- **Target**: All hardcoded constants scattered across the codebase
- **Action**: Extract to a centralized `config.ts` or `constants.ts` file
- **Effort**: 1-2 days
- **Impact**: Easier configuration, fewer bugs from magic number changes

### 17. Add Path Traversal Protection for Symlinks
- **Target**: `isSafePath()` in `ipc-handlers.ts`
- **Action**: Add symlink resolution check using `fs.realpathSync()`
- **Effort**: 2-4 hours
- **Impact**: Prevents symlink-based path traversal attacks

### 18. Implement Adaptive Job Queue Polling
- **Target**: `JobQueue.start()` in `job-queue.ts`
- **Action**: Use adaptive polling interval (faster when jobs are queued, slower when idle)
- **Effort**: 1-2 days
- **Impact**: Reduced CPU usage when idle, faster job processing when busy

## Low Priority

### 19. Add Virtual Scrolling to Lists
- **Target**: Lead lists, history lists, job lists
- **Action**: Integrate a virtual scrolling library (e.g., `react-virtual`)
- **Effort**: 2-3 days
- **Impact**: Better performance with large datasets

### 20. Add Bundle Size Analysis
- **Target**: Build process
- **Action**: Add `rollup-plugin-visualizer` or similar to analyze bundle sizes
- **Effort**: 1-2 days
- **Impact**: Identify and optimize large dependencies

### 21. Implement State Selectors in Zustand
- **Target**: All Zustand stores
- **Action**: Use selectors in components to prevent unnecessary re-renders
- **Effort**: 1-2 days
- **Impact**: Improved rendering performance

### 22. Add CI/CD Pipeline
- **Target**: Project root
- **Action**: Create GitHub Actions workflow for type checking, linting, testing, and building
- **Effort**: 1-2 days
- **Impact**: Automated quality gates, faster feedback loop

### 23. Add Monitoring and Error Tracking
- **Target**: Main process and renderer
- **Action**: Integrate Sentry or similar for error tracking, add performance monitoring
- **Effort**: 2-3 days
- **Impact**: Production visibility, faster bug resolution

### 24. Document API Contracts
- **Target**: All IPC channels and preload API methods
- **Action**: Generate TypeScript types from IPC channel definitions
- **Effort**: 2-3 days
- **Impact**: Type-safe IPC communication, better developer experience

## Quick Wins (1-4 hours each)

1. Fix the `Drizzleuest` typo in `webhook-server.ts` line 41
2. Remove commented-out `electron-dl` code from `index.ts`
3. Remove unused `sitemapper` external in `electron.vite.config.ts` if not needed
4. Add `nodeIntegration: false` explicitly to the main window `webPreferences`
5. Extract `isSafePath()` to a shared utility module
6. Extract `EncryptionService` usage pattern to a helper function
7. Add `randomUUID` to a shared utility module
8. Fix duplicate `leads:update` and `leads:delete` in `ALL_CHANNELS` array
9. Remove `@ts-ignore` comments where types can be fixed
10. Add JSDoc comments to all public functions and classes

## Long-term Refactors

### 25. Migrate to a Proper Backend Architecture
- **Goal**: Separate the Electron main process into a clear backend with defined boundaries
- **Action**: Introduce a service container, dependency injection, and clear module boundaries
- **Effort**: 2-4 weeks
- **Impact**: Foundation for testing, scalability, and maintainability

### 26. Implement a Plugin System
- **Goal**: Fully realize the plugin architecture defined in `shared/plugin-api.ts`
- **Action**: Build a complete plugin lifecycle (install, load, activate, deactivate, uninstall) with permission system
- **Effort**: 1-2 weeks
- **Impact**: Extensibility, community ecosystem

### 27. Add AI Agent Framework
- **Goal**: Create a proper AI agent system with tool calling, memory, and planning
- **Action**: Build an AI service layer with agent definitions, tool registry, and conversation management
- **Effort**: 2-3 weeks
- **Impact**: Sophisticated AI-powered features, extensible AI capabilities

### 28. Implement Real-time Collaboration
- **Goal**: Add real-time sync and collaboration features
- **Action**: Add WebSocket server for real-time communication, conflict resolution, and presence
- **Effort**: 2-3 weeks
- **Impact**: Multi-user workflows, team collaboration

### 29. Migrate to a Modular Monorepo
- **Goal**: Split the monolithic codebase into a modular monorepo
- **Action**: Extract shared libraries, service packages, and UI components into separate packages
- **Effort**: 3-4 weeks
- **Impact**: Independent versioning, selective builds, better team ownership

### 30. Add E2E Testing with Playwright
- **Goal**: Comprehensive test coverage for the entire application
- **Action**: Write Playwright E2E tests for all critical user flows, integrate with CI/CD
- **Effort**: 2-4 weeks
- **Impact**: Regression testing, confidence in releases

## Architecture Improvements

### Layer Separation
```
Current:  Renderer → IPC → ipc-handlers.ts → Services → DB
Target:   Renderer → IPC → IPC Router → Service Layer → Repository Layer → DB
```

### Dependency Injection
```
Current:  Services instantiate dependencies directly
Target:   Service Container provides dependencies via constructor injection
```

### Event-Driven Architecture
```
Current:  Direct function calls between services
Target:   Event bus for decoupled service communication
```

### API-First Design
```
Current:  Ad-hoc IPC channels with no contract
Target:   Typed API contracts with automatic validation and documentation
```

## Performance Improvements

1. **Lazy loading** — Code split renderer bundles by feature module
2. **Virtual scrolling** — For all list views (leads, history, jobs, etc.)
3. **Query caching** — Cache frequent DB queries with TTL
4. **AI response caching** — Cache AI API responses for similar inputs
5. **Adaptive polling** — Job queue polling interval based on activity
6. **Connection pooling** — Reuse IMAP/SMTP connections across sync cycles
7. **Database indexing** — Add indexes for frequently queried columns
8. **Bundle optimization** — Tree-shake unused dependencies, compress assets

## Security Improvements

1. **Fix SQL injection** — Parameterized queries in `db:get-aggregates`
2. **Enable sandbox** — `sandbox: true` on main window
3. **Add input validation** — Zod schemas for all IPC handler inputs
4. **Webhook authentication** — HMAC signature verification for webhooks
5. **Rate limiting** — Rate limit webhook endpoints and IPC handlers
6. **TLS for webhooks** — HTTPS support for webhook server
7. **Permission system** — Granular permissions for plugins and features
8. **Audit logging** — Log all security-sensitive operations

## Developer Experience Improvements

1. **Add tests** — Unit tests for services, integration tests for IPC handlers
2. **Add linting for renderer** — ESLint config for renderer process
3. **Add type checking for preload** — Proper `.d.ts` for preload bridge
4. **Add bundle analysis** — Visualize bundle sizes in build output
5. **Add documentation** — JSDoc for all public APIs, architecture docs
6. **Add CI/CD** — Automated type checking, linting, testing, building
7. **Add monitoring** — Error tracking, performance monitoring, usage analytics
8. **Add dependency updates** — Automated dependency update process
