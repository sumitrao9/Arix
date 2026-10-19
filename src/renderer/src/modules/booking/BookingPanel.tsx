import React, { useState, useEffect, useCallback } from 'react'
import { CalendarDaysIcon, PlusIcon, TrashIcon, LinkIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Tab = 'pages' | 'bookings'

export const BookingPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('pages')
  const [pages, setPages] = useState<any[]>([])
  const [bookings, setBookings] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [duration, setDuration] = useState(30)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [pagesRes, bookingsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('booking:listPages'),
        window.electron?.ipcRenderer.invoke('booking:upcoming')
      ])
      if (pagesRes?.success) setPages(pagesRes.pages || [])
      if (bookingsRes?.success) setBookings(bookingsRes.bookings || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreatePage = async () => {
    if (!name.trim() || !ownerEmail.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('booking:createPage', {
        name,
        ownerEmail,
        durationMinutes: duration
      })
      if (res?.success) {
        toast.success('Booking page created')
        setShowForm(false)
        setName('')
        setOwnerEmail('')
        await load()
      } else {
        toast.error(res?.error || 'Failed to create page')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDeletePage = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('booking:deletePage', { id })
    if (res?.success) await load()
  }

  const handleCancelBooking = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('booking:cancel', { id })
    if (res?.success) {
      toast.success('Booking cancelled')
      await load()
    }
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-arix-bg">
      <div className="px-6 py-4 border-b border-arix-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
            <CalendarDaysIcon className="h-5 w-5 mr-2" /> Booking & Scheduling
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Public booking pages and upcoming appointments
          </p>
        </div>
        {tab === 'pages' && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> New Page
          </button>
        )}
      </div>

      <div className="px-6 border-b border-arix-border flex space-x-4">
        <button
          onClick={() => setTab('pages')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'pages'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Booking Pages ({pages.length})
        </button>
        <button
          onClick={() => setTab('bookings')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'bookings'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Upcoming ({bookings.length})
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Page name (e.g. Discovery Call)"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="Owner email"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-arix-text-secondary">Duration</span>
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm"
            >
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
            </select>
          </div>
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg"
            >
              Cancel
            </button>
            <button
              onClick={handleCreatePage}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
            >
              Create
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {tab === 'pages' &&
          (pages.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <LinkIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No booking pages yet.</p>
            </div>
          ) : (
            pages.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">{p.name}</p>
                  <p className="text-xs text-arix-text-secondary mt-0.5">
                    {p.durationMinutes} min • {p.ownerEmail}
                  </p>
                </div>
                <button
                  onClick={() => handleDeletePage(p.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))
          ))}

        {tab === 'bookings' &&
          (bookings.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <CalendarDaysIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No upcoming bookings.</p>
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">{b.attendeeName}</p>
                  <p className="text-xs text-arix-text-secondary mt-0.5">
                    {new Date(b.startTime).toLocaleString()} • {b.attendeeEmail}
                  </p>
                </div>
                <button
                  onClick={() => handleCancelBooking(b.id)}
                  className="text-xs px-2 py-1 rounded bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                >
                  Cancel
                </button>
              </div>
            ))
          ))}
      </div>
    </div>
  )
}
