export async function handleBookingRoute(
  pathname: string,
  method: string,
  url: URL,
  req: any,
  res: any,
  readBody: (req: any) => Promise<any>,
  sendResponse: (res: any, status: number, data: any) => void,
  checkApiKey: (req: any) => boolean
): Promise<boolean> {
  if (pathname === '/api/booking/pages' && method === 'GET') {
    const { listBookingPages } = await import('../booking')
    const pages = await listBookingPages()
    sendResponse(res, 200, { pages })
    return true
  }

  if (pathname.startsWith('/api/booking/pages/') && method === 'GET') {
    const pageId = pathname.split('/')[4]
    const { loadBookingPage } = await import('../booking')
    const page = await loadBookingPage(pageId)
    if (!page) {
      sendResponse(res, 404, { error: 'Booking page not found' })
      return true
    }
    sendResponse(res, 200, { page })
    return true
  }

  if (pathname === '/api/booking/pages' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createBookingPage, saveBookingPage } = await import('../booking')
    const page = createBookingPage(body)
    await saveBookingPage(page)
    sendResponse(res, 201, { success: true, page })
    return true
  }

  if (pathname.startsWith('/api/booking/pages/') && method === 'DELETE') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const pageId = pathname.split('/')[4]
    const { deleteBookingPage } = await import('../booking')
    const success = await deleteBookingPage(pageId)
    sendResponse(res, 200, { success })
    return true
  }

  if (pathname.startsWith('/api/booking/') && pathname.endsWith('/slots') && method === 'GET') {
    const pageId = pathname.split('/')[4]
    const date = url.searchParams.get('date') || new Date().toISOString().split('T')[0]
    const { loadBookingPage, getAvailableSlots, getBookingsForDate } = await import('../booking')
    const page = await loadBookingPage(pageId)
    if (!page) {
      sendResponse(res, 404, { error: 'Page not found' })
      return true
    }
    const existingBookings = await getBookingsForDate(pageId, date)
    const slots = getAvailableSlots(page, date, existingBookings)
    sendResponse(res, 200, { slots, page })
    return true
  }

  if (pathname === '/api/booking/book' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { createBooking, sendBookingConfirmationEmail, loadBookingPage } =
      await import('../booking')
    const booking = await createBooking(
      body.pageId,
      body.attendeeName,
      body.attendeeEmail,
      body.startTime,
      body.timezone,
      body.notes,
      body.leadId
    )
    if (booking) {
      const page = await loadBookingPage(body.pageId)
      if (page) sendBookingConfirmationEmail(booking, page).catch(console.error)
    }
    if (!booking) {
      sendResponse(res, 400, { success: false, error: 'Slot no longer available' })
      return true
    }
    sendResponse(res, 201, { success: true, booking })
    return true
  }

  if (
    pathname.startsWith('/api/booking/') &&
    method === 'GET' &&
    pathname.split('/').length === 4
  ) {
    const bookingId = pathname.split('/')[3]
    const { getBooking } = await import('../booking')
    const booking = await getBooking(bookingId)
    if (!booking) {
      sendResponse(res, 404, { error: 'Booking not found' })
      return true
    }
    sendResponse(res, 200, { booking })
    return true
  }

  if (pathname.startsWith('/api/booking/') && method === 'PUT') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const bookingId = pathname.split('/')[3]
    const body = await readBody(req)
    const { getBooking } = await import('../booking')
    const booking = await getBooking(bookingId)
    if (!booking) {
      sendResponse(res, 404, { error: 'Booking not found' })
      return true
    }
    const updated = { ...booking, ...body, updatedAt: Date.now() }
    const { default: Store } = await import('electron-store')
    const store = new Store()
    store.set(`booking:${bookingId}`, updated)
    sendResponse(res, 200, { success: true })
    return true
  }

  if (pathname === '/api/booking/stats' && method === 'GET') {
    const pageId = url.searchParams.get('pageId')
    const { getBookingStats } = await import('../booking')
    const stats = await getBookingStats(pageId || undefined)
    sendResponse(res, 200, stats)
    return true
  }

  if (pathname === '/api/booking/cancel' && method === 'POST') {
    if (!checkApiKey(req)) {
      sendResponse(res, 401, { error: 'Unauthorized' })
      return true
    }
    const body = await readBody(req)
    const { cancelBooking } = await import('../booking')
    const success = await cancelBooking(body.bookingId)
    sendResponse(res, 200, { success })
    return true
  }

  return false
}
