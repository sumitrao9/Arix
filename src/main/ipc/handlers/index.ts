import { setupABTestHandlers } from './abtest-handlers'
import { setupAssignmentHandlers } from './assignment-handlers'
import { setupAutomationHandlers } from './automation-handlers'
import { setupBookingHandlers } from './booking-handlers'
import { setupCompetitorHandlers } from './competitor-handlers'
import { setupComplianceHandlers } from './compliance-handlers'
import { setupFollowupHandlers } from './followup-handlers'
import { setupInboxHandlers } from './inbox-handlers'
import { setupMeetingHandlers } from './meeting-handlers'
import { setupMessagingHandlers } from './messaging-handlers'
import { setupNurtureHandlers } from './nurture-handlers'
import { setupPersonalizationHandlers } from './personalization-handlers'
import { setupPredictiveHandlers } from './predictive-handlers'
import { setupProposalHandlers } from './proposal-handlers'
import { setupReferralHandlers } from './referral-handlers'
import { setupReportingHandlers } from './reporting-handlers'
import { setupRevenueHandlers } from './revenue-handlers'
import { setupSegmentHandlers } from './segment-handlers'
import { setupSocialHandlers } from './social-handlers'
import { setupTrackingHandlers } from './tracking-handlers'
import { setupWebhookHandlers } from './webhook-handlers'
import { setupSlackHandlers } from './slack-handlers'
import { setupMiscServiceHandlers } from './misc-service-handlers'

export function setupAllAutomationHandlers(container: any, db: any) {
  setupAutomationHandlers(container, db)
  setupABTestHandlers(container, db)
  setupAssignmentHandlers(container, db)
  setupBookingHandlers(container, db)
  setupCompetitorHandlers(container, db)
  setupComplianceHandlers(container, db)
  setupFollowupHandlers(container, db)
  setupInboxHandlers(container, db)
  setupMeetingHandlers(container, db)
  setupMessagingHandlers(container, db)
  setupNurtureHandlers(container, db)
  setupPersonalizationHandlers(container, db)
  setupPredictiveHandlers(container, db)
  setupProposalHandlers(container, db)
  setupReferralHandlers(container, db)
  setupReportingHandlers(container, db)
  setupRevenueHandlers(container, db)
  setupSegmentHandlers(container, db)
  setupSocialHandlers(container, db)
  setupTrackingHandlers(container, db)
  setupWebhookHandlers(container, db)
  setupSlackHandlers(container, db)
  setupMiscServiceHandlers(container, db)
}
