import React, { useState, useEffect, useCallback } from 'react'
import { PlusIcon, TrashIcon, Squares2X2Icon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

const FIELD_TYPES = ['text', 'number', 'date', 'select', 'boolean', 'url', 'email']
const ENTITY_TYPES = ['lead', 'task', 'ticket', 'contact']

export const CustomFieldsPanel: React.FC = () => {
  const [entityType, setEntityType] = useState('lead')
  const [fields, setFields] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [label, setLabel] = useState('')
  const [fieldType, setFieldType] = useState('text')
  const [required, setRequired] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('customFields:list', { entityType })
      if (res?.success) setFields(res.fields || [])
    } catch (e) {
      console.error(e)
    } finally {
      setIsLoading(false)
    }
  }, [entityType])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async () => {
    if (!name.trim() || !label.trim()) return
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('customFields:save', {
        name,
        label,
        entityType,
        fieldType,
        validation: { required }
      })
      if (res?.success) {
        toast.success('Custom field created')
        setShowForm(false)
        setName('')
        setLabel('')
        setRequired(false)
        await load()
      } else {
        toast.error(res?.error || 'Failed to create field')
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('customFields:delete', { id })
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Custom Fields</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Extend {entityType} records with your own fields
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Field
        </button>
      </div>

      <div className="px-6 py-3 border-b border-arix-border flex space-x-2">
        {ENTITY_TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setEntityType(t)}
            className={`text-xs px-3 py-1.5 rounded-full capitalize ${
              entityType === t
                ? 'bg-arix-accent text-arix-on-accent'
                : 'bg-arix-surface text-arix-text-secondary border border-arix-border'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Field name (e.g. account_tier)"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Display label (e.g. Account Tier)"
              className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center space-x-3">
            <select
              value={fieldType}
              onChange={(e) => setFieldType(e.target.value)}
              className="rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm"
            >
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <label className="flex items-center space-x-2 text-sm text-arix-text-primary">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
                className="rounded border-arix-border"
              />
              <span>Required</span>
            </label>
          </div>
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

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {fields.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Squares2X2Icon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No custom fields for {entityType} yet.</p>
          </div>
        ) : (
          fields.map((f) => (
            <div
              key={f.id}
              className="rounded-lg border border-arix-border bg-arix-surface p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-arix-text-primary">{f.label}</p>
                <div className="flex items-center space-x-2 text-xs text-arix-text-secondary mt-1">
                  <span className="font-mono">{f.name}</span>
                  <span>• {f.fieldType}</span>
                  {f.validation?.required && <span className="text-orange-500">required</span>}
                </div>
              </div>
              <button
                onClick={() => handleDelete(f.id)}
                className="text-gray-400 hover:text-red-600"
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
