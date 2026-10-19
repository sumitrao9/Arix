import { setupLeadsHandlers } from './ipc/leads-handlers'
import { setupEmailHandlers } from './ipc/email-handlers'
import { setupFilesHandlers } from './ipc/files-handlers'
import { setupBrowserHandlers } from './ipc/browser-handlers'
import { setupSettingsHandlers } from './ipc/settings-handlers'
import { setupSystemHandlers } from './ipc/system-handlers'
import { setupGitHandlers } from './ipc/git-handlers'
import { setupAppLockHandlers } from './ipc/app-lock-handlers'
import { setupHealthHandlers } from './ipc/health-handlers'
import { setupBrowserConfigHandlers } from './ipc/browser-config-handlers'
import { setupWidgetsHandlers } from './ipc/widgets-handlers'
import { setupPluginsHandlers } from './ipc/plugins-handlers'
import { setupEventBusHandlers } from './ipc/event-bus-handlers'
import { setupAutomationHandlers } from './ipc/automation-handlers'
import { setupBulkOperationsHandlers } from './ipc/bulk-operations-handlers'
import { setupTeamAssignmentHandlers } from './ipc/team-assignment-handlers'
import { setupCustomFieldsHandlers } from './ipc/custom-fields-handlers'
import { setupIntegrationHandlers } from './ipc/integration-marketplace-handlers'
import { setupSearchHandlers } from './ipc/search-handlers'
import { setupDripCampaignHandlers } from './ipc/drip-campaign-handlers'
import { setupDocumentHandlers } from './ipc/document-handlers'
import { setupSLAHandlers } from './ipc/sla-handlers'
import { setupThemeHandlers } from './ipc/theme-handlers'
import { setupPipelineHandlers } from './ipc/pipeline-handlers'
import { setupInvoiceHandlers } from './ipc/invoice-handlers'
import { setupTaskHandlers } from './ipc/task-handlers'
import { setupMilestoneHandlers } from './ipc/milestone-handlers'
import { setupTimeHandlers } from './ipc/time-handlers'
import { setupTemplateHandlers } from './ipc/template-handlers'
import { setupPortalHandlers } from './ipc/portal-handlers'
import { setupQAHandlers } from './ipc/qa-handlers'
import { setupCICDHandlers } from './ipc/cicd-handlers'
import { setupRiskHandlers } from './ipc/risk-handlers'
import { setupRBACHandlers } from './ipc/rbac-handlers'
import { setupVendorHandlers } from './ipc/vendor-handlers'
import { setupTicketHandlers } from './ipc/ticket-handlers'
import { setupRetryPoliciesHandlers } from './ipc/retry-policies-handlers'
import { setupChangeRequestHandlers } from './ipc/change-request-handlers'
import { setupRenewalHandlers } from './ipc/renewal-handlers'
import { setupActivityHandlers } from './ipc/activity-handlers'
import { setupBriefHandlers } from './ipc/brief-handlers'
import { setupNotificationHandlers } from './ipc/notification-handlers'
import { setupMemoryHandlers } from './ipc/memory-handlers'
import { setupCrawlerHandlers } from './ipc/crawler-handlers'

export function setupIpcHandlers(container: any) {
  const { tabManager, workspaceManager, sessionManager, db, store } = container

  setupLeadsHandlers(container, db, store)
  setupEmailHandlers(container, db, store)
  setupFilesHandlers(container, db, store)
  setupBrowserHandlers(container, db, store)
  setupSettingsHandlers(container, db, store)
  setupSystemHandlers(container, db, store)
  setupGitHandlers(container, db, store)
  setupAppLockHandlers(container, db, store)
  setupHealthHandlers()
  setupBrowserConfigHandlers(container, db, store)
  setupWidgetsHandlers(container, db, store)
  setupPluginsHandlers(container, db, store)
  setupEventBusHandlers()
  setupAutomationHandlers(container, db)
  setupBulkOperationsHandlers()
  setupTeamAssignmentHandlers()
  setupCustomFieldsHandlers()
  setupIntegrationHandlers()
  setupSearchHandlers()
  setupDripCampaignHandlers()
  setupDocumentHandlers()
  setupSLAHandlers()
  setupThemeHandlers()
  setupPipelineHandlers()
  setupInvoiceHandlers()
  setupTaskHandlers()
  setupMilestoneHandlers()
  setupTimeHandlers()
  setupTemplateHandlers()
  setupPortalHandlers()
  setupQAHandlers()
  setupCICDHandlers()
  setupRiskHandlers()
  setupRBACHandlers()
  setupVendorHandlers()
  setupTicketHandlers()
  setupRetryPoliciesHandlers()
  setupChangeRequestHandlers()
  setupRenewalHandlers()
  setupActivityHandlers()
  setupBriefHandlers()
  setupNotificationHandlers()
  setupMemoryHandlers()
  setupCrawlerHandlers()
}
