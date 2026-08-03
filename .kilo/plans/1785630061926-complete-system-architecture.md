# 1. Complete System Architecture

## Overview

ARIX is an Electron desktop application ("Personal OS") that integrates email outreach, lead CRM, web browsing, automation workflows, and AI-powered intelligence into a single dockable workspace. It is built with React 19, TypeScript 5.9, and uses better-sqlite3 with Drizzle ORM for persistence.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Electron App                            │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Main Process │  │  Preload     │  │  Renderer Process    │  │
│  │  (Node.js)   │  │  (Bridge)    │  │  (React 19 SPA)      │  │
│  │              │  │              │  │                        │  │
│  │  - IPC Handlers│ │  - contextBridge│ │  - Zustand Stores    │  │
│  │  - Services   │  │  - api.ts    │  │  - React Components  │  │
│  │  - DB Client  │  │  - Types     │  │  - Layout/Dock       │  │
│  │  - MailEngine │  │              │  │  - Modules           │  │
│  │  - JobQueue   │  │              │  │  - UI Controls       │  │
│  │  - TabManager │  │              │  │                        │  │
│  │  - Workspace  │  │              │  │                        │  │
│  │  - Session    │  │              │  │                        │  │
│  └──────┬───────┘  └──────┬───────┘  └───────────┬──────────┘  │
│         │                 │                        │             │
│         │    IPC (invoke/ │    IPC (send/on)      │             │
│         │    handle/send) │                        │             │
│         │                 │                        │             │
│  ┌──────▼─────────────────▼──────────────────────────────────┐  │
│  │                    SQLite Database (better-sqlite3)       │  │
│  │                    + Drizzle ORM Migrations               │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              External Services/APIs                       │  │
│  │  - OpenRouter/OpenAI (AI)  - Google OAuth  - Outlook OAuth│  │
│  │  - IMAP/SMTP (Email)       - Webhook Server (HTTP)       │  │
│  │  - Node-pty (Terminal)     - Electron Session (Browser)   │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Core Layers

### UI Layer
- **Purpose**: Render the desktop application interface
- **Responsibilities**: Layout management, module rendering, user interaction, theme/style, panel docking
- **Files**: `src/renderer/src/components/`, `src/renderer/src/modules/`, `src/renderer/src/styles/`
- **State**: Zustand stores (`ui.store.ts`, `workspace.store.ts`, `search.store.ts`, etc.)
- **Framework**: React 19 with Radix UI primitives, Lucide icons, dockview-react for panel layout

### Business Logic Layer
- **Purpose**: Core application logic — lead management, email campaigns, automation rules
- **Responsibilities**: Lead scoring, deduplication, enrichment, automation execution, workflow processing
- **Files**: `src/main/services/automation.ts`, `src/main/services/decision-engine.ts`, `src/main/services/scoring-engine.ts`, `src/main/services/opportunity-analyzer.ts`, `src/main/services/recommendation-engine.ts`
- **Data**: SQLite via Drizzle ORM

### Service Layer
- **Purpose**: Abstracted services for email, file, browser, terminal, etc.
- **Responsibilities**: Email sending/receiving (MailEngine), browser tab management (TabManager), workspace management, session management, file operations
- **Files**: `src/main/services/mail-engine.ts`, `src/main/tab-manager.ts`, `src/main/workspace-manager.ts`, `src/main/session-manager.ts`

### AI Layer
- **Purpose**: AI-powered features — tone analysis, recommendations, opportunity finding
- **Responsibilities**: Email tone analysis, lead scoring recommendations, proposal generation, auto-note generation
- **Files**: `src/main/services/email-tone.ts`, `src/main/services/recommendation-engine.ts`, `src/main/services/opportunity-analyzer.ts`, `src/main/services/auto-notes.ts`
- **Providers**: OpenRouter, OpenAI (via API keys stored in electron-store)

### Automation Layer
- **Purpose**: Workflow execution, job scheduling, drip campaigns
- **Responsibilities**: Workflow engine execution, job queue processing, scheduled sends, webhook handling
- **Files**: `src/main/services/workflow-engine.ts`, `src/main/job-queue.ts`, `src/main/services/scheduled-send.ts`, `src/main/services/webhook-server.ts`

### Storage Layer
- **Purpose**: Persistent data storage
- **Responsibilities**: SQLite database operations, Drizzle ORM schema/migrations, electron-store for app config
- **Files**: `src/main/db/schema.ts`, `src/main/db/client.ts`, `src/main/db/migrate.ts`, `src/main/db/*.sql`

### System Layer
- **Purpose**: OS-level integration
- **Responsibilities**: Window management, tray icon, global shortcuts, file system access, system stats
- **Files**: `src/main/index.ts`, `src/main/ipc-handlers.ts`, `src/main/terminal-manager.ts`

### Infrastructure Layer
- **Purpose**: Build, deploy, and development tooling
- **Files**: `electron-vite.config.ts`, `vite.web.config.ts`, `electron-builder.yml`, `tsconfig*.json`, `eslint.config.mjs`, `.prettierrc.yaml`

### Security Layer
- **Purpose**: App lock, credential encryption, path validation, IPC safety
- **Responsibilities**: PIN-based app lock, encrypted credential storage, path traversal prevention, safe IPC channel registration
- **Files**: `src/main/services/app-lock.ts`, `src/main/services/encryption.ts`, `src/main/ipc-handlers.ts` (isSafePath)

### Communication Layer
- **Purpose**: IPC between main and renderer processes
- **Responsibilities**: Channel definitions, type-safe IPC bridge, preload API exposure
- **Files**: `src/shared/ipc-channels.ts`, `src/preload/api.ts`, `src/preload/index.ts`, `src/renderer/src/lib/ipc.ts`

## Data Flow Summary

```
User Input (Renderer)
  → Zustand Store Update (UI State)
  → IPC invoke/send (preload bridge)
  → ipcMain.handle/on (Main Process)
  → Service/Business Logic
  → SQLite DB (Drizzle ORM)
  → External APIs (OpenAI, Google, IMAP, etc.)
  → Response back through IPC
  → Zustand Store Update
  → React Re-render
```
