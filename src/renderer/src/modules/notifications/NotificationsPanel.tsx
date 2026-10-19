import React, { useState, useEffect, useCallback } from 'react'
import { BellIcon, CheckIcon, TrashIcon, Cog6ToothIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-gray-500',
  medium: 'text-blue-500',
  high: 'text-orange-500',
  urgent: 'text-red-500'
}

export const NotificationsPanel: React.FC = () => {
  const [items, setItems] = useState<any[]>([])
  const [prefs, setPrefs] = useState<any>(null)
  const [showPrefs, setShowPrefs] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, prefsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('notifications:list', {}),
        window.electron?.ipcRenderer.invoke('notifications:prefs')
      ])
      if (listRes?.success) setItems(listRes.data || [])
      if (prefsRes?.success) setPrefs(prefsRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleRead = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('notifications:read', { id })
    if (res?.success) await load()
  }

  const handleDismiss = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('notifications:dismiss', { id })
    if (res?.success) await load()
  }

  const handleDismissAll = async () => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('notifications:dismiss-all')
    if (res?.success) {
      toast.success(`Dismissed ${res.data.dismissed} notifications`)
      await load()
    }
  }

  const togglePref = async (key: string) => {
    if (!prefs) return
    const updated = { ...prefs, [key]: !prefs[key] }
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('notifications:prefs:update', updated)
    if (res?.success) setPrefs(res.data)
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
            <BellIcon className="h-5 w-5 mr-2" /> Notifications
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            System, campaign, and reply alerts
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowPrefs((v) => !v)}
            className="inline-flex items-center px-3 py-2 border border-arix-border text-sm font-medium rounded-md text-arix-text-primary bg-arix-surface"
          >
            <Cog6ToothIcon className="h-4 w-4 mr-1" /> Preferences
          </button>
          <button
            onClick={handleDismissAll}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
          >
            Dismiss all
          </button>
        </div>
      </div>

      {showPrefs && prefs && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-2">
          {Object.keys(prefs)
            .filter((k) => typeof prefs[k] === 'boolean')
            .map((key) => (
              <label key={key} className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!prefs[key]}
                  onChange={() => togglePref(key)}
                  className="rounded border-arix-border"
                />
                <span className="text-arix-text-primary capitalize">
                  {key.replace(/([A-Z])/g, ' $1')}
                </span>
              </label>
            ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <BellIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No notifications.</p>
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`rounded-lg border border-arix-border p-3 flex items-center justify-between ${
                n.read ? 'bg-arix-bg opacity-60' : 'bg-arix-surface'
              }`}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-arix-text-primary">{n.title}</p>
                {n.body && <p className="text-xs text-arix-text-secondary mt-0.5">{n.body}</p>}
                <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                  <span className={PRIORITY_COLORS[n.priority]}>{n.priority}</span>
                  <span>• {n.category}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
                {!n.read && (
                  <button
                    onClick={() => handleRead(n.id)}
                    title="Mark read"
                    className="text-gray-400 hover:text-blue-500"
                  >
                    <CheckIcon className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => handleDismiss(n.id)}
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
