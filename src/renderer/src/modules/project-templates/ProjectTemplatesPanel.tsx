import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  DocumentDuplicateIcon,
  TrashIcon,
  ClipboardDocumentCheckIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const ProjectTemplatesPanel: React.FC = () => {
  const [templates, setTemplates] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('general')
  const [checklistText, setChecklistText] = useState('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('templates:list', {})
      if (res?.success) setTemplates(res.templates || [])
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
    if (!name.trim()) return
    const checklist = checklistText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((label, i) => ({ id: `ci-${Date.now()}-${i}`, label, required: true }))
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('templates:create', {
        name,
        description,
        category,
        checklist
      })
      if (res?.success) {
        toast.success('Template created')
        setShowForm(false)
        setName('')
        setDescription('')
        setChecklistText('')
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleClone = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('templates:clone', { id })
    if (res?.success) {
      toast.success('Template cloned')
      await load()
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('templates:delete', { id })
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Project Templates</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Reusable project structures and kickoff checklists
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Template
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. automation, web, scraping)"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            value={checklistText}
            onChange={(e) => setChecklistText(e.target.value)}
            rows={4}
            placeholder="Kickoff checklist items (one per line)"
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
              Create
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {templates.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ClipboardDocumentCheckIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">
              No templates yet. Create one to standardize your projects.
            </p>
          </div>
        ) : (
          templates.map((t) => (
            <div key={t.id} className="rounded-lg border border-arix-border bg-arix-bg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-arix-text-primary">{t.name}</h3>
                  <p className="text-xs text-arix-text-secondary">{t.description}</p>
                  <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded bg-arix-elevated dark:bg-gray-600 text-gray-700 dark:text-gray-200">
                    {t.category}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleClone(t.id)}
                    title="Clone"
                    className="text-gray-400 hover:text-blue-600"
                  >
                    <DocumentDuplicateIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    title="Delete"
                    className="text-gray-400 hover:text-red-600"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {t.checklist?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-arix-border">
                  <p className="text-xs font-medium text-arix-text-secondary mb-2">
                    Kickoff Checklist ({t.checklist.length})
                  </p>
                  <ul className="space-y-1">
                    {t.checklist.map((c: any) => (
                      <li key={c.id} className="flex items-center text-sm text-arix-text-primary">
                        <XCircleIcon className="h-3 w-3 mr-2 text-gray-400" />
                        {c.label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
