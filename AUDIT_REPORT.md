# ARIX Codebase Audit Report

**Date:** 2026-08-02  
**Scope:** Dependencies, Configuration, Build System  
**Project:** Arix v2.0.0 (Electron + TypeScript + React)

---

## 1. EXECUTIVE SUMMARY

| Metric                   | Value                                 |
| ------------------------ | ------------------------------------- |
| Total Dependencies       | 64 (27 prod, 37 dev)                  |
| node_modules Size        | **787 MB**                            |
| Security Vulnerabilities | **4 moderate** (devDependencies only) |
| Outdated Packages        | 0                                     |
| Missing Config Files     | ESLint, .env, .editorconfig, Husky    |
| TypeScript Strict Mode   | **Disabled**                          |

---

## 2. DEPENDENCY HEALTH

### 2.1 Security Vulnerabilities

- **4 moderate severity** vulnerabilities found in devDependencies via `npm audit`
- All are in `esbuild <=0.24.2` (transitive dependency through `drizzle-kit` -> `@esbuild-kit`)
- Advisory: [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) - Dev server allows arbitrary request origins
- **Production dependencies:** 0 vulnerabilities
- **Fix:** `npm audit fix --force` (requires breaking drizzle-kit downgrade to 0.18.1)

### 2.2 Outdated Dependencies

- `npm outdated` returned **no results** — all packages are at their latest versions
- This is excellent maintenance hygiene

### 2.3 Bundle Size Concerns (Heavy Dependencies)

| Package                                     | Estimated Bundle Impact | Notes                                  |
| ------------------------------------------- | ----------------------- | -------------------------------------- |
| `tldraw`                                    | ~500KB+                 | Very heavy whiteboard/editor library   |
| `@monaco-editor/react`                      | ~2MB+                   | Bundles entire Monaco Editor           |
| `@xyflow/react`                             | ~300KB+                 | React Flow graph library               |
| `chart.js` + `react-chartjs-2` + `recharts` | ~600KB+ combined        | **Three** charting libraries           |
| `googleapis`                                | ~1MB+                   | Full Google API client                 |
| `motion`                                    | ~200KB+                 | Framer Motion successor                |
| `@xterm/xterm`                              | ~200KB+                 | Terminal emulator                      |
| `dockview-react`                            | ~300KB+                 | IDE-like dock layout                   |
| `better-sqlite3` + `node-pty`               | +20MB native            | Native modules increase installer size |

### 2.4 Duplicate Functionality

**Charting (Critical Bloat):**

- `chart.js` (core)
- `react-chartjs-2` (React wrapper)
- `recharts` (completely separate library)
- **Recommendation:** Pick ONE. Recharts is React-native and composable; chart.js is more flexible but requires wrapper.

**Icons:**

- `@heroicons/react` (outline/solid)
- `lucide-react` (similar outline style)
- **Recommendation:** Consolidate to `lucide-react` alone (more consistent API, tree-shakeable).

**Color Pickers:**

- `react-colorful` (lightweight)
- `@types/react-color` (types for `react-color` which is NOT installed)
- **Recommendation:** Remove `@types/react-color` — dead dependency.

**State Management:**

- `zustand` (already minimal)
- No duplicate state libs detected

---

## 3. BUILD SYSTEM CONFIGURATION

### 3.1 electron.vite.config.ts (`electron.vite.config.ts`)

**Status:** ✅ Present and functional

**Strengths:**

- Uses `electron-vite` v5 with Vite v8
- Proper path aliasing for renderer
- Pre-bundles core React/Zustand/lucide deps to prevent mid-session reloads

**Issues:**

- Only externalizes `sitemapper` in main process
- Heavy renderer deps (`@monaco-editor/react`, `@xyflow/react`, `tldraw`, `chart.js`, `recharts`) are **NOT** in `optimizeDeps.include`, causing cold-start lag
- No `build.rollupOptions.output.manualChunks` for code splitting
- No bundle analyzer plugin (`rollup-plugin-visualizer`)

### 3.2 electron-builder.yml

**Status:** ⚠️ Has gaps

**Issues:**

- `asarUnpack: resources/**` — but `resources` directory is not listed in `files` glob, and `src/*` is excluded. If `resources/` exists at project root, it may not be packaged correctly.
- `build/entitlements.mac.plist` referenced for macOS but not verified to exist
- `npmRebuild: false` — safe for CI but may fail on niche Windows ARM or Linux musl targets without prebuilt binaries
- `publish.url` points to `https://example.com/auto-updates` (placeholder — will cause update check failures in production)

