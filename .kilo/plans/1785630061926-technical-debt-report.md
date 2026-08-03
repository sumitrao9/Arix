# 14. Technical Debt Report

## Technical Debt Categories

### 1. Architecture Debt

#### No Layered Architecture
- The main process has no clear separation between IPC, service, and data access layers
- `ipc-handlers.ts` directly imports and uses the database, services, and utilities
- No repository pattern or data access abstraction
- No dependency injection — services are instantiated inline

#### No API Contract
- IPC channels are defined as string constants in `ipc-channels.ts` but many channels have no corresponding handler
- No TypeScript types for IPC request/response payloads
- The `api.ts` preload file defines method signatures but they don't match the actual handlers
- No OpenAPI/Swagger-style contract definition

#### No Error Boundary
- No global error boundary in the React application
- Individual IPC handlers catch errors but return generic error objects
- No error logging service — errors are only `console.error()`'d
- No crash recovery mechanism

#### No Testing Infrastructure
- `vitest` is in devDependencies but no test files exist in the source tree (only `test-*.ts` files in `db/` which appear to be manual test scripts)
- No unit tests for services, IPC handlers, or components
- No integration tests
- No E2E tests (Playwright is in devDependencies but no test files found)

### 2. Code Quality Debt

#### God Classes
- `ipc-handlers.ts` (~1600 lines) — all IPC handlers in one file
- `App.tsx` (~838 lines) — entire application UI
- `MailEngine` (~796 lines) — all email operations
- `schema.ts` (~867 lines) — all database tables
- `workflow-engine.ts` (~1029 lines) — all workflow logic

#### Type Safety Gaps
- Extensive use of `any` type throughout the codebase
- `@ts-ignore` used in ~20+ places to suppress type errors
- `// @ts-ignore` in `index.ts` for `global.jobQueue`, `global.workflowEngine`, `global.webhookServer`, `global.mailEngine`, `global.imapIdleDaemon`
- No TypeScript interfaces for IPC request/response payloads
- `preload/api.ts` methods accept `any` for many parameters

#### Magic Values
- 50+ hardcoded constants scattered across the codebase
- No centralized configuration file for application settings
- Magic strings for localStorage keys, electron-store keys, and IPC channels
- Magic colors, numbers, and durations

#### Duplication
- `Store` initialization pattern duplicated 7+ times
- `EncryptionService` usage pattern duplicated across services
- `randomUUID` import duplicated across many files
- Error handling pattern (try/catch + console.error + return error object) duplicated in all IPC handlers

### 3. Security Debt

#### SQL Injection
- **CRITICAL**: `db:get-aggregates` handler concatenates raw `whereClause` into SQL (line 670 of `ipc-handlers.ts`)
- This allows any renderer process to execute arbitrary SQL against the database

#### Sandbox Disabled
- `sandbox: false` on the main BrowserWindow (line 114 of `index.ts`)
- This removes the Chromium sandbox, giving the renderer process more OS-level access
- While `nodeIntegration: false` is set for tab views, the main renderer has no explicit `nodeIntegration` setting

#### No Input Validation
- Most IPC handlers have no input validation — raw data passed directly to DB queries
- Only `jobSchema` and `leadSchema` use Zod validation
- No validation on file paths, URLs, email addresses, or user input in most handlers

#### Webhook Server Security
- Webhook server listens on `0.0.0.0` — accessible from all network interfaces
- No authentication on incoming webhook requests
- No rate limiting on webhook endpoints
- No HTTPS/TLS support

### 4. Performance Debt

#### No Lazy Loading
- All renderer components are imported eagerly — no code splitting or lazy loading
- All CSS files are loaded synchronously on initial render
- No dynamic imports for feature modules

#### Synchronous Operations
- All SQLite queries are synchronous (better-sqlite3 default)
- File system operations use synchronous APIs (`readdirSync`, `readFileSync`, `writeFileSync`)
- DNS lookups in `leads:validateEmails` are sequential, not parallel

#### No Caching
- No response caching for AI API calls
- No query result caching for database queries
- No HTTP response caching for external API calls
- Health check caching is the only caching mechanism (1-hour TTL)

#### No Pagination
- `leads:list` returns all leads at once — no pagination or virtual scrolling
- `history:list` returns 100 results hardcoded — no configurable limit
- `db:get-aggregates` returns up to 100 rows hardcoded — no configurable limit

### 5. Maintainability Debt

#### No Documentation
- No JSDoc comments on any public functions or classes
- No API documentation
- No architecture documentation (this report is the first)
- No inline comments explaining complex logic

#### No Consistent Patterns
- Some services use class-based patterns, others use function-based patterns
- Some use EventEmitter, others use callback patterns
- No consistent error handling strategy
- No consistent logging strategy

#### No Repository Pattern
- Database access is scattered across IPC handlers and services
- No centralized data access layer
- No query builder abstraction
- No migration management beyond drizzle-kit

#### No Configuration Management
- All configuration is stored in `electron-store` as key-value pairs
- No schema validation for configuration
- No configuration versioning
- No environment-specific configuration (dev/staging/prod)

### 6. Dependency Debt

#### Large Dependency Tree
- 72 production dependencies, 18 dev dependencies
- Many dependencies are heavy (Monaco editor, dockview-react, tldraw, xterm, @xyflow/react)
- No bundle size analysis or optimization

#### Outdated Dependencies
- `electron` 32.2.0 — may not be the latest stable
- No `npm audit` or dependency update process documented
- `@electron-toolkit/*` packages are relatively new and may have breaking changes

#### Missing Dependencies
- No testing framework integration (vitest is installed but no tests)
- No linting for the renderer process (ESLint config only covers main process)
- No type checking for the preload bridge (`.d.ts` file is minimal)

### 7. Feature Debt

#### Incomplete Features
- 15 features from the 100-missing-features.md are not implemented
- Many features have partial implementations (e.g., column customization, bulk tag management)
- AI features are embedded in business logic rather than having a dedicated AI service layer

#### Unused Features
- Many IPC channels and services exist with no corresponding UI
- Many DB tables have no corresponding UI or service
- Many shared components exist but are not wired to any feature

#### Experimental Features
- `headless-mode.ts` — headless browser mode, may not be fully functional
- `fingerprint-randomizer.ts` — browser fingerprint randomization, may have limited effectiveness
- `captcha-solver.ts` — CAPTCHA solving, likely requires external service integration

### 8. Infrastructure Debt

#### No CI/CD Pipeline
- No GitHub Actions, GitLab CI, or other CI/CD configuration
- No automated testing in the build process
- No automated security scanning
- No automated dependency updates

#### No Monitoring
- No error tracking or reporting (Sentry, etc.)
- No performance monitoring
- No usage analytics
- No crash reporting

#### No Build Optimization
- No code splitting or lazy loading
- No tree shaking configuration
- No bundle analysis
- No compression or minification beyond Vite defaults

## Technical Debt Summary

| Category | Severity | Items |
|----------|----------|-------|
| Architecture Debt | High | No layered architecture, no API contract, no error boundary, no testing |
| Code Quality Debt | High | God classes, type safety gaps, magic values, duplication |
| Security Debt | Critical | SQL injection, sandbox disabled, no input validation, webhook security |
| Performance Debt | Medium | No lazy loading, synchronous ops, no caching, no pagination |
| Maintainability Debt | Medium | No documentation, no consistent patterns, no repository pattern |
| Dependency Debt | Medium | Large dependency tree, outdated deps, missing test deps |
| Feature Debt | Medium | 15 incomplete features, unused features, experimental features |
| Infrastructure Debt | Medium | No CI/CD, no monitoring, no build optimization |
