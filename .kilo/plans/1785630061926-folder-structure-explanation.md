# 2. Folder Structure Explanation

## Root Directory

```
C:\Ownbuilt\Arix\
├── src/                          # Source code
│   ├── main/                     # Electron Main Process
│   │   ├── index.ts              # App entry point, window creation, lifecycle
│   │   ├── ipc-handlers.ts       # All IPC handler registrations (~300 channels)
│   │   ├── tab-manager.ts        # Browser tab management (WebContentsView)
│   │   ├── session-manager.ts    # Electron session management (profiles, proxy)
│   │   ├── workspace-manager.ts  # Workspace save/load
│   │   ├── plugin-registry.ts    # Plugin discovery and loading
│   │   ├── extension-loader.ts   # Unpacked Chrome extension loading
│   │   ├── pageScraper.js        # Browser page scraping scripts
│   │   ├── job-queue.ts          # Background job queue with DB persistence
│   │   ├── terminal-manager.ts   # Terminal (node-pty) management
│   │   ├── verify-all.ts         # Verification utility
│   │   ├── db/                   # Database layer
│   │   │   ├── schema.ts         # Drizzle ORM schema (867 lines, 50+ tables)
│   │   │   ├── client.ts         # SQLite connection + Drizzle setup
│   │   │   ├── migrate.ts        # Standalone migration runner
│   │   │   └── test-*.ts         # Test files for various services
│   │   └── services/             # Business logic services (~120 files)
│   │       ├── mail-engine.ts    # Consolidated email service (MailEngine)
│   │       ├── email-*.ts        # Email features (tracking, bounces, sequences, etc.)
│   │       ├── providers/        # Email provider implementations
│   │       │   ├── provider-base.ts    # Abstract base class
│   │       │   ├── gmail-provider.ts   # Gmail OAuth + IMAP/SMTP
│   │       │   ├── outlook-provider.ts # Outlook OAuth + Graph API
│   │       │   └── imap-smtp-provider.ts # Generic IMAP/SMTP
│   │       ├── workflow-engine.ts    # Workflow execution engine
│   │       ├── webhook-server.ts     # HTTP webhook server
│   │       ├── automation.ts         # Automation/drip campaign logic
│   │       ├── enricher.ts           # Lead enrichment (deep scan, website analysis)
│   │       ├── dedupe.ts             # Lead deduplication
│   │       ├── dedupe.worker.ts      # Worker thread dedupe
│   │       ├── dedupe-pool.ts        # Dedupe worker pool
│   │       ├── scoring-engine.ts     # Lead scoring engine
│   │       ├── scoring.ts            # Scoring utilities
│   │       ├── decision-engine.ts    # Action decision engine
│   │       ├── recommendation-engine.ts # AI-powered recommendations
│   │       ├── opportunity-analyzer.ts  # Opportunity analysis
│   │       ├── business-analyzer.ts     # Business profile analysis
│   │       ├── technology-analyzer.ts   # Tech stack detection
│   │       ├── website-analyzer.ts      # Website analysis
│   │       ├── sentiment-analyzer.ts    # Sentiment analysis
│   │       ├── spam-scorer.ts           # Spam scoring
│   │       ├── sender-reputation.ts     # Sender reputation checking
│   │       ├── email-tone.ts            # Email tone analysis
│   │       ├── email-templates.ts       # Template management
│   │       ├── email-sequences.ts       # Email sequence management
│   │       ├── email-signatures.ts      # Signature management
│   │       ├── email-folders.ts         # IMAP folder management
│   │       ├── email-bounces.ts         # Bounce handling
│   │       ├── email-unsubscribes.ts    # Unsubscribe management
│   │       ├── email-tracking.ts        # Open/click tracking
│   │       ├── email-verification.ts    # Email verification
│   │       ├── email-account-manager.ts # Email account CRUD
│   │       ├── auto-responder.ts        # Auto-responder rules
│   │       ├── scheduled-send.ts        # Scheduled send queue
│   │       ├── draft-recovery.ts        # Draft auto-save/recovery
│   │       ├── read-receipts.ts         # Read receipt handling
│   │       ├── template-analytics.ts    # Template performance analytics
│   │       ├── retry.ts                 # Retry logic with exponential backoff
│   │       ├── rate-limiter.ts          # Rate limiting
│   │       ├── proxy-rotation.ts        # Proxy rotation
│   │       ├── proxy-health-monitor.ts  # Proxy health checking
│   │       ├── cookie-manager.ts        # Cookie management
│   │       ├── screenshot.ts            # Screenshot service
│   │       ├── screenshot-diff.ts       # Screenshot diff comparison
│   │       ├── scraper-template.ts      # Scraper templates
│   │       ├── scraper-validation.ts    # Scraper validation
│   │       ├── captcha-solver.ts        # CAPTCHA solving
│   │       ├── fingerprint-randomizer.ts # Browser fingerprint randomization
│   │       ├── adblock.ts               # Ad blocking
│   │       ├── blacklist.ts             # Blacklist management
│   │       ├── git.ts                   # Git integration
│   │       ├── backup.ts                # Database backup
│   │       ├── health.ts                # Website health checking
│   │       ├── connector.ts             # Generic connector
│   │       ├── crm-sync-service.ts      # CRM sync
│   │       ├── slack-notifier.ts        # Slack notifications
│   │       ├── tracking-service.ts      # Tracking service
│   │       ├── directory-watcher.ts     # File system watcher
│   │       ├── deep-scan.ts             # Deep web scanning
│   │       ├── crawler.ts               # Web crawler
│   │       ├── external-webhook-service.ts # External webhooks
│   │       ├── normalize-business.ts    # Business data normalization
│   │       ├── headless-mode.ts         # Headless browser mode
│   │       ├── app-lock.ts              # App lock/PIN service
│   │       ├── encryption.ts            # Credential encryption (safeStorage)
│   │       ├── oauth/                   # OAuth flows
│   │       │   ├── google.ts            # Google OAuth
│   │       │   └── outlook.ts           # Outlook OAuth
│   │       └── plugin-registry.ts       # Plugin registry service
│   ├── preload/                    # Electron Preload Scripts
│   │   ├── index.ts               # Preload entry point (contextBridge)
│   │   ├── api.ts                 # Exposed API methods (arixApi)
│   │   └── index.d.ts             # Type declarations
│   ├── shared/                     # Shared code (main + renderer)
│   │   ├── types.ts               # Shared TypeScript types
│   │   ├── ipc-channels.ts        # Centralized IPC channel constants
│   │   ├── validation.ts          # Zod validation schemas
│   │   └── plugin-api.ts          # Plugin API types
│   └── renderer/                   # React Renderer Process
│       ├── index.html             # HTML entry point
│       ├── src/
│       │   ├── main.tsx           # React entry point
│       │   ├── App.tsx            # Main React component (~838 lines)
│       │   ├── env.d.ts           # Vite env types
│       │   ├── styles/            # CSS stylesheets
│       │   │   ├── globals.css
│       │   │   ├── components.css
│       │   │   ├── tokens.css
│       │   │   ├── typography.css
│       │   │   ├── dockview-theme.css
│       │   │   ├── responsive-grid.css
│       │   │   ├── adaptive-spacing.css
│       │   │   └── accessibility.css
│       │   ├── stores/            # Zustand state stores
│       │   │   ├── ui.store.ts
│       │   │   ├── workspace.store.ts
│       │   │   ├── widgets.store.ts
│       │   │   ├── sync.store.ts
│       │   │   ├── search.store.ts
│       │   │   └── download.store.ts
│       │   ├── components/        # React components
│       │   │   ├── layout/        # Layout components (Sidebar, Topbar, etc.)
│       │   │   ├── shared/        # Shared components (Omnibox, QuickOpen, etc.)
│       │   │   ├── ui/            # UI primitives (Button, Card, Input, etc.)
│       │   │   ├── EditorView.tsx
│       │   │   ├── TerminalView.tsx
│       │   │   ├── WhiteboardView.tsx
│       │   │   └── Versions.tsx
│       │   ├── modules/           # Feature modules
│       │   │   ├── dashboard/     # Dashboard panel + widgets
│       │   │   ├── leads/         # Lead management panel
│       │   │   ├── browser/       # Browser panel (tabs, cookies, etc.)
│       │   │   ├── campaigns/     # Email campaigns
│       │   │   ├── dedupe/        # Deduplication panel
│       │   │   ├── automations/   # Automation panel
│       │   │   ├── enrichment/    # Enrichment panel
│       │   │   ├── files/         # File explorer panel
│       │   │   ├── notes/         # Notes panel
│       │   │   ├── settings/      # Settings panel
│       │   │   ├── search/        # Search panel
│       │   │   ├── jobs/          # Jobs panel
│       │   │   ├── reports/       # Reports panel
│       │   │   ├── email-accounts/ # Email accounts panel
│       │   │   ├── plugins/       # Plugin marketplace
│       │   │   ├── git/           # Git panel
│       │   │   ├── downloads/     # Download manager
│       │   │   ├── professional/  # Professional tools
│       │   │   ├── discovery/     # Discovery panel
│       │   │   ├── assets/        # Asset manager
│       │   │   ├── feedback/      # Feedback components
│       │   │   └── ab-campaigns/  # A/B test campaigns (if exists)
│       │   ├── hooks/             # Custom React hooks
│       │   │   └── useKeyboard.ts
│       │   └── lib/               # Utility libraries
│       │       └── ipc.ts         # IPC client wrapper
│       └── styles/                # Additional styles
├── drizzle/                       # Database migrations
│   ├── 0000_easy_wallflower.sql
│   ├── 0001_long_vengeance.sql
│   ├── 0002_loud_silverclaw.sql
│   ├── 0003_colorful_grey_gargoyle.sql
│   ├── 0004_lonely_whistler.sql
│   ├── 0005_fluffy_leaf.sql
│   ├── 0006_security_hardening.sql
│   ├── 0007_email_features.sql
│   ├── 0007_crm_enhancements.sql
│   ├── 0007_workflows.sql
│   ├── 0007_melodic_arachne.sql
│   └── meta/                      # Drizzle migration metadata
├── dist/                          # Build output (packaged app)
├── out/                           # Vite build output
├── build/                         # Build assets (icons, etc.)
├── resources/                     # App resources
├── docs/                          # Documentation
│   └── 100-missing-features.md    # Feature roadmap
├── electron.vite.config.ts        # Electron Vite config
├── vite.web.config.ts             # Standalone web preview config
├── drizzle.config.ts              # Drizzle ORM config
├── tsconfig.json                  # Root TypeScript config
├── tsconfig.node.json             # Node (main + preload) TypeScript config
├── tsconfig.web.json              # Web (renderer) TypeScript config
├── eslint.config.mjs              # ESLint config
├── .prettierrc.yaml               # Prettier config
├── .npmrc                         # NPM config
├── package.json                   # Project manifest
├── electron-builder.yml           # Electron builder config
├── .gitignore                     # Git ignore
└── README.md                      # Project readme
```

## Key Directories Explained

- **src/main/**: All Electron main process code. Runs in Node.js context with full filesystem and system access. Contains all business logic services, database access, and IPC handlers.
- **src/preload/**: Scripts that run in a privileged context before the renderer loads. Uses `contextBridge` to safely expose IPC methods to the renderer.
- **src/shared/**: Code shared between main and renderer processes. Includes type definitions, IPC channel constants, and validation schemas.
- **src/renderer/**: The React SPA that runs in the Electron renderer process. Contains all UI components, Zustand stores, and feature modules.
- **drizzle/**: SQL migration files for the SQLite database. Each file is a migration step applied sequentially.
- **dist/**: The final packaged Electron application output.
- **out/**: Intermediate Vite build output (JS bundles, HTML).
