import { ipcMain } from 'electron'
import {
  getBriefItems,
  getDailyBrief,
  completeBriefItem,
  snoozeBriefItem,
  dismissBriefItem,
  addBriefItem,
  cleanupOldBriefItems
} from '../services/executive-brief'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  validationErrorResponse
} from '../backend/responses'
import { logger } from '../backend/logger'
import { metrics } from '../backend/metrics'

export function setupBriefHandlers() {
  const CHANNELS = [
    'brief:list',
    'brief:daily',
    'brief:create',
    'brief:complete',
    'brief:snooze',
    'brief:dismiss',
    'brief:cleanup'
  ]

  for (const ch of CHANNELS) {
    ipcMain.removeHandler(ch)
  }

  ipcMain.handle('brief:list', async (_, filters) => {
    try {
      const items = getBriefItems(filters)
      metrics.increment('brief.list', { module: 'executive' })
      return successResponse(items)
    } catch (err: any) {
      logger.error('Failed to list brief items', { module: 'executive', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('brief:daily', async () => {
    try {
      const brief = getDailyBrief()
      metrics.increment('brief.daily', { module: 'executive' })
      return successResponse(brief)
    } catch (err: any) {
      logger.error('Failed to generate daily brief', { module: 'executive', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('brief:create', async (_, item) => {
    try {
      if (!item?.title) {
        return validationErrorResponse('Title is required', 'title')
      }
      const created = addBriefItem({
        type: item.type || 'reminder',
        title: item.title,
        description: item.description || '',
        priority: item.priority || 'medium',
        source: item.source || 'manual',
        entityId: item.entityId,
        dueAt: item.dueAt,
        completedAt: item.completedAt
      })
      metrics.increment('brief.create', { module: 'executive' })
      return successResponse(created)
    } catch (err: any) {
      logger.error('Failed to create brief item', {
        module: 'executive',
        action: 'create',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('brief:complete', async (_, { id }) => {
    try {
      const result = completeBriefItem(id)
      if (!result) return notFoundResponse('BriefItem', id)
      metrics.increment('brief.complete', { module: 'executive' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to complete brief item', {
        module: 'executive',
        action: 'complete',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('brief:snooze', async (_, { id, until }) => {
    try {
      const result = snoozeBriefItem(id, until)
      if (!result) return notFoundResponse('BriefItem', id)
      metrics.increment('brief.snooze', { module: 'executive' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to snooze brief item', {
        module: 'executive',
        action: 'snooze',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('brief:dismiss', async (_, { id }) => {
    try {
      const result = dismissBriefItem(id)
      if (!result) return notFoundResponse('BriefItem', id)
      metrics.increment('brief.dismiss', { module: 'executive' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to dismiss brief item', {
        module: 'executive',
        action: 'dismiss',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('brief:cleanup', async (_, olderThanDays) => {
    try {
      cleanupOldBriefItems(olderThanDays || 30)
      metrics.increment('brief.cleanup', { module: 'executive' })
      return successResponse({ cleaned: true })
    } catch (err: any) {
      logger.error('Failed to cleanup brief items', {
        module: 'executive',
        action: 'cleanup',
        error: err
      })
      return errorResponse(err)
    }
  })
}
