import { ipcMain } from 'electron'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export function setupBookingHandlers(container: any, db: any) {
  ipcMain.handle('booking:list', async () => {
    try {
      const { getAllBookings } = await import('../../services/booking')
      const bookings = await getAllBookings()
      return { success: true, bookings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:get', async (_, { id }) => {
    try {
      const { getBooking } = await import('../../services/booking')
      const booking = await getBooking(id)
      return { success: true, booking }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:create', async (_, body) => {
    try {
      const { createBooking } = await import('../../services/booking')
      const booking = await createBooking(
        body.pageId,
        body.attendeeName,
        body.attendeeEmail,
        body.startTime,
        body.timezone,
        body.notes,
        body.leadId
      )
      return { success: true, booking }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:update', async (_, body) => {
    try {
      const { getBooking } = await import('../../services/booking')
      const booking = await getBooking(body.id)
      if (!booking) return { success: false, error: 'Booking not found' }
      const updated = { ...booking, ...body, updatedAt: Date.now() }
      store.set(`booking:${body.id}`, updated)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:cancel', async (_, { id }) => {
    try {
      const { cancelBooking } = await import('../../services/booking')
      const success = await cancelBooking(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:complete', async (_, { id }) => {
    try {
      const { completeBooking } = await import('../../services/booking')
      const success = await completeBooking(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:delete', async (_, { id }) => {
    try {
      store.delete(`booking:${id}`)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:getSlots', async (_, { pageId, date }) => {
    try {
      const { loadBookingPage, getAvailableSlots, getBookingsForDate } =
        await import('../../services/booking')
      const page = await loadBookingPage(pageId)
      if (!page) return { success: false, error: 'Page not found' }
      const existingBookings = await getBookingsForDate(pageId, date)
      const slots = getAvailableSlots(page, date, existingBookings)
      return { success: true, slots }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:getPage', async (_, { pageId }) => {
    try {
      const { loadBookingPage } = await import('../../services/booking')
      const page = await loadBookingPage(pageId)
      return { success: true, page }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:listPages', async () => {
    try {
      const { listBookingPages } = await import('../../services/booking')
      const pages = await listBookingPages()
      return { success: true, pages }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:createPage', async (_, body) => {
    try {
      const { createBookingPage, saveBookingPage } = await import('../../services/booking')
      const page = createBookingPage(body)
      await saveBookingPage(page)
      return { success: true, page }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:deletePage', async (_, { id }) => {
    try {
      const { deleteBookingPage } = await import('../../services/booking')
      const success = await deleteBookingPage(id)
      return { success }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:stats', async (_, { pageId }) => {
    try {
      const { getBookingStats } = await import('../../services/booking')
      const stats = await getBookingStats(pageId || undefined)
      return { success: true, stats }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:upcoming', async () => {
    try {
      const { getUpcomingBookings } = await import('../../services/booking')
      const bookings = await getUpcomingBookings()
      return { success: true, bookings }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('booking:pageHtml', async (_, { pageId, date }) => {
    try {
      const { loadBookingPage, getAvailableSlots, getBookingsForDate, generateBookingPageHtml } =
        await import('../../services/booking')
      const page = await loadBookingPage(pageId)
      if (!page) return { success: false, error: 'Page not found' }
      const existingBookings = await getBookingsForDate(
        pageId,
        date || new Date().toISOString().split('T')[0]
      )
      const slots = getAvailableSlots(
        page,
        date || new Date().toISOString().split('T')[0],
        existingBookings
      )
      const html = generateBookingPageHtml(page, slots)
      return { success: true, html }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
