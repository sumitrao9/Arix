import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CalendarDaysIcon,
  ClockIcon,
  VideoCameraIcon,
  UserGroupIcon
} from '@heroicons/react/24/solid'
import { PanelShell } from '../../components/shared/PanelShell'

/**
 * Calendar, Meetings and Booking were three destinations for one idea: time
 * committed with people. Worse, Calendar kept its own bookings in
 * localStorage while Booking used the booking service, so the same
 * appointment could appear in one and not the other.
 *
 * This merges them into a single chronological timeline filtered by kind --
 * the same treatment DealsPaperworkPanel gives quotes/proposals/contracts.
 * Availability rules are recurring config rather than events, so they sit in
 * their own summary strip instead of being forced into the timeline.
 */

type Kind = 'booking' | 'meeting'

interface ScheduleItem {
  id: string
  kind: Kind
  title: string
  when: number
  who: string[]
  status: string
  detail?: string
  /** True for the legacy localStorage calendar entries. */
  legacy?: boolean
}

interface AvailabilitySlot {
  id: string
  day: string
  startTime: string
  endTime: string
  timezone: string
}

const SLOTS_KEY = 'arix-calendar-slots'
const LEGACY_BOOKINGS_KEY = 'arix-calendar-bookings'

const KIND_LABEL: Record<Kind, string> = { booking: 'Booking', meeting: 'Meeting' }
const KIND_ICON: Record<Kind, React.ComponentType<any>> = {
  booking: CalendarDaysIcon,
  meeting: VideoCameraIcon
}

function statusColor(status: string): string {
  const s = status.toLowerCase()
  if (['cancelled', 'no_show', 'negative'].includes(s)) return 'var(--arix-danger)'
  if (['confirmed', 'completed', 'positive'].includes(s)) return 'var(--arix-success)'
  if (['pending'].includes(s)) return 'var(--arix-warning)'
  return 'var(--arix-text-secondary)'
}

function formatWhen(ts: number): string {
  if (!ts || Number.isNaN(ts)) return 'No date'
  const d = new Date(ts)
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return sameDay ? `Today ${time}` : `${d.toLocaleDateString()} ${time}`
}

/** Legacy calendar rows stored date and time as separate strings. */
function legacyTimestamp(date: string, time: string): number {
  const parsed = new Date(`${date}T${time || '00:00'}`).getTime()
  return Number.isNaN(parsed) ? 0 : parsed
}

