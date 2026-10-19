import React, { useState, useEffect, useCallback } from 'react'
import { CpuChipIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const MemoryPanel: React.FC = () => {
  const [entries, setEntries] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')
  const [type, setType] = useState('fact')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('memory:search', {})
      if (res?.success) setEntries(res.data || [])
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
    if (!key.trim() || !value.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('memory:remember', {
        key,
        value,
        type,
        importance: 5
      })
      if (res?.success) {
        toast.success('Memory saved')
        setShowForm(false)
        setKey('')
        setValue('')
        await load()
      } else {
        toast.error(res?.error || 'Failed to save')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleForget = async (k: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('memory:forget', k)
    if (res?.success) await load()
  }

  const handleCleanup = async () => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('memory:cleanup')
    if (res?.success) {
      toast.success('Expired memories cleaned up')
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
            <CpuChipIcon className="h-5 w-5 mr-2" /> Agent Memory
          </h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Persistent context the AI agent (and MCP server) remembers across sessions
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCleanup}
            className="inline-flex items-center px-3 py-2 border border-arix-border text-sm font-medium rounded-md text-arix-text-primary bg-arix-surface"
          >
            Clean up expired
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Remember Something
          </button>
        </div>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Key (e.g. preferred-outreach-tone)"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm"
            >
              <option value="fact">Fact</option>
              <option value="preference">Preference</option>
              <option value="decision">Decision</option>
              <option value="context">Context</option>
            </select>
          </div>
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            rows={3}
            placeholder="Value..."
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
        {entries.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <CpuChipIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">Nothing remembered yet.</p>
          </div>
        ) : (
          entries.map((m) => (
            <div
              key={m.key}
              className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-arix-text-primary font-mono">{m.key}</p>
                <p className="text-xs text-arix-text-secondary mt-0.5 truncate">
                  {typeof m.value === 'string' ? m.value : JSON.stringify(m.value)}
                </p>
                <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                  <span>{m.type}</span>
                  <span>• importance {m.importance}</span>
                </div>
              </div>
              <button
                onClick={() => handleForget(m.key)}
                className="text-gray-400 hover:text-red-600 flex-shrink-0 ml-3"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
