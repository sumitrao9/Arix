import { ipcMain } from 'electron'
import {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket
} from '../services/tickets'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  validationErrorResponse
} from '../backend/responses'
import { BackendError } from '../backend/errors'
import { logger } from '../backend/logger'
import { metrics } from '../backend/metrics'

export function setupTicketHandlers() {
  const ALL_CHANNELS = [
    'ticket:list',
    'ticket:get',
    'ticket:create',
    'ticket:update',
    'ticket:delete'
  ]
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('ticket:list', async (_, filters) => {
    try {
      const tickets = getTickets(filters)
      metrics.increment('tickets.list', { module: 'tickets' })
      return successResponse(tickets)
    } catch (err: any) {
      logger.error('Failed to list tickets', { module: 'tickets', action: 'list', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('ticket:get', async (_, { id }) => {
    try {
      const ticket = getTicketById(id)
      if (!ticket) return notFoundResponse('Ticket', id)
      metrics.increment('tickets.get', { module: 'tickets' })
      return successResponse(ticket)
    } catch (err: any) {
      logger.error('Failed to get ticket', { module: 'tickets', action: 'get', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('ticket:create', async (_, ticket) => {
    try {
      if (!ticket?.title) {
        return validationErrorResponse('Ticket title is required', 'title')
      }
      const created = createTicket(ticket)
      metrics.increment('tickets.create', { module: 'tickets' })
      logger.info('Ticket created', { module: 'tickets', action: 'create', entityId: created.id })
      return successResponse(created)
    } catch (err: any) {
      logger.error('Failed to create ticket', { module: 'tickets', action: 'create', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('ticket:update', async (_, { id, updates }) => {
    try {
      const updated = updateTicket(id, updates)
      if (!updated) return notFoundResponse('Ticket', id)
      metrics.increment('tickets.update', { module: 'tickets' })
      logger.info('Ticket updated', { module: 'tickets', action: 'update', entityId: id })
      return successResponse(updated)
    } catch (err: any) {
      logger.error('Failed to update ticket', { module: 'tickets', action: 'update', error: err })
      return errorResponse(err)
    }
  })

  ipcMain.handle('ticket:delete', async (_, { id }) => {
    try {
      const deleted = deleteTicket(id)
      if (!deleted) return notFoundResponse('Ticket', id)
      metrics.increment('tickets.delete', { module: 'tickets' })
      logger.info('Ticket deleted', { module: 'tickets', action: 'delete', entityId: id })
      return successResponse({ deleted: true })
    } catch (err: any) {
      logger.error('Failed to delete ticket', { module: 'tickets', action: 'delete', error: err })
      return errorResponse(err)
    }
  })
}