export const SchedulePanel: React.FC = () => {
  const [items, setItems] = useState<ScheduleItem[]>([])
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const ipc = (window as any).electron?.ipcRenderer
    const collected: ScheduleItem[] = []

    try {
      const [bookingRes, meetingRes] = await Promise.all([
        ipc?.invoke('booking:upcoming').catch(() => null),
        ipc?.invoke('meeting:recent').catch(() => null)
      ])

      for (const b of bookingRes?.bookings ?? []) {
        collected.push({
          id: `booking-${b.id}`,
          kind: 'booking',
          title: b.attendeeName || 'Booking',
          when: b.startTime,
          who: [b.attendeeEmail].filter(Boolean),
          status: b.status || 'confirmed',
          detail: b.notes
        })
      }

      for (const m of meetingRes?.meetings ?? []) {
        collected.push({
          id: `meeting-${m.id}`,
          kind: 'meeting',
          title: m.title || 'Meeting',
          when: m.createdAt,
          who: Array.isArray(m.participants) ? m.participants : [],
          status: m.sentiment || 'neutral',
          detail: m.meetingType
        })
      }

      // Fold in the calendar module's own localStorage bookings so nothing
      // that was only ever visible there disappears in the merge.
      try {
        const raw = localStorage.getItem(LEGACY_BOOKINGS_KEY)
        for (const b of raw ? JSON.parse(raw) : []) {
          collected.push({
            id: `legacy-${b.id}`,
            kind: 'booking',
            title: b.leadName || 'Booking',
            when: legacyTimestamp(b.date, b.time),
            who: [b.email].filter(Boolean),
            status: b.status || 'pending',
            legacy: true
          })
        }
      } catch {
        /* malformed legacy store - ignore rather than fail the panel */
      }

      try {
        const rawSlots = localStorage.getItem(SLOTS_KEY)
        setSlots(rawSlots ? JSON.parse(rawSlots) : [])
      } catch {
        setSlots([])
      }

      collected.sort((a, b) => b.when - a.when)
      setItems(collected)
    } catch (e: any) {
      setError(e?.message || 'Failed to load schedule')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.kind === filter)),
    [items, filter]
  )

  const counts = useMemo(
    () => ({
      all: items.length,
      booking: items.filter((i) => i.kind === 'booking').length,
      meeting: items.filter((i) => i.kind === 'meeting').length
    }),
    [items]
  )

  const filters: Array<{ id: 'all' | Kind; label: string }> = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'booking', label: `Bookings (${counts.booking})` },
    { id: 'meeting', label: `Meetings (${counts.meeting})` }
  ]

  return (
    <PanelShell
      title="Schedule"
      subtitle="Bookings, meetings and availability in one timeline"
      icon={<CalendarDaysIcon className="h-5 w-5" />}
      loading={loading}
      error={error}
      empty={!loading && !error && visible.length === 0}
      emptyMessage="Nothing scheduled yet."
      actions={
        <button
          onClick={load}
          className="px-3 py-1.5 text-xs rounded"
          style={{ background: 'var(--arix-accent)', color: 'var(--arix-on-accent)' }}
        >
          Refresh
        </button>
      }
      toolbar={
        <div className="flex items-center gap-2 flex-wrap">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="px-2.5 py-1 text-xs rounded"
              style={{
                background: filter === f.id ? 'var(--arix-accent)' : 'transparent',
                color: filter === f.id ? 'var(--arix-on-accent)' : 'var(--arix-text-secondary)',
                border: `1px solid ${filter === f.id ? 'var(--arix-accent)' : 'var(--arix-border)'}`
              }}
            >
              {f.label}
            </button>
          ))}
          {slots.length > 0 && (
            <span
              className="ml-auto text-xs flex items-center gap-1"
              style={{ color: 'var(--arix-text-tertiary)' }}
            >
              <ClockIcon className="h-3.5 w-3.5" />
              {slots.length} availability {slots.length === 1 ? 'rule' : 'rules'}
            </span>
          )}
        </div>
      }
    >
      <ul className="divide-y" style={{ borderColor: 'var(--arix-border)' }}>
        {visible.map((item) => {
          const Icon = KIND_ICON[item.kind]
          return (
            // Wraps to two rows in a narrow dock panel instead of starving the
            // title down to an ellipsis.
            <li key={item.id} className="px-6 py-3 flex items-center gap-3 flex-wrap">
              <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--arix-text-tertiary)' }} />
              <div className="min-w-0 flex-1 basis-40">
                <p
                  className="text-sm font-medium truncate"
                  style={{ color: 'var(--arix-text-primary)' }}
                >
                  {item.title}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--arix-text-secondary)' }}>
                  {KIND_LABEL[item.kind]}
                  {item.detail ? ` · ${item.detail}` : ''}
                  {item.who.length ? ` · ${item.who.join(', ')}` : ''}
                </p>
              </div>
              {item.who.length > 1 && (
                <UserGroupIcon
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--arix-text-tertiary)' }}
                />
              )}
              <span className="text-xs shrink-0" style={{ color: statusColor(item.status) }}>
                {item.status}
              </span>
              <span
                className="text-xs shrink-0 whitespace-nowrap ml-auto"
                style={{ color: 'var(--arix-text-tertiary)' }}
              >
                {formatWhen(item.when)}
              </span>
            </li>
          )
        })}
      </ul>
    </PanelShell>
  )
}

export default SchedulePanel