### 3.3 Missing Build Configs

- No `.npmrc` (should pin registry or configure electron mirrors for China/CI)
- No `vitest.config.ts` (vitest is installed but may use defaults)
- No `drizzle.config.ts` (drizzle-kit uses CLI args or defaults)

---

## 4. TYPESCRIPT CONFIGURATION

### 4.1 tsconfig.json

```json
{ "files": [], "references": ["./tsconfig.node.json", "./tsconfig.web.json"] }
```

**Status:** ✅ Valid project references setup

### 4.2 tsconfig.node.json

**Issues:**

- `"noUnusedLocals": false` — allows dead code in main/preload
- `"noUnusedParameters": false` — allows unused function params
- No `"strict": true` — missing strict null checks, exact optional property types, etc.

### 4.3 tsconfig.web.json

**Issues:**

- `"noUnusedLocals": false` and `"noUnusedParameters": false` — same as above
- Includes `"src/preload/*.d.ts"` — **incorrect scope**. Preload type definitions should not be compiled into the renderer config; they belong in the node config.
- `"jsx": "react-jsx"` — redundant if base config already sets it (likely does via `@electron-toolkit/tsconfig`)

### 4.4 Type Declaration Files

- `src/renderer/src/env.d.ts` exists with `/// <reference types="vite/client" />` ✅
- No root-level `vite-env.d.ts` (not required, but convention in Vite projects)
- No custom type augmentation for `import.meta.env`

---

## 5. LINTING & FORMATTING

### 5.1 ESLint

**Status:** ❌ **MISSING CONFIGURATION**

- `eslint` v10.8.0 is installed in devDependencies
- `package.json` has `"lint": "eslint --cache ."`
- **No eslint config file found** (`eslint.config.js`, `.eslintrc.json`, `.eslintrc.cjs`)
- **Result:** `npm run lint` will either fail with "No ESLint configuration found" or use non-existent defaults
- **Impact:** CI/CD linting is broken; code quality gates do not exist

### 5.2 Prettier

**Status:** ✅ Configured via `.prettierrc.yaml`

```yaml
singleQuote: true
semi: false
printWidth: 100
trailingComma: none
```

**Issues:**

- `.prettierignore` references `pnpm-lock.yaml` — **stale reference** (project uses npm with `package-lock.json`)
- No `.prettierignore` entry for `node_modules` (not strictly needed but convention)

---

## 6. MISSING CONFIGURATIONS

| Config                  | Status     | Impact                                                            |
| ----------------------- | ---------- | ----------------------------------------------------------------- |
| `.env` / `.env.example` | ❌ Missing | No environment variable documentation; secrets management unclear |
| `eslint.config.js`      | ❌ Missing | Lint script is broken                                             |
| `.editorconfig`         | ❌ Missing | Inconsistent editor settings across contributors                  |
| `vitest.config.ts`      | ❌ Missing | Vitest uses defaults; no coverage config                          |
| `drizzle.config.ts`     | ❌ Missing | Drizzle Kit uses CLI args only                                    |
| `.npmrc`                | ❌ Missing | No electron binary mirror for slow networks                       |
| `husky` + `lint-staged` | ❌ Missing | No pre-commit quality gates                                       |

---

## 7. PACKAGE MANAGER & LOCK FILES

- **Package Manager:** npm (`package-lock.json` present)
- **Lock File Size:** Not measured, but with 787MB `node_modules`, lock file is likely substantial
- **Inconsistency:** `.prettierignore` still references `pnpm-lock.yaml` (stale from possible earlier pnpm usage)

---

## 8. NATIVE MODULES & BINARY SIZE

| Module           | Purpose                           | Risk                                                                          |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------------- |
| `better-sqlite3` | SQLite database                   | Requires rebuild on Electron version change; `electron-rebuild` script exists |
| `node-pty`       | Pseudo-terminal for terminal view | Requires rebuild; platform-specific binaries                                  |
| `@xterm/xterm`   | Terminal emulator UI              | Pure JS, no native risk                                                       |

