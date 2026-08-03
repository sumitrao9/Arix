import { BrowserWindow, Notification, ipcMain } from 'electron'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export type NotificationEvent =
  | 'reply_received'
  | 'lead_qualified'
  | 'campaign_completed'
  | 'domain_health_issue'
  | 'job_failed'
  | 'daily_summary'
  | 'lead_enriched'
  | 'email_sent'
  | 'meeting_scheduled'
  | 'crm_synced'
  | 'warmup_completed'
  | 'suppression_hit'
  | 'bounce_detected'
  | 'unsubscribe_detected'

export interface NotificationConfig {
  enabled: boolean
  events: NotificationEvent[]
  sound: boolean
  showBadge: boolean
  urgency: 'low' | 'normal' | 'critical'
  grouping: boolean
  dailyDigest: boolean
  digestHour: number
}

export interface AppNotification {
  id: string
  title: string
  body: string
  event: NotificationEvent
  timestamp: number
  read: boolean
  action?: { type: 'open_lead' | 'open_campaign' | 'open_settings' | 'dismiss'; payload?: any }
}

const DEFAULT_CONFIG: NotificationConfig = {
  enabled: true,
  events: ['reply_received', 'lead_qualified', 'campaign_completed', 'domain_health_issue', 'job_failed', 'meeting_scheduled'],
  sound: true,
  showBadge: true,
  urgency: 'normal',
  grouping: true,
  dailyDigest: false,
  digestHour: 9
}

let mainWindowRef: BrowserWindow | null = null
const notificationHistory: AppNotification[] = []
const MAX_HISTORY = 500

export function setMainWindow(win: BrowserWindow | null) {
  mainWindowRef = win
}

export function getConfig(): NotificationConfig {
  return store.get('notifications.config') as NotificationConfig || DEFAULT_CONFIG
}

export function setConfig(config: Partial<NotificationConfig>): void {
  const current = getConfig()
  store.set('notifications.config', { ...current, ...config })
}

export function isEventEnabled(event: NotificationEvent): boolean {
  const config = getConfig()
  return config.enabled && config.events.includes(event)
}

export function sendNotification(
  title: string,
  body: string,
  event: NotificationEvent,
  action?: AppNotification['action']
): boolean {
  const config = getConfig()
  if (!config.enabled) return false
  if (!config.events.includes(event)) return false

  const notification: AppNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title,
    body,
    event,
    timestamp: Date.now(),
    read: false,
    action
  }

  notificationHistory.unshift(notification)
  if (notificationHistory.length > MAX_HISTORY) notificationHistory.pop()

  if (Notification.isSupported()) {
    const electronNotification = new Notification({
      title,
      body,
      silent: !config.sound,
      urgency: config.urgency,
      tag: config.grouping ? event : undefined
    })
    electronNotification.on('click', () => handleNotificationClick(notification))
    electronNotification.show()
  }

  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    mainWindowRef.webContents.send('notification:new', notification)
  }

  return true
}

export function handleNotificationClick(notification: AppNotification): void {
  notification.read = true
  if (!mainWindowRef || mainWindowRef.isDestroyed()) return
  mainWindowRef.focus()

  switch (notification.action?.type) {
    case 'open_lead':
      mainWindowRef.webContents.send('notification:navigate', { view: 'leads', leadId: notification.action.payload?.leadId })
      break
    case 'open_campaign':
      mainWindowRef.webContents.send('notification:navigate', { view: 'automations', campaignId: notification.action.payload?.campaignId })
      break
    case 'open_settings':
      mainWindowRef.webContents.send('notification:navigate', { view: 'settings' })
      break
    case 'dismiss':
      break
  }
}

export function getNotificationHistory(filters?: { event?: NotificationEvent; read?: boolean; limit?: number }): AppNotification[] {
  let history = [...notificationHistory]
  if (filters?.event) history = history.filter(n => n.event === filters.event)
  if (filters?.read !== undefined) history = history.filter(n => n.read === filters.read)
  if (filters?.limit) history = history.slice(0, filters.limit)
  return history
}

export function markNotificationRead(notificationId: string): boolean {
  const notification = notificationHistory.find(n => n.id === notificationId)
  if (notification) { notification.read = true; return true }
  return false
}

export function markAllNotificationsRead(): void {
  for (const notification of notificationHistory) notification.read = true
}

export function clearNotificationHistory(): void {
  notificationHistory.length = 0
}

export function getUnreadCount(): number {
  return notificationHistory.filter(n => !n.read).length
}

export function setupNotificationHandlers(): void {
  ipcMain.handle('notifications:config', () => getConfig())
  ipcMain.handle('notifications:setConfig', (_, config: Partial<NotificationConfig>) => {
    setConfig(config)
    return { success: true, config: getConfig() }
  })
  ipcMain.handle('notifications:history', (_, filters) => getNotificationHistory(filters))
  ipcMain.handle('notifications:unreadCount', () => getUnreadCount())
  ipcMain.handle('notifications:markRead', (_, notificationId) => ({ success: markNotificationRead(notificationId) }))
  ipcMain.handle('notifications:markAllRead', () => { markAllNotificationsRead(); return { success: true } })
  ipcMain.handle('notifications:clearHistory', () => { clearNotificationHistory(); return { success: true } })
  ipcMain.handle('notifications:send', (_, { title, body, event, action }) => ({ success: sendNotification(title, body, event as NotificationEvent, action) }))
  ipcMain.handle('notifications:isEnabled', (_, event) => event ? isEventEnabled(event as NotificationEvent) : getConfig().enabled)
}

