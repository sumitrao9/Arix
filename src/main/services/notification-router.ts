import log from 'electron-log'
import { eventBus } from '../services/event-bus'
import { getDailyBrief } from '../services/executive-brief'
import { audit } from '../backend/audit'
import { metrics } from '../backend/metrics'
import { store } from '../backend/store'

export interface Notification {
  id: string
  title: string
  body: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  category: string
  source: string
  entityId?: string
  action?: { label: string; handler: string }
  read: boolean
  dismissed: boolean
  createdAt: number
}

export interface NotificationPreferences {
  quietHoursStart: number
  quietHoursEnd: number
  maxPerDay: number
  allowedCategories: string[]
  blockedCategories: string[]
  requireUrgentOnly: boolean
}

const DEFAULT_PREFS: NotificationPreferences = {
  quietHoursStart: 22,
  quietHoursEnd: 7,
  maxPerDay: 20,
  allowedCategories: ['executive', 'health', 'campaign', 'ticket'],
  blockedCategories: ['system'],
  requireUrgentOnly: false
}

export function sendNotification(
  notification: Omit<Notification, 'id' | 'createdAt' | 'read' | 'dismissed'>
): Notification | null {
  const prefs = getPreferences()
  const now = new Date()
  const hour = now.getHours()

  if (isQuietHours(prefs, hour)) {
    log.debug('Notification suppressed: quiet hours')
    return null
  }

  if (prefs.blockedCategories.includes(notification.category)) {
    log.debug('Notification suppressed: blocked category', { category: notification.category })
    return null
  }

  if (prefs.requireUrgentOnly && notification.priority !== 'urgent') {
    log.debug('Notification suppressed: urgent only mode')
    return null
  }

  const sentToday = getSentTodayCount()
  if (sentToday >= prefs.maxPerDay) {
    log.warn('Notification suppressed: daily limit reached')
    metrics.increment('notifications.suppressed', { reason: 'daily_limit' })
    return null
  }

  const n: Notification = {
    ...notification,
    id: `notif-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    read: false,
    dismissed: false,
    createdAt: now.getTime()
  }

  const notifications = getNotifications()
  notifications.push(n)
  store.set('notifications.list', notifications)
  store.set('notifications.sentToday', { date: todayString(), count: sentToday + 1 })

  metrics.increment('notifications.sent', { category: n.category, priority: n.priority })
  audit.log({
    action: 'notification_sent',
    module: n.category,
    entityId: n.id,
    entityType: 'notification'
  })

  eventBus.publish('notification:new', n)
  return n
}

export function getNotifications(filters?: { read?: boolean; limit?: number }): Notification[] {
  let notifications = (store.get('notifications.list') as Notification[]) || []
  if (filters?.read !== undefined)
    notifications = notifications.filter((n) => n.read === filters.read)
  return notifications.sort((a, b) => b.createdAt - a.createdAt).slice(0, filters?.limit || 50)
}

export function markNotificationRead(id: string): Notification | null {
  const notifications = getNotifications()
  const idx = notifications.findIndex((n) => n.id === id)
  if (idx === -1) return null
  notifications[idx] = { ...notifications[idx], read: true }
  store.set('notifications.list', notifications)
  return notifications[idx]
}

export function dismissNotification(id: string): Notification | null {
  const notifications = getNotifications()
  const idx = notifications.findIndex((n) => n.id === id)
  if (idx === -1) return null
  notifications[idx] = { ...notifications[idx], dismissed: true }
  store.set('notifications.list', notifications)
  return notifications[idx]
}

export function getPreferences(): NotificationPreferences {
  return {
    ...DEFAULT_PREFS,
    ...(store.get('notifications.prefs') as Partial<NotificationPreferences>)
  }
}

export function updatePreferences(prefs: Partial<NotificationPreferences>) {
  store.set('notifications.prefs', { ...getPreferences(), ...prefs })
}

function isQuietHours(prefs: NotificationPreferences, currentHour: number): boolean {
  if (prefs.quietHoursStart > prefs.quietHoursEnd) {
    return currentHour >= prefs.quietHoursStart || currentHour < prefs.quietHoursEnd
  }
  return currentHour >= prefs.quietHoursStart && currentHour < prefs.quietHoursEnd
}

function getSentTodayCount(): number {
  const data = store.get('notifications.sentToday') as { date: string; count: number } | undefined
  if (data?.date === todayString()) return data.count
  return 0
}

function todayString() {
  return new Date().toISOString().split('T')[0]
}

export function smartNotifyFromBrief() {
  const brief = getDailyBrief()
  const urgentItems = brief.items.filter((i) => i.priority === 'urgent' || i.priority === 'high')

  for (const item of urgentItems.slice(0, 5)) {
    sendNotification({
      title: `${item.priority.toUpperCase()}: ${item.title}`,
      body: item.description,
      priority: item.priority,
      category: item.type,
      source: 'executive-brief',
      entityId: item.id
    })
  }
}