**Note:** `electron-rebuild` script exists (`"rebuild": "electron-rebuild -f -w better-sqlite3"`) but only rebuilds `better-sqlite3`, not `node-pty`. This could cause runtime crashes if `node-pty` is used without rebuild after Electron upgrades.

---

## 9. RECOMMENDATIONS

### Priority 1 (Critical — Fix Immediately)

1. **Add ESLint configuration**
   - Create `eslint.config.js` using `@electron-toolkit/eslint-config-ts` + `@electron-toolkit/eslint-config-prettier`
   - Without this, `npm run lint` is non-functional

2. **Fix security vulnerability**
   - Run `npm audit fix` or pin `drizzle-kit` to a version with fixed esbuild
   - Or add `overrides` in package.json to force esbuild >=0.24.2

3. **Consolidate charting libraries**
   - Remove `chart.js` and `react-chartjs-2`, keep `recharts` (or vice versa)
   - Estimated savings: ~300-400KB

4. **Remove dead type dependency**
   - Delete `@types/react-color` — `react-color` is not installed

### Priority 2 (High — Fix This Sprint)

5. **Consolidate icon libraries**
   - Remove `@heroicons/react`, keep `lucide-react`
   - Estimated savings: ~50KB

6. **Fix TypeScript strictness**
   - Enable `"strict": true` in both tsconfigs
   - Re-enable `noUnusedLocals` and `noUnusedParameters` after cleanup
   - Remove `src/preload/*.d.ts` from `tsconfig.web.json`

7. **Fix electron-builder.yml**
   - Verify `resources/` directory packaging or remove `asarUnpack` entry
   - Update `publish.url` from `example.com` to real endpoint
   - Consider adding `node-pty` to `electron-rebuild` script

8. **Add `.env.example`**
   - Document required environment variables (SMTP creds, API keys, etc.)
   - Add `dotenv` or `electron-store` based env loading if not present

### Priority 3 (Medium — Technical Debt)

9. **Add bundle analysis**
   - Install `rollup-plugin-visualizer` for renderer
   - Identify and lazy-load heavy routes (`tldraw`, `@monaco-editor/react`, `@xyflow/react`)

10. **Add `.editorconfig`**
    - Enforce consistent indentation, line endings, charset

11. **Add `vitest.config.ts`**
    - Configure coverage thresholds and test environment

12. **Add `husky` + `lint-staged`**
    - Run `typecheck`, `lint`, `prettier` on staged files

13. **Update `.prettierignore`**
    - Remove `pnpm-lock.yaml` reference
    - Add `node_modules` (convention)

14. **Lazy-load heavy renderer dependencies**
    - `tldraw`, `@monaco-editor/react`, `@xyflow/react`, `chart.js`/`recharts` should be dynamically imported when their views mount

### Priority 4 (Low — Nice to Have)

15. **Add `.npmrc`**
    - Configure `electron_mirror` for faster CI downloads

16. **Add `drizzle.config.ts`**
    - Move drizzle-kit config from CLI args to file

17. **Consider `@types/` cleanup**
    - Verify all `@types/*` packages match installed libraries
    - Add missing types: `cheerio`, `imapflow`, `simple-git`, `ws`, `sitemapper`

---

## 10. DEPENDENCY CONSOLIDATION SUMMARY

| Action                      | Package(s)                    | Savings                    |
| --------------------------- | ----------------------------- | -------------------------- |
| Remove                      | `chart.js`, `react-chartjs-2` | ~300KB                     |
| Remove                      | `@heroicons/react`            | ~50KB                      |
| Remove                      | `@types/react-color`          | ~0KB (dead)                |
| Lazy-load                   | `tldraw`                      | ~500KB from initial bundle |
| Lazy-load                   | `@monaco-editor/react`        | ~2MB from initial bundle   |
| Lazy-load                   | `@xyflow/react`               | ~300KB from initial bundle |
| **Total Potential Savings** |                               | **~3MB+ bundle reduction** |

---

## 11. ARCHITECTURE NOTES

- **State Management:** Zustand (minimal, good)
- **UI Primitives:** Radix UI + custom shadcn-style components (good accessibility)
- **Build Tooling:** electron-vite is well-chosen for Electron + Vite
- **Database:** Drizzle ORM + better-sqlite3 (solid choice for local-first)
- **Email:** nodemailer + imapflow + googleapis (comprehensive but heavy)

---

_Report generated by automated codebase audit._
