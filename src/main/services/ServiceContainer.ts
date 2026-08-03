import { BrowserWindow } from 'electron'
import { TabManager } from '../tab-manager'
import { WorkspaceManager } from '../workspace-manager'
import { SessionManager } from '../session-manager'
import { JobQueue } from '../job-queue'
import { MailEngine } from './mail-engine'
import { EmailAccountManager } from './email-account-manager'
import { WorkflowEngine } from './workflow-engine'
import { WebhookServer } from './webhook-server'
import { ImapIdleDaemon } from './imap-daemon'
import { HealthService } from './health'
import { PluginRegistry } from '../plugin-registry'
import { DirectoryWatcherService } from './directory-watcher'
import { TerminalManager } from '../terminal-manager'
import { DesktopIntegrationService } from './desktop-integration'
import { AutoSaveRecoveryService } from './auto-save-recovery'
import { DiagnosticsService } from './diagnostics'
import { db } from '../db/client'
import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default

export class ServiceContainer {
  public readonly tabManager: TabManager
  public readonly workspaceManager: WorkspaceManager
  public readonly sessionManager: SessionManager
  public readonly jobQueue: JobQueue
  public readonly mailEngine: MailEngine
  public readonly emailAccountManager: EmailAccountManager
  public readonly workflowEngine: WorkflowEngine
  public readonly webhookServer: WebhookServer
  public readonly imapDaemon: ImapIdleDaemon
  public readonly healthService: HealthService
  public readonly pluginRegistry: PluginRegistry
  public readonly directoryWatcher: DirectoryWatcherService
  public readonly terminalManager: TerminalManager
  public readonly desktopIntegration: DesktopIntegrationService
  public readonly autoSaveRecovery: AutoSaveRecoveryService
  public readonly diagnostics: DiagnosticsService
  public readonly db: any
  public readonly store: Store

  constructor(mainWindow: BrowserWindow, storeInstance: Store) {
    this.workspaceManager = new WorkspaceManager()
    this.sessionManager = new SessionManager()
    this.pluginRegistry = new PluginRegistry()
    this.directoryWatcher = new DirectoryWatcherService()
    this.terminalManager = new TerminalManager()
    this.tabManager = new TabManager(mainWindow, this.sessionManager)
    this.desktopIntegration = new DesktopIntegrationService(mainWindow)
    this.autoSaveRecovery = new AutoSaveRecoveryService(mainWindow)
    this.diagnostics = new DiagnosticsService(mainWindow)
    this.emailAccountManager = new EmailAccountManager()
    this.mailEngine = new MailEngine({ accountManager: this.emailAccountManager })
    this.workflowEngine = new WorkflowEngine()
    this.webhookServer = new WebhookServer(this.workflowEngine)
    this.imapDaemon = new ImapIdleDaemon()
    this.healthService = new HealthService()
    this.jobQueue = new JobQueue()
    this.db = db
    this.store = storeInstance
  }

  async start(mainWindow: BrowserWindow) {
    this.desktopIntegration.createTray()
    this.desktopIntegration.registerHotkey('Alt+Space', 'Toggle Arix Window', () => {
      const win = BrowserWindow.getAllWindows()[0]
      if (win?.isVisible() && win?.isFocused()) {
        win.hide()
      } else {
        win?.show()
        win?.focus()
      }
    })
    this.desktopIntegration.setAutoLaunch(true)
    this.desktopIntegration.setupFileHandling()
    this.desktopIntegration.setupIpcHandlers()
    this.autoSaveRecovery.setupIpcHandlers()
    this.diagnostics.setupIpcHandlers()

    const queue = this.jobQueue
    Promise.all([import('./enricher'), import('./automation')]).then(
      ([{ enrichLeadData }]) => {
        queue.registerHandler('lead:enrich', async (payload: { leadId: string }) => {
          log.log(`[Queue Worker] Processing lead enrichment for: ${payload.leadId}`)
          await enrichLeadData(payload.leadId)
        })

        queue.registerHandler(
          'lead:outreach',
          async (payload: { leadId: string; accountId: string; to: string }) => {
            log.log(`[Queue Worker] Processing lead outreach for: ${payload.leadId}`)
          }
        )

        queue.registerHandler(
          'lead:outreach:drip',
          async (payload: {
            leadId: string
            accountId: string
            to: string | null
            touchIndex: number
          }) => {
            log.log(
              `[Queue Worker] Processing drip touch ${payload.touchIndex + 1}/3 for lead: ${payload.leadId}`
            )
          }
        )

        queue.start()
        log.log('Background JobQueue started and registered automation event pipeline')
      }
    )

    Promise.all([
      import('./workflow-engine'),
      import('./webhook-server')
    ]).then(([{ workflowEngine }, { WebhookServer }]) => {
      log.log('[WorkflowEngine] Real execution engine initialized')
      ;(global as any).workflowEngine = workflowEngine

      const webhookServer = new WebhookServer(workflowEngine)
      webhookServer.start()
      log.log(`[WebhookServer] Listening on port ${webhookServer.getPort()}`)
      ;(global as any).webhookServer = webhookServer
    })

    Promise.all([
      import('./mail-engine'),
      import('./email-account-manager'),
      import('./imap-daemon')
    ]).then(([{ MailEngine }, { EmailAccountManager }, { ImapIdleDaemon }]) => {
      log.log('[MailEngine] Initializing email engine...')
      ;(global as any).mailEngine = this.mailEngine
      ;(global as any).emailAccountManager = this.emailAccountManager

      const idleDaemon = new ImapIdleDaemon()
      ;(global as any).imapIdleDaemon = idleDaemon
      idleDaemon.start().catch(console.error)

      idleDaemon.on('messages:received', (evt: any) => {
        log.log(`[IMAP Daemon] New messages from ${evt.email}`)
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('email:new-messages', evt)
        }
      })

      this.mailEngine.on('message:received', (msg: any) => {
        log.log(`[MailEngine] New message received from ${msg.fromAddr}`)
      })

      this.mailEngine.syncAll().catch(console.error)
      setInterval(
        () => {
          log.log('[Background IMAP] Running periodic reply sync check...')
          this.mailEngine.syncAll().catch(console.error)
        },
        5 * 60 * 1000
      )

      queue.registerHandler(
        'email:send:retry',
        async (payload: { accountId: string; mail: any }) => {
          log.log(`[Queue Worker] Retrying email send to ${payload.mail.to}`)
          await this.mailEngine.send(payload.accountId, payload.mail)
        }
      )

      this.mailEngine.on('send:failed', (info: { accountId: string; mail: any }) => {
        const sendQueue = global.jobQueue
        if (sendQueue) {
          sendQueue
            .enqueue({
              type: 'email:send:retry',
              payload: { accountId: info.accountId, mail: info.mail },
              maxAttempts: 3,
              runAt: Date.now() + 60000
            })
            .catch(() => {})
        }
      })
    })

    import('./backup').then(({ BackupService }) => {
      BackupService.startScheduler()
    })

    const plugins = this.pluginRegistry.discoverPlugins()
    log.log(`Discovered ${plugins.length} plugins`)
  }
}
