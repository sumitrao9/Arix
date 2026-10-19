import { ipcMain } from 'electron'
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  sendInvoice,
  recordPayment,
  getInvoiceStats,
  getPayments
} from '../services/invoicing'

export function setupInvoiceHandlers() {
  const ALL_CHANNELS = [
    'invoice:list',
    'invoice:getById',
    'invoice:create',
    'invoice:update',
    'invoice:delete',
    'invoice:send',
    'invoice:recordPayment',
    'invoice:stats',
    'invoice:payments'
  ]

  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* already removed */
    }
  }

  ipcMain.handle('invoice:list', async (_, filters) => {
    try {
      const invoices = getInvoices(filters)
      return { success: true, invoices }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:getById', async (_, { id }) => {
    try {
      const invoice = getInvoiceById(id)
      return { success: true, invoice }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:create', async (_, options) => {
    try {
      const invoice = await createInvoice(options)
      return { success: true, invoice }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:update', async (_, { id, updates }) => {
    try {
      const success = await updateInvoice(id, updates)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:delete', async (_, { id }) => {
    try {
      const success = await deleteInvoice(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:send', async (_, { id }) => {
    try {
      const result = await sendInvoice(id)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:recordPayment', async (_, { id, payment }) => {
    try {
      const result = await recordPayment(id, payment)
      return result
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:stats', async () => {
    try {
      const stats = getInvoiceStats()
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('invoice:payments', async (_, { invoiceId }) => {
    try {
      const payments = getPayments(invoiceId)
      return { success: true, payments }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
