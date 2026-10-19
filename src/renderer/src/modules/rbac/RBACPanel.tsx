import React, { useState, useEffect, useCallback } from 'react'
import {
  PlusIcon,
  TrashIcon,
  UserGroupIcon,
  KeyIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'

export const RBACPanel: React.FC = () => {
  const [roles, setRoles] = useState<any[]>([])
  const [permissions, setPermissions] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      // @ts-ignore
      const [rRes, pRes] = await Promise.all([
        window.electron?.ipcRenderer.invoke('rbac:roles', {}),
        window.electron?.ipcRenderer.invoke('rbac:permissions', {})
      ])
      if (rRes?.success) setRoles(rRes.roles || [])
      if (pRes?.success) setPermissions(pRes.permissions || [])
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
    try {
      // @ts-ignore
      const res = await window.electron?.ipcRenderer.invoke('rbac:createRole', {
        name,
        description,
        permissions: selectedPermissions
      })
      if (res?.success) {
        toast.success('Role created')
        setShowForm(false)
        setName('')
        setDescription('')
        setSelectedPermissions([])
        await load()
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const handleDelete = async (id: string) => {
    // @ts-ignore
    const res = await window.electron?.ipcRenderer.invoke('rbac:deleteRole', { id })
    if (res?.success) await load()
  }

  const togglePermission = (key: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    )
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
          <h1 className="text-xl font-semibold text-arix-text-primary">Roles & Permissions</h1>
          <p className="text-sm text-arix-text-secondary mt-1">
            Granular access control per domain
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-arix-on-accent bg-arix-accent hover:bg-arix-accent-2"
        >
          <PlusIcon className="h-4 w-4 mr-1" /> New Role
        </button>
      </div>

      {showForm && (
        <div className="px-6 py-4 border-b border-arix-border bg-arix-surface space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Role name"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="block w-full rounded-md border border-arix-border bg-arix-bg text-arix-text-primary px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          />
          <div>
            <p className="text-xs font-medium text-arix-text-primary mb-2">Permissions</p>
            <div className="grid grid-cols-2 gap-2">
              {permissions.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center space-x-2 text-sm text-arix-text-primary"
                >
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(p.key)}
                    onChange={() => togglePermission(p.key)}
                    className="rounded border-arix-border text-blue-600 focus:ring-blue-500"
                  />
                  <span>{p.label}</span>
                  <span className="text-xs text-gray-400">({p.module})</span>
                </label>
              ))}
            </div>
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

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {roles.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ShieldCheckIcon className="mx-auto h-12 w-12" />
            <p className="mt-2 text-sm">No roles defined yet.</p>
          </div>
        ) : (
          roles.map((r) => (
            <div key={r.id} className="rounded-lg border border-arix-border bg-arix-bg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-arix-text-primary flex items-center">
                    <UserGroupIcon className="h-4 w-4 mr-2 text-gray-400" />
                    {r.name}
                  </h3>
                  <p className="text-xs text-arix-text-secondary mt-1">{r.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {r.permissions.map((p: string) => (
                      <span
                        key={p}
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-arix-elevated dark:bg-gray-600 text-arix-text-primary"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(r.id)}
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
