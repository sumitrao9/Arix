import React, { useState, useEffect, useCallback } from 'react'
import { VideoCameraIcon, PlusIcon, CheckIcon, TrashIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

type Tab = 'meetings' | 'actions'

export const MeetingNotesPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('meetings')
  const [meetings, setMeetings] = useState<any[]>([])
  const [upcomingActions, setUpcomingActions] = useState<any[]>([])
  const [overdueActions, setOverdueActions] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [meetingType, setMeetingType] = useState('call')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [meetingsRes, upcomingRes, overdueRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('meeting:recent'),
        window.electron?.ipcRenderer.invoke('meeting:upcomingActions'),
        window.electron?.ipcRenderer.invoke('meeting:overdueActions')
      ])
      if (meetingsRes?.success) setMeetings(meetingsRes.meetings || [])
      if (upcomingRes?.success) setUpcomingActions(upcomingRes.actions || [])
      if (overdueRes?.success) setOverdueActions(overdueRes.actions || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async () => {
    if (!title.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('meeting:create', {
        title,
        content,
        meetingType,
        participants: [],
        tags: []
      })
      if (res?.success) {
        toast.success('Meeting note saved')
        setShowForm(false)
        setTitle('')
        setContent('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('meeting:delete', { id })
    if (res?.success) await load()
  }

  const handleCompleteAction = async (actionId: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('meeting:updateActionStatus', {
      actionId,
      status: 'completed'
    })
    if (res?.success) await load()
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
            <VideoCameraIcon className="h-5 w-5 mr-2" /> Meeting Notes
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Notes, summaries, and action items from calls and meetings
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Note
        </button>
      </div>

      <div className="px-6 border-b border-arix-border flex space-x-4">
        <button
          onClick={() => setTab('meetings')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'meetings'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Meetings ({meetings.length})
        </button>
        <button
          onClick={() => setTab('actions')}
          className={`py-3 text-sm font-medium border-b-2 ${
            tab === 'actions'
              ? 'border-arix-accent text-arix-accent'
              : 'border-transparent text-arix-text-secondary'
          }`}
        >
          Action Items ({upcomingActions.length + overdueActions.length})
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting title"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={meetingType}
            onChange={(e) => setMeetingType(e.target.value)}
            className="rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm"
          >
            <option value="call">Call</option>
            <option value="video">Video</option>
            <option value="in_person">In Person</option>
            <option value="demo">Demo</option>
            <option value="negotiation">Negotiation</option>
          </select>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Notes..."
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-2 border border-arix-border rounded-md text-sm font-medium text-arix-text-primary bg-arix-bg"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="px-3 py-2 border border-transparent rounded-md text-sm font-medium text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
            >
              Save
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {tab === 'meetings' &&
          (meetings.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <VideoCameraIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No meeting notes yet.</p>
            </div>
          ) : (
            meetings.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-arix-text-primary">{m.title}</p>
                  <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                    <span className="capitalize">{m.meetingType}</span>
                    <span>• {m.sentiment}</span>
                    <span>• {new Date(m.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(m.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))
          ))}

        {tab === 'actions' &&
          (overdueActions.length === 0 && upcomingActions.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <CheckIcon className="mx-auto h-12 w-12" />
              <p className="mt-2 text-sm">No open action items.</p>
            </div>
          ) : (
            <>
              {overdueActions.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-red-500/30 bg-arix-surface p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-arix-text-primary">{a.title}</p>
                    <p className="text-xs text-red-500 mt-0.5">
                      Overdue — was due {new Date(a.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCompleteAction(a.id)}
                    className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                  >
                    Done
                  </button>
                </div>
              ))}
              {upcomingActions.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-arix-text-primary">{a.title}</p>
                    <p className="text-xs text-arix-text-secondary mt-0.5">
                      Due {new Date(a.dueDate).toLocaleDateString()} • {a.assignee}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCompleteAction(a.id)}
                    className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                  >
                    Done
                  </button>
                </div>
              ))}
            </>
          ))}
      </div>
    </div>
  )
}
