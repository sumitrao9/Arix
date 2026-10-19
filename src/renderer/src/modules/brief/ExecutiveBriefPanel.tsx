import React, { useState, useEffect, useCallback } from 'react'
import {
  SunIcon,
  CheckCircleIcon,
  ClockIcon,
  TrashIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-gray-500',
  medium: 'text-blue-500',
  high: 'text-orange-500',
  urgent: 'text-red-500'
}

export const ExecutiveBriefPanel: React.FC = () => {
  const [items, setItems] = useState<any[]>([])
  const [daily, setDaily] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, dailyRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('brief:list', { dismissed: false }),
        window.electron?.ipcRenderer.invoke('brief:daily')
      ])
      if (listRes?.success) setItems(listRes.data || [])
      if (dailyRes?.success) setDaily(dailyRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleComplete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('brief:complete', { id })
    if (res?.success) {
      toast.success('Marked complete')
      await load()
    }
  }

  const handleSnooze = async (id: string) => {
    const until = Date.now() + 24 * 60 * 60 * 1000
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('brief:snooze', { id, until })
    if (res?.success) {
      toast.success('Snoozed until tomorrow')
      await load()
    }
  }

  const handleDismiss = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('brief:dismiss', { id })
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
      <div className="px-6 py-4 border-b border-arix-border">
        <h1 className="text-xl font-semibold text-arix-text-primary flex items-center">
          <SunIcon className="h-5 w-5 mr-2 text-yellow-500" /> Executive Brief
        </h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          What needs your attention today, generated hourly by the automation scheduler
        </p>
      </div>

      {daily && (
        <div className="px-6 py-3 border-b border-arix-border bg-arix-surface grid grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-arix-text-secondary">Urgent</p>
            <p className="text-lg font-semibold text-red-500">{daily.urgent ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-arix-text-secondary">High priority</p>
            <p className="text-lg font-semibold text-orange-500">{daily.high ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-arix-text-secondary">Completed today</p>
            <p className="text-lg font-semibold text-green-500">{daily.completed ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-arix-text-secondary">Open items</p>
            <p className="text-lg font-semibold text-arix-text-primary">{items.length}</p>
          </div>
        </div>
      )}

      {daily?.insights?.length > 0 && (
        <div className="px-6 py-3 border-b border-arix-border space-y-1">
          {daily.insights.map((insight: string, i: number) => (
            <p key={i} className="text-sm text-arix-text-secondary flex items-start">
              <ExclamationTriangleIcon className="h-4 w-4 mr-2 mt-0.5 text-yellow-500 flex-shrink-0" />
              {insight}
            </p>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <SunIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">Nothing needs your attention right now.</p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-arix-text-primary">{item.title}</p>
                {item.description && (
                  <p className="text-xs text-arix-text-secondary mt-0.5">{item.description}</p>
                )}
                <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                  <span className={PRIORITY_COLORS[item.priority]}>{item.priority}</span>
                  <span>• {item.type.replace('_', ' ')}</span>
                  <span>• {item.source}</span>
                  {item.dueAt && <span>• due {new Date(item.dueAt).toLocaleDateString()}</span>}
                </div>
              </div>
              <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
                <button
                  onClick={() => handleComplete(item.id)}
                  title="Mark complete"
                  className="text-gray-400 hover:text-green-500"
                >
                  <CheckCircleIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleSnooze(item.id)}
                  title="Snooze until tomorrow"
                  className="text-gray-400 hover:text-blue-500"
                >
                  <ClockIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDismiss(item.id)}
                  title="Dismiss"
                  className="text-gray-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
