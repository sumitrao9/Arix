import React, { useState, useEffect, useCallback } from 'react'
import {
  ClockIcon,
  UserIcon,
  FolderIcon,
  EnvelopeIcon,
  Cog6ToothIcon,
  ArrowPathIcon,
  CurrencyDollarIcon,
  CheckCircleIcon
} from '@heroicons/react/24/solid'

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  leads: UserIcon,
  campaigns: EnvelopeIcon,
  pipeline: CurrencyDollarIcon,
  tasks: CheckCircleIcon,
  system: Cog6ToothIcon,
  default: ClockIcon
}

// We need CheckCircleIcon for tasks. It's available in heroicons.

export const ActivityTimelinePanel: React.FC = () => {
  const [items, setItems] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('activity:list', {})
      if (res?.success) setItems(res.items || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = filter === 'all' ? items : items.filter((i: any) => i.module === filter)
  const modules = Array.from(new Set(items.map((i: any) => i.module).filter(Boolean)))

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
        <h1 className="text-xl font-semibold text-arix-text-primary">Activity Timeline</h1>
        <p className="text-sm text-arix-text-secondary mt-1">
          Unified chronological feed across all modules
        </p>
      </div>

      <div className="px-6 py-3 border-b border-arix-border bg-arix-surface flex items-center space-x-4">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="block w-40 pl-3 pr-8 py-2 text-base border border-arix-border focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md bg-arix-bg text-arix-text-primary"
        >
          <option value="all">All Modules</option>
          {modules.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ClockIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No activity yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item: any) => {
              const Icon = MODULE_ICONS[item.module] || MODULE_ICONS.default
              return (
                <div key={item.id} className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="h-8 w-8 rounded-full bg-arix-elevated dark:bg-gray-700 flex items-center justify-center">
                      <Icon className="h-4 w-4 text-arix-text-secondary" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-arix-text-primary">
                      {item.action || 'Activity'}
                      {item.leadId && <span className="text-gray-500"> on {item.leadId}</span>}
                    </p>
                    {item.details && (
                      <p className="text-xs text-arix-text-secondary truncate">{item.details}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
