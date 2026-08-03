import { db } from '../db/client'
import { leads, emailAccounts } from '../db/schema'
import { eq } from 'drizzle-orm'
import Store from 'electron-store'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface TimeSlot {
  start: number
  end: number
  available: boolean
  timezone: string
}

export interface BookingPage {
  id: string
  name: string
  description: string
  ownerEmail: string
  durationMinutes: number
  bufferMinutes: number
  advanceNoticeMinutes: number
  maxBookingsPerDay: number
  workingHours: { start: number; end: number }
  workingDays: number[]
  timezone: string
  calendarType: 'google' | 'outlook' | 'none'
  calendarId?: string
  accessToken?: string
  active: boolean
  createdAt: number
  updatedAt: number
}

export interface Booking {
  id: string
  pageId: string
  leadId?: string
  attendeeName: string
  attendeeEmail: string
  startTime: number
  endTime: number
  timezone: string
  status: 'confirmed' | 'cancelled' | 'completed' | 'no_show'
  calendarEventId?: string
  calendarLink?: string
  notes?: string
  createdAt: number
  updatedAt: number
}

export interface BookingReminder {
  id: string
  bookingId: string
  type: 'email' | 'sms'
  sendAt: number
  sent: boolean
  createdAt: number
}

const DEFAULT_WORKING_HOURS = { start: 9, end: 17 }
const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5]

export function createBookingPage(options: {
  name: string
  description?: string
  ownerEmail: string
  durationMinutes?: number
  bufferMinutes?: number
  advanceNoticeMinutes?: number
  maxBookingsPerDay?: number
  workingHours?: { start: number; end: number }
  workingDays?: number[]
  timezone?: string
  calendarType?: 'google' | 'outlook' | 'none'
  calendarId?: string
  accessToken?: string
}): BookingPage {
  const now = Date.now()
  return {
    id: `booking-${now}`,
    name: options.name,
    description: options.description || '',
    ownerEmail: options.ownerEmail,
    durationMinutes: options.durationMinutes || 30,
    bufferMinutes: options.bufferMinutes || 15,
    advanceNoticeMinutes: options.advanceNoticeMinutes || 60,
    maxBookingsPerDay: options.maxBookingsPerDay || 8,
    workingHours: options.workingHours || DEFAULT_WORKING_HOURS,
    workingDays: options.workingDays || DEFAULT_WORKING_DAYS,
    timezone: options.timezone || 'UTC',
    calendarType: options.calendarType || 'none',
    calendarId: options.calendarId,
    accessToken: options.accessToken,
    active: true,
    createdAt: now,
    updatedAt: now
  }
}

export async function saveBookingPage(page: BookingPage): Promise<boolean> {
  try {
    store.set(`bookingPage:${page.id}`, page)
    return true
  } catch (err) {
    console.error('[Booking] Save error:', err)
    return false
  }
}

export async function loadBookingPage(pageId: string): Promise<BookingPage | null> {
  try {
    return (store.get(`bookingPage:${pageId}`) as BookingPage) || null
  } catch {
    return null
  }
}

export async function listBookingPages(): Promise<BookingPage[]> {
  try {
    const keys = store.store || {}
    const pages: BookingPage[] = []
    for (const [key, value] of Object.entries(keys)) {
      if (key.startsWith('bookingPage:') && value && typeof value === 'object') {
        pages.push(value as BookingPage)
      }
    }
    return pages
  } catch {
    return []
  }
}

export async function deleteBookingPage(pageId: string): Promise<boolean> {
  try {
    store.delete(`bookingPage:${pageId}`)
    return true
  } catch {
    return false
  }
}

