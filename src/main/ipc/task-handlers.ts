import { ipcMain } from 'electron'
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getTaskStats
} from '../services/tasks'
import {
  registerWithMiddleware,
  withLogging,
  withErrorHandling,
  withValidation
} from '../backend/middleware'
import { validateSchema } from '../backend/validation'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  validationErrorResponse
} from '../backend/responses'
import { BackendError } from '../backend/errors'
import { logger } from '../backend/logger'
import { metrics } from '../backend/metrics'

export function setupTaskHandlers() {
  const ALL_CHANNELS = ['tasks:list', 'tasks:get', 'tasks:create', 'tasks:update', 'tasks:delete']

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('tasks:list', async (_, filters) => {
    try {
      const tasks = getTasks(filters)
      metrics.increment('tasks.list', { module: 'tasks' })
      return successResponse(tasks)
    } catch (err: any) {
      logger.error('Failed to list tasks', { module: 'tasks', action: 'list', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('tasks:get', async (_, { id }) => {
    try {
      const task = getTaskById(id)
      if (!task) {
        metrics.increment('tasks.get.not_found', { module: 'tasks' })
        return notFoundResponse('Task', id)
      }
      metrics.increment('tasks.get.found', { module: 'tasks' })
      return successResponse(task)
    } catch (err: any) {
      logger.error('Failed to get task', { module: 'tasks', action: 'get', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('tasks:create', async (_, task) => {
    try {
      if (!task?.title) {
        return validationErrorResponse('Task title is required', 'title')
      }
      const created = createTask(task)
      metrics.increment('tasks.create', { module: 'tasks' })
      logger.info('Task created', { module: 'tasks', action: 'create', entityId: created.id })
      return successResponse(created)
    } catch (err: any) {
      logger.error('Failed to create task', { module: 'tasks', action: 'create', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('tasks:update', async (_, { id, updates }) => {
    try {
      const updated = updateTask(id, updates)
      if (!updated) {
        return notFoundResponse('Task', id)
      }
      metrics.increment('tasks.update', { module: 'tasks' })
      logger.info('Task updated', { module: 'tasks', action: 'update', entityId: id })
      return successResponse(updated)
    } catch (err: any) {
      logger.error('Failed to update task', { module: 'tasks', action: 'update', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('tasks:delete', async (_, { id }) => {
    try {
      const deleted = deleteTask(id)
      if (!deleted) {
        return notFoundResponse('Task', id)
      }
      metrics.increment('tasks.delete', { module: 'tasks' })
      logger.info('Task deleted', { module: 'tasks', action: 'delete', entityId: id })
      return successResponse({ deleted: true })
    } catch (err: any) {
      logger.error('Failed to delete task', { module: 'tasks', action: 'delete', error: err })
      return errorResponse(err)
    }
  })
}
