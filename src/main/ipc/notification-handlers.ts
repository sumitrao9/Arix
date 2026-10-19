import { ipcMain } from 'electron'
import {
  getNotifications,
  markNotificationRead,
  dismissNotification,
  getPreferences,
  updatePreferences,
  sendNotification,
  smartNotifyFromBrief
} from '../services/notification-router'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  validationErrorResponse
} from '../backend/responses'
import { logger } from '../backend/logger'
import { metrics } from '../backend/metrics'

export function setupNotificationHandlers() {
  const CHANNELS = [
    'notifications:list',
    'notifications:read',
    'notifications:dismiss',
    'notifications:dismiss-all',
    'notifications:prefs',
    'notifications:prefs:update',
    'notifications:send',
    'notifications:smart-brief'
  ]

  for (const ch of CHANNELS) {
    ipcMain.removeHandler(ch)
  }

  ipcMain.handle('notifications:list', async (_, filters) => {
    try {
      const notifications = getNotifications(filters)
      metrics.increment('notifications.list', { module: 'notifications' })
      return successResponse(notifications)
    } catch (err: any) {
      logger.error('Failed to list notifications', { module: 'notifications', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:read', async (_, { id }) => {
    try {
      const result = markNotificationRead(id)
      if (!result) return notFoundResponse('Notification', id)
      metrics.increment('notifications.read', { module: 'notifications' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to mark notification read', { module: 'notifications', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:dismiss', async (_, { id }) => {
    try {
      const result = dismissNotification(id)
      if (!result) return notFoundResponse('Notification', id)
      metrics.increment('notifications.dismiss', { module: 'notifications' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to dismiss notification', { module: 'notifications', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:dismiss-all', async () => {
    try {
      const notifications = getNotifications()
      for (const n of notifications) {
        dismissNotification(n.id)
      }
      metrics.increment('notifications.dismiss_all', { module: 'notifications' })
      return successResponse({ dismissed: notifications.length })
    } catch (err: any) {
      logger.error('Failed to dismiss all notifications', { module: 'notifications', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:prefs', async () => {
    try {
      return successResponse(getPreferences())
    } catch (err: any) {
      logger.error('Failed to get notification preferences', {
        module: 'notifications',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:prefs:update', async (_, prefs) => {
    try {
      if (!prefs) return validationErrorResponse('Preferences object is required', 'prefs')
      updatePreferences(prefs)
      metrics.increment('notifications.prefs_updated', { module: 'notifications' })
      return successResponse(getPreferences())
    } catch (err: any) {
      logger.error('Failed to update notification preferences', {
        module: 'notifications',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:send', async (_, notification) => {
    try {
      if (!notification?.title) {
        return validationErrorResponse('Notification title is required', 'title')
      }
      const result = sendNotification({
        title: notification.title,
        body: notification.body || '',
        priority: notification.priority || 'medium',
        category: notification.category || 'system',
        source: notification.source || 'api',
        entityId: notification.entityId,
        action: notification.action
      })
      if (!result) return successResponse({ suppressed: true })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to send notification', {
        module: 'notifications',
        action: 'send',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('notifications:smart-brief', async () => {
    try {
      smartNotifyFromBrief()
      metrics.increment('notifications.smart_brief', { module: 'notifications' })
      return successResponse({ triggered: true })
    } catch (err: any) {
      logger.error('Failed to run smart notification from brief', {
        module: 'notifications',
        error: err
      })
      return errorResponse(err)
    }
  })
}