export function getAvailableSlots(
  page: BookingPage,
  date: string,
  existingBookings: Booking[] = []
): TimeSlot[] {
  const slots: TimeSlot[] = []
  const [year, month, day] = date.split('-').map(Number)
  const checkDate = new Date(year, month - 1, day)
  const dayOfWeek = checkDate.getDay()

  if (!page.workingDays.includes(dayOfWeek)) {
    return slots
  }

  const startHour = page.workingHours.start
  const endHour = page.workingHours.end
  const durationMs = page.durationMinutes * 60 * 1000
  const bufferMs = page.bufferMinutes * 60 * 1000
  const now = Date.now()

  for (let hour = startHour; hour < endHour; hour++) {
    const slotStart = new Date(year, month - 1, day, hour, 0, 0).getTime()
    const slotEnd = slotStart + durationMs

    if (slotStart + page.advanceNoticeMinutes * 60 * 1000 < now) {
      continue
    }

    if (slotEnd > new Date(year, month - 1, day, endHour, 0, 0).getTime()) {
      continue
    }

    const hasBuffer = existingBookings.some((b) => {
      if (b.status === 'cancelled') return false
      const bookingStart = b.startTime
      const bookingEnd = b.endTime
      return slotStart < bookingEnd + bufferMs && slotEnd + bufferMs > bookingStart
    })

    const bookingsOnSameDay = existingBookings.filter((b) => {
      const bookingDate = new Date(b.startTime).toISOString().split('T')[0]
      return bookingDate === date && b.status !== 'cancelled'
    }).length

    const available = !hasBuffer && bookingsOnSameDay < page.maxBookingsPerDay
    slots.push({
      start: slotStart,
      end: slotEnd,
      available,
      timezone: page.timezone
    })
  }

  return slots
}

export async function createBooking(
  pageId: string,
  attendeeName: string,
  attendeeEmail: string,
  startTime: number,
  timezone: string,
  notes?: string,
  leadId?: string
): Promise<Booking | null> {
  try {
    const page = await loadBookingPage(pageId)
    if (!page || !page.active) return null

    const endTime = startTime + page.durationMinutes * 60 * 1000
    const bookingId = `booking-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

    const dateStr = new Date(startTime).toISOString().split('T')[0]
    const existingBookings = await getBookingsForDate(pageId, dateStr)
    const slots = getAvailableSlots(page, dateStr, existingBookings)
    const slot = slots.find((s) => s.start === startTime && s.available)

    if (!slot) {
      return null
    }

    const calendarEventId = await createCalendarEvent(
      page,
      attendeeName,
      attendeeEmail,
      startTime,
      endTime
    )

    const booking: Booking = {
      id: bookingId,
      pageId,
      leadId,
      attendeeName,
      attendeeEmail,
      startTime,
      endTime,
      timezone,
      status: 'confirmed',
      calendarEventId,
      calendarLink: calendarEventId ? getCalendarLink(page, calendarEventId) : undefined,
      notes,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }

    store.set(`booking:${bookingId}`, booking)
    await scheduleBookingReminders(booking, page)

    return booking
  } catch (err) {
    console.error('[Booking] Create error:', err)
    return null
  }
}

export async function cancelBooking(bookingId: string, reason?: string): Promise<boolean> {
  try {
    const booking = store.get(`booking:${bookingId}`) as Booking | undefined
    if (!booking) return false

    const updated = { ...booking, status: 'cancelled' as const, updatedAt: Date.now() }
    if (reason) updated.notes = reason
    store.set(`booking:${bookingId}`, updated)

    if (updated.calendarEventId) {
      await deleteCalendarEvent(updated.calendarEventId)
    }

    return true
  } catch {
    return false
  }
}

export async function completeBooking(bookingId: string): Promise<boolean> {
  try {
    const booking = store.get(`booking:${bookingId}`) as Booking | undefined
    if (!booking) return false

    const updated = { ...booking, status: 'completed' as const, updatedAt: Date.now() }
    store.set(`booking:${bookingId}`, updated)
    return true
  } catch {
    return false
  }
}

export async function getBooking(bookingId: string): Promise<Booking | null> {
  try {
    return (store.get(`booking:${bookingId}`) as Booking) || null
  } catch {
    return null
  }
}

export async function getBookingsForPage(pageId: string): Promise<Booking[]> {
  try {
    const keys = store.store || {}
    const bookings: Booking[] = []
    for (const [key, value] of Object.entries(keys)) {
      if (key.startsWith('booking:') && value && typeof value === 'object') {
        const booking = value as Booking
        if (booking.pageId === pageId) bookings.push(booking)
      }
    }
    return bookings.sort((a, b) => a.startTime - b.startTime)
  } catch {
    return []
  }
}

export async function getBookingsForDate(pageId: string, date: string): Promise<Booking[]> {
  const all = await getBookingsForPage(pageId)
  return all.filter(
    (b) => new Date(b.startTime).toISOString().split('T')[0] === date && b.status !== 'cancelled'
  )
}

export async function getUpcomingBookings(pageId?: string): Promise<Booking[]> {
  const all = pageId ? await getBookingsForPage(pageId) : await getAllBookings()
  const now = Date.now()
  return all
    .filter((b) => b.startTime > now && b.status === 'confirmed')
    .sort((a, b) => a.startTime - b.startTime)
}

export async function getAllBookings(): Promise<Booking[]> {
  try {
    const keys = store.store || {}
    const bookings: Booking[] = []
    for (const [key, value] of Object.entries(keys)) {
      if (key.startsWith('booking:') && value && typeof value === 'object') {
        bookings.push(value as Booking)
      }
    }
    return bookings.sort((a, b) => a.startTime - b.startTime)
  } catch {
    return []
  }
}

async function createCalendarEvent(
  page: BookingPage,
  attendeeName: string,
  attendeeEmail: string,
  startTime: number,
  endTime: number
): Promise<string | undefined> {
  if (page.calendarType === 'none' || !page.accessToken) return undefined

  try {
    if (page.calendarType === 'google') {
      const response = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${page.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            summary: `Meeting with ${attendeeName}`,
            description: `Booked via ${page.name}`,
            start: { dateTime: new Date(startTime).toISOString(), timeZone: page.timezone },
            end: { dateTime: new Date(endTime).toISOString(), timeZone: page.timezone },
            attendees: [{ email: attendeeEmail, displayName: attendeeName }],
            reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 30 }] }
          })
        }
      )

      if (!response.ok) return undefined
      const result = await response.json()
      return result.id
    }
  } catch (err) {
    console.error('[Booking] Calendar event creation failed:', err)
  }

  return undefined
}

async function deleteCalendarEvent(calendarEventId: string): Promise<boolean> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${calendarEventId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${(store.get('google.accessToken') as string) || ''}` }
      }
    )
    return response.ok || response.status === 204
  } catch {
    return false
  }
}

