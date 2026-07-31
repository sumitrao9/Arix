# Arix Project Context & Guidelines

This document provides context on the Arix architecture, technology stack, coding style, and roadmap to help future AI assistants understand the codebase and implement features correctly.

---

## 🛠️ Technology Stack

1. **Framework**: Electron (Main & Preload) + React + TypeScript + Vite.
2. **Database**: Drizzle ORM + Better-SQLite3 (`src/main/db/`).
3. **Styling**: Vanilla CSS for components and tokens (`src/renderer/src/styles/`), structured layouts, responsive resizing, and Glassmorphism aesthetics.
4. **Docking System**: `dockview-react` manages multi-panel dock layout inside `DockLayout.tsx`.

> [!IMPORTANT]
> **Arix is a standalone desktop application (Electron)**. It is NOT a browser extension, web page, or Chrome-only web app. 
> - Always remember that it has full native desktop capabilities (file system, child processes, OS-level encryption).
> - Since it uses a local SQLite database (`better-sqlite3`), running multiple instances will lock the database file and cause startup crash loops. Always kill stray `electron` processes before launching a dev environment.

---

## 📁 Key Directories & Modules

- **`src/main/`**: Main process code.
  - **`agency/`**: Backend agency logic (automation, database, scraping, email engine).
  - **`services/`**: Core logic services (IMAP sync, enrichment, crawler, blacklist, encryption).
- **`src/renderer/src/`**: React application code.
  - **`components/`**: Layout blocks (Topbar, Sidebar, DockLayout, StatusBar, BottomActivityPanel, RightPanel) and shared tools.
  - **`modules/`**: Panel modules corresponding to workspace options (leads, campaigns, email-accounts, discovery, enrichment, automations, settings, jobs, reports).
- **`src/shared/`**: Common types, validation schemas, and IPC channels.

---

## ⚙️ Style & ESLint Conventions

- **Relaxed Styling Checks**: To speed up development, ESLint checks for explicit return types, strict `any` typing, unused imports/variables, and comment syntax are globally relaxed (`off` in `eslint.config.mjs`). Do not re-enable these rules as they cause noise.
- **Syntax/Hooks Checking**: Keep core React Hook dependency rules active. Do not write `setState` directly inside a `useEffect` execution path without checks, to prevent cascading renders.

---

## 🚀 Roadmap for Powerhouse Improvements

When implementing new features, prioritize:

1. **Isolated Browser Sessions**: Utilize the Tab Manager and custom electron session configurations to isolate cookies/proxies per tab.
2. **Unified Email Inbox**: Connect the IMAP syncing backend service with the React UI.
3. **Fuzzy Deduplication**: Utilize SQLite fuzzy queries/Zod validation helper routines to merge duplicate leads.
4. **Flow Automations**: Connect the whiteboard/editor visual tools directly to the job queue database structures.
