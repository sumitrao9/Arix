import React, { useState, useEffect, useCallback } from 'react'
import { RectangleGroupIcon, PlusIcon, TrashIcon, ArrowPathIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const SegmentsPanel: React.FC = () => {
  const [segments, setSegments] = useState<any[]>([])
  const [defaults, setDefaults] = useState<any[]>([])
  const [smartLists, setSmartLists] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [listRes, defaultsRes, listsRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('segment:list'),
        window.electron?.ipcRenderer.invoke('segment:getDefaults'),
        window.electron?.ipcRenderer.invoke('segment:getSmartLists')
      ])
      if (listRes?.success) setSegments(listRes.segments || [])
      if (defaultsRes?.success) setDefaults(defaultsRes.defaults || [])
      if (listsRes?.success) setSmartLists(listsRes.lists || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreateFromTemplate = async (template: any) => {
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('segment:create', template)
      if (res?.success) {
        toast.success(`Segment "${template.name}" created`)
        await load()
      } else {
        toast.error(res?.error || 'Failed to create segment')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('segment:delete', { id })
    if (res?.success) await load()
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('segment:refresh')
      if (res?.success) {
        toast.success('Segments refreshed')
        await load()
      }
    } finally {
      setIsRefreshing(false)
    }
  }

  const existingNames = new Set(segments.map((s) => s.name))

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
            <RectangleGroupIcon className="h-5 w-5 mr-2" /> Segments & Smart Lists
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Dynamic lead groupings that auto-update as data changes
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center px-3 py-2 border border-arix-border text-sm font-medium rounded-md text-arix-text-primary bg-arix-surface disabled:opacity-50"
        >
          <ArrowPathIcon className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh all
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
            Your Segments
          </p>
          {segments.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <RectangleGroupIcon className="mx-auto h-10 w-10" />
              <p className="mt-2 text-sm">No segments yet — add one from the templates below.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {segments.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
                >
                  <div className="flex items-center">
                    <span
                      className="w-2.5 h-2.5 rounded-full mr-3"
                      style={{ backgroundColor: s.color || '#6366f1' }}
                    />
                    <div>
                      <p className="text-sm font-medium text-arix-text-primary">{s.name}</p>
                      <p className="text-xs text-arix-text-secondary">
                        {s.memberCount ?? 0} members • {s.description}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {smartLists.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
              Smart Lists
            </p>
            <div className="space-y-2">
              {smartLists.map((l) => (
                <div
                  key={l.id}
                  className="rounded-lg border border-arix-border bg-arix-surface p-3"
                >
                  <p className="text-sm font-medium text-arix-text-primary">{l.name}</p>
                  <p className="text-xs text-arix-text-secondary">{l.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-arix-text-secondary uppercase tracking-wide mb-2">
            Templates
          </p>
          <div className="grid grid-cols-2 gap-2">
            {defaults
              .filter((d) => !existingNames.has(d.name))
              .map((d, i) => (
                <button
                  key={i}
                  onClick={() => handleCreateFromTemplate(d)}
                  className="text-left rounded-lg border border-dashed border-arix-border p-3 hover:border-arix-accent"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-arix-text-primary">{d.name}</span>
                    <PlusIcon className="h-4 w-4 text-arix-accent" />
                  </div>
                  <p className="text-xs text-arix-text-secondary mt-1">{d.description}</p>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
