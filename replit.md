# Arix

An Electron desktop application with React + TypeScript, built for outreach automation, lead management, and CRM workflows.

## Stack

- **Frontend**: React 19, TypeScript, Vite, Dockview (tabbed layout), Zustand
- **Backend (Electron main)**: SQLite via Drizzle ORM, better-sqlite3, node-pty, IMAP/SMTP via imapflow + nodemailer
- **UI libraries**: Lucide React, Chart.js, Monaco Editor, tldraw, @dnd-kit

## Architecture

- `src/main/` — Electron main process: IPC handlers, DB, job queue, agency services
- `src/renderer/` — React renderer: all UI modules and panels
- `src/preload/` — Electron preload bridge
- `src/shared/` — Shared types (ModuleName, ThemeMode, etc.)

## How to run

### Web preview (Replit)

```bash
npx vite --config vite.web.config.ts
```

Serves the renderer at port 5000. Electron-specific APIs (BrowserView, SQLite) are gracefully stubbed.

### Electron (desktop)

```bash
npm run dev
```

### Build distributables

```bash
npm run build:linux   # .AppImage / .deb
npm run build:mac     # .dmg
npm run build:win     # .exe
```

## Features implemented

1. 🌐 **Browser Session Isolation & Proxy Rotator** — per-tab session configs with proxy host/port/auth
2. 🗄️ **Offline-First Local Sync** — sync store + StatusBar sync/online indicator
3. 📧 **Unified Smart Email Inbox** — all IMAP accounts in one view + AI draft reply generation
4. 🔗 **Visual Automation Builder** — SVG drag-and-drop node canvas with animated flow
5. 📊 **Real-Time Analytics Dashboard** — Chart.js with lead pipeline, email funnel, and outreach KPIs
6. ⚙️ **Smart Job Scheduler & Rate-Limiter** — token-bucket viz, configurable back-off, cron scheduler
7. 🔍 **AI-Driven Lead Deduplication** — fuzzy matching scan with side-by-side merge/dismiss UI
8. 📁 **Centralized Asset & File Manager** — upload zone, category filters, drag-and-drop
9. 🎨 **Premium Themes** — Deep Cosmos, Glassmorphism Pro, Neon Cyberpunk, Nordic, Arctic Light
10. 🔌 **Plugin Marketplace** — installable plugin cards with categories, ratings, download counts

## User preferences

- Keep Electron app structure intact — do not migrate to a web-only framework
- Implement features with real UI logic, not mocked placeholders
