import { handleLeadsRoute } from './leads-routes'
import { handleEmailRoute } from './email-routes'
import { handleSettingsRoute } from './settings-routes'
import { handleBookingRoute } from './booking-routes'
import { handleTrackingRoute } from './tracking-routes'
import { handleBulkRoute } from './bulk-routes'
import { handleCompetitorsRoute } from './competitors-routes'
import { handleComplianceRoute } from './compliance-routes'
import { handleCustomFieldsRoute } from './custom-fields-routes'
import { handleDocumentsRoute } from './documents-routes'
import { handleDripRoute } from './drip-routes'
import { handleFollowupRoute } from './followup-routes'
import { handleHealthRoute } from './health-routes'
import { handleIntegrationsRoute } from './integrations-routes'
import { handleMeetingsRoute } from './meetings-routes'
import { handleMessagingRoute } from './messaging-routes'
import { handleNurtureRoute } from './nurture-routes'
import { handlePipelineRoute } from './pipeline-routes'
import { handlePredictiveRoute } from './predictive-routes'
import { handleProposalsRoute } from './proposals-routes'
import { handleReferralsRoute } from './referrals-routes'
import { handleRevenueRoute } from './revenue-routes'
import { handleSearchRoute } from './search-routes'
import { handleSegmentsRoute } from './segments-routes'
import { handleSLARoute } from './sla-routes'
import { handleSocialRoute } from './social-routes'
import { handleTeamRoute } from './team-routes'
import { handleWebhooksRoute } from './webhooks-routes'
import { handleABTestsRoute } from './abtests-routes'
import { handleAssignmentRoute } from './assignment-routes'

const routeHandlers = [
  handleLeadsRoute,
  handleEmailRoute,
  handleSettingsRoute,
  handleBookingRoute,
  handleTrackingRoute,
  handleBulkRoute,
  handleCompetitorsRoute,
  handleComplianceRoute,
  handleCustomFieldsRoute,
  handleDocumentsRoute,
  handleDripRoute,
  handleFollowupRoute,
  handleHealthRoute,
  handleIntegrationsRoute,
  handleMeetingsRoute,
  handleMessagingRoute,
  handleNurtureRoute,
  handlePipelineRoute,
  handlePredictiveRoute,
  handleProposalsRoute,
  handleReferralsRoute,
  handleRevenueRoute,
  handleSearchRoute,
  handleSegmentsRoute,
  handleSLARoute,
  handleSocialRoute,
  handleTeamRoute,
  handleWebhooksRoute,
  handleABTestsRoute,
  handleAssignmentRoute
]

export async function dispatchRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  db: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname.startsWith('/webhook/n8n/')) {
    const { handleN8nWebhook } = await import('../n8n-webhook')
    if (handleN8nWebhook(req, res, pathname)) return true
  }

  for (const handler of routeHandlers) {
    const handled = await handler(
      pathname,
      method,
      url,
      req,
      res,
      readBody,
      sendResponse,
      checkApiKey
    )
    if (handled) return true
  }
  return false
}
