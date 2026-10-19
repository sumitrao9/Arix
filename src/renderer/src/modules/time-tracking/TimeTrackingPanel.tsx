import React, { useState, useEffect, useCallback } from 'react'
import {
  PlayIcon,
  StopIcon,
  ClockIcon,
  CurrencyDollarIcon,
  UserIcon,
  FolderIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

interface TimeEntry {
  id: string
  taskId: string | null
  milestoneId: string | null
  leadId: string | null
  projectId: string | null
  assignee: string | null
  description: string
  startTime: number
  endTime: number | null
  durationMinutes: number | null
  billable: boolean
  tags: string[]
  createdAt: number
  updatedAt: number
}

type Tab = 'tracker' | 'entries' | 'dashboard' | 'capacity'

const formatDuration = (minutes: number | null) => {
  if (!minutes) return '0m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

const formatDate = (ts: number) => new Date(ts).toLocaleDateString()

export const TimeTrackingPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('tracker')
  const [entries, setEntries] = useState<TimeEntry[]>([])
  const [stats, setStats] = useState<any>(null)
  const [activeEntry, setActiveEntry] = useState<TimeEntry | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  const [form, setForm] = useState({
    assignee: '',
    projectId: '',
    description: '',
    billable: true,
    tags: ''
  })

  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, statsRes, activeRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('time:list', {}),
        window.electron?.ipcRenderer.invoke('time:stats', {}),
        window.electron?.ipcRenderer.invoke('time:list', {})
      ])
      if (listRes?.success) setEntries(listRes.entries || [])
      if (statsRes?.success) setStats(statsRes.stats)
    } catch (e) {
      console.error('Failed to load time data:', e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Live timer tick for active entry
  useEffect(() => {
    if (!activeEntry) {
      setElapsed(0)
      return
    }
    const tick = () => setElapsed(Math.round((Date.now() - activeEntry.startTime) / 60000))
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [activeEntry])

  const handleStart = async () => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('time:start', {
        assignee: form.assignee || null,
        projectId: form.projectId || null,
        description: form.description,
        billable: form.billable,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      })
      if (res?.success) {
        setActiveEntry(res.entry)
        setForm({ assignee: '', projectId: '', description: '', billable: true, tags: '' })
        toast.success('Timer started')
        await loadData()
      } else {
        toast.error(res?.error || 'Failed to start timer')
      }
    } catch (e: any) {
      toast.error('Failed to start: ' + e.message)
    }
  }

  const handleStop = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('time:stop', { id })
      if (res?.success) {
        setActiveEntry(null)
        toast.success('Timer stopped')
        await loadData()
      }
    } catch (e: any) {
      toast.error('Failed to stop: ' + e.message)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('time:delete', { id })
      if (res?.success) {
        toast.success('Entry deleted')
        await loadData()
      }
    } catch (e: any) {
      toast.error('Failed to delete: ' + e.message)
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
      {/* Header */}
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary">Time Tracking</h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Track billable hours and monitor team utilization
        </p>
      </div>

      {/* Tabs */}
      <div className="px-6 border-b border-arix-border">
        <nav className="flex space-x-6" aria-label="Tabs">
          {[
            { id: 'tracker' as Tab, label: 'Timer', icon: ClockIcon },
            { id: 'entries' as Tab, label: 'Entries', icon: PlusIcon },
            { id: 'dashboard' as Tab, label: 'Dashboard', icon: CurrencyDollarIcon },
            { id: 'capacity' as Tab, label: 'Capacity', icon: UserIcon }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`group inline-flex items-center py-3 px-1 border-b-2 text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-arix-text-secondary hover:text-gray-700 dark:hover:text-gray-300 hover:border-arix-border'
              }`}
            >
              <t.icon
                className={`mr-2 h-4 w-4 ${
                  tab === t.id ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                }`}
              />
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {(() => {
          const currentTab = tab
          if (currentTab === 'tracker') {
            return (
              <div className="space-y-6">
                {/* Active Timer */}
                <div className="rounded-lg border border-arix-border bg-arix-bg p-6 text-center">
                  <div className="text-4xl font-mono font-bold text-arix-text-primary">
                    {formatDuration(activeEntry ? elapsed : 0)}
                  </div>
                  <div className="mt-2 text-sm text-arix-text-secondary">
                    {activeEntry
                      ? activeEntry.description || 'Tracking time...'
                      : 'No active timer'}
                  </div>
                  {activeEntry ? (
                    <button
                      onClick={() => handleStop(activeEntry.id)}
                      className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-red-600 hover:bg-red-700"
                    >
                      <StopIcon className="h-4 w-4 mr-1" />
                      Stop Timer
                    </button>
                  ) : (
                    <button
                      onClick={handleStart}
                      className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
                    >
                      <PlayIcon className="h-4 w-4 mr-1" />
                      Start Timer
                    </button>
                  )}
                </div>

                {/* Start Form (when no active entry) */}
                {!activeEntry && (
                  <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                    <h3 className="text-sm font-medium text-arix-text-primary mb-3">
                      New Time Entry
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-arix-text-primary mb-1">
                          Assignee
                        </label>
                        <input
                          type="text"
                          value={form.assignee}
                          onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                          className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Your name"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-arix-text-primary mb-1">
                          Project ID
                        </label>
                        <input
                          type="text"
                          value={form.projectId}
                          onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                          className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Optional project ID"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-arix-text-primary mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          value={form.description}
                          onChange={(e) => setForm({ ...form, description: e.target.value })}
                          className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="What are you working on?"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-arix-text-primary mb-1">
                          Tags (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={form.tags}
                          onChange={(e) => setForm({ ...form, tags: e.target.value })}
                          className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="dev, meeting, review"
                        />
                      </div>
                      <div className="flex items-end">
                        <label className="inline-flex items-center">
                          <input
                            type="checkbox"
                            checked={form.billable}
                            onChange={(e) => setForm({ ...form, billable: e.target.checked })}
                            className="rounded border-arix-border text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-arix-text-primary">Billable</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          }
          if (currentTab === 'entries') {
            return (
              <div className="rounded-lg border border-arix-border bg-arix-bg">
                <div className="px-4 py-3 border-b border-arix-border">
                  <h3 className="text-sm font-medium text-arix-text-primary">
                    Time Entries ({entries.length})
                  </h3>
                </div>
                {entries.length === 0 ? (
                  <div className="p-6 text-center text-sm text-arix-text-secondary">
                    No time entries yet. Start a timer to begin tracking.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {entries.map((entry) => (
                      <li key={entry.id} className="px-4 py-3 flex items-center justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-arix-text-primary truncate">
                            {entry.description || 'Untitled entry'}
                          </p>
                          <p className="text-xs text-arix-text-secondary">
                            {entry.assignee || 'Unassigned'} • {formatDate(entry.startTime)}
                            {entry.projectId && ` • ${entry.projectId}`}
                          </p>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-medium text-arix-text-primary">
                            {formatDuration(entry.durationMinutes)}
                          </span>
                          {entry.billable && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                              Billable
                            </span>
                          )}
                          <button
                            onClick={() => handleDelete(entry.id)}
                            className="text-gray-400 hover:text-red-600"
                            title="Delete"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          }
          if (currentTab === 'dashboard') {
            return (
              <div className="space-y-6">
                {stats && (
                  <>
                    {/* Stat Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <ClockIcon className="h-6 w-6 text-gray-400" />
                          <div className="ml-3">
                            <dt className="text-xs font-medium text-arix-text-secondary">
                              Total Logged
                            </dt>
                            <dd className="text-lg font-semibold text-arix-text-primary">
                              {formatDuration(stats.totalMinutes)}
                            </dd>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <CurrencyDollarIcon className="h-6 w-6 text-gray-400" />
                          <div className="ml-3">
                            <dt className="text-xs font-medium text-arix-text-secondary">
                              Billable
                            </dt>
                            <dd className="text-lg font-semibold text-arix-text-primary">
                              {formatDuration(stats.billableMinutes)}
                            </dd>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <PlayIcon className="h-6 w-6 text-gray-400" />
                          <div className="ml-3">
                            <dt className="text-xs font-medium text-arix-text-secondary">
                              Active Timers
                            </dt>
                            <dd className="text-lg font-semibold text-arix-text-primary">
                              {stats.activeEntries}
                            </dd>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <UserIcon className="h-6 w-6 text-gray-400" />
                          <div className="ml-3">
                            <dt className="text-xs font-medium text-arix-text-secondary">
                              This Week
                            </dt>
                            <dd className="text-lg font-semibold text-arix-text-primary">
                              {formatDuration(stats.weekMinutes)}
                            </dd>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* By Assignee */}
                    {Object.keys(stats.byAssignee).length > 0 && (
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <h3 className="text-sm font-medium text-arix-text-primary mb-3 flex items-center">
                          <UserIcon className="h-4 w-4 mr-1" /> Hours by Assignee
                        </h3>
                        <div className="space-y-2">
                          {Object.entries(stats.byAssignee).map(([name, mins]) => (
                            <div key={name} className="flex items-center justify-between text-sm">
                              <span className="text-arix-text-primary">{name}</span>
                              <span className="font-medium text-arix-text-primary">
                                {formatDuration(mins as number)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* By Project */}
                    {Object.keys(stats.byProject).length > 0 && (
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <h3 className="text-sm font-medium text-arix-text-primary mb-3 flex items-center">
                          <FolderIcon className="h-4 w-4 mr-1" /> Hours by Project
                        </h3>
                        <div className="space-y-2">
                          {Object.entries(stats.byProject).map(([pid, mins]) => (
                            <div key={pid} className="flex items-center justify-between text-sm">
                              <span className="text-arix-text-primary truncate">{pid}</span>
                              <span className="font-medium text-arix-text-primary">
                                {formatDuration(mins as number)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          }
          if (currentTab === 'capacity') {
            return (
              <div className="space-y-6">
                {stats && (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0">
                            <ClockIcon className="h-6 w-6 text-gray-400" />
                          </div>
                          <div className="ml-3 w-0 flex-1">
                            <dl>
                              <dt className="text-xs font-medium text-arix-text-secondary truncate">
                                Total Logged
                              </dt>
                              <dd className="text-lg font-semibold text-arix-text-primary">
                                {formatDuration(stats.totalMinutes)}
                              </dd>
                            </dl>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0">
                            <CurrencyDollarIcon className="h-6 w-6 text-gray-400" />
                          </div>
                          <div className="ml-3 w-0 flex-1">
                            <dl>
                              <dt className="text-xs font-medium text-arix-text-secondary truncate">
                                Billable
                              </dt>
                              <dd className="text-lg font-semibold text-arix-text-primary">
                                {stats.billableMinutes > 0
                                  ? Math.round((stats.billableMinutes / stats.totalMinutes) * 100)
                                  : 0}
                                %
                              </dd>
                            </dl>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0">
                            <UserIcon className="h-6 w-6 text-gray-400" />
                          </div>
                          <div className="ml-3 w-0 flex-1">
                            <dl>
                              <dt className="text-xs font-medium text-arix-text-secondary truncate">
                                Active Now
                              </dt>
                              <dd className="text-lg font-semibold text-arix-text-primary">
                                {stats.activeEntries}
                              </dd>
                            </dl>
                          </div>
                        </div>
                      </div>
                    </div>

                    {Object.keys(stats.byAssignee).length > 0 && (
                      <div className="rounded-lg border border-arix-border bg-arix-bg p-4">
                        <h3 className="text-sm font-medium text-arix-text-primary mb-3">
                          Capacity by Assignee
                        </h3>
                        <div className="space-y-3">
                          {Object.entries(stats.byAssignee).map(([name, mins]) => {
                            const hours = (mins as number) / 60
                            const pct = Math.min(100, Math.round((hours / 40) * 100))
                            return (
                              <div key={name}>
                                <div className="flex items-center justify-between text-sm mb-1">
                                  <span className="text-arix-text-primary">{name}</span>
                                  <span className="text-arix-text-primary font-medium">
                                    {formatDuration(mins as number)}
                                  </span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                  <div
                                    className="bg-blue-600 h-2 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <p className="text-xs text-arix-text-secondary mt-1">
                                  {pct}% of 40h/week
                                </p>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          }
          return null
        })()}
      </div>
    </div>
  )
}