export function notifyReplyReceived(leadName: string, email: string, sentiment: string): void {
  if (!isEventEnabled('reply_received')) return
  const emoji = sentiment === 'positive' || sentiment === 'interested' ? '🎉' : '📩'
  sendNotification(`${emoji} Reply from ${leadName}`, `New reply from ${email}. Sentiment: ${sentiment}`, 'reply_received', { type: 'open_lead', payload: { email } })
}

export function notifyLeadQualified(leadName: string, score: number): void {
  if (!isEventEnabled('lead_qualified')) return
  sendNotification('⭐ Hot Lead Detected', `${leadName} scored ${score}/100 — high priority`, 'lead_qualified', { type: 'open_lead', payload: { leadName } })
}

export function notifyCampaignCompleted(campaignName: string, stats: { sent: number; replies: number }): void {
  if (!isEventEnabled('campaign_completed')) return
  sendNotification('✅ Campaign Completed', `${campaignName}: ${stats.sent} sent, ${stats.replies} replies`, 'campaign_completed', { type: 'open_campaign', payload: { campaignName } })
}

export function notifyDomainHealthIssue(domain: string, grade: string, issues: string[]): void {
  if (!isEventEnabled('domain_health_issue')) return
  sendNotification(`⚠️ Domain Health: ${domain}`, `Grade: ${grade}. Issues: ${issues.slice(0, 2).join(', ')}`, 'domain_health_issue', { type: 'open_settings', payload: {} })
}

export function notifyJobFailed(jobType: string, error: string): void {
  if (!isEventEnabled('job_failed')) return
  sendNotification(`❌ Job Failed: ${jobType}`, error, 'job_failed', { type: 'dismiss', payload: {} })
}

export function notifyMeetingScheduled(leadName: string, eventLink?: string): void {
  if (!isEventEnabled('meeting_scheduled')) return
  sendNotification('📅 Meeting Scheduled', `Meeting with ${leadName}${eventLink ? `: ${eventLink}` : ''}`, 'meeting_scheduled', { type: 'open_lead', payload: { leadName } })
}

export function notifyDailyDigest(stats: { leadsAdded: number; emailsSent: number; repliesReceived: number; qualifiedLeads: number }): void {
  if (!isEventEnabled('daily_summary')) return
  sendNotification('📊 Daily Automation Summary', `${stats.leadsAdded} leads added, ${stats.emailsSent} emails sent, ${stats.repliesReceived} replies, ${stats.qualifiedLeads} qualified`, 'daily_summary')
}

export function notifyEmailSent(leadName: string, subject: string): void {
  if (!isEventEnabled('email_sent')) return
  sendNotification('📧 Email Sent', `To ${leadName}: ${subject}`, 'email_sent', { type: 'open_lead', payload: { leadName } })
}

export function notifyLeadEnriched(leadName: string, score: number): void {
  if (!isEventEnabled('lead_enriched')) return
  sendNotification('🔍 Lead Enriched', `${leadName} enriched with score ${score}/100`, 'lead_enriched', { type: 'open_lead', payload: { leadName } })
}

export function notifyCRMSynced(leadName: string, crmType: string, crmId?: string): void {
  if (!isEventEnabled('crm_synced')) return
  sendNotification('🔄 CRM Synced', `${leadName} synced to ${crmType}${crmId ? ` (ID: ${crmId})` : ''}`, 'crm_synced', { type: 'open_lead', payload: { leadName } })
}

export function notifyWarmupCompleted(accountEmail: string, daysCompleted: number): void {
  if (!isEventEnabled('warmup_completed')) return
  sendNotification('🔥 Warm-Up Completed', `${accountEmail}: ${daysCompleted}-day warm-up sequence completed`, 'warmup_completed', { type: 'open_settings', payload: {} })
}

export function notifySuppressionHit(email: string, reason: string): void {
  if (!isEventEnabled('suppression_hit')) return
  sendNotification('🚫 Suppression Hit', `${email} is suppressed: ${reason}`, 'suppression_hit', { type: 'dismiss', payload: {} })
}

export function notifyBounceDetected(email: string, bounceType: string): void {
  if (!isEventEnabled('bounce_detected')) return
  sendNotification('📧 Email Bounced', `Bounce detected for ${email}: ${bounceType}`, 'bounce_detected', { type: 'dismiss', payload: {} })
}

export function notifyUnsubscribeDetected(email: string): void {
  if (!isEventEnabled('unsubscribe_detected')) return
  sendNotification('👋 Unsubscribe Detected', `Unsubscribe request from ${email}`, 'unsubscribe_detected', { type: 'dismiss', payload: {} })
}