function getCalendarLink(page: BookingPage, calendarEventId: string): string | undefined {
  if (page.calendarType === 'google') {
    return `https://calendar.google.com/calendar/event?eid=${encodeURIComponent(calendarEventId)}`
  }
  return undefined
}

async function scheduleBookingReminders(booking: Booking, page: BookingPage): Promise<void> {
  const reminder1 = booking.startTime - 24 * 60 * 60 * 1000
  const reminder2 = booking.startTime - 1 * 60 * 60 * 1000

  const reminders: BookingReminder[] = [
    {
      id: `reminder-${booking.id}-1`,
      bookingId: booking.id,
      type: 'email',
      sendAt: reminder1,
      sent: false,
      createdAt: Date.now()
    },
    {
      id: `reminder-${booking.id}-2`,
      bookingId: booking.id,
      type: 'email',
      sendAt: reminder2,
      sent: false,
      createdAt: Date.now()
    }
  ]

  for (const reminder of reminders) {
    store.set(`reminder:${reminder.id}`, reminder)
  }
}

export function getBookingPageUrl(pageId: string): string {
  const baseUrl = (store.get('booking.baseUrl') as string) || 'http://localhost:3725'
  return `${baseUrl}/booking/${pageId}`
}

export function generateBookingPageHtml(page: BookingPage, slots: TimeSlot[]): string {
  const slotsHtml = slots
    .filter((s) => s.available)
    .map((s) => {
      const date = new Date(s.start)
      const timeStr = date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: page.timezone
      })
      return `<button class="slot-btn" data-time="${s.start}">${timeStr}</button>`
    })
    .join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Book a Meeting - ${page.name}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f5f5f5; }
        .container { background: white; border-radius: 12px; padding: 30px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        h1 { color: #1a1a1a; margin-bottom: 10px; }
        .description { color: #666; margin-bottom: 30px; }
        .slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin-top: 20px; }
        .slot-btn { padding: 12px; border: 2px solid #e0e0e0; background: white; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all 0.2s; }
        .slot-btn:hover { border-color: #4f46e5; background: #f5f7ff; }
        .slot-btn:disabled { background: #f5f5f5; color: #ccc; cursor: not-allowed; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 6px; font-weight: 500; color: #333; }
        input, textarea { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 6px; font-size: 14px; box-sizing: border-box; }
        button[type="submit"] { width: 100%; padding: 14px; background: #4f46e5; color: white; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; margin-top: 10px; }
        button[type="submit"]:hover { background: #4338ca; }
        .hidden { display: none; }
        .success { background: #d4edda; color: #155724; padding: 15px; border-radius: 8px; margin-top: 20px; }
        .error { background: #f8d7da; color: #721c24; padding: 15px; border-radius: 8px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>${page.name}</h1>
        <p class="description">${page.description || `Book a ${page.durationMinutes}-minute meeting`}</p>
        <div id="booking-form">
          <div class="form-group">
            <label>Your Name</label>
            <input type="text" id="name" placeholder="John Doe" required />
          </div>
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="email" placeholder="john@example.com" required />
          </div>
          <div id="slots-container">
            <label>Select a Time</label>
            <div class="slots" id="slots">${slotsHtml || '<p>No slots available for this date.</p>'}</div>
          </div>
          <div class="form-group hidden" id="notes-group">
            <label>Notes (optional)</label>
            <textarea id="notes" rows="3" placeholder="Anything you'd like to discuss?"></textarea>
          </div>
          <button type="submit" id="submit-btn" disabled>Confirm Booking</button>
        </div>
        <div id="success-message" class="hidden"></div>
        <div id="error-message" class="hidden"></div>
      </div>
      <script>
        let selectedTime = null
        const slots = document.querySelectorAll('.slot-btn')
        slots.forEach(slot => {
          slot.addEventListener('click', () => {
            slots.forEach(s => s.style.borderColor = '#e0e0e0')
            slot.style.borderColor = '#4f46e5'
            selectedTime = slot.dataset.time
            document.getElementById('submit-btn').disabled = false
            document.getElementById('notes-group').classList.remove('hidden')
          })
        })
        document.getElementById('booking-form').addEventListener('submit', async (e) => {
          e.preventDefault()
          const name = document.getElementById('name').value
          const email = document.getElementById('email').value
          const notes = document.getElementById('notes').value
          if (!selectedTime || !name || !email) return
          const btn = document.getElementById('submit-btn')
          btn.disabled = true
          btn.textContent = 'Booking...'
          const response = await fetch('/api/booking/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pageId: '${page.id}', attendeeName: name, attendeeEmail: email, startTime: parseInt(selectedTime), timezone: '${page.timezone}', notes, leadId: null })
          })
          const result = await response.json()
          if (result.success) {
            document.getElementById('booking-form').classList.add('hidden')
            document.getElementById('success-message').classList.remove('hidden')
            document.getElementById('success-message').textContent = 'Booking Confirmed! Check your email for the calendar invite.'
          } else {
            document.getElementById('error-message').classList.remove('hidden')
            document.getElementById('error-message').textContent = result.error || 'Booking failed'
            btn.disabled = false
            btn.textContent = 'Confirm Booking'
          }
        })
      </script>
    </body>
    </html>
  `
}

export async function sendBookingConfirmationEmail(
  booking: Booking,
  page: BookingPage
): Promise<boolean> {
  try {
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.status, 'active'))
      .limit(1)
    if (!accounts.length) return false

    const { MailEngine } = await import('./mail-engine')
    const engine = new MailEngine()

    const date = new Date(booking.startTime)
    const formattedDate = date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
    const formattedTime = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: booking.timezone
    })

    const subject = `Meeting Confirmed: ${page.name}`
    const body = `Hi ${booking.attendeeName},

Your meeting has been confirmed!

Date: ${formattedDate}
Time: ${formattedTime} (${booking.timezone})
Duration: ${page.durationMinutes} minutes

${booking.calendarLink ? `Add to calendar: ${booking.calendarLink}` : ''}

Need to reschedule? Reply to this email.

Best regards,
${page.ownerEmail}`

    const result = await engine.send(accounts[0].id, {
      to: booking.attendeeEmail,
      subject,
      body,
      leadId: booking.leadId
    })
    return result.ok
  } catch (err) {
    console.error('[Booking] Confirmation email failed:', err)
    return false
  }
}

export async function sendBookingReminderEmail(
  booking: Booking,
  page: BookingPage
): Promise<boolean> {
  try {
    const accounts = await db
      .select()
      .from(emailAccounts)
      .where(eq(emailAccounts.status, 'active'))
      .limit(1)
    if (!accounts.length) return false

    const { MailEngine } = await import('./mail-engine')
    const engine = new MailEngine()

    const date = new Date(booking.startTime)
    const formattedDate = date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
    const formattedTime = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: booking.timezone
    })

    const subject = `Reminder: Meeting in 24 hours`
    const body = `Hi ${booking.attendeeName},

This is a reminder about your upcoming meeting:

Date: ${formattedDate}
Time: ${formattedTime} (${booking.timezone})
Duration: ${page.durationMinutes} minutes

${booking.calendarLink ? `Add to calendar: ${booking.calendarLink}` : ''}

See you soon!

Best regards,
${page.ownerEmail}`

    const result = await engine.send(accounts[0].id, {
      to: booking.attendeeEmail,
      subject,
      body,
      leadId: booking.leadId
    })
    return result.ok
  } catch (err) {
    console.error('[Booking] Reminder email failed:', err)
    return false
  }
}

export async function getBookingStats(pageId?: string): Promise<{
  totalBookings: number
  confirmed: number
  cancelled: number
  completed: number
  noShow: number
  upcomingBookings: number
  avgBookingsPerDay: number
  peakHours: Record<number, number>
}> {
  const allBookings = pageId ? await getBookingsForPage(pageId) : await getAllBookings()
  const now = Date.now()

  const confirmed = allBookings.filter((b) => b.status === 'confirmed').length
  const cancelled = allBookings.filter((b) => b.status === 'cancelled').length
  const completed = allBookings.filter((b) => b.status === 'completed').length
  const noShow = allBookings.filter((b) => b.status === 'no_show').length
  const upcomingBookings = allBookings.filter(
    (b) => b.startTime > now && b.status === 'confirmed'
  ).length

  const dayCounts = new Map<string, number>()
  const hourCounts = new Map<number, number>()
  allBookings.forEach((b) => {
    if (b.status === 'cancelled') return
    const date = new Date(b.startTime).toISOString().split('T')[0]
    dayCounts.set(date, (dayCounts.get(date) || 0) + 1)
    hourCounts.set(
      new Date(b.startTime).getHours(),
      (hourCounts.get(new Date(b.startTime).getHours()) || 0) + 1
    )
  })

  const uniqueDays = dayCounts.size
  const avgBookingsPerDay =
    uniqueDays > 0
      ? Math.round(allBookings.filter((b) => b.status !== 'cancelled').length / uniqueDays)
      : 0

  const peakHours: Record<number, number> = {}
  hourCounts.forEach((count, hour) => {
    peakHours[hour] = count
  })

  return {
    totalBookings: allBookings.length,
    confirmed,
    cancelled,
    completed,
    noShow,
    upcomingBookings,
    avgBookingsPerDay,
    peakHours
  }
}
