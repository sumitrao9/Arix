import { ipcMain } from 'electron'
import {
  remember,
  recall,
  getMemories,
  forget,
  getMemoryByKey,
  getProjectMemory,
  recordProjectDecision,
  recordPreference,
  getPreferences as getMemoryPreferences,
  cleanupExpiredMemories
} from '../services/memory-context'
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
  notFoundResponse
} from '../backend/responses'
import { logger } from '../backend/logger'
import { metrics } from '../backend/metrics'

export function setupMemoryHandlers() {
  const CHANNELS = [
    'memory:remember',
    'memory:recall',
    'memory:search',
    'memory:forget',
    'memory:project',
    'memory:decision',
    'memory:preferences',
    'memory:cleanup'
  ]

  for (const ch of CHANNELS) {
    ipcMain.removeHandler(ch)
  }

  ipcMain.handle('memory:remember', async (_, entry) => {
    try {
      if (!entry?.key) {
        return validationErrorResponse('Key is required', 'key')
      }
      const memory = remember({
        type: entry.type || 'fact',
        key: entry.key,
        value: entry.value,
        context: entry.context,
        tags: entry.tags || [],
        importance: entry.importance || 5
      })
      metrics.increment('memory.remember', { type: memory.type })
      return successResponse(memory)
    } catch (err: any) {
      logger.error('Failed to remember memory entry', {
        module: 'memory',
        action: 'remember',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:recall', async (_, key: string) => {
    try {
      if (!key) return validationErrorResponse('Key is required', 'key')
      const result = recall(key)
      if (!result) return notFoundResponse('Memory', key)
      metrics.increment('memory.recall', { found: 'true' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to recall memory', { module: 'memory', action: 'recall', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:search', async (_, filters) => {
    try {
      const entries = getMemories(filters)
      metrics.increment('memory.search', { count: String(entries.length) })
      return successResponse(entries)
    } catch (err: any) {
      logger.error('Failed to search memories', { module: 'memory', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:forget', async (_, key: string) => {
    try {
      if (!key) return validationErrorResponse('Key is required', 'key')
      const result = forget(key)
      if (!result) return notFoundResponse('Memory', key)
      metrics.increment('memory.forget', { module: 'memory' })
      return successResponse({ forgotten: true })
    } catch (err: any) {
      logger.error('Failed to forget memory', { module: 'memory', action: 'forget', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:project', async (_, projectId: string) => {
    try {
      if (!projectId) return validationErrorResponse('Project ID is required', 'projectId')
      const result = getProjectMemory(projectId)
      if (!result) return notFoundResponse('ProjectMemory', projectId)
      metrics.increment('memory.project_get', { module: 'memory' })
      return successResponse(result)
    } catch (err: any) {
      logger.error('Failed to get project memory', { module: 'memory', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:decision', async (_, { projectId, decision, context }) => {
    try {
      if (!projectId || !decision) {
        return validationErrorResponse('projectId and decision are required', 'projectId')
      }
      const memory = recordProjectDecision(projectId, decision, context)
      metrics.increment('memory.decision_recorded', { module: 'memory' })
      return successResponse(memory)
    } catch (err: any) {
      logger.error('Failed to record project decision', {
        module: 'memory',
        action: 'decision',
        error: err
      })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:preferences', async () => {
    try {
      return successResponse(getMemoryPreferences())
    } catch (err: any) {
      logger.error('Failed to get preferences', { module: 'memory', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('memory:cleanup', async () => {
    try {
      cleanupExpiredMemories()
      metrics.increment('memory.cleanup', { module: 'memory' })
      return successResponse({ cleaned: true })
    } catch (err: any) {
      logger.error('Failed to cleanup memories', {
        module: 'memory',
        action: 'cleanup',
        error: err
      })
      return errorResponse(err)
    }
  })
}
