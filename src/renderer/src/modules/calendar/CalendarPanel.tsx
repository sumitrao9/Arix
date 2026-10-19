import React, { useState, useEffect } from 'react'
import { Calendar, Clock, Globe, Plus, Trash2, CheckCircle2, Link as LinkIcon } from 'lucide-react'

interface AvailabilitySlot {
  id: string
  day: string
  startTime: string
  endTime: string
  timezone: string
}

interface Booking {
  id: string
  leadName: string
  email: string
  date: string
  time: string
  timezone: string
  status: 'confirmed' | 'pending' | 'cancelled'
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore'
]

const SLOTS_KEY = 'arix-calendar-slots'
const BOOKINGS_KEY = 'arix-calendar-bookings'

export const CalendarPanel: React.FC = () => {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [selectedDay, setSelectedDay] = useState(DAYS[0])
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [timezone, setTimezone] = useState(TIMEZONES[0])
  const [bookingForm, setBookingForm] = useState({ leadName: '', email: '', date: '', time: '' })

  useEffect(() => {
    try {
      const rawSlots = localStorage.getItem(SLOTS_KEY)
      if (rawSlots) setSlots(JSON.parse(rawSlots))
      const rawBookings = localStorage.getItem(BOOKINGS_KEY)
      if (rawBookings) setBookings(JSON.parse(rawBookings))
    } catch {
      // ignore
    }
  }, [])

  const persistSlots = (next: AvailabilitySlot[]) => {
    setSlots(next)
    localStorage.setItem(SLOTS_KEY, JSON.stringify(next))
  }

  const persistBookings = (next: Booking[]) => {
    setBookings(next)
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next))
  }

  const addSlot = () => {
    const slot: AvailabilitySlot = {
      id: `slot-${Date.now()}`,
      day: selectedDay,
      startTime,
      endTime,
      timezone
    }
    persistSlots([...slots, slot])
  }

  const removeSlot = (id: string) => {
    persistSlots(slots.filter((s) => s.id !== id))
  }

  const createBooking = () => {
    if (!bookingForm.leadName || !bookingForm.email || !bookingForm.date || !bookingForm.time)
      return
    const booking: Booking = {
      id: `book-${Date.now()}`,
      leadName: bookingForm.leadName,
      email: bookingForm.email,
      date: bookingForm.date,
      time: bookingForm.time,
      timezone,
      status: 'confirmed'
    }
    persistBookings([...bookings, booking])
    setBookingForm({ leadName: '', email: '', date: '', time: '' })
  }

  const cancelBooking = (id: string) => {
    persistBookings(bookings.map((b) => (b.id === id ? { ...b, status: 'cancelled' as const } : b)))
  }

  const daySlots = slots.filter((s) => s.day === selectedDay)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        height: '100%',
        minHeight: 120
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--arix-text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}
      >
        <Calendar size={18} /> Calendar & Meeting Scheduler
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 16
        }}
      >
        {/* Availability Slots */}
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--arix-text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <Clock size={14} /> Availability Slots
          </div>

          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            style={{
              padding: '8px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--arix-border)',
              borderRadius: 6,
              color: 'var(--arix-text-primary)',
              fontSize: 12,
              outline: 'none'
            }}
          >
            {DAYS.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              style={{
                flex: 1,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 12,
                outline: 'none'
              }}
            />
            <span style={{ color: 'var(--arix-text-secondary)' }}>to</span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              style={{
                flex: 1,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 12,
                outline: 'none'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Globe size={14} color="var(--arix-text-secondary)" />
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              style={{
                flex: 1,
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 12,
                outline: 'none'
              }}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={addSlot}
            style={{
              padding: '8px 12px',
              background: 'var(--arix-accent)',
              color: 'var(--arix-on-accent)',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6
            }}
          >
            <Plus size={12} /> Add Slot
          </button>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            {daySlots.length === 0 && (
              <div
                style={{
                  padding: 12,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontSize: 10
                }}
              >
                No slots for {selectedDay}
              </div>
            )}
            {daySlots.map((slot) => (
              <div
                key={slot.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 8px',
                  background: 'rgba(255,255,255,0.02)',
                  borderRadius: 4,
                  fontSize: 10
                }}
              >
                <span>
                  {slot.startTime} - {slot.endTime}
                </span>
                <button
                  onClick={() => removeSlot(slot.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--arix-danger)',
                    cursor: 'pointer',
                    padding: 2
                  }}
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Bookings */}
        <div
          style={{
            background: 'var(--arix-bg-surface)',
            border: '1px solid var(--arix-border)',
            borderRadius: 8,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--arix-text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <LinkIcon size={14} /> Bookings
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <input
              value={bookingForm.leadName}
              onChange={(e) => setBookingForm({ ...bookingForm, leadName: e.target.value })}
              placeholder="Lead name"
              style={{
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 12,
                outline: 'none'
              }}
            />
            <input
              value={bookingForm.email}
              onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })}
              placeholder="Email"
              style={{
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--arix-border)',
                borderRadius: 6,
                color: 'var(--arix-text-primary)',
                fontSize: 12,
                outline: 'none'
              }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="date"
                value={bookingForm.date}
                onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
              <input
                type="time"
                value={bookingForm.time}
                onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--arix-border)',
                  borderRadius: 6,
                  color: 'var(--arix-text-primary)',
                  fontSize: 12,
                  outline: 'none'
                }}
              />
            </div>
            <button
              onClick={createBooking}
              style={{
                padding: '8px 12px',
                background: 'var(--arix-accent)',
                color: 'var(--arix-on-accent)',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              Create Booking
            </button>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            {bookings.length === 0 && (
              <div
                style={{
                  padding: 12,
                  textAlign: 'center',
                  color: 'var(--arix-text-secondary)',
                  fontSize: 10
                }}
              >
                No bookings yet
              </div>
            )}
            {bookings.map((booking) => (
              <div
                key={booking.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  background: 'rgba(255,255,255,0.02)',
                  borderRadius: 6,
                  border: '1px solid var(--arix-border)'
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--arix-text-primary)' }}>
                    {booking.leadName}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--arix-text-secondary)' }}>
                    {booking.date} at {booking.time}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 9,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background:
                        booking.status === 'confirmed'
                          ? 'rgba(34,197,94,0.15)'
                          : booking.status === 'cancelled'
                            ? 'rgba(239,68,68,0.15)'
                            : 'rgba(245,158,11,0.15)',
                      color:
                        booking.status === 'confirmed'
                          ? 'var(--arix-success)'
                          : booking.status === 'cancelled'
                            ? 'var(--arix-danger)'
                            : 'var(--arix-warning)'
                    }}
                  >
                    {booking.status}
                  </span>
                  {booking.status !== 'cancelled' && (
                    <button
                      onClick={() => cancelBooking(booking.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--arix-danger)',
                        cursor: 'pointer',
                        padding: 2
                      }}
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